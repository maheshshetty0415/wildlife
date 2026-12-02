# Wildlife Conservation Data Analytics: An Apache HBase Approach to Pattern Discovery

A full-stack Big Data analytics platform built with **Apache HBase (HappyBase Thrift)**, **Python FastAPI**, **Pandas & NumPy**, **React.js + Vite**, **Tailwind CSS**, **Recharts**, and **Leaflet (OpenStreetMap)**.

> **Academic Demonstration Notice:** The included sample dataset, regional coordinates, and movement records are synthetic demonstration data created for academic Big Data analysis. They do not represent live animal GPS tracking or verified wild coordinates. Statistical anomalies are surfaced strictly for ecological review and field investigation.

---

## Architecture Overview

```text
Wildlife Data Sources
        |
        v
Data Collection and CSV Upload (Schema & Duplicate Validation)
        |
        v
Data Preprocessing using Python (Pandas & NumPy)
        |
        v
Apache HBase (wildlife_observations + wildlife_region_index)
        |
        v
Distributed Storage through HDFS (HFiles & WAL)
        |
        v
Data Retrieval and Processing (HappyBase Thrift Scans & Prefix Lookups)
        |
        v
Pattern Discovery and Analytics (Temporal, Spatial, Species, Z-Score Anomalies)
        |
        v
FastAPI Backend (REST JSON & CSV APIs)
        |
        v
React Analytics Dashboard (White & Yellow UI + Leaflet + Recharts)
        |
        v
Wildlife Conservation Insights & Printable Reports
```

---

## Project Structure

```text
.
├── .env.example
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── hbase_setup.py
│   ├── data/
│   │   ├── generate_dataset.py
│   │   └── wildlife_observations_sample.csv   # 192 synthetic observations
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── models/wildlife.py
│   │   ├── routers/
│   │   │   ├── wildlife.py
│   │   │   ├── analytics.py
│   │   │   ├── hbase.py
│   │   │   └── reports.py
│   │   └── services/
│   │       ├── hbase_service.py               # HappyBase Thrift CRUD, scans & indexing
│   │       ├── repository.py                  # Demo Mode vs HBase Mode abstraction
│   │       ├── analytics_service.py           # Pandas & NumPy analytics & anomaly engine
│   │       └── upload_service.py              # CSV validation & duplicate detection
│   └── tests/
│       └── test_api.py
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── api/client.js
        ├── components/
        │   ├── Common.jsx
        │   └── Layout.jsx
        └── pages/
            ├── DashboardPage.jsx
            ├── WildlifeDataPage.jsx
            ├── SpeciesAnalysisPage.jsx
            ├── MigrationPatternsPage.jsx
            ├── GeographicAnalysisPage.jsx
            ├── PatternDiscoveryPage.jsx
            ├── DataManagementPage.jsx
            ├── HBaseExplorerPage.jsx
            ├── ReportsPage.jsx
            └── AboutProjectPage.jsx
```

---

## Setup & Execution Instructions

### 1. Environment Configuration

Copy `.env.example` to `.env` in the project root if you want custom settings:

```bash
cp .env.example .env
```

Default environment variables:
- `DATA_MODE=demo` (`demo` or `hbase`)
- `HBASE_HOST=localhost`
- `HBASE_THRIFT_PORT=9090`

---

### 2. Backend Setup (FastAPI + Python 3.11+)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate      # On Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --app-dir . --host 0.0.0.0 --port 8000
```

Interactive OpenAPI documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

Run backend tests:

```powershell
.\backend\.venv\Scripts\pytest.exe backend/tests -v
```

---

### 3. Frontend Setup (React + Vite + Tailwind CSS)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

---

## Apache HBase Integration & Table Setup

### HBase Table Schema Design

1. **Primary Table: `wildlife_observations`**
   - **Row Key:** `{animal_id}#{observation_date}#{observation_id}` (e.g., `ANI-ELE-01#2025-10-05#OBS-0102`)
   - **Column Families:**
     - `animal`: `animal_id`, `species`, `scientific_name`, `conservation_status`
     - `location`: `region`, `location`, `latitude`, `longitude`
     - `observation`: `observation_id`, `observation_date`, `population_count`, `activity_type`

