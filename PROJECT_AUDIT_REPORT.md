# PROJECT AUDIT REPORT

**Project Title:** Wildlife Conservation Data Analytics: An Apache HBase Approach to Pattern Discovery  
**Audit Date:** 2026-12-02  
**Workspace Audited:** `c:\Users\MaheshNew\OneDrive\Documents\final bdt`  
**Audit Scope:** Full-stack code inspection, independent dataset & analytics verification, live Apache HBase 2.5.8 Thrift integration testing, automated `pytest` execution, and headless browser UI/UX verification across all 10 routes (`http://localhost:5173`).

---

## 1. Executive Summary

The application **genuinely implements** a working full-stack Big Data analytics system with real **Apache HBase 2.5.8** integration via **HappyBase (Thrift v1)**, a **FastAPI + Pandas + NumPy** analytics backend, and a **10-page React + Vite + Tailwind CSS + Recharts + Leaflet** dashboard.

During this audit:
- **Live Apache HBase 2.5.8** was verified running locally (`Master: 16000/16010`, `ZooKeeper: 2181`, `Thrift v1: 9090`), and all CRUD, batch seeding, primary row-key encoding, `SingleColumnValueFilter` species scans, and secondary `wildlife_region_index` prefix scans passed against the live cluster.
- **Demo Mode** and **HBase Mode** were verified independently; both dynamically compute identical metrics (`192` records, `1,874` individuals, `9` species, `3` endangered/critically endangered species, `6` regions) matching independent Pandas/NumPy verification of `backend/data/wildlife_observations_sample.csv`.
- **All 10 frontend pages** rendered cleanly in browser testing with `0` console errors and `0` failed network requests.
- **No HIGH-severity blockers** were identified, though **4 MEDIUM** and **5 LOW** engineering/scalability/UX issues are documented below with exact file paths and recommended fixes.

---

## 2. Technology Verification

| Layer | Technology / Library | Declared / Installed | Implementation Status & Evidence |
| :--- | :--- | :--- | :--- |
| **Big Data DB** | Apache HBase `2.5.8` | Installed at `C:\Users\MaheshNew\hbase-local\hbase-2.5.8` | **PASS (Standalone Mode)** — Live Master (`16010`), ZooKeeper (`2181`), Thrift v1 (`9090`) verified listening and storing 192 rows across 2 tables. Note: Standalone workstation mode uses local filesystem (`file:///C:/Users/MaheshNew/hbase-local/data`) rather than multi-node HDFS. |
| **HBase Client** | `happybase==1.2.0` + `thriftpy2==0.7.2` | `backend/requirements.txt` | **PASS** — Genuine Thrift v1 RPC calls implemented in `backend/app/services/hbase_service.py` (`HBaseService`). |
| **Backend API** | Python `3.11.9`, `fastapi==0.115.6`, `uvicorn==0.34.0`, `pydantic==2.10.4` | `backend/requirements.txt` | **PASS** — 22 REST routes across `main.py`, `wildlife.py`, `analytics.py`, `hbase.py`, `reports.py` serving on `0.0.0.0:8000`. |
| **Data Processing** | `pandas==2.2.3`, `numpy==2.2.1` | `backend/requirements.txt` | **PASS** — All KPIs, trends, species breakdowns, migration corridors, and Z-score anomalies computed dynamically in `analytics_service.py`. |
| **Frontend Core** | `react@^18.3.1`, `react-router-dom@^6.28.0`, `vite@^6.0.3`, `tailwindcss@^3.4.17` | `frontend/package.json` | **PASS** — 10-page SPA running at `http://localhost:5173`; `npm run build` succeeds. |
| **Visualizations** | `recharts@^2.15.0`, `lucide-react@^0.468.0` | `frontend/package.json` | **PASS** — Line, Area, Pie/Donut, Bar, and Stacked Bar charts verified rendering live backend data. |
| **Maps** | `leaflet@^1.9.4`, `react-leaflet@^4.2.1` | `frontend/package.json` | **PASS** — OpenStreetMap tile layer + `192` interactive species markers verified on `/geographic`. |
| **Testing** | `pytest==8.3.4`, `httpx==0.28.1` | `backend/requirements.txt` | **PASS** — `backend/tests/test_api.py` runs 6 integration test suites (6/6 passed). |

---

