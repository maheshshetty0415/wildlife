"""Persistent notification center API endpoints."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.models.wildlife import NotificationPreferencesUpdate
from app.services.hbase_service import HBaseConnectionError
from app.services.notification_service import NOTIFICATION_CATEGORIES, notification_service
from app.services.repository import repository

router = APIRouter(prefix="/api", tags=["Notifications"])


def _sync_initial_context_safely() -> None:
    """Populate initial HBase status & baseline dataset alerts once without creating duplicates."""
    status = repository.get_status()
    if status.get("active_mode") == "demo" or status.get("hbase_verified"):
        try:
            records = repository.list_all()
            notification_service.sync_analytics_and_conservation(records)
        except HBaseConnectionError:
            pass


@router.get("/notifications")
def list_notifications(
    limit: int = Query(default=50, ge=1, le=200),
    category: Optional[str] = Query(default=None),
    unread_only: bool = Query(default=False),
    sync: bool = Query(default=False),
):
    if category is not None and category not in NOTIFICATION_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid category '{category}'. Allowed: {', '.join(NOTIFICATION_CATEGORIES)}",
        )

    # On first access or explicit sync, run deduplicated check against active dataset & HBase status
    data = notification_service.list_notifications(limit=limit, category=category, unread_only=unread_only)
    if sync or (data["total_count"] == 0 and notification_service._last_hbase_connected is None):
        _sync_initial_context_safely()
        data = notification_service.list_notifications(limit=limit, category=category, unread_only=unread_only)

    return {
        "mode": repository.mode,
        "count": len(data["items"]),
        **data,
    }


@router.get("/notifications/unread-count")
def get_unread_count():
    if notification_service._last_hbase_connected is None:
        _sync_initial_context_safely()
    return {
        "mode": repository.mode,
        "unread_count": notification_service.get_unread_count(),
    }


@router.post("/notifications/read-all")
def mark_all_notifications_read():
    marked = notification_service.mark_all_read()
    return {
        "marked_count": marked,
        "unread_count": notification_service.get_unread_count(),
    }


@router.post("/notifications/{notification_id}/read")
def mark_notification_read(notification_id: str):
    item = notification_service.mark_read(notification_id)
    if item is None:
        raise HTTPException(status_code=404, detail=f"Notification '{notification_id}' not found")
    return {
        "updated": True,
        "item": item,
        "unread_count": notification_service.get_unread_count(),
    }


@router.delete("/notifications/{notification_id}")
def delete_notification(notification_id: str):
    deleted = notification_service.delete_notification(notification_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Notification '{notification_id}' not found")
    return {
        "deleted": True,
        "id": notification_id,
        "unread_count": notification_service.get_unread_count(),
    }


@router.delete("/notifications")
def clear_all_notifications():
    cleared = notification_service.clear_all_notifications()
    return {
        "cleared_count": cleared,
        "unread_count": notification_service.get_unread_count(),
    }


@router.get("/notifications/preferences")
def get_notification_preferences():
    return {"preferences": notification_service.get_preferences()}


@router.put("/notifications/preferences")
def update_notification_preferences(payload: NotificationPreferencesUpdate):
    updates = payload.model_dump(exclude_none=True)
    prefs = notification_service.update_preferences(updates)
    return {"preferences": prefs}
