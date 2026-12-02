"""FastAPI application entrypoint for Wildlife Conservation Data Analytics."""

from contextlib import asynccontextmanager
import logging
from pathlib import Path
import time

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.routers import analytics, hbase, notifications, reports, wildlife
from app.services.hbase_service import HBaseConnectionError, HBaseOperationError, hbase_service
from app.services.notification_service import notification_service
from app.services.repository import repository

logger = logging.getLogger("wildlife.startup")


def _auto_initialize_hbase_on_startup() -> None:
    """Optionally initialize HBase schema and seed empty table in container deployments."""
    if not settings.AUTO_INIT_HBASE or settings.DATA_MODE != "hbase":
        return

    for attempt in range(1, 6):
        status = hbase_service.test_connection()
        if status.get("connected"):
            notification_service.record_hbase_connection_state(
                connected=True,
                host=str(status["host"]),
                port=int(status["port"]),
                latency_ms=status.get("latency_ms"),
            )
            try:
                init_res = hbase_service.create_tables()
                notification_service.record_hbase_tables_event(init_res)
                if settings.AUTO_SEED_IF_EMPTY and init_res.get("verified"):
                    existing = hbase_service.scan_observations(limit=1)
                    if not existing:
                        sample_records = repository.load_sample_csv()
                        seeded = hbase_service.seed_records(sample_records)
                        notification_service.record_hbase_seed_event(seeded)
                        notification_service.sync_analytics_and_conservation(sample_records)
                return
            except (HBaseConnectionError, HBaseOperationError) as exc:
                logger.warning("Startup HBase init attempt %s failed: %s", attempt, exc)
        time.sleep(2)


@asynccontextmanager
async def lifespan(_: FastAPI):
    _auto_initialize_hbase_on_startup()
    yield


app = FastAPI(
    title="Wildlife Conservation Data Analytics API",
    description=(
        "REST API for Wildlife Conservation Data Analytics: An Apache HBase Approach to Pattern Discovery. "
        "Supports Demo Mode (synthetic dataset) and Apache HBase Thrift Mode."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials="*" not in settings.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(wildlife.router)
app.include_router(analytics.router)
app.include_router(hbase.router)
app.include_router(notifications.router)
app.include_router(reports.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "Wildlife Conservation Data Analytics API",
        "active_mode": repository.mode,
    }


def _mount_frontend_spa(application: FastAPI) -> None:
    dist_dir: Path = settings.FRONTEND_DIST_DIR
    index_file = dist_dir / "index.html"
    if not settings.SERVE_FRONTEND or not index_file.exists():
        return

    assets_dir = dist_dir / "assets"
    if assets_dir.exists():
        application.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    dist_resolved = dist_dir.resolve()

    @application.get("/", include_in_schema=False)
    def serve_spa_root():
        return FileResponse(str(index_file))

    @application.get("/{full_path:path}", include_in_schema=False)
    def serve_spa_routes(full_path: str):
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="API endpoint not found")
        candidate = (dist_resolved / full_path).resolve()
        if candidate.is_relative_to(dist_resolved) and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(index_file))


_mount_frontend_spa(app)
