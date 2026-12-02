"""Backend tests for API endpoints, analytics engine, CSV upload, and HBase service."""

from __future__ import annotations

import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import settings
from app.main import app
from app.services.hbase_service import HBaseService
from app.services.notification_service import notification_service
from app.services.repository import repository


@pytest.fixture(autouse=True)
def isolate_demo_store(tmp_path: Path):
    original_store = settings.DEMO_STORE_PATH
    original_notif_db = settings.NOTIFICATION_DB_PATH
    settings.DEMO_STORE_PATH = tmp_path / "demo_store.json"
    settings.NOTIFICATION_DB_PATH = tmp_path / "notifications.db"
    notification_service.reset_runtime_state()
    repository.mode = "demo"
    repository.reset_demo_data()
    yield
    settings.DEMO_STORE_PATH = original_store
    settings.NOTIFICATION_DB_PATH = original_notif_db
    notification_service.reset_runtime_state()


client = TestClient(app)


def test_health_and_dashboard_dynamic_metrics():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["active_mode"] == "demo"

    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    data = dash.json()
    assert data["kpis"]["total_observations"] >= 150
    assert data["kpis"]["total_species"] >= 8
    assert data["kpis"]["endangered_species"] >= 2
    assert data["kpis"]["regions_monitored"] >= 5
    assert len(data["observation_trends"]) > 0
    assert len(data["species_distribution"]) > 0
    assert len(data["population_by_region"]) > 0
    assert len(data["endangered_overview"]) > 0
    assert len(data["recent_activity"]) == 8
    assert len(data["conservation_insights"]) >= 3


def test_wildlife_crud_and_filters():
    # Create
    payload = {
        "animal_id": "ANI-TIG-99",
        "species": "Bengal Tiger",
        "scientific_name": "Panthera tigris tigris",
        "region": "Corbett Foothills",
        "location": "Dhikala Sector Test",
        "latitude": 29.53,
        "longitude": 78.77,
        "observation_date": "2026-11-18",
        "population_count": 3,
        "conservation_status": "Endangered",
        "activity_type": "Territorial Patrol",
    }
    create_res = client.post("/api/wildlife", json=payload)
    assert create_res.status_code == 201
    created = create_res.json()["item"]
    obs_id = created["observation_id"]
    assert created["hbase_row_key"].startswith("ANI-TIG-99#2026-11-18#")

    # Get by ID
    get_res = client.get(f"/api/wildlife/{obs_id}")
    assert get_res.status_code == 200
    assert get_res.json()["item"]["location"] == "Dhikala Sector Test"

    # Update
    upd_res = client.put(f"/api/wildlife/{obs_id}", json={"population_count": 4, "activity_type": "Watering"})
    assert upd_res.status_code == 200
    assert upd_res.json()["item"]["population_count"] == 4
    assert upd_res.json()["item"]["activity_type"] == "Watering"

    # Filter & search
    list_res = client.get("/api/wildlife?species=Bengal+Tiger&region=Corbett+Foothills&page=1&page_size=50")
    assert list_res.status_code == 200
    assert any(item["observation_id"] == obs_id for item in list_res.json()["items"])

    # Delete
    del_res = client.delete(f"/api/wildlife/{obs_id}")
    assert del_res.status_code == 200
    assert client.get(f"/api/wildlife/{obs_id}").status_code == 404


def test_species_trends_migration_regions_and_patterns():
    sp = client.get("/api/species?species=Asian+Elephant")
    assert sp.status_code == 200
    assert sp.json()["selected_species"] == "Asian Elephant"
    assert len(sp.json()["selected_trends"]) > 0

    trends = client.get("/api/analytics/trends?granularity=yearly")
    assert trends.status_code == 200
    assert len(trends.json()["series"]) >= 2

    mig = client.get("/api/analytics/migration")
    assert mig.status_code == 200
    assert mig.json()["total_transitions"] > 0
    assert len(mig.json()["region_flows"]) > 0

    reg = client.get("/api/analytics/regions")
    assert reg.status_code == 200
    assert len(reg.json()["markers"]) >= 150

    pat = client.get("/api/analytics/patterns")
    assert pat.status_code == 200
    pdata = pat.json()
    assert len(pdata["anomalies"]) >= 1
    assert len(pdata["insights"]) >= 3
    assert len(pdata["recommendations"]) >= 3
    # Ensure anomaly text never claims poaching automatically
    for anom in pdata["anomalies"]:
        assert "poach" not in anom["description"].lower()


