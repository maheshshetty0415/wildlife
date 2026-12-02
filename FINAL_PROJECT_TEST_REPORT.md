# Final Project End-to-End Testing & Acceptance Audit Report

**Project Title:** Wildlife Conservation Data Analytics: An Apache HBase Approach to Pattern Discovery  
**Audit Date:** December 2, 2026  

---

## 1. Executive Summary
The complete **Wildlife Conservation Data Analytics** platform was audited end-to-end across its Apache HBase `2.5.8` Big Data backend, FastAPI REST services, Pandas/NumPy pattern-discovery engine, persistent SQLite notification system, and React `18` / Vite / Tailwind CSS frontend across all 10 routes and 4 viewports (`1440x900`, `1366x768`, `768x1024`, `390x844`).

Every core functional, analytical, visual, and HBase requirement genuinely operates end-to-end on live data (`192` baseline wildlife observation rows stored in both `wildlife_observations` and `wildlife_region_index` under `HBase Mode (Live)`), with zero critical JavaScript console errors, zero failed API requests, `7/7` passing backend unit tests, and clean production frontend compilation. All issues uncovered during QA were repaired and re-verified without mutating or overwriting user data.

---

## 2. Application Startup & Stack Verification
- **Frontend (`http://localhost:5173`, `HTTP 200`):**
  - Packages verified in [package.json](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/frontend/package.json): `react` `^18.3.1`, `vite` `^6.0.3`, `tailwindcss` `^3.4.17`, `recharts` `^2.15.0`, `react-router-dom` `^6.28.0`, `react-leaflet` `^4.2.1`, `lucide-react` `^0.468.0`.
  - Production build (`cd frontend; npm run build`): Exited `0` (`✓ built in 6.80s`, `2057` modules transformed).
- **Backend (`http://127.0.0.1:8000`, `GET /api/health` -> `HTTP 200`):**
  - Verified runtime in `backend/.venv`: Python `3.11.9`, FastAPI `0.115.6`, Pandas `2.2.3`, NumPy `2.2.1`, HappyBase `1.2.0`, ThriftPy2 `0.7.2`.
  - Automated unit/API suite (`backend\.venv\Scripts\python.exe -m pytest -v`): **7 passed** in `8.68s` (`1` Starlette `BlockingPortal` deprecation warning).
- **Apache HBase (`localhost:9090`):**
  - Native Windows Apache HBase `2.5.8` Master + ZooKeeper (`task-607`) and Thrift v1 server on port `9090` (`task-995`) running continuously.
  - Security/Env Check: Only `VITE_API_BASE_URL` and user-configurable Thrift host/port labels exist in `frontend/src/`; no credentials, secrets, or backend `.env` internals are exposed.

---

## 3. Ten-Page Functional & Visual Inspection (`1440x900`)