## 3. HBase Functionality Report

All HBase checks were executed directly against the live Apache HBase `2.5.8` Thrift server at `localhost:9090` using isolated audit records (`OBS-AUDIT-9999` and `OBS-AUDIT-9998`), which were deleted immediately after verification (leaving the tables at their original `192` rows).

| HBase Feature | Status | Evidence |
| :--- | :--- | :--- |
| **Create Tables** | **PASS** | `HBaseService.create_tables()` verified creating/detecting `wildlife_observations` (CFs: `animal`, `location`, `observation`) and `wildlife_region_index` (CF: `meta`) via `conn.create_table()`. |
| **Insert Records** | **PASS** | `HBaseService.insert_observation()` wrote `OBS-AUDIT-9999` with row key `ANI-AUDIT-01#2026-11-25#OBS-AUDIT-9999`; HTTP `POST /api/wildlife` in HBase Mode returned `201` for `OBS-AUDIT-9998` (`ANI-AUDIT-02#2026-11-28#OBS-AUDIT-9998`) and incremented `/api/dashboard` from `192` to `193`. |
| **Batch Insert** | **PASS** | `HBaseService.seed_records()` uses `table.batch(batch_size=100)` on both tables; `backend/hbase_setup.py` and `POST /api/hbase/seed` batch-loaded `192` records into HBase. |
| **Retrieve Records** | **PASS** | `HBaseService.get_observation_by_id('OBS-AUDIT-9999')` retrieved `Bengal Tiger` (`count=2`) via `SingleColumnValueFilter`; `get_row_details()` returned all 3 column families (`animal`, `location`, `observation`). |
| **Table Scan** | **PASS** | `HBaseService.scan_observations(species='Bengal Tiger')` returned `38` matching rows including `OBS-AUDIT-9999` using `SingleColumnValueFilter('animal', 'species', =, 'binary:Bengal Tiger')`; `get_tables_metadata()` scanned `192` rows per table. |
| **Update Records** | **PASS** | `HBaseService.update_observation('OBS-AUDIT-9999', {'region': 'Corbett Foothills', 'observation_date': '2026-11-26', 'population_count': 4})` re-keyed primary row to `ANI-AUDIT-01#2026-11-26#OBS-AUDIT-9999` and updated `OBS-AUDIT-9998` via HTTP `PUT` (`200 OK`). |
| **Delete Records** | **PASS** | `HBaseService.delete_observation('OBS-AUDIT-9999')` and HTTP `DELETE /api/wildlife/OBS-AUDIT-9998` removed records from both `wildlife_observations` and `wildlife_region_index` (`after_get is None`, `index_gone=True`), restoring count to `192`. |
| **Region Index** | **PASS** | `HBaseService.scan_observations(region='Western Ghats')` scanned `wildlife_region_index` with `row_prefix=b'Western Ghats#'` (`35` baseline rows, `36` with `OBS-AUDIT-9999`). Update verification confirmed `old_removed=True` in `Western Ghats` and `new_present=True` in `Corbett Foothills`. |

---

## 4. Pattern Discovery Report

Independent Pandas/NumPy verification was run directly against `backend/data/wildlife_observations_sample.csv` and compared against live FastAPI responses in HBase Mode (`http://127.0.0.1:8000`).

| Analytics | Status | Evidence |
| :--- | :--- | :--- |
| **Temporal Analysis** | **PASS** | `compute_trends()` and `compute_patterns()` dynamically matched CSV calculations: yearly counts `2024: 67`, `2025: 70`, `2026: 55`; peak month `2025-11` (`13` obs); lowest month `2024-10` (`2` obs); seasonal groupings (`Winter`, `Summer`, `Monsoon`, `Post-Monsoon`). |
| **Spatial Analysis** | **PASS** | `compute_regions()`, `compute_migration()`, and `compute_patterns()` matched all 6 regions (`Eastern Plains: 57`, `Western Ghats: 35`, etc.) and 6-month vs prior 6-month shifts (`Eastern Plains -27.3%`, `Central Highlands -66.7%`, `Western Ghats -62.5%`, `Corbett Foothills -20.0%`, `Kaziranga Reserve +50.0%`, `Sundarbans Delta 0.0%`). |
| **Species Analysis** | **PASS** | `compute_species_analysis()` matched all 9 species: Most Observed = `Asian Elephant` (`39` obs, `386` individuals); Least Observed = `Gharial` (`8` obs, `Critically Endangered`); Endangered/Critically Endangered taxa = `3` (`Asian Elephant`, `Bengal Tiger`, `Gharial`). |
| **Anomaly Detection** | **PASS** | `compute_patterns()` implements genuine NumPy Z-score detection (`np.mean`, `np.std(..., ddof=1)`). Matched independent calculation of `6` anomalies: 5 species group-size outliers at `|z| >= 2.0` (`OBS-0152` `z=4.51`, `OBS-0151` `z=4.17`, `OBS-0188` `z=4.16`, `OBS-0187` `z=3.86`, `OBS-0125` `z=3.8`) and 1 monthly volume outlier at `|z| >= 1.8` (`2025-11`, `13` obs, `z=2.81`). All descriptions state *"requires further field investigation"* with zero poaching claims. |

