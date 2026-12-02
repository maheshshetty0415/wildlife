"""Apache HBase status, schema inspection, table initialization, and mode switching endpoints."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Body, HTTPException, Query
from fastapi.responses import JSONResponse

from app.models.wildlife import HBaseInitRequest, ModeSwitchRequest
from app.services.hbase_service import (
    HBaseConnectionError,
    HBaseOperationError,
    TABLE_SCHEMA_SPEC,
    hbase_service,
)
from app.services.notification_service import notification_service
from app.services.repository import repository

router = APIRouter(prefix="/api", tags=["Apache HBase & System Mode"])


@router.get("/hbase/status")
def get_hbase_status():
    return repository.get_status()


@router.post("/mode")
def switch_data_mode(payload: ModeSwitchRequest):
    return repository.switch_mode(
        target_mode=payload.mode,
        hbase_host=payload.hbase_host,
        hbase_port=payload.hbase_thrift_port,
    )


@router.get("/hbase/tables")
def get_hbase_tables(sample_limit: int = Query(default=12, ge=1, le=100)):
    status = hbase_service.test_connection()
    notification_service.record_hbase_connection_state(
        connected=bool(status["connected"]),
        host=str(status["host"]),
        port=int(status["port"]),
        error=status.get("error"),
        latency_ms=status.get("latency_ms"),
    )
    if not status["connected"]:
        # Do NOT fake live HBase tables; return real connection failure + design schema separately
        return {
            "connected": False,
            "active_mode": repository.mode,
            "connection": status,
            "tables": [],
            "schema_design": TABLE_SCHEMA_SPEC,
            "operation_status": status["status_message"],
            "error": status["error"],
        }

    try:
        meta = hbase_service.get_tables_metadata(sample_limit=sample_limit)
        return {
            "connected": True,
            "active_mode": repository.mode,
            "connection": status,
            **meta,
            "error": None,
        }
    except HBaseConnectionError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HBaseOperationError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/hbase/init")
def initialize_hbase_tables(payload: Optional[HBaseInitRequest] = Body(default=None)):
    if payload and (payload.hbase_host or payload.hbase_thrift_port):
        hbase_service.update_connection_params(payload.hbase_host, payload.hbase_thrift_port)
    try:
        result = hbase_service.create_tables()
    except HBaseConnectionError as exc:
        notification_service.record_hbase_connection_state(
            connected=False,
            host=hbase_service.host,
            port=hbase_service.port,
            error=str(exc),
        )
        notification_service.record_hbase_tables_event(
            {"verified": False, "message": f"HBase server unavailable. {exc}"}
        )
        return JSONResponse(
            status_code=503,
            content={
                "connected": False,
                "verified": False,
                "schema_mismatch": False,
                "created": [],
                "existing": [],
                "verified_tables": [],
                "tables": [],
                "message": "HBase server unavailable.",
                "status": "HBase server unavailable.",
                "detail": f"HBase server unavailable. {exc}",
            },
        )
    except HBaseOperationError as exc:
        notification_service.record_hbase_operation_error("table initialization", str(exc))
        return JSONResponse(
            status_code=500,
            content={
                "connected": True,
                "verified": False,
                "schema_mismatch": False,
                "created": [],
                "existing": [],
                "verified_tables": [],
                "tables": [],
                "message": "Table creation failed.",
                "status": "Table creation failed.",
                "detail": str(exc),
            },
        )

    notification_service.record_hbase_connection_state(
        connected=True,
        host=hbase_service.host,
        port=hbase_service.port,
    )
    notification_service.record_hbase_tables_event(result)

    if not result.get("verified"):
        status_code = 409 if result.get("schema_mismatch") else 500
        return JSONResponse(
            status_code=status_code,
            content={"detail": result.get("message", "Table creation failed."), **result},
        )

    return result


@router.post("/hbase/seed")
def seed_hbase_with_sample():
    sample_records = repository.load_sample_csv()
    try:
        count = hbase_service.seed_records(sample_records)
        notification_service.record_hbase_connection_state(
            connected=True,
            host=hbase_service.host,
            port=hbase_service.port,
        )
        notification_service.record_hbase_seed_event(count)
        notification_service.sync_analytics_and_conservation(sample_records)
        return {
            "connected": True,
            "seeded_records": count,
            "operation_status": hbase_service.last_operation_status,
        }
    except HBaseConnectionError as exc:
        notification_service.record_hbase_connection_state(
            connected=False,
            host=hbase_service.host,
            port=hbase_service.port,
            error=str(exc),
        )
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HBaseOperationError as exc:
        notification_service.record_hbase_operation_error("batch seed", str(exc))
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/hbase/row")
def inspect_hbase_row(
    table_name: str = Query(default="wildlife_observations"),
    row_key: str = Query(...),
):
    try:
        row = hbase_service.get_row_details(table_name=table_name, row_key=row_key)
    except HBaseConnectionError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HBaseOperationError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    if row is None:
        raise HTTPException(status_code=404, detail=f"Row key '{row_key}' not found in '{table_name}'")
    return row
