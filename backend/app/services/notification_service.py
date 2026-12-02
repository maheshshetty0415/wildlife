"""Persistent SQLite-backed notification service with real event hooks and deduplication."""

from __future__ import annotations

import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from threading import RLock
from typing import Any, Optional

from app.config import settings
from app.services import analytics_service


NOTIFICATION_CATEGORIES = ("analytics", "conservation", "hbase", "data_management")


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


class NotificationService:
    """Thread-safe persistent notification store backed by SQLite."""

    def __init__(self) -> None:
        self._lock = RLock()
        self._last_hbase_connected: Optional[bool] = None
        self._hbase_transition_seq: int = 0
        self._initialized_paths: set[str] = set()

    def _db_path(self) -> Path:
        return Path(settings.NOTIFICATION_DB_PATH)

    def _connect(self) -> sqlite3.Connection:
        db_path = self._db_path()
        db_path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(db_path), timeout=10.0)
        conn.row_factory = sqlite3.Row
        key = str(db_path.resolve())
        if key not in self._initialized_paths:
            self._ensure_schema(conn)
            self._initialized_paths.add(key)
        else:
            # Verify schema exists even if file was recreated/deleted on disk
            self._ensure_schema(conn)
        return conn

    @staticmethod
    def _ensure_schema(conn: sqlite3.Connection) -> None:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                event_key TEXT UNIQUE,
                category TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                created_at TEXT NOT NULL,
                is_read INTEGER NOT NULL DEFAULT 0,
                severity TEXT NOT NULL DEFAULT 'info',
                related_page TEXT NOT NULL,
                related_section TEXT,
                event_reference TEXT
            );

            CREATE TABLE IF NOT EXISTS notification_events (
                event_key TEXT PRIMARY KEY,
                first_seen_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS notification_preferences (
                category TEXT PRIMARY KEY,
                enabled INTEGER NOT NULL DEFAULT 1
            );
            """
        )
        for cat in NOTIFICATION_CATEGORIES:
            conn.execute(
                "INSERT OR IGNORE INTO notification_preferences (category, enabled) VALUES (?, 1)",
                (cat,),
            )
        conn.commit()

    @staticmethod
    def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "event_key": row["event_key"],
            "category": row["category"],
            "title": row["title"],
            "description": row["description"],
            "created_at": row["created_at"],
            "is_read": bool(row["is_read"]),
            "severity": row["severity"],
            "related_page": row["related_page"],
            "related_section": row["related_section"],
            "event_reference": row["event_reference"],
        }

    def get_preferences(self) -> dict[str, bool]:
        with self._lock:
            with self._connect() as conn:
                rows = conn.execute("SELECT category, enabled FROM notification_preferences").fetchall()
                prefs = {cat: True for cat in NOTIFICATION_CATEGORIES}
                for row in rows:
                    if row["category"] in prefs:
                        prefs[row["category"]] = bool(row["enabled"])
                return prefs

    def update_preferences(self, updates: dict[str, bool]) -> dict[str, bool]:
        with self._lock:
            with self._connect() as conn:
                for cat, enabled in updates.items():
                    if cat in NOTIFICATION_CATEGORIES:
                        conn.execute(
                            """
                            INSERT INTO notification_preferences (category, enabled)
                            VALUES (?, ?)
                            ON CONFLICT(category) DO UPDATE SET enabled = excluded.enabled
                            """,
                            (cat, 1 if enabled else 0),
                        )
                conn.commit()
            return self.get_preferences()

    def create_notification(
        self,
        *,
        category: str,
        title: str,
        description: str,
        severity: str = "info",
        related_page: str = "/",
        related_section: Optional[str] = None,
        event_reference: Optional[str] = None,
        event_key: Optional[str] = None,
        deduplicate: bool = True,
        created_at: Optional[str] = None,
    ) -> Optional[dict[str, Any]]:
        """Persist a real notification record with optional event-key deduplication.

        Critical operational errors (severity == 'error') are NEVER suppressed even if
        the category is disabled in notification preferences.
        """
        if category not in NOTIFICATION_CATEGORIES:
            category = "analytics"

        with self._lock:
            prefs = self.get_preferences()
            if not prefs.get(category, True) and severity != "error":
                return None

            now_iso = created_at or _utc_now_iso()
            key_to_use = event_key or f"{category}:{uuid.uuid4().hex}"

            with self._connect() as conn:
                if deduplicate and event_key:
                    already_seen = conn.execute(
                        "SELECT 1 FROM notification_events WHERE event_key = ?",
                        (key_to_use,),
                    ).fetchone()
                    if already_seen:
                        return None

                notif_id = f"NTF-{uuid.uuid4().hex[:10].upper()}"
                conn.execute(
                    """
                    INSERT INTO notifications (
                        id, event_key, category, title, description, created_at,
                        is_read, severity, related_page, related_section, event_reference
                    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
                    """,
                    (
                        notif_id,
                        key_to_use,
                        category,
                        title.strip(),
                        description.strip(),
                        now_iso,
                        severity,
                        related_page,
                        related_section,
                        event_reference,
                    ),
                )
                conn.execute(
                    "INSERT OR IGNORE INTO notification_events (event_key, first_seen_at) VALUES (?, ?)",
                    (key_to_use, now_iso),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM notifications WHERE id = ?", (notif_id,)).fetchone()
                return self._row_to_dict(row) if row else None

    def list_notifications(
        self,
        limit: int = 50,
        category: Optional[str] = None,
        unread_only: bool = False,
    ) -> dict[str, Any]:
        with self._lock:
            with self._connect() as conn:
                clauses = []
                params: list[Any] = []
                if category and category in NOTIFICATION_CATEGORIES:
                    clauses.append("category = ?")
                    params.append(category)
                if unread_only:
                    clauses.append("is_read = 0")

                where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
                rows = conn.execute(
                    f"""
                    SELECT * FROM notifications
                    {where_sql}
                    ORDER BY created_at DESC, rowid DESC
                    LIMIT ?
                    """,
                    (*params, limit),
                ).fetchall()

                unread_row = conn.execute(
                    "SELECT COUNT(*) AS cnt FROM notifications WHERE is_read = 0"
                ).fetchone()
                total_row = conn.execute("SELECT COUNT(*) AS cnt FROM notifications").fetchone()

                return {
                    "items": [self._row_to_dict(r) for r in rows],
                    "unread_count": int(unread_row["cnt"]) if unread_row else 0,
                    "total_count": int(total_row["cnt"]) if total_row else 0,
                    "preferences": self.get_preferences(),
                }

    def get_unread_count(self) -> int:
        with self._lock:
            with self._connect() as conn:
                row = conn.execute("SELECT COUNT(*) AS cnt FROM notifications WHERE is_read = 0").fetchone()
                return int(row["cnt"]) if row else 0

    def mark_read(self, notification_id: str) -> Optional[dict[str, Any]]:
        with self._lock:
            with self._connect() as conn:
                cur = conn.execute(
                    "UPDATE notifications SET is_read = 1 WHERE id = ?",
                    (notification_id,),
                )
                conn.commit()
                if cur.rowcount == 0:
                    return None
                row = conn.execute("SELECT * FROM notifications WHERE id = ?", (notification_id,)).fetchone()
                return self._row_to_dict(row) if row else None

    def mark_all_read(self) -> int:
        with self._lock:
            with self._connect() as conn:
                cur = conn.execute("UPDATE notifications SET is_read = 1 WHERE is_read = 0")
                conn.commit()
                return int(cur.rowcount)

    def delete_notification(self, notification_id: str) -> bool:
        with self._lock:
            with self._connect() as conn:
                cur = conn.execute("DELETE FROM notifications WHERE id = ?", (notification_id,))
                conn.commit()
                return cur.rowcount > 0

    def clear_all_notifications(self) -> int:
        with self._lock:
            with self._connect() as conn:
                cur = conn.execute("DELETE FROM notifications")
                conn.commit()
                return int(cur.rowcount)

    def reset_runtime_state(self) -> None:
        """Reset transient connection tracking (used cleanly by automated tests)."""
        with self._lock:
            self._last_hbase_connected = None
            self._hbase_transition_seq = 0
            self._initialized_paths.clear()

    # ------------------------------------------------------------------
    # Real Application Event Hooks
    # ------------------------------------------------------------------

    def record_hbase_connection_state(
        self,
        connected: bool,
        host: str,
        port: int,
        error: Optional[str] = None,
        latency_ms: Optional[float] = None,
    ) -> Optional[dict[str, Any]]:
        """Emit notification ONLY on actual HBase Thrift state detection or transitions."""
        with self._lock:
            prev = self._last_hbase_connected
            if prev is connected:
                return None

            self._last_hbase_connected = connected
            self._hbase_transition_seq += 1
            seq = self._hbase_transition_seq

            if prev is None:
                if connected:
                    return self.create_notification(
                        category="hbase",
                        title="HBase connection established",
                        description=(
                            f"Verified live Apache HBase Thrift v1 connection at {host}:{port}"
                            + (f" ({latency_ms} ms)." if latency_ms is not None else ".")
                        ),
                        severity="success",
                        related_page="/hbase",
                        related_section="#hbase-explorer-section",
                        event_reference=f"{host}:{port}",
                        event_key=f"hbase-init-connected:{host}:{port}",
                        deduplicate=True,
                    )
                return self.create_notification(
                    category="hbase",
                    title="HBase connection unavailable",
                    description=error or f"Apache HBase Thrift server at {host}:{port} could not be reached.",
                    severity="error",
                    related_page="/hbase",
                    related_section="#hbase-explorer-section",
                    event_reference=f"{host}:{port}",
                    event_key=f"hbase-init-failed:{host}:{port}",
                    deduplicate=True,
                )

            if prev is True and connected is False:
                return self.create_notification(
                    category="hbase",
                    title="HBase connection lost",
                    description=error or f"Lost Apache HBase Thrift connection to {host}:{port}.",
                    severity="error",
                    related_page="/hbase",
                    related_section="#hbase-explorer-section",
                    event_reference=f"{host}:{port}",
                    event_key=f"hbase-lost:{seq}:{host}:{port}",
                    deduplicate=False,
                )

            # prev is False and connected is True
            return self.create_notification(
                category="hbase",
                title="HBase reconnection successful",
                description=(
                    f"Recovered Apache HBase Thrift connection at {host}:{port}"
                    + (f" ({latency_ms} ms)." if latency_ms is not None else ".")
                ),
                severity="success",
                related_page="/hbase",
                related_section="#hbase-explorer-section",
                event_reference=f"{host}:{port}",
                event_key=f"hbase-recovered:{seq}:{host}:{port}",
                deduplicate=False,
            )

    def record_hbase_tables_event(self, init_result: dict[str, Any]) -> Optional[dict[str, Any]]:
        if init_result.get("verified"):
            created = init_result.get("created") or []
            if created:
                return self.create_notification(
                    category="hbase",
                    title="HBase table creation successful",
                    description=(
                        f"Created and verified schema for: {', '.join(created)}."
                    ),
                    severity="success",
                    related_page="/hbase",
                    related_section="#hbase-explorer-section",
                    event_reference=",".join(created),
                    deduplicate=False,
                )
            return None

        return self.create_notification(
            category="hbase",
            title="HBase table creation failed",
            description=init_result.get("message") or "HBase table schema verification failed.",
            severity="error",
            related_page="/hbase",
            related_section="#hbase-explorer-section",
            event_reference="hbase_init_failed",
            deduplicate=False,
        )

    def record_hbase_operation_error(self, action: str, detail: str) -> Optional[dict[str, Any]]:
        return self.create_notification(
            category="hbase",
            title=f"HBase {action} failed",
            description=detail,
            severity="error",
            related_page="/hbase",
            related_section="#hbase-explorer-section",
            event_reference=action,
            deduplicate=False,
        )

    def record_hbase_seed_event(self, seeded_count: int) -> Optional[dict[str, Any]]:
        return self.create_notification(
            category="hbase",
            title="HBase batch insertion completed",
            description=f"Inserted {seeded_count} wildlife observation rows into primary and region-index HBase tables.",
            severity="success",
            related_page="/hbase",
            related_section="#hbase-explorer-section",
            event_reference=f"seed:{seeded_count}",
            deduplicate=False,
        )

    def record_wildlife_created_event(self, item: dict[str, Any]) -> Optional[dict[str, Any]]:
        obs_id = item.get("observation_id", "")
        species = item.get("species", "Wildlife")
        region = item.get("region", "")
        count = item.get("population_count", 1)
        return self.create_notification(
            category="data_management",
            title=f"New wildlife record added ({obs_id})",
            description=f"Recorded {count} {species} individual(s) in {region} on {item.get('observation_date', '')}.",
            severity="info",
            related_page="/wildlife",
            related_section=f"?search={obs_id}" if obs_id else None,
            event_reference=obs_id,
            event_key=f"wildlife-create:{obs_id}:{item.get('hbase_row_key', '')}",
            deduplicate=True,
        )

    def record_csv_upload_event(
        self,
        *,
        filename: str,
        dry_run: bool,
        total_rows: int,
        valid_count: int,
        imported_count: int,
        rejected_count: int,
        duplicate_count: int,
    ) -> list[dict[str, Any]]:
        created: list[dict[str, Any]] = []
        if dry_run:
            note = self.create_notification(
                category="data_management",
                title="CSV validation completed",
                description=(
                    f"Validated '{filename}' ({total_rows} rows): {valid_count} valid, "
                    f"{duplicate_count} duplicate(s), {rejected_count} rejected."
                ),
                severity="warning" if rejected_count > 0 else "info",
                related_page="/data-management",
                related_section="#data-management-section",
                event_reference=filename,
                deduplicate=False,
            )
            if note:
                created.append(note)
        else:
            if imported_count > 0:
                note = self.create_notification(
                    category="data_management",
                    title="CSV records imported successfully",
                    description=(
                        f"Imported {imported_count} valid wildlife record(s) from '{filename}'"
                        + (f" ({duplicate_count} duplicate(s) skipped)." if duplicate_count else ".")
                    ),
                    severity="success",
                    related_page="/data-management",
                    related_section="#data-management-section",
                    event_reference=filename,
                    deduplicate=False,
                )
                if note:
                    created.append(note)
            if rejected_count > 0:
                note = self.create_notification(
                    category="data_management",
                    title="Invalid or duplicate CSV rows detected",
                    description=(
                        f"'{filename}' flagged {rejected_count} non-imported row(s) "
                        f"({duplicate_count} duplicate(s) skipped during validation)."
                    ),
                    severity="warning",
                    related_page="/data-management",
                    related_section="#data-management-section",
                    event_reference=filename,
                    deduplicate=False,
                )
                if note:
                    created.append(note)
        return created

    def record_dataset_reset_event(self, record_count: int) -> Optional[dict[str, Any]]:
        return self.create_notification(
            category="data_management",
            title="Demo dataset reset completed",
            description=f"Restored the baseline synthetic dataset with {record_count} wildlife observation records.",
            severity="info",
            related_page="/data-management",
            related_section="#data-management-section",
            event_reference=f"reset:{record_count}",
            deduplicate=False,
        )

    def sync_analytics_and_conservation(self, records: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Derive deduplicated analytics and conservation notifications from real dataset stats."""
        if not records:
            return []

        created: list[dict[str, Any]] = []
        patterns = analytics_service.compute_patterns(records)
        anomalies = patterns.get("anomalies", [])
        temporal = patterns.get("temporal", {})
        spatial = patterns.get("spatial", {})
        species_patterns = patterns.get("species", {})

        # A. Wildlife Analytics Alerts (Z-score anomalies + spatial shifts + seasonal peaks)
        for anom in anomalies[:5]:
            obs_id = anom.get("observation_id") or anom.get("observation_date")
            direction = anom.get("direction", "Unusual Activity")
            note = self.create_notification(
                category="analytics",
                title=f"{direction}: {anom.get('species', 'Wildlife')}",
                description=anom.get("description", ""),
                severity="warning" if abs(float(anom.get("z_score", 0))) >= 2.5 else "info",
                related_page="/patterns",
                related_section="#pattern-discovery-section",
                event_reference=anom.get("anomaly_id"),
                event_key=f"analytics-anom:{anom.get('anomaly_id')}:{obs_id}:{anom.get('observed_value')}",
                deduplicate=True,
            )
            if note:
                created.append(note)

        for shift in (spatial.get("significant_changes") or [])[:2]:
            pct = shift.get("change_pct", 0)
            region_name = shift.get("region", "")
            note = self.create_notification(
                category="analytics",
                title=f"Regional activity shift in {region_name}",
                description=(
                    f"Recent 6-month sightings shifted by {'+' if pct > 0 else ''}{pct}% "
                    f"({shift.get('recent_6m_observations')} vs {shift.get('prior_6m_observations')} prior) "
                    "and warrants comparative seasonal review."
                ),
                severity="info",
                related_page="/patterns",
                related_section="#pattern-discovery-section",
                event_reference=region_name,
                event_key=f"analytics-shift:{region_name}:{shift.get('recent_6m_observations')}:{shift.get('prior_6m_observations')}",
                deduplicate=True,
            )
            if note:
                created.append(note)

        if temporal.get("peak_period"):
            note = self.create_notification(
                category="analytics",
                title=f"Seasonal activity peak in {temporal.get('peak_season', 'Peak Season')}",
                description=(
                    f"Monthly sightings peaked in {temporal['peak_period']} with {temporal['peak_observations']} "
                    f"observations compared with lower activity in {temporal.get('quietest_season', 'the quiet season')}."
                ),
                severity="info",
                related_page="/patterns",
                related_section="#pattern-discovery-section",
                event_reference=str(temporal["peak_period"]),
                event_key=f"analytics-season:{temporal['peak_period']}:{temporal['peak_observations']}",
                deduplicate=True,
            )
            if note:
                created.append(note)

        # B. Conservation Alerts (never claiming poaching; focused on monitoring patterns)
        ce_records = [r for r in records if r.get("conservation_status") == "Critically Endangered"]
        if ce_records:
            ce_species = sorted({str(r.get("species", "")) for r in ce_records if r.get("species")})
            note = self.create_notification(
                category="conservation",
                title=f"Critically Endangered monitoring ({', '.join(ce_species)})",
                description=(
                    f"{len(ce_records)} documented sighting(s) recorded for Critically Endangered species "
                    f"({', '.join(ce_species)}). Status reflects conservation priority rather than a confirmed threat event."
                ),
                severity="warning",
                related_page="/species",
                related_section="#species-analytics-section",
                event_reference=",".join(ce_species),
                event_key=f"conservation-ce:{','.join(ce_species)}:{len(ce_records)}",
                deduplicate=True,
            )
            if note:
                created.append(note)

        endangered_groups = species_patterns.get("endangered_vs_non") or []
        threatened = next((g for g in endangered_groups if "Endangered" in str(g.get("category", ""))), None)
        if threatened:
            note = self.create_notification(
                category="conservation",
                title="Endangered species monitoring share update",
                description=(
                    f"Threatened taxa account for {threatened.get('observations', 0)} sightings "
                    f"({threatened.get('share_pct', 0)}% of documented conservation observations)."
                ),
                severity="info",
                related_page="/species",
                related_section="#species-analytics-section",
                event_reference="endangered_share",
                event_key=f"conservation-share:{threatened.get('observations')}:{len(records)}",
                deduplicate=True,
            )
            if note:
                created.append(note)

        if spatial.get("top_region"):
            top_obs = spatial.get("top_region_obs") or (
                (spatial.get("region_comparison") or [{}])[0].get("total_observations", 0)
            )
            note = self.create_notification(
                category="conservation",
                title=f"High monitoring activity in {spatial['top_region']}",
                description=(
                    f"{spatial['top_region']} contributes {spatial.get('top_region_share_pct', 0)}% "
                    f"({top_obs} records) of active regional conservation sightings."
                ),
                severity="info",
                related_page="/geographic",
                related_section="#geographic-map-section",
                event_reference=spatial["top_region"],
                event_key=f"conservation-region:{spatial['top_region']}:{top_obs}",
                deduplicate=True,
            )
            if note:
                created.append(note)

        return created


notification_service = NotificationService()