---

## 5. Dataset Verification

Direct inspection of `backend/data/wildlife_observations_sample.csv` and `backend/data/generate_dataset.py`:

- **Number of records:** `192` (matches expected `192`)
- **Number of species:** `9` (`Asian Elephant`, `Bengal Tiger`, `Gaur`, `Gharial`, `Indian Leopard`, `Indian Peafowl`, `Indian Rhinoceros`, `Sloth Bear`, `Spotted Deer`)
- **Number of regions:** `6` (`Central Highlands`, `Corbett Foothills`, `Eastern Plains`, `Kaziranga Reserve`, `Sundarbans Delta`, `Western Ghats`)
- **Date range:** `2024-01-12` to `2026-11-19` (within expected January 2024 to November 2026)
- **Total individuals counted:** `1,874` (matches expected `1,874`)
- **Synthetic vs Real:** **100% synthetic demonstration dataset** generated by `backend/data/generate_dataset.py`.
- **Transparency & Upload Verification:**
  - `MigrationPatternsPage.jsx`, `GeographicAnalysisPage.jsx`, and `DataManagementPage.jsx` display explicit synthetic/demonstration disclaimers (including stating map coordinates are demonstration positions and not live GPS tracking).
  - `upload_service.py` (`parse_and_validate_csv`) validates required columns, detects missing cell values, validates numeric/ISO-date/conservation-status fields, rejects duplicates by `(animal_id, observation_date, region, species)` or `observation_id`, and imports valid rows into the active store (verified in `test_csv_upload_validation_and_duplicate_detection`).

---

## 6. Frontend and Backend Testing

### Backend Automated Tests (`pytest backend/tests -v`)
- **Result:** **6 passed, 0 failed, 1 Starlette deprecation warning** in `3.86s`.
  - `test_health_and_dashboard_dynamic_metrics` — PASSED
  - `test_wildlife_crud_and_filters` — PASSED
  - `test_species_trends_migration_regions_and_patterns` — PASSED
  - `test_csv_upload_validation_and_duplicate_detection` — PASSED
  - `test_reports_json_and_csv` — PASSED
  - `test_hbase_honest_failure_and_row_encoding` — PASSED

### Browser Functional & UI Testing (`http://localhost:5173`, `HBase Mode (Live)`)
- **Console Errors:** `0`
- **Failed Network Requests:** `0`