| # | Route | Page & Species Portrait | Functional & Visual Verification | Result |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `/` | **Dashboard** (`asian-elephant.webp`) | Verified dark charcoal hero & persistent elephant backdrop, `HBase Mode (Live)` + `Apache HBase Source` badges, `Refresh Analytics`, all 6 KPIs (`192`, `1,874`, `9`, `3`, `6`, `2`), all 4 Recharts graphs (Monthly `LineChart`, Yearly `BarChart` toggle & `2024` auto-switch, Species donut `192 / 9 Species`, Region bar chart, Endangered horizontal bars), latest `8` activity rows, and `4` highlighted conservation insight cards. | **PASS** |
| 2 | `/wildlife` | **Wildlife Data** (`bengal-tiger.webp`) | Verified search (`Bengal Tiger` -> `37`), species/region/status/date filters, column sorting (`Count`), pagination (`Page 2 / 16`), View Details modal + `Close details modal`, Add/Edit/Delete CRUD cycle (`ANI-BROW-TEST` created as `OBS-0193`, edited, deleted returning to `192` rows), CSV export URL, and all 11 columns fitting `1214.4px` inside `1214.4px` container after padding fix. | **PASS** |
| 3 | `/species` | **Species Analysis** (`indian-rhinoceros.webp`) | Verified `9` species, Most/Least observed cards (`Asian Elephant` / `Gharial`), Species selector (`Bengal Tiger`), Comparison bar chart, Endangered donut, Historical Trend area chart, Regional habitats & activities, and 9-row table. | **PASS** |
| 4 | `/migration` | **Migration Patterns** (`spotted-deer.webp`) | Verified animal ID + date-ordered transition tracking: `81` transitions, `35` tracked migratory IDs, `26` active corridors, flow cards, Monthly Movement Trends, Seasonal Activity, Frequently Visited Regions, and `81`-row table. | **PASS** |
| 5 | `/geographic` | **Geographic Analysis** (`indian-leopard.webp`) | Verified Leaflet map (`192` markers), `8` OpenStreetMap tiles, synthetic-coordinate disclaimer notice, marker click populating `Selected Observation Details`, region filter (`Eastern Plains` -> `57`), combined species filter (`13`), Regional Activity chart, and eliminated empty white card space under map (`items-start`, `520px` map). | **PASS** |
| 6 | `/patterns` | **Pattern Discovery** (`indian-peafowl.webp`) | Verified Temporal (`52/50/49/41` seasonal split, peak `2025-11`), Spatial 6-month shifts (`Eastern Plains -27.3%`, `Central Highlands -66.7%`, `Western Ghats -62.5%`, `Corbett Foothills -20%`, `Kaziranga Reserve +50%`), Species Discovery (`56.2%` vs `43.8%`), `6` NumPy Z-score anomalies, and `4` conservation recommendations. | **PASS** |
| 7 | `/data-management` | **Data Management** (`sloth-bear.webp`) | Verified Sample CSV link (`/api/sample-csv`), dry-run (`Validate & Preview`) with `audit_mixed.csv`: `4` parsed rows, `1` valid, `1` duplicate (`ANI-ELE-01` `2024-02-14`), `3` rejected/non-imported (`1` missing `animal_id`, `1` invalid lat/date/count/status), preview table, and non-destructive check (did not trigger Reset Demo). | **PASS** |
| 8 | `/hbase` | **HBase Explorer** (`gaur.webp`) | Verified `Verified Connected`, `Active Data Mode: hbase`, `localhost:9090`, idempotent **Create Tables** (`Both tables already exist.`, `Schema Verified`), `wildlife_observations` (`192 rows`, CFs `animal, location, observation`), `wildlife_region_index` (`192 rows`, CFs `meta`), row-key cell inspector (`12` and `7` cells), and `Use Demo Mode` -> `Connect HBase Mode` round-trip. | **PASS** |
| 9 | `/reports` | **Reports** (`gharial.webp`) | Verified all `6` report categories (`Summary`, `Species`, `Region`, `Migration`, `Conservation`, `Patterns`), date filtering (`2025-01-01` to `2025-12-31` -> `70` records), dynamic CSV download URL updates, and `Print Report` control. | **PASS** |
| 10 | `/about` | **About Project** (`dhole.webp`) | Verified Problem Statement, Objectives, Existing System, Proposed System, Technologies Used, Expected Outcomes, and 10-layer System Architecture Pipeline cards. | **PASS** |

---

## 4. Apache HBase Final Acceptance Test (`localhost:9090`)
Verified directly against live Apache HBase `2.5.8` via HappyBase `1.2.0` and backend APIs:
- **Connection & Tables:** `conn.tables()` returned `['wildlife_observations', 'wildlife_region_index']` (`16.85 ms` latency).
- **Column Families Verified:**
  - `wildlife_observations`: `['animal', 'location', 'observation']`
  - `wildlife_region_index`: `['meta']`
- **Idempotent Initialization & Error Paths:**
  - Live `POST /api/hbase/init` returned `200 OK`, `verified: true`, `created: []`, `existing: ['wildlife_observations', 'wildlife_region_index']`, `"Both tables already exist."`.
  - Unreachable Thrift check (`test_api.py` Case 5) returned `503` (`"HBase server unavailable"`).
  - Missing-both, partial (`only wildlife_observations`), and column-family mismatch (`correction_procedure` without dropping tables) verified via `test_api.py` (never modifying live `192`-row tables destructively).
