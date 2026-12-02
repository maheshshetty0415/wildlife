"""Standalone script to initialize Apache HBase tables and seed the sample wildlife CSV."""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.hbase_service import HBaseConnectionError, hbase_service
from app.services.repository import repository


def main() -> int:
    print(f"Checking Apache HBase Thrift at {hbase_service.host}:{hbase_service.port}...")
    status = hbase_service.test_connection()
    if not status["connected"]:
        print(f"[ERROR] {status['error']}")
        return 1

    print(f"[OK] Connected ({status['latency_ms']} ms). Creating tables...")
    try:
        table_res = hbase_service.create_tables()
        print(f"[OK] {table_res['status']}")
        records = repository.load_sample_csv()
        count = hbase_service.seed_records(records)
        print(f"[OK] Seeded {count} wildlife observation records into HBase.")
    except HBaseConnectionError as exc:
        print(f"[ERROR] {exc}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