def test_csv_upload_validation_and_duplicate_detection():
    csv_content = (
        "animal_id,species,scientific_name,region,location,latitude,longitude,observation_date,population_count,conservation_status,activity_type\n"
        "ANI-ELE-77,Asian Elephant,Elephas maximus,Western Ghats,Kabini Test,11.95,76.35,2026-10-01,6,Endangered,Foraging\n"
        "ANI-ELE-77,Asian Elephant,Elephas maximus,Western Ghats,Kabini Test,11.95,76.35,2026-10-01,6,Endangered,Foraging\n"
        ",Bengal Tiger,Panthera tigris tigris,Sundarbans Delta,Test Creek,22.1,88.8,2026-10-02,2,Endangered,Resting\n"
        "ANI-TIG-78,Bengal Tiger,Panthera tigris tigris,Sundarbans Delta,Test Creek,999,88.8,bad-date,0,InvalidStatus,Resting\n"
    )
    res = client.post(
        "/api/upload",
        data={"dry_run": "false"},
        files={"file": ("test.csv", csv_content.encode("utf-8"), "text/csv")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_rows"] == 4
    assert body["valid_count"] == 1
    assert body["imported_count"] == 1
    assert body["duplicate_count"] == 1
    assert body["missing_value_rows"] == 1
    assert body["rejected_count"] == 3


def test_reports_json_and_csv():
    for rtype in ("summary", "species", "region", "migration", "conservation", "patterns"):
        res = client.get(f"/api/reports?report_type={rtype}")
        assert res.status_code == 200
        assert res.json()["meta"]["report_type"] == rtype

    csv_res = client.get("/api/reports?report_type=species&format=csv")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "species" in csv_res.text


def test_hbase_honest_failure_and_row_encoding():
    # Trying to connect to a closed port must report connected=False honestly
    svc = HBaseService(host="127.0.0.1", port=59999, timeout_ms=300)
    status = svc.test_connection()
    assert status["connected"] is False
    assert status["error"] is not None

    # Verify mode switch refuses switching to HBase when unreachable
    switch_res = client.post(
        "/api/mode",
        json={"mode": "hbase", "hbase_host": "127.0.0.1", "hbase_thrift_port": 59999},
    )
    assert switch_res.status_code == 200
    assert switch_res.json()["switched"] is False
    assert switch_res.json()["active_mode"] == "demo"

    # Verify encoding/decoding logic for HBase cells
    sample = {
        "observation_id": "OBS-9999",
        "animal_id": "ANI-ELE-01",
        "species": "Asian Elephant",
        "scientific_name": "Elephas maximus",
        "conservation_status": "Endangered",
        "region": "Western Ghats",
        "location": "Kabini Sector",
        "latitude": 11.94,
        "longitude": 76.34,
        "observation_date": "2026-05-01",
        "population_count": 9,
        "activity_type": "Migration",
    }
    pk, pcells, rk, icells = HBaseService._encode_observation(sample)
    assert pk == b"ANI-ELE-01#2026-05-01#OBS-9999"
    assert rk == b"Western Ghats#2026-05-01#OBS-9999"
    decoded = HBaseService._decode_row(pk, pcells)
    assert decoded["species"] == "Asian Elephant"
    assert decoded["population_count"] == 9
    assert b"meta:primary_row_key" in icells

    # Verify mocked HappyBase table creation & post-creation schema verification
    mock_primary_tbl = MagicMock()
    mock_primary_tbl.families.return_value = {b"animal": {}, b"location": {}, b"observation": {}}
    mock_index_tbl = MagicMock()
    mock_index_tbl.families.return_value = {b"meta": {}}

    def _mock_table(name: str):
        return mock_primary_tbl if name == "wildlife_observations" else mock_index_tbl

    # Case 1: Neither table exists -> both created & verified
    mock_conn = MagicMock()
    mock_conn.tables.side_effect = [[], [b"wildlife_observations", b"wildlife_region_index"]]
    mock_conn.table.side_effect = _mock_table
    svc._connection = MagicMock()
    svc._connection.return_value.__enter__.return_value = mock_conn
    created_info = svc.create_tables()
    assert created_info["verified"] is True
    assert "wildlife_observations" in created_info["created"]
    assert "wildlife_region_index" in created_info["created"]

    # Case 2: Both already exist -> idempotent, no recreations
    mock_conn.reset_mock()
    mock_conn.tables.side_effect = [
        [b"wildlife_observations", b"wildlife_region_index"],
        [b"wildlife_observations", b"wildlife_region_index"],
    ]
    existing_info = svc.create_tables()
    assert existing_info["verified"] is True
    assert existing_info["created"] == []
    assert existing_info["message"] == "Both tables already exist."
    mock_conn.create_table.assert_not_called()

    # Case 3: Only wildlife_observations exists -> creates only wildlife_region_index
    mock_conn.reset_mock()
    mock_conn.tables.side_effect = [
        [b"wildlife_observations"],
        [b"wildlife_observations", b"wildlife_region_index"],
    ]
    partial_info = svc.create_tables()
    assert partial_info["verified"] is True
    assert partial_info["created"] == ["wildlife_region_index"]
    assert partial_info["existing"] == ["wildlife_observations"]
    mock_conn.create_table.assert_called_once()

    # Case 4: Existing table has wrong column families -> safe mismatch report
    mock_bad_primary = MagicMock()
    mock_bad_primary.families.return_value = {b"animal": {}}
    mock_conn.reset_mock()
    mock_conn.tables.side_effect = [
        [b"wildlife_observations", b"wildlife_region_index"],
        [b"wildlife_observations", b"wildlife_region_index"],
    ]
    mock_conn.table.side_effect = lambda name: mock_bad_primary if name == "wildlife_observations" else mock_index_tbl
    mismatch_info = svc.create_tables()
    assert mismatch_info["verified"] is False
    assert mismatch_info["schema_mismatch"] is True
    assert mismatch_info["tables"][0]["correction_procedure"] is not None
    mock_conn.delete_table.assert_not_called()

    # Case 5: /api/hbase/init against unreachable port returns 503
    from app.services.hbase_service import hbase_service as global_hbase
    orig_host, orig_port = global_hbase.host, global_hbase.port
    try:
        init_err = client.post(
            "/api/hbase/init",
            json={"hbase_host": "127.0.0.1", "hbase_thrift_port": 59999},
        )
        assert init_err.status_code == 503
        assert init_err.json()["verified"] is False
        assert "unavailable" in init_err.json()["message"].lower()
    finally:
        global_hbase.update_connection_params(orig_host, orig_port)


def test_real_notification_persistence_dedup_and_events():
    # 1. Initial fetch creates deduplicated notifications from dataset + HBase probe
    res1 = client.get("/api/notifications")
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["total_count"] >= 5
    assert body1["unread_count"] == body1["total_count"]
    categories = {n["category"] for n in body1["items"]}
    assert "analytics" in categories
    assert "conservation" in categories

    # Repeated polling / pattern sync must NOT duplicate existing alerts
    res2 = client.get("/api/notifications")
    assert res2.json()["total_count"] == body1["total_count"]
    client.get("/api/analytics/patterns")
    res3 = client.get("/api/notifications")
    assert res3.json()["total_count"] == body1["total_count"]

    # 2. Mark single notification read and verify unread_count decreases & persists
    first_id = body1["items"][0]["id"]
    mark_res = client.post(f"/api/notifications/{first_id}/read")
    assert mark_res.status_code == 200
    assert mark_res.json()["item"]["is_read"] is True
    assert mark_res.json()["unread_count"] == body1["unread_count"] - 1

    unread_res = client.get("/api/notifications/unread-count")
    assert unread_res.json()["unread_count"] == body1["unread_count"] - 1

    # 3. Trigger real CSV import notification
    csv_content = (
        "animal_id,species,scientific_name,region,location,latitude,longitude,observation_date,population_count,conservation_status,activity_type\n"
        "ANI-ELE-88,Asian Elephant,Elephas maximus,Western Ghats,Kabini Alert Test,11.95,76.35,2026-10-05,9,Endangered,Foraging\n"
    )
    up_res = client.post(
        "/api/upload",
        data={"dry_run": "false"},
        files={"file": ("alerts_test.csv", csv_content.encode("utf-8"), "text/csv")},
    )
    assert up_res.status_code == 200
    assert up_res.json()["imported_count"] == 1
    after_csv = client.get("/api/notifications").json()
    assert any(
        n["category"] == "data_management" and "1 valid wildlife record" in n["description"]
        for n in after_csv["items"]
    )

    # 4. Trigger real Z-score anomaly notification via new observation
    anom_res = client.post(
        "/api/wildlife",
        json={
            "animal_id": "ANI-TIG-ANOM",
            "species": "Bengal Tiger",
            "scientific_name": "Panthera tigris tigris",
            "region": "Corbett Foothills",
            "location": "Dhikala Spike Test",
            "latitude": 29.53,
            "longitude": 78.77,
            "observation_date": "2026-11-22",
            "population_count": 45,
            "conservation_status": "Endangered",
            "activity_type": "Migration",
        },
    )
    assert anom_res.status_code == 201
    new_obs_id = anom_res.json()["item"]["observation_id"]
    after_anom = client.get("/api/notifications").json()
    assert any(
        n["category"] == "analytics" and n["related_page"] == "/patterns" and new_obs_id in str(n["event_reference"] or "")
        for n in after_anom["items"]
    )

    # 5. Preferences suppression respects non-critical toggles but NEVER disables error logs
    client.put("/api/notifications/preferences", json={"hbase": False})
    suppressed = notification_service.create_notification(
        category="hbase",
        title="Routine HBase notice",
        description="Should be suppressed",
        severity="info",
    )
    assert suppressed is None
    critical = notification_service.create_notification(
        category="hbase",
        title="HBase connection lost",
        description="Critical outage must always be logged",
        severity="error",
    )
    assert critical is not None

    # 6. Mark all read, delete single, clear all
    all_read = client.post("/api/notifications/read-all")
    assert all_read.status_code == 200
    assert all_read.json()["unread_count"] == 0

    del_one = client.delete(f"/api/notifications/{critical['id']}")
    assert del_one.status_code == 200

    cleared = client.delete("/api/notifications")
    assert cleared.status_code == 200
    final_list = client.get("/api/notifications").json()
    assert final_list["total_count"] == 0
    assert final_list["unread_count"] == 0


def test_production_spa_serving_and_api_404():
    from fastapi import FastAPI
    from app.main import _mount_frontend_spa
    from app.routers import notifications as notif_router

    dist_index = settings.FRONTEND_DIST_DIR / "index.html"
    if not dist_index.exists():
        pytest.skip("frontend/dist not built")

    orig_serve = settings.SERVE_FRONTEND
    try:
        settings.SERVE_FRONTEND = True
        spa_app = FastAPI()
        spa_app.include_router(notif_router.router)
        _mount_frontend_spa(spa_app)
        spa_client = TestClient(spa_app)

        root_res = spa_client.get("/")
        assert root_res.status_code == 200
        assert "<!doctype html>" in root_res.text.lower()

        route_res = spa_client.get("/wildlife")
        assert route_res.status_code == 200
        assert "<!doctype html>" in route_res.text.lower()

        asset_res = spa_client.get("/assets/wildlife/bengal-tiger.webp")
        assert asset_res.status_code == 200
        assert len(asset_res.content) > 1000

        api_miss = spa_client.get("/api/does-not-exist")
        assert api_miss.status_code == 404
        assert api_miss.json()["detail"] == "API endpoint not found"
    finally:
        settings.SERVE_FRONTEND = orig_serve