- **Live HBase CRUD & Secondary Index Verification (`ANI-AUDIT-999` -> `OBS-0193`, subsequently deleted):**
  - **Insert (`POST /api/wildlife`):** Stored `12` primary cells (`ANI-AUDIT-999#2026-11-18#OBS-0193`) and `7` secondary-index cells (`Corbett Foothills#2026-11-18#OBS-0193`); scan count rose `192 -> 193`.
  - **Retrieve & Filter:** `GET /api/wildlife/OBS-0193` returned `"Audit Test Zone"`; species filter (`Bengal Tiger`) matched `OBS-0193`; region secondary-index scan (`Corbett Foothills`) matched `OBS-0193`.
  - **Update (`PUT /api/wildlife/OBS-0193`):** Updated `population_count: 7`, `location: "Audit Updated Sector"` — verified directly via HappyBase `table.row()`.
  - **Delete & Cleanup (`DELETE /api/wildlife/OBS-0193`):** `GET /api/wildlife/OBS-0193` returned `404`; direct HappyBase lookups returned `0` cells on BOTH `wildlife_observations` and `wildlife_region_index`; final counts returned to exact `192` / `192`.

---

## 5. Big Data Analytics & 6. Dataset Verification
All live values queried from Apache HBase matched independent Pandas/NumPy computations `1:1`:
- **Total Observations:** `192`
- **Total Individuals Counted:** `1,874`
- **Unique Species / Threatened Species:** `9` species (`3` Endangered / Critically Endangered: `Asian Elephant`, `Bengal Tiger`, `Gharial`)
- **Regions Monitored:** `6` (`Eastern Plains`, `Central Highlands`, `Western Ghats`, `Corbett Foothills`, `Kaziranga Reserve`, `Sundarbans Delta`)
- **Date Range:** `2024-01` (`2024-01-12`) to `2026-11` (`2026-11-19`), `35` monthly periods (`2024: 67`, `2025: 70`, `2026: 55` obs)
- **Migration Transitions:** `81` inter-region movements across `35` migratory animal IDs and `26` corridors
- **Z-Score Statistical Anomalies (Exact Match between API and Independent NumPy):**
  - Species Group-Size (`|z| >= 2.0`): `OBS-0152` (`4.51`), `OBS-0151` (`4.17`), `OBS-0188` (`4.16`), `OBS-0187` (`3.86`), `OBS-0125` (`3.8`)
  - Monthly Observation Volume (`|z| >= 1.8`): `2025-11` (`2.81`)

---

## 7. Notification System Verification
- **Storage & Multi-Process Persistence:** Backed by SQLite (`backend/data/notifications.db`). Confirmed a separate Python process (`NotificationService()`) reads stored alerts, read/unread counts, and category preferences intact. Browser `page.reload()` preserved `14 -> 13` unread count cleanly.
- **Endpoints Tested:** `GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`, `DELETE /api/notifications/{id}`, `DELETE /api/notifications`, `GET/PUT /api/notifications/preferences`.
- **Event Generation & Deduplication:** Repeated polling (`12 -> 12`) created `0` duplicates. Verified real notifications generated for HBase connect/disconnect/recovery, CSV dry-run validation (`audit_mixed.csv`), CSV import, dataset CRUD (`OBS-0193`), and Z-score anomalies, plus deep-link navigation to `/data-management#data-management-section` and `/patterns`. Temporary test notifications were deleted via UI Trash buttons leaving clean baseline alerts (`11` stored, `11` unread).

---

## 8. Frontend Visual Quality & Responsive Matrix
- **All 10 Unique Species Verified (0 Repetition, All HTTP 200, Persistent Backdrop Visible on Scroll):**
  `asian-elephant.webp` (`/`), `bengal-tiger.webp` (`/wildlife`), `indian-rhinoceros.webp` (`/species`), `spotted-deer.webp` (`/migration`), `indian-leopard.webp` (`/geographic`), `indian-peafowl.webp` (`/patterns`), `sloth-bear.webp` (`/data-management`), `gaur.webp` (`/hbase`), `gharial.webp` (`/reports`), `dhole.webp` (`/about`).
- **Responsive Viewports Checked (`/`, `/wildlife`, `/geographic`, `/hbase`):**
  - `1440x900` (Desktop): Inline nav, all 11 `/wildlife` columns visible (`1214.4px` in `1214.4px` wrapper), `520px` Leaflet map card balanced, `0px` horizontal overflow.
  - `1366x768` (Laptop): Inline nav, `maxRight: 1360`, `0px` overflow.
  - `768x1024` (Tablet): Clean hamburger nav collapse, `maxRight: 762`, `0px` overflow.
  - `390x844` (Mobile): Clean mobile drawer, notification header aligned on a single `46.8px` row (`width: 358.4px`), `maxRight: 384`, `0px` page overflow.
  - `0` console errors and `0` failed network responses (`>= 400`).

