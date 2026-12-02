"""Apache HBase Thrift integration layer using HappyBase.

Implements genuine HBase operations against the Thrift v1 interface:
- Table management (create `wildlife_observations` and `wildlife_region_index`)
- Row-key encoding (`{animal_id}#{observation_date}#{observation_id}`)
- Secondary region index (`{region}#{observation_date}#{observation_id}`)
- CRUD operations (insert, retrieve, update, delete)
- Scan, prefix scan (by region), and column-value filter (by species)
"""

from __future__ import annotations

import time
from contextlib import contextmanager
from typing import Any, Generator, Optional

try:
    import happybase
except ImportError:  # pragma: no cover
    happybase = None  # type: ignore

from app.config import settings


PRIMARY_TABLE = "wildlife_observations"
REGION_INDEX_TABLE = "wildlife_region_index"

REQUIRED_TABLE_FAMILIES: dict[str, dict[str, dict[str, Any]]] = {
    PRIMARY_TABLE: {
        "animal": {"max_versions": 3},
        "location": {"max_versions": 3},
        "observation": {"max_versions": 3},
    },
    REGION_INDEX_TABLE: {
        "meta": {"max_versions": 1},
    },
}

TABLE_SCHEMA_SPEC = {
    PRIMARY_TABLE: {
        "purpose": "Primary Big Data store for wildlife sightings partitioned by animal ID and observation date.",
        "row_key_pattern": "{animal_id}#{observation_date}#{observation_id}",
        "column_families": {
            "animal": ["animal_id", "species", "scientific_name", "conservation_status"],
            "location": ["region", "latitude", "longitude", "location"],
            "observation": ["observation_id", "observation_date", "population_count", "activity_type"],
        },
    },
    REGION_INDEX_TABLE: {
        "purpose": "Secondary region-oriented index table enabling fast prefix scans by conservation region.",
        "row_key_pattern": "{region}#{observation_date}#{observation_id}",
        "column_families": {
            "meta": [
                "observation_id",
                "primary_row_key",
                "animal_id",
                "species",
                "observation_date",
                "population_count",
                "conservation_status",
            ],
        },
    },
}


class HBaseConnectionError(RuntimeError):
    """Raised when Apache HBase Thrift server cannot be reached or loses transport."""


class HBaseOperationError(RuntimeError):
    """Raised when HBase Thrift is reachable but a table or data operation fails."""