| Page | Route | Status | Verified Behavior |
| :--- | :--- | :--- | :--- |
| **Dashboard** | `/` | **PASS** | `HBase Mode (Live)` badge; all 6 KPI cards (`192`, `9`, `3`, `6`, `2`, `192`); 4 Recharts charts; `monthly`/`yearly` toggle; Recent Activity (8 rows); 4 Conservation Insights. |
| **Wildlife Data** | `/wildlife` | **PASS** | 12 rows on page 1 (`1 to 12 of 192`); species filter (`Asian Elephant` -> `39` records); reset & Next page (`13 to 24 of 192`); View Details modal with HBase row key. |
| **Species Analysis** | `/species` | **PASS** | Total `9`, Most Observed `Asian Elephant (39)`, Least Observed `Gharial (8)`; Inspect Species dropdown switched to `Bengal Tiger` and updated trend chart & habitat breakdown. |
| **Migration Patterns** | `/migration` | **PASS** | Synthetic disclaimer banner; `81` transitions, `35` migratory IDs, `26` corridors; 4 charts and `81`-row movement table. |
| **Geographic Analysis** | `/geographic` | **PASS** | Leaflet OpenStreetMap rendered with `192` markers and coordinate disclaimer; clicking `Eastern Plains` card filtered map to `57` markers. |
| **Pattern Discovery** | `/patterns` | **PASS** | Temporal, Spatial, Species, `6` Z-score anomalies (no poaching claims), insights, and recommendations rendered with 3 charts. |
| **Data Management** | `/data-management` | **PASS** | File input, `Validate & Preview`, `Import Valid Records`, `Download Sample CSV (192 rows)`, and disclaimer rendered cleanly. |
| **HBase Explorer** | `/hbase` | **PASS** | `Verified Connected` (`localhost:9090`, `15.77 ms`), `active_mode: hbase`, `wildlife_observations (192 rows)` and `wildlife_region_index (192 rows)`, interactive row-key cell inspector verified. |
| **Reports** | `/reports` | **PASS** | Report selector switched `Summary` (`192` records) to `Pattern Discovery Report` (`6` anomaly rows); `Download CSV` and `Print Report` controls present. |
| **About Project** | `/about` | **PASS** | Project details, Problem/Objectives/Existing/Proposed sections, Technologies Used, and 10-layer System Architecture Pipeline rendered. |
| **Mobile Responsive (`390x844`)** | `/` | **PASS** | Single-column layout + mobile `Open navigation` / `Close navigation` drawer verified. |

---

## 7. Critical Issues

No **HIGH** severity issues (broken Big Data integration, fake HBase responses, or incorrect analytics math) were found. The following **MEDIUM** and **LOW** issues were identified:

### MEDIUM Priority
1. **Active Data Mode Not Persisted Across Backend Restarts (`backend/app/services/repository.py`, project root `.env`):**
   - `WildlifeRepository.mode` is stored only in memory (`self.mode = settings.DATA_MODE`) and no `.env` file exists in the workspace root. Restarting or auto-reloading `uvicorn` reverts `active_mode` back to `"demo"` even if the user switched to `"hbase"` via the HBase Explorer UI.
2. **Full-Table Scans for ID Generation & Filter Facets in HBase Mode (`backend/app/services/repository.py`, `backend/app/routers/wildlife.py`):**
   - `repository.create()` (line 160) and `repository.bulk_insert()` (line 209) scan the entire `wildlife_observations` table to compute the next sequential `OBS-XXXX` ID, and `wildlife.py` `list_wildlife()` (line 62) triggers a second full `repository.list_all()` scan solely to build dropdown `facets` even when filtering by region. This works at 192 rows but is an O(N) bottleneck on large HBase datasets.
3. **Missing Duplicate `observation_id` Guard in HBase `create()` (`backend/app/services/repository.py` lines 159–163):**
   - Demo Mode checks for duplicate `observation_id` and raises `ValueError`, whereas HBase Mode `create()` skips that check when `observation_id` is provided by the caller—potentially creating two rows with the same `observation_id` if `animal_id` or `observation_date` differ.
4. **Hardcoded `page_size=500` Limit on CSV Export (`backend/app/routers/wildlife.py` line 122):**
   - `export_wildlife_csv()` calls `list_wildlife(..., page=1, page_size=500)`, which silently truncates exported CSVs if a dataset exceeds 500 matching rows.

### LOW Priority
1. **Add/Edit Modal Species Dropdown Restricted to 9 Presets (`frontend/src/pages/WildlifeDataPage.jsx` lines 397–416):**
   - Editing a record whose species was imported via CSV outside `SPECIES_PRESETS` will not display its existing species option in the `<select>`.
2. **Backend `GET /api/hbase/row` Endpoint Unused in HBase Explorer UI (`frontend/src/pages/HBaseExplorerPage.jsx`):**
   - `HBaseExplorerPage.jsx` only lets users click the first 12 `sample_rows` returned by `/api/hbase/tables`; `api.inspectHBaseRow` (`GET /api/hbase/row`) is wired in `client.js` but has no row-key search box in the UI.
3. **Table Horizontal Scroll at `1280x800` & Semantic Buttons (`WildlifeDataPage.jsx`, `ReportsPage.jsx`, `GeographicAnalysisPage.jsx`):**
   - At `1280x800`, the 11-column Wildlife Data table and Summary Report table require horizontal scrolling inside their containers, and `GeographicAnalysisPage.jsx` uses clickable `<div>` cards instead of `<button>` elements.
