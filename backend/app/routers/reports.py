"""Reports generation and CSV export endpoints."""

from __future__ import annotations

import csv
import io
from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.services import analytics_service
from app.services.hbase_service import HBaseConnectionError
from app.services.repository import repository

router = APIRouter(prefix="/api", tags=["Reports"])


@router.get("/reports")
def get_report(
    report_type: str = Query(
        default="summary",
        pattern="^(summary|species|region|migration|conservation|patterns)$",
    ),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    format: str = Query(default="json", pattern="^(json|csv)$"),
):
    try:
        records = repository.list_all()
    except HBaseConnectionError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    report = analytics_service.generate_report(
        records=records,
        report_type=report_type,
        start_date=start_date,
        end_date=end_date,
    )
    report["mode"] = repository.mode

    if format == "csv":
        rows = report.get("table_rows", [])
        output = io.StringIO()
        if rows:
            fieldnames = list(rows[0].keys())
            writer = csv.DictWriter(output, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)
        else:
            output.write("message\nNo records matched the selected report filters.\n")
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=wildlife_{report_type}_report.csv"
            },
        )

    return report