class HBaseService:
    """Service wrapper around HappyBase for Apache HBase operations."""

    def __init__(
        self,
        host: Optional[str] = None,
        port: Optional[int] = None,
        table_prefix: Optional[str] = None,
        timeout_ms: Optional[int] = None,
    ) -> None:
        self.host = host or settings.HBASE_HOST
        self.port = port or settings.HBASE_THRIFT_PORT
        self.table_prefix = table_prefix if table_prefix is not None else settings.HBASE_TABLE_PREFIX
        self.timeout_ms = timeout_ms or settings.HBASE_TIMEOUT_MS
        self.last_operation_status: str = "Initialized (awaiting verification)"

    def update_connection_params(self, host: Optional[str] = None, port: Optional[int] = None) -> None:
        if host:
            self.host = host.strip()
        if port:
            self.port = int(port)

    @staticmethod
    def make_primary_row_key(animal_id: str, observation_date: str, observation_id: str) -> str:
        return f"{animal_id}#{observation_date}#{observation_id}"

    @staticmethod
    def make_region_index_key(region: str, observation_date: str, observation_id: str) -> str:
        return f"{region}#{observation_date}#{observation_id}"

    @staticmethod
    def _is_transport_exception(exc: Exception) -> bool:
        cls_name = type(exc).__name__.lower()
        msg = str(exc).lower()
        if isinstance(exc, (ConnectionError, TimeoutError, OSError)):
            return True
        transport_markers = (
            "ttransport",
            "could not connect",
            "connection refused",
            "timed out",
            "broken pipe",
            "eof",
            "socket",
        )
        return "transport" in cls_name or any(marker in msg for marker in transport_markers)

    @contextmanager
    def _connection(self, timeout_ms: Optional[int] = None) -> Generator[Any, None, None]:
        if happybase is None:
            raise HBaseConnectionError(
                "HappyBase Python package is not installed. Install `happybase` and `thriftpy2`."
            )
        conn = None
        effective_timeout = timeout_ms if timeout_ms is not None else self.timeout_ms
        try:
            conn = happybase.Connection(
                host=self.host,
                port=self.port,
                timeout=effective_timeout,
                table_prefix=self.table_prefix or None,
                autoconnect=False,
            )
            conn.open()
        except Exception as exc:
            self.last_operation_status = f"Connection failed: {exc}"
            raise HBaseConnectionError(
                f"Unable to connect to Apache HBase Thrift server at {self.host}:{self.port} ({exc})"
            ) from exc

        try:
            yield conn
        except HBaseConnectionError:
            raise
        except Exception as exc:
            if self._is_transport_exception(exc):
                self.last_operation_status = f"Connection failed: {exc}"
                raise HBaseConnectionError(
                    f"Unable to connect to Apache HBase Thrift server at {self.host}:{self.port} ({exc})"
                ) from exc
            self.last_operation_status = f"HBase operation failed: {exc}"
            raise HBaseOperationError(f"HBase operation failed: {exc}") from exc
        finally:
            if conn is not None:
                try:
                    conn.close()
                except Exception:
                    pass

    def test_connection(self) -> dict[str, Any]:
        """Actually attempt a Thrift socket + RPC call to HBase. Never fake success."""
        start = time.perf_counter()
        try:
            with self._connection() as conn:
                raw_tables = conn.tables()
                tables = [t.decode("utf-8") if isinstance(t, bytes) else str(t) for t in raw_tables]
            latency_ms = round((time.perf_counter() - start) * 1000, 2)
            self.last_operation_status = f"Verified Thrift connection ({latency_ms} ms)"
            return {
                "connected": True,
                "host": self.host,
                "port": self.port,
                "table_prefix": self.table_prefix,
                "tables_found": tables,
                "latency_ms": latency_ms,
                "error": None,
                "status_message": self.last_operation_status,
            }
        except HBaseConnectionError as exc:
            latency_ms = round((time.perf_counter() - start) * 1000, 2)
            return {
                "connected": False,
                "host": self.host,
                "port": self.port,
                "table_prefix": self.table_prefix,
                "tables_found": [],
                "latency_ms": latency_ms,
                "error": str(exc),
                "status_message": self.last_operation_status,
            }

    @staticmethod
    def _decode_table_names(raw_tables: Any) -> list[str]:
        return [t.decode("utf-8") if isinstance(t, bytes) else str(t) for t in (raw_tables or [])]

    @staticmethod
    def _get_table_families(conn: Any, table_name: str) -> list[str]:
        table = conn.table(table_name)
        raw_families = table.families()
        return [
            cf.decode("utf-8").rstrip(":") if isinstance(cf, bytes) else str(cf).rstrip(":")
            for cf in raw_families.keys()
        ]

    @staticmethod
    def _build_correction_procedure(
        table_name: str, missing_cfs: list[str], extra_cfs: list[str]
    ) -> str:
        steps = [
            f"Do NOT drop '{table_name}' or delete existing wildlife observations.",
            "1. Export existing observations from Dashboard/Data API or create an HBase snapshot first.",
        ]
        if missing_cfs:
            alter_cmds = "; ".join(
                f"alter '{table_name}', NAME => '{cf}'" for cf in missing_cfs
            )
            steps.append(
                f"2. In HBase shell, run safely without data loss: disable '{table_name}'; {alter_cmds}; enable '{table_name}'"
            )
        if extra_cfs:
            steps.append(
                f"3. Unexpected column family(ies) found ({', '.join(extra_cfs)}). Verify no production data depends on them before migrating to a fresh table or removing unused families."
            )
        return " ".join(steps)

    def create_tables(self) -> dict[str, Any]:
        """Verify HBase connection, create missing required tables, and verify schemas."""
        created: list[str] = []
        existing: list[str] = []
        table_results: list[dict[str, Any]] = []
        create_errors: dict[str, str] = {}

        with self._connection(timeout_ms=max(self.timeout_ms, 20000)) as conn:
            initial_tables = set(self._decode_table_names(conn.tables()))
            existed_before_map: dict[str, bool] = {}

            for table_name, families_spec in REQUIRED_TABLE_FAMILIES.items():
                existed_before = table_name in initial_tables
                if not existed_before:
                    try:
                        conn.create_table(table_name, families_spec)
                    except Exception as exc:
                        err_text = str(exc)
                        if "alreadyexists" in err_text.lower() or "already exists" in err_text.lower():
                            existed_before = True
                        elif self._is_transport_exception(exc):
                            raise
                        else:
                            create_errors[table_name] = err_text
                existed_before_map[table_name] = existed_before

            # Independently verify table existence and column families after creation
            verified_tables = self._decode_table_names(conn.tables())
            verified_set = set(verified_tables)

            for table_name, families_spec in REQUIRED_TABLE_FAMILIES.items():
                expected_cfs = list(families_spec.keys())
                exists_now = table_name in verified_set
                existed_before = existed_before_map[table_name]
                actual_cfs: list[str] = []
                inspect_error: Optional[str] = create_errors.get(table_name)

                if exists_now and inspect_error is None:
                    try:
                        actual_cfs = self._get_table_families(conn, table_name)
                    except Exception as exc:
                        if self._is_transport_exception(exc):
                            raise
                        inspect_error = str(exc)

                missing_cfs = [cf for cf in expected_cfs if cf not in actual_cfs] if exists_now else expected_cfs
                extra_cfs = [cf for cf in actual_cfs if cf not in expected_cfs] if exists_now else []
                schema_verified = exists_now and inspect_error is None and not missing_cfs and not extra_cfs
                correction_procedure: Optional[str] = None

                if inspect_error is not None:
                    status = "failed"
                    msg = f"{table_name} creation failed: {inspect_error}"
                elif not exists_now:
                    status = "verification_failed"
                    inspect_error = f"{table_name} not returned by HBase table listing after creation."
                    msg = f"{table_name} creation could not be verified in HBase."
                elif missing_cfs or extra_cfs:
                    status = "schema_mismatch"
                    details = []
                    if missing_cfs:
                        details.append(f"missing column families: {', '.join(missing_cfs)}")
                    if extra_cfs:
                        details.append(f"unexpected column families: {', '.join(extra_cfs)}")
                    inspect_error = f"Schema mismatch on '{table_name}' ({'; '.join(details)})."
                    correction_procedure = self._build_correction_procedure(table_name, missing_cfs, extra_cfs)
                    msg = inspect_error
                elif not existed_before:
                    status = "created"
                    created.append(table_name)
                    msg = f"{table_name} created successfully."
                else:
                    status = "already_exists"
                    existing.append(table_name)
                    msg = f"{table_name} already exists."

                table_results.append({
                    "table_name": table_name,
                    "status": status,
                    "created": status == "created",
                    "already_existed": status == "already_exists",
                    "exists": exists_now,
                    "schema_verified": schema_verified,
                    "expected_column_families": expected_cfs,
                    "actual_column_families": actual_cfs,
                    "missing_column_families": missing_cfs,
                    "extra_column_families": extra_cfs,
                    "correction_procedure": correction_procedure,
                    "error": inspect_error,
                    "message": msg,
                })

        verified = all(item["schema_verified"] for item in table_results)
        schema_mismatch = any(item["status"] == "schema_mismatch" for item in table_results)

        if verified:
            if len(created) == len(REQUIRED_TABLE_FAMILIES):
                summary_msg = "Both tables created successfully."
            elif len(existing) == len(REQUIRED_TABLE_FAMILIES):
                summary_msg = "Both tables already exist."
            else:
                summary_msg = " ".join(item["message"] for item in table_results)
        elif schema_mismatch:
            summary_msg = "Table schema mismatch detected. Existing data was preserved; review the safe correction procedure."
        else:
            summary_msg = "Table creation failed."

        self.last_operation_status = summary_msg
        return {
            "connected": True,
            "verified": verified,
            "schema_mismatch": schema_mismatch,
            "created": created,
            "existing": existing,
            "verified_tables": verified_tables,
            "tables": table_results,
            "message": summary_msg,
            "status": summary_msg,
        }

    @staticmethod
    def _encode_observation(obs: dict[str, Any]) -> tuple[bytes, dict[bytes, bytes], bytes, dict[bytes, bytes]]:
        obs_id = str(obs["observation_id"])
        animal_id = str(obs["animal_id"])
        obs_date = str(obs["observation_date"])
        region = str(obs["region"])

        primary_key = HBaseService.make_primary_row_key(animal_id, obs_date, obs_id).encode("utf-8")
        region_key = HBaseService.make_region_index_key(region, obs_date, obs_id).encode("utf-8")

        primary_cells = {
            b"animal:animal_id": animal_id.encode("utf-8"),
            b"animal:species": str(obs["species"]).encode("utf-8"),
            b"animal:scientific_name": str(obs["scientific_name"]).encode("utf-8"),
            b"animal:conservation_status": str(obs["conservation_status"]).encode("utf-8"),
            b"location:region": region.encode("utf-8"),
            b"location:location": str(obs["location"]).encode("utf-8"),
            b"location:latitude": str(obs["latitude"]).encode("utf-8"),
            b"location:longitude": str(obs["longitude"]).encode("utf-8"),
            b"observation:observation_id": obs_id.encode("utf-8"),
            b"observation:observation_date": obs_date.encode("utf-8"),
            b"observation:population_count": str(obs["population_count"]).encode("utf-8"),
            b"observation:activity_type": str(obs["activity_type"]).encode("utf-8"),
        }

        index_cells = {
            b"meta:observation_id": obs_id.encode("utf-8"),
            b"meta:primary_row_key": primary_key,
            b"meta:animal_id": animal_id.encode("utf-8"),
            b"meta:species": str(obs["species"]).encode("utf-8"),
            b"meta:observation_date": obs_date.encode("utf-8"),
            b"meta:population_count": str(obs["population_count"]).encode("utf-8"),
            b"meta:conservation_status": str(obs["conservation_status"]).encode("utf-8"),
        }
        return primary_key, primary_cells, region_key, index_cells

    @staticmethod
    def _decode_row(row_key: bytes, data: dict[bytes, bytes]) -> dict[str, Any]:
        def val(key: bytes, default: str = "") -> str:
            raw = data.get(key)
            return raw.decode("utf-8") if raw is not None else default

        decoded_key = row_key.decode("utf-8")
        return {
            "observation_id": val(b"observation:observation_id") or decoded_key.split("#")[-1],
            "animal_id": val(b"animal:animal_id"),
            "species": val(b"animal:species"),
            "scientific_name": val(b"animal:scientific_name"),
            "conservation_status": val(b"animal:conservation_status"),
            "region": val(b"location:region"),
            "location": val(b"location:location"),
            "latitude": float(val(b"location:latitude", "0")),
            "longitude": float(val(b"location:longitude", "0")),
            "observation_date": val(b"observation:observation_date"),
            "population_count": int(float(val(b"observation:population_count", "1"))),
            "activity_type": val(b"observation:activity_type"),
            "hbase_row_key": decoded_key,
        }

    def insert_observation(self, obs: dict[str, Any]) -> dict[str, Any]:
        primary_key, primary_cells, region_key, index_cells = self._encode_observation(obs)
        with self._connection() as conn:
            primary_table = conn.table(PRIMARY_TABLE)
            index_table = conn.table(REGION_INDEX_TABLE)
            primary_table.put(primary_key, primary_cells)
            index_table.put(region_key, index_cells)
        result = dict(obs)
        result["hbase_row_key"] = primary_key.decode("utf-8")
        self.last_operation_status = f"Inserted row {result['hbase_row_key']}"
        return result

    def seed_records(self, records: list[dict[str, Any]]) -> int:
        init_res = self.create_tables()
        if not init_res.get("verified"):
            raise HBaseOperationError(init_res.get("message", "HBase tables failed schema verification."))
        with self._connection() as conn:
            primary_table = conn.table(PRIMARY_TABLE)
            index_table = conn.table(REGION_INDEX_TABLE)
            with primary_table.batch(batch_size=100) as p_batch, index_table.batch(batch_size=100) as i_batch:
                for obs in records:
                    primary_key, primary_cells, region_key, index_cells = self._encode_observation(obs)
                    p_batch.put(primary_key, primary_cells)
                    i_batch.put(region_key, index_cells)
        self.last_operation_status = f"Batch-inserted {len(records)} records into HBase"
        return len(records)

    def scan_observations(
        self,
        limit: Optional[int] = None,
        region: Optional[str] = None,
        species: Optional[str] = None,
    ) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        with self._connection() as conn:
            primary_table = conn.table(PRIMARY_TABLE)
            if region:
                # Use secondary region index table for prefix lookup
                index_table = conn.table(REGION_INDEX_TABLE)
                prefix = f"{region}#".encode("utf-8")
                primary_keys = [
                    data[b"meta:primary_row_key"]
                    for _, data in index_table.scan(row_prefix=prefix, limit=limit)
                    if b"meta:primary_row_key" in data
                ]
                if not primary_keys:
                    self.last_operation_status = f"Region index scan for '{region}' returned 0 rows"
                    return []
                rows = primary_table.rows(primary_keys)
                for row_key, data in rows:
                    rec = self._decode_row(row_key, data)
                    if species and rec["species"].lower() != species.lower():
                        continue
                    results.append(rec)
            else:
                scan_kwargs: dict[str, Any] = {}
                if limit is not None:
                    scan_kwargs["limit"] = limit
                if species:
                    escaped = species.replace("'", "\\'")
                    scan_kwargs["filter"] = f"SingleColumnValueFilter('animal', 'species', =, 'binary:{escaped}')"
                for row_key, data in primary_table.scan(**scan_kwargs):
                    results.append(self._decode_row(row_key, data))

        self.last_operation_status = f"Scanned {len(results)} observations from HBase"
        return results

    def get_observation_by_id(self, observation_id: str) -> Optional[dict[str, Any]]:
        with self._connection() as conn:
            primary_table = conn.table(PRIMARY_TABLE)
            escaped = observation_id.replace("'", "\\'")
            flt = f"SingleColumnValueFilter('observation', 'observation_id', =, 'binary:{escaped}')"
            for row_key, data in primary_table.scan(filter=flt, limit=1):
                self.last_operation_status = f"Retrieved observation {observation_id}"
                return self._decode_row(row_key, data)
        return None

    def update_observation(self, observation_id: str, updates: dict[str, Any]) -> Optional[dict[str, Any]]:
        existing = self.get_observation_by_id(observation_id)
        if existing is None:
            return None

        old_primary_key = existing.get("hbase_row_key", "")
        old_region_key = self.make_region_index_key(
            existing["region"], existing["observation_date"], existing["observation_id"]
        )

        merged = {**existing, **{k: v for k, v in updates.items() if v is not None}}
        new_primary_key, primary_cells, new_region_key, index_cells = self._encode_observation(merged)

        with self._connection() as conn:
            primary_table = conn.table(PRIMARY_TABLE)
            index_table = conn.table(REGION_INDEX_TABLE)
            if old_primary_key and old_primary_key.encode("utf-8") != new_primary_key:
                primary_table.delete(old_primary_key.encode("utf-8"))
            if old_region_key.encode("utf-8") != new_region_key:
                index_table.delete(old_region_key.encode("utf-8"))
            primary_table.put(new_primary_key, primary_cells)
            index_table.put(new_region_key, index_cells)

        merged["hbase_row_key"] = new_primary_key.decode("utf-8")
        self.last_operation_status = f"Updated row {merged['hbase_row_key']}"
        return merged

    def delete_observation(self, observation_id: str) -> bool:
        existing = self.get_observation_by_id(observation_id)
        if existing is None:
            return False
        primary_key = existing.get("hbase_row_key") or self.make_primary_row_key(
            existing["animal_id"], existing["observation_date"], existing["observation_id"]
        )
        region_key = self.make_region_index_key(
            existing["region"], existing["observation_date"], existing["observation_id"]
        )
        with self._connection() as conn:
            conn.table(PRIMARY_TABLE).delete(primary_key.encode("utf-8"))
            conn.table(REGION_INDEX_TABLE).delete(region_key.encode("utf-8"))
        self.last_operation_status = f"Deleted observation {observation_id}"
        return True

    def get_tables_metadata(self, sample_limit: int = 12) -> dict[str, Any]:
        """Inspect live HBase tables, column families, record counts, and sample row keys."""
        with self._connection() as conn:
            table_names = self._decode_table_names(conn.tables())
            tables_info = []
            for name in table_names:
                table = conn.table(name)
                families = self._get_table_families(conn, name)
                count = 0
                sample_rows = []
                for row_key, data in table.scan():
                    count += 1
                    if len(sample_rows) < sample_limit:
                        decoded_cells = {
                            k.decode("utf-8"): v.decode("utf-8", errors="replace")
                            for k, v in data.items()
                        }
                        sample_rows.append({
                            "row_key": row_key.decode("utf-8"),
                            "columns": decoded_cells,
                        })
                tables_info.append({
                    "name": name,
                    "column_families": families,
                    "record_count": count,
                    "sample_rows": sample_rows,
                })
        self.last_operation_status = f"Inspected {len(tables_info)} HBase table(s)"
        return {
            "tables": tables_info,
            "schema_design": TABLE_SCHEMA_SPEC,
            "operation_status": self.last_operation_status,
        }

    def get_row_details(self, table_name: str, row_key: str) -> Optional[dict[str, Any]]:
        with self._connection() as conn:
            table = conn.table(table_name)
            row = table.row(row_key.encode("utf-8"))
            if not row:
                return None
            grouped: dict[str, dict[str, str]] = {}
            for col_bytes, val_bytes in row.items():
                col_str = col_bytes.decode("utf-8")
                cf, qual = col_str.split(":", 1) if ":" in col_str else ("default", col_str)
                grouped.setdefault(cf, {})[qual] = val_bytes.decode("utf-8", errors="replace")
            return {
                "table_name": table_name,
                "row_key": row_key,
                "column_families": grouped,
            }


hbase_service = HBaseService()