2. **Secondary Index Table: `wildlife_region_index`**
   - **Row Key:** `{region}#{observation_date}#{observation_id}` (enables fast region prefix scans)
   - **Column Family:** `meta`: `observation_id`, `primary_row_key`, `animal_id`, `species`, `observation_date`, `population_count`, `conservation_status`

### Option A: Create Tables via HBase Shell

Start Hadoop/HDFS, ZooKeeper, HBase Master/RegionServer, and the HBase Thrift server:

```bash
# Start HDFS & HBase (standard Hadoop/HBase cluster)
start-dfs.sh
start-hbase.sh
hbase thrift start -p 9090
```

Then run in `hbase shell`:

```ruby
create 'wildlife_observations', {NAME => 'animal', VERSIONS => 3}, {NAME => 'location', VERSIONS => 3}, {NAME => 'observation', VERSIONS => 3}
create 'wildlife_region_index', {NAME => 'meta', VERSIONS => 1}
list
```

### Option B: Create Tables & Seed Data Automatically via Python

With the HBase Thrift server running on `localhost:9090`:

```powershell
.\backend\.venv\Scripts\python.exe backend/hbase_setup.py
```

Or click **Connect HBase Mode**, **Create Tables**, and **Seed Sample Data** inside the **HBase Explorer** page of the dashboard.

---

## Switching Between Demo Mode and HBase Mode

- **Demo Mode (`DATA_MODE=demo`)**: Uses the 192-record synthetic dataset (`backend/data/wildlife_observations_sample.csv`) persisted to `backend/data/demo_active_store.json`. All CRUD, CSV upload, analytics, and report features work immediately without an HBase cluster.
- **HBase Mode (`DATA_MODE=hbase`)**: Connects via `happybase` to the configured `HBASE_HOST:HBASE_THRIFT_PORT`. The backend always performs a live Thrift handshake (`conn.tables()`) before reporting a verified connection—if HBase is offline, the UI explicitly displays the connection error and never fakes HBase operations.

---

## Backend REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & active mode |
| `GET` | `/api/dashboard` | Dynamic KPIs, trends, distributions, recent activity & insights |
| `GET` | `/api/wildlife` | Search, filter (species, region, status, date), sort & paginate records |
| `POST` | `/api/wildlife` | Create a new wildlife observation record |
| `GET` | `/api/wildlife/{id}` | Retrieve a single observation record |
| `PUT` | `/api/wildlife/{id}` | Update an existing observation record |
| `DELETE` | `/api/wildlife/{id}` | Delete an observation record |
| `GET` | `/api/wildlife/export` | Export filtered observations as CSV |
| `GET` | `/api/species` | Species-wise counts, status breakdown & historical species trend |
| `GET` | `/api/analytics/trends` | Monthly/yearly observation trends & seasonal breakdown |
| `GET` | `/api/analytics/migration` | Region-to-region movement corridors & seasonal activity |
| `GET` | `/api/analytics/regions` | Region summaries & sample Leaflet coordinates |
| `GET` | `/api/analytics/patterns` | Temporal, spatial, species patterns & Z-score anomaly detection |
| `POST` | `/api/upload` | Validate, preview (`dry_run=true`), or import CSV datasets |
| `GET` | `/api/reports` | Generate filtered reports (`json` or `csv` download) |
| `GET` | `/api/hbase/status` | Live HBase Thrift verification status & active mode |
| `GET` | `/api/hbase/tables` | Inspect live HBase tables, column families, counts & sample rows |
| `POST` | `/api/hbase/init` | Create `wildlife_observations` and `wildlife_region_index` tables |
| `POST` | `/api/hbase/seed` | Batch-load sample CSV records into HBase |
| `POST` | `/api/mode` | Switch between `demo` and `hbase` mode safely |