4. **Synthetic Animal ID Reuse Inflates Migration Transition Count (`backend/data/generate_dataset.py` line 179):**
   - Randomly generated observations reuse `ANI-{CODE}-{03..14}` across multiple regions, producing `81` inter-region transitions across `35` animal IDs rather than restricting multi-region IDs to the 7 explicitly scripted migratory trajectories.
5. **Missing Synthetic Data Banner on Dashboard Page (`frontend/src/pages/DashboardPage.jsx`):**
   - `DashboardPage.jsx` displays a mode pill (`Demo Mode Dataset` / `Apache HBase Source`) but lacks an explicit `DemoDisclaimer` notice like Migration Patterns, Geographic Analysis, and Data Management.

---

## 8. Final Evaluation

- **Apache HBase Integration:** **PASS** (Genuine Thrift v1 integration via HappyBase verified end-to-end against Apache HBase 2.5.8 for table creation, single/batch insert, primary scan, species `SingleColumnValueFilter`, region index prefix scan, re-keyed update, dual-table delete, and honest offline error handling.)
- **Big Data Pattern Discovery:** **PASS** (All temporal, spatial, species, migration, and NumPy Z-score anomaly calculations verified dynamically against raw CSV records.)
- **Dataset Transparency:** **PASS** (192 synthetic records verified; disclaimers and CSV validation/duplicate rejection verified.)
- **Full Website Functionality:** **PASS** (All 10 pages, navigation, charts, Leaflet map, CRUD, HBase Explorer, CSV workflows, and reports verified working with 0 console/network errors.)

**Overall Assessment:** The project genuinely satisfies the requirements of an academic Big Data project using Apache HBase and Python-based pattern discovery, with functional Demo and HBase operating modes.

---

## 9. Recommended Fixes

1. **Persist Operating Mode & Provide Default `.env`**
   - Create `.env` from `.env.example` (set `DATA_MODE=hbase` when running HBase locally) or persist mode changes in `backend/app/services/repository.py` (`WildlifeRepository.switch_mode`) to a small runtime config file so `uvicorn` reloads preserve the chosen mode.
2. **Eliminate Full-Table Scans on Create & Facet Loading**
   - In `backend/app/services/repository.py` (`WildlifeRepository.create`, `bulk_insert`), generate unique observation IDs using UUID/timestamp suffixes (e.g., `OBS-{YYYYMMDDHHMMSS}-{rand}`) instead of scanning the full table.
   - In `backend/app/routers/wildlife.py` (`list_wildlife`), add an explicit duplicate check (`get_observation_by_id`) in `repository.create` when a custom `observation_id` is supplied, and cache/fetch `facets` via a lightweight dedicated query or only when requested.
3. **Remove 500-Row Export Cap**
   - In `backend/app/routers/wildlife.py` (`export_wildlife_csv`), stream all matching filtered records from `repository.list_all()` without `page_size=500`.
4. **UI Polish & Accessibility**
   - In `frontend/src/pages/WildlifeDataPage.jsx`, include the current `formState.species` or a custom text option if not in `SPECIES_PRESETS`.
   - In `frontend/src/pages/HBaseExplorerPage.jsx`, add a Row Key Lookup input wired to `api.inspectHBaseRow()`.
   - In `frontend/src/pages/GeographicAnalysisPage.jsx`, convert clickable region `<div>` elements to `<button type="button">` for keyboard accessibility.
   - In `frontend/src/pages/DashboardPage.jsx`, add a compact `DemoDisclaimer` noting synthetic demonstration data.

---

## 10. Demonstration Readiness

**Ready with minor fixes** *(and currently operational for live college demonstration in both Demo Mode and standalone Apache HBase 2.5.8 Mode).*

**Practical Demo Note:** Because the local Apache HBase 2.5.8 cluster runs in standalone workstation mode (`C:\Users\MaheshNew\hbase-local`), run `C:\Users\MaheshNew\hbase-local\start-hbase-windows.cmd` before starting the backend if you reboot your PC, and mention in your presentation/viva that standalone mode uses local filesystem storage in place of a multi-node HDFS cluster for single-machine demonstration.
