"""Unified Wildlife Data Repository supporting Demo Mode and Apache HBase Mode."""

from __future__ import annotations

import csv
import json
import re
from pathlib import Path
from threading import RLock
from typing import Any, Optional

from app.config import settings
from app.services.hbase_service import HBaseConnectionError, HBaseService, hbase_service
from app.services.notification_service import notification_service


class WildlifeRepository:
    """Manages wildlife observations across Demo Mode (local JSON/CSV) and HBase Mode (Thrift)."""

    def __init__(self, hbase: HBaseService = hbase_service) -> None:
        self._lock = RLock()
        self.hbase = hbase
        self.mode: str = settings.DATA_MODE if settings.DATA_MODE in ("demo", "hbase") else "demo"
        self._demo_records: list[dict[str, Any]] = []
        self._load_demo_store()

    def _load_demo_store(self) -> None:
        with self._lock:
            store_path: Path = settings.DEMO_STORE_PATH
            if store_path.exists():
                with open(store_path, "r", encoding="utf-8") as f:
                    self._demo_records = json.load(f)
                return

            self._demo_records = self.load_sample_csv()
            self._save_demo_store()

    def _save_demo_store(self) -> None:
        store_path: Path = settings.DEMO_STORE_PATH
        store_path.parent.mkdir(parents=True, exist_ok=True)
        with open(store_path, "w", encoding="utf-8") as f:
            json.dump(self._demo_records, f, indent=2)

    @staticmethod
    def load_sample_csv() -> list[dict[str, Any]]:
        records: list[dict[str, Any]] = []
        csv_path: Path = settings.SAMPLE_CSV_PATH
        if not csv_path.exists():
            return records
        with open(csv_path, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                rec = {
                    "observation_id": row["observation_id"].strip(),
                    "animal_id": row["animal_id"].strip(),
                    "species": row["species"].strip(),
                    "scientific_name": row["scientific_name"].strip(),
                    "region": row["region"].strip(),
                    "location": row["location"].strip(),
                    "latitude": float(row["latitude"]),
                    "longitude": float(row["longitude"]),
                    "observation_date": row["observation_date"].strip(),
                    "population_count": int(float(row["population_count"])),
                    "conservation_status": row["conservation_status"].strip(),
                    "activity_type": row["activity_type"].strip(),
                }
                rec["hbase_row_key"] = HBaseService.make_primary_row_key(
                    rec["animal_id"], rec["observation_date"], rec["observation_id"]
                )
                records.append(rec)
        return records

    def reset_demo_data(self) -> int:
        with self._lock:
            self._demo_records = self.load_sample_csv()
            self._save_demo_store()
            return len(self._demo_records)

    def get_status(self) -> dict[str, Any]:
        hbase_status = self.hbase.test_connection()
        notification_service.record_hbase_connection_state(
            connected=bool(hbase_status["connected"]),
            host=str(hbase_status["host"]),
            port=int(hbase_status["port"]),
            error=hbase_status.get("error"),
            latency_ms=hbase_status.get("latency_ms"),
        )
        return {
            "active_mode": self.mode,
            "is_demo": self.mode == "demo",
            "hbase_verified": hbase_status["connected"],
            "hbase": hbase_status,
        }

    def switch_mode(
        self,
        target_mode: str,
        hbase_host: Optional[str] = None,
        hbase_port: Optional[int] = None,
    ) -> dict[str, Any]:
        if hbase_host or hbase_port:
            self.hbase.update_connection_params(hbase_host, hbase_port)

        if target_mode == "demo":
            self.mode = "demo"
            hbase_status = self.hbase.test_connection()
            notification_service.record_hbase_connection_state(
                connected=bool(hbase_status["connected"]),
                host=str(hbase_status["host"]),
                port=int(hbase_status["port"]),
                error=hbase_status.get("error"),
                latency_ms=hbase_status.get("latency_ms"),
            )
            return {
                "switched": True,
                "active_mode": self.mode,
                "message": "Switched to Demo Mode using synthetic wildlife dataset.",
                "hbase": hbase_status,
            }

        # Verify actual HBase connection before switching to HBase Mode
        conn_check = self.hbase.test_connection()
        notification_service.record_hbase_connection_state(
            connected=bool(conn_check["connected"]),
            host=str(conn_check["host"]),
            port=int(conn_check["port"]),
            error=conn_check.get("error"),
            latency_ms=conn_check.get("latency_ms"),
        )
        if not conn_check["connected"]:
            return {
                "switched": False,
                "active_mode": self.mode,
                "message": conn_check["error"] or "Failed to verify HBase Thrift connection.",
                "hbase": conn_check,
            }

        self.mode = "hbase"
        return {
            "switched": True,
            "active_mode": self.mode,
            "message": f"Connected to Apache HBase at {self.hbase.host}:{self.hbase.port}.",
            "hbase": conn_check,
        }

    def list_all(
        self,
        region: Optional[str] = None,
        species: Optional[str] = None,
    ) -> list[dict[str, Any]]:
        if self.mode == "hbase":
            return self.hbase.scan_observations(region=region, species=species)

        with self._lock:
            items = [dict(r) for r in self._demo_records]
        if region:
            items = [r for r in items if r["region"].lower() == region.lower()]
        if species:
            items = [r for r in items if r["species"].lower() == species.lower()]
        return items

    def get_by_id(self, observation_id: str) -> Optional[dict[str, Any]]:
        if self.mode == "hbase":
            return self.hbase.get_observation_by_id(observation_id)

        with self._lock:
            for rec in self._demo_records:
                if rec["observation_id"] == observation_id:
                    return dict(rec)
        return None

    def _next_observation_id(self, existing: list[dict[str, Any]]) -> str:
        max_num = 0
        for rec in existing:
            match = re.search(r"(\d+)$", rec.get("observation_id", ""))
            if match:
                max_num = max(max_num, int(match.group(1)))
        return f"OBS-{max_num + 1:04d}"

    def create(self, payload: dict[str, Any]) -> dict[str, Any]:
        record = dict(payload)
        if self.mode == "hbase":
            existing = self.hbase.scan_observations()
            if not record.get("observation_id"):
                record["observation_id"] = self._next_observation_id(existing)
            return self.hbase.insert_observation(record)

        with self._lock:
            if not record.get("observation_id"):
                record["observation_id"] = self._next_observation_id(self._demo_records)
            elif any(r["observation_id"] == record["observation_id"] for r in self._demo_records):
                raise ValueError(f"Observation ID '{record['observation_id']}' already exists.")
            record["hbase_row_key"] = HBaseService.make_primary_row_key(
                record["animal_id"], record["observation_date"], record["observation_id"]
            )
            self._demo_records.append(record)
            self._save_demo_store()
            return dict(record)

    def update(self, observation_id: str, updates: dict[str, Any]) -> Optional[dict[str, Any]]:
        if self.mode == "hbase":
            return self.hbase.update_observation(observation_id, updates)

        with self._lock:
            for idx, rec in enumerate(self._demo_records):
                if rec["observation_id"] == observation_id:
                    merged = {**rec, **{k: v for k, v in updates.items() if v is not None}}
                    merged["hbase_row_key"] = HBaseService.make_primary_row_key(
                        merged["animal_id"], merged["observation_date"], merged["observation_id"]
                    )
                    self._demo_records[idx] = merged
                    self._save_demo_store()
                    return dict(merged)
        return None

    def delete(self, observation_id: str) -> bool:
        if self.mode == "hbase":
            return self.hbase.delete_observation(observation_id)

        with self._lock:
            before = len(self._demo_records)
            self._demo_records = [r for r in self._demo_records if r["observation_id"] != observation_id]
            if len(self._demo_records) < before:
                self._save_demo_store()
                return True
        return False

    def bulk_insert(self, records: list[dict[str, Any]]) -> int:
        if not records:
            return 0
        if self.mode == "hbase":
            existing = self.hbase.scan_observations()
            next_idx = 0
            for rec in existing:
                match = re.search(r"(\d+)$", rec.get("observation_id", ""))
                if match:
                    next_idx = max(next_idx, int(match.group(1)))
            prepared = []
            for rec in records:
                item = dict(rec)
                if not item.get("observation_id"):
                    next_idx += 1
                    item["observation_id"] = f"OBS-{next_idx:04d}"
                prepared.append(item)
            return self.hbase.seed_records(prepared)

        with self._lock:
            existing_ids = {r["observation_id"] for r in self._demo_records}
            next_idx = 0
            for oid in existing_ids:
                match = re.search(r"(\d+)$", oid)
                if match:
                    next_idx = max(next_idx, int(match.group(1)))
            inserted = 0
            for rec in records:
                item = dict(rec)
                if not item.get("observation_id") or item["observation_id"] in existing_ids:
                    next_idx += 1
                    item["observation_id"] = f"OBS-{next_idx:04d}"
                existing_ids.add(item["observation_id"])
                item["hbase_row_key"] = HBaseService.make_primary_row_key(
                    item["animal_id"], item["observation_date"], item["observation_id"]
                )
                self._demo_records.append(item)
                inserted += 1
            self._save_demo_store()
            return inserted


repository = WildlifeRepository()