---

## 9. Backend API Endpoint Summary
All live endpoints returned expected HTTP status codes and payloads:
- `GET /api/health` (`200`), `GET /api/dashboard` (`200`), `GET /api/species` (`200`), `GET /api/analytics/trends` (`200`), `GET /api/analytics/migration` (`200`), `GET /api/analytics/regions` (`200`), `GET /api/analytics/patterns` (`200`)
- `GET/POST/PUT/DELETE /api/wildlife` (`200/201/200/200`, `404` missing ID, `422` invalid latitude `999`)
- `POST /api/upload` (`200` valid/dry-run, `400` non-CSV `.txt` rejection)
- `GET /api/reports` across all 6 `report_type`s + `format=csv` + date range filter (`200`)
- `GET /api/hbase/status`, `GET /api/hbase/tables`, `POST /api/hbase/init`, `POST /api/mode`, `GET /api/hbase/row` (`200`)
- `GET/POST/DELETE /api/notifications*` & `/preferences` (`200`)

---

## 10. Bugs Found and Fixed During Final Audit

| Severity | Issue Found | Root Cause | Repair Made & Retest Result |
| :--- | :--- | :--- | :--- |
| **MEDIUM** | Conservation notification `"High monitoring activity in Eastern Plains"` rendered `"29.7% (0 records)"` instead of `57 records`. | [notification_service.py](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/backend/app/services/notification_service.py#L615-L625) read `spatial.get('top_region_obs', 0)` which was absent in [analytics_service.py](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/backend/app/services/analytics_service.py#L673-L678). | Added `"top_region_obs"` to `spatial` dict plus fallback lookup from `region_comparison[0]["total_observations"]`; re-verified `(57 records)` in API & browser bell. |
| **LOW** | At `1440x900`, `/wildlife` 11-column table measured `1322.4px` inside `1214.4px` wrapper, clipping `Actions` off the right edge; modal `X` close buttons lacked `aria-label`s. | Wide header strings & `px-3.5` cell padding in [WildlifeDataPage.jsx](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/frontend/src/pages/WildlifeDataPage.jsx). | Compacted headers/padding (`px-2`, `text-[11px]`, truncated long location/scientific strings with tooltips) and added `aria-label`s on modal close & row action icons; re-verified `1214.4px == 1214.4px` (`0px` overflow). |
| **LOW** | Blank white card space appeared below the Leaflet map on `/geographic` at `1440x900`. | Grid row stretched left map card vertically to match right column while map height was fixed at `440px` in [GeographicAnalysisPage.jsx](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/frontend/src/pages/GeographicAnalysisPage.jsx). | Applied `items-start` grid alignment and `lg:h-[520px]` map height; re-verified clean map fill with no blank gap. |
| **LOW** | Mobile `390x844` notification popover header wrapped `"unread"` & `"Mark all as read"` onto two lines. | Missing `whitespace-nowrap` & tight padding on popover header in [NotificationCenter.jsx](file:///c:/Users/MaheshNew/OneDrive/Documents/final%20bdt/frontend/src/components/NotificationCenter.jsx#L251-L275). | Added responsive padding & `whitespace-nowrap`; re-verified single-row header fit (`46.8px`) at `390x844`. |

---

## 11. Remaining Issues (Non-Blocking Observations)
1. **Production JS Chunk Size Warning:** `vite build` reports a single bundle chunk (`dist/assets/index-C9gKYvTH.js`, `937.23 kB` raw / `256.65 kB` gzip) because charts, Leaflet, and routes are bundled together; zero runtime impact.
2. **Auxiliary Hidden `<img>` DOM Node:** Playwright DOM scans detect one hidden `<img src="" alt="" visible: false>` element per route; causes zero visual impact and zero HTTP/console errors.
3. **Mobile Table Widths:** On compact screens (`390x844` / `768x1024`), wide multi-column tables (`/wildlife`, `/reports`) intentionally scroll inside their `overflow-x-auto` card containers while maintaining `0px` page-level horizontal overflow.

---

## 12. Final Academic Demonstration Readiness

**Status:** **READY FOR DEMONSTRATION.**
