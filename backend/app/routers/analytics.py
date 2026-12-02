"""Analytics, Dashboard, Species, Migration, Geographic, and Pattern Discovery endpoints."""

from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from app.services import analytics_service
from app.services.hbase_service import HBaseConnectionError
from app.services.notification_service import notification_service
from app.services.repository import repository

router = APIRouter(prefix="/api", tags=["Analytics & Pattern Discovery"])


def _get_records(region: Optional[str] = None, species: Optional[str] = None):
    try:
        return repository.list_all(region=region, species=species)
    except HBaseConnectionError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/dashboard")
def get_dashboard():
    records = _get_records()
    result = analytics_service.compute_dashboard(records)
    result["mode"] = repository.mode
    return result


@router.get("/species")
def get_species_analysis(species: Optional[str] = Query(default=None)):
    records = _get_records()
    result = analytics_service.compute_species_analysis(records, selected_species=species)
    result["mode"] = repository.mode
    return result


@router.get("/analytics/trends")
def get_trends(
    granularity: str = Query(default="monthly", pattern="^(monthly|yearly)$"),
    year: Optional[int] = Query(default=None),
):
    records = _get_records()
    result = analytics_service.compute_trends(records, granularity=granularity, year=year)
    result["mode"] = repository.mode
    return result


@router.get("/analytics/migration")
def get_migration():
    records = _get_records()
    result = analytics_service.compute_migration(records)
    result["mode"] = repository.mode
    return result


@router.get("/analytics/regions")
def get_regions(
    region: Optional[str] = Query(default=None),
    species: Optional[str] = Query(default=None),
):
    records = _get_records()
    result = analytics_service.compute_regions(records, region_filter=region, species_filter=species)
    result["mode"] = repository.mode
    return result


@router.get("/analytics/patterns")
def get_patterns():
    records = _get_records()
    result = analytics_service.compute_patterns(records)
    notification_service.sync_analytics_and_conservation(records)
    result["mode"] = repository.mode
    return result
