"""CRUD, search, filter, pagination, and CSV upload endpoints for wildlife observations."""

from __future__ import annotations

import csv
import io
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse

from app.config import settings
from app.models.wildlife import WildlifeObservationCreate, WildlifeObservationUpdate
from app.services.hbase_service import HBaseConnectionError, HBaseOperationError
from app.services.notification_service import notification_service
from app.services.repository import repository
from app.services.upload_service import parse_and_validate_csv

router = APIRouter(prefix="/api", tags=["Wildlife Data"])


def _handle_repo_call(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except HBaseConnectionError as exc:
        notification_service.record_hbase_operation_error("database access", str(exc))
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except HBaseOperationError as exc:
        notification_service.record_hbase_operation_error("database operation", str(exc))
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/wildlife")
def list_wildlife(
    search: Optional[str] = Query(default=None),
    species: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    sort_by: str = Query(default="observation_date"),
    sort_order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=500),
):
    items = _handle_repo_call(repository.list_all, region=region, species=species)

    if status:
        items = [r for r in items if r["conservation_status"].lower() == status.lower()]
    if start_date:
        items = [r for r in items if r["observation_date"] >= start_date]
    if end_date:
        items = [r for r in items if r["observation_date"] <= end_date]
    if search:
        q = search.strip().lower()
        items = [
            r for r in items
            if q in r["observation_id"].lower()
            or q in r["animal_id"].lower()
            or q in r["species"].lower()
            or q in r["scientific_name"].lower()
            or q in r["region"].lower()
            or q in r["location"].lower()
            or q in r["activity_type"].lower()
            or q in r["conservation_status"].lower()
        ]

    # Collect filter facets from full dataset for UI dropdowns
    all_items = _handle_repo_call(repository.list_all)
    facets = {
        "species": sorted({r["species"] for r in all_items}),
        "regions": sorted({r["region"] for r in all_items}),
        "statuses": sorted({r["conservation_status"] for r in all_items}),
        "activities": sorted({r["activity_type"] for r in all_items}),
    }

    valid_sort_fields = {
        "observation_id",
        "animal_id",
        "species",
        "scientific_name",
        "region",
        "location",
        "observation_date",
        "population_count",
        "conservation_status",
        "activity_type",
    }
    key_field = sort_by if sort_by in valid_sort_fields else "observation_date"
    reverse = sort_order.lower() != "asc"
    items.sort(key=lambda r: r.get(key_field, ""), reverse=reverse)

    total = len(items)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated = items[start_idx:end_idx]

    return {
        "mode": repository.mode,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "items": paginated,
        "facets": facets,
    }


@router.get("/wildlife/export")
def export_wildlife_csv(
    search: Optional[str] = Query(default=None),
    species: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
):
    data = list_wildlife(
        search=search,
        species=species,
        region=region,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=1,
        page_size=500,
    )
    items = data["items"]
    output = io.StringIO()
    fieldnames = [
        "observation_id",
        "animal_id",
        "species",
        "scientific_name",
        "region",
        "location",
        "latitude",
        "longitude",
        "observation_date",
        "population_count",
        "conservation_status",
        "activity_type",
    ]
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(items)
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=wildlife_observations_export.csv"},
    )


@router.post("/wildlife", status_code=201)
def create_wildlife(payload: WildlifeObservationCreate):
    try:
        created = _handle_repo_call(repository.create, payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    notification_service.record_wildlife_created_event(created)
    notification_service.sync_analytics_and_conservation(_handle_repo_call(repository.list_all))
    return {"mode": repository.mode, "item": created}


@router.get("/wildlife/{observation_id}")
def get_wildlife(observation_id: str):
    item = _handle_repo_call(repository.get_by_id, observation_id)
    if item is None:
        raise HTTPException(status_code=404, detail=f"Observation '{observation_id}' not found")
    return {"mode": repository.mode, "item": item}


@router.put("/wildlife/{observation_id}")
def update_wildlife(observation_id: str, payload: WildlifeObservationUpdate):
    updated = _handle_repo_call(repository.update, observation_id, payload.model_dump(exclude_unset=True))
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Observation '{observation_id}' not found")
    notification_service.sync_analytics_and_conservation(_handle_repo_call(repository.list_all))
    return {"mode": repository.mode, "item": updated}


@router.delete("/wildlife/{observation_id}")
def delete_wildlife(observation_id: str):
    deleted = _handle_repo_call(repository.delete, observation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Observation '{observation_id}' not found")
    return {"mode": repository.mode, "deleted": True, "observation_id": observation_id}


@router.post("/upload")
async def upload_csv(
    file: UploadFile = File(...),
    dry_run: bool = Form(default=False),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported.")

    raw_bytes = await file.read()
    try:
        csv_text = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        csv_text = raw_bytes.decode("latin-1")

    existing = _handle_repo_call(repository.list_all)
    validation = parse_and_validate_csv(csv_text, existing)

    imported_count = 0
    if not dry_run and validation["valid_records"]:
        imported_count = _handle_repo_call(repository.bulk_insert, validation["valid_records"])

    notification_service.record_csv_upload_event(
        filename=file.filename,
        dry_run=dry_run,
        total_rows=validation["total_rows"],
        valid_count=validation["valid_count"],
        imported_count=imported_count,
        rejected_count=validation["rejected_count"],
        duplicate_count=validation["duplicate_count"],
    )
    if not dry_run and imported_count > 0:
        notification_service.sync_analytics_and_conservation(_handle_repo_call(repository.list_all))

    return {
        "mode": repository.mode,
        "filename": file.filename,
        "dry_run": dry_run,
        "total_rows": validation["total_rows"],
        "valid_count": validation["valid_count"],
        "imported_count": imported_count,
        "rejected_count": validation["rejected_count"],
        "duplicate_count": validation["duplicate_count"],
        "missing_value_rows": validation["missing_value_rows"],
        "rejected_records": validation["rejected_records"],
        "preview_rows": validation["preview_rows"],
        "columns": validation["columns"],
    }


@router.get("/sample-csv")
def download_sample_csv():
    if not settings.SAMPLE_CSV_PATH.exists():
        raise HTTPException(status_code=404, detail="Sample CSV file not found.")
    content = settings.SAMPLE_CSV_PATH.read_text(encoding="utf-8")
    return StreamingResponse(
        iter([content]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=wildlife_observations_sample.csv"},
    )


@router.post("/data/reset-demo")
def reset_demo_dataset():
    count = repository.reset_demo_data()
    notification_service.record_dataset_reset_event(count)
    notification_service.sync_analytics_and_conservation(repository.list_all() if repository.mode == "demo" else [])
    return {"mode": repository.mode, "reset": True, "record_count": count}
