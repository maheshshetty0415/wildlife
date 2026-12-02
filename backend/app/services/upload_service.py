"""CSV dataset validation, duplicate detection, and ingestion service."""

from __future__ import annotations

import csv
import io
from datetime import date
from typing import Any

from app.models.wildlife import CONSERVATION_STATUSES


REQUIRED_COLUMNS = [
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


def parse_and_validate_csv(
    csv_text: str,
    existing_records: list[dict[str, Any]],
) -> dict[str, Any]:
    """Validate uploaded CSV records, detect missing values, duplicates, and type errors."""
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    if not reader.fieldnames:
        return {
            "total_rows": 0,
            "valid_count": 0,
            "rejected_count": 0,
            "duplicate_count": 0,
            "missing_value_rows": 0,
            "valid_records": [],
            "rejected_records": [{"row_number": 0, "reason": "CSV file is empty or missing header row.", "raw": {}}],
            "preview_rows": [],
            "columns": [],
        }

    normalized_fields = [f.strip() for f in reader.fieldnames if f]
    missing_cols = [col for col in REQUIRED_COLUMNS if col not in normalized_fields]
    if missing_cols:
        return {
            "total_rows": 0,
            "valid_count": 0,
            "rejected_count": 1,
            "duplicate_count": 0,
            "missing_value_rows": 0,
            "valid_records": [],
            "rejected_records": [
                {
                    "row_number": 0,
                    "reason": f"Missing required CSV columns: {', '.join(missing_cols)}",
                    "raw": {},
                }
            ],
            "preview_rows": [],
            "columns": normalized_fields,
        }

    # Build duplicate fingerprint set from existing data + current upload
    seen_fingerprints = {
        (
            str(r["animal_id"]).strip().lower(),
            str(r["observation_date"]).strip(),
            str(r["region"]).strip().lower(),
            str(r["species"]).strip().lower(),
        )
        for r in existing_records
    }
    seen_obs_ids = {str(r["observation_id"]).strip() for r in existing_records if r.get("observation_id")}

    valid_records: list[dict[str, Any]] = []
    rejected_records: list[dict[str, Any]] = []
    preview_rows: list[dict[str, Any]] = []
    duplicate_count = 0
    missing_value_rows = 0
    total_rows = 0

    for idx, raw_row in enumerate(reader, start=2):
        total_rows += 1
        row = {k.strip(): (v.strip() if isinstance(v, str) else "") for k, v in raw_row.items() if k}

        missing_fields = [col for col in REQUIRED_COLUMNS if not row.get(col)]
        if missing_fields:
            missing_value_rows += 1
            rejected_records.append({
                "row_number": idx,
                "reason": f"Missing value(s) in: {', '.join(missing_fields)}",
                "raw": row,
            })
            if len(preview_rows) < 25:
                preview_rows.append({**row, "_validation": "rejected", "_reason": f"Missing: {', '.join(missing_fields)}"})
            continue

        # Type & domain validation
        errors = []
        try:
            lat = float(row["latitude"])
            if not (-90.0 <= lat <= 90.0):
                errors.append("latitude out of [-90, 90]")
        except ValueError:
            lat = 0.0
            errors.append("invalid latitude")

        try:
            lon = float(row["longitude"])
            if not (-180.0 <= lon <= 180.0):
                errors.append("longitude out of [-180, 180]")
        except ValueError:
            lon = 0.0
            errors.append("invalid longitude")

        try:
            pop = int(float(row["population_count"]))
            if pop < 1:
                errors.append("population_count must be >= 1")
        except ValueError:
            pop = 0
            errors.append("invalid population_count")

        try:
            date.fromisoformat(row["observation_date"])
        except ValueError:
            errors.append("observation_date must be YYYY-MM-DD")

        if row["conservation_status"] not in CONSERVATION_STATUSES:
            errors.append(f"invalid conservation_status '{row['conservation_status']}'")

        if errors:
            rejected_records.append({
                "row_number": idx,
                "reason": "; ".join(errors),
                "raw": row,
            })
            if len(preview_rows) < 25:
                preview_rows.append({**row, "_validation": "rejected", "_reason": "; ".join(errors)})
            continue

        obs_id = row.get("observation_id", "")
        fingerprint = (
            row["animal_id"].lower(),
            row["observation_date"],
            row["region"].lower(),
            row["species"].lower(),
        )
        if fingerprint in seen_fingerprints or (obs_id and obs_id in seen_obs_ids):
            duplicate_count += 1
            rejected_records.append({
                "row_number": idx,
                "reason": "Duplicate record (matches existing animal, date, region, and species or observation_id)",
                "raw": row,
            })
            if len(preview_rows) < 25:
                preview_rows.append({**row, "_validation": "duplicate", "_reason": "Duplicate record"})
            continue

        seen_fingerprints.add(fingerprint)
        if obs_id:
            seen_obs_ids.add(obs_id)

        cleaned = {
            "observation_id": obs_id or None,
            "animal_id": row["animal_id"],
            "species": row["species"],
            "scientific_name": row["scientific_name"],
            "region": row["region"],
            "location": row["location"],
            "latitude": round(lat, 4),
            "longitude": round(lon, 4),
            "observation_date": row["observation_date"],
            "population_count": pop,
            "conservation_status": row["conservation_status"],
            "activity_type": row["activity_type"],
        }
        valid_records.append(cleaned)
        if len(preview_rows) < 25:
            preview_rows.append({**cleaned, "_validation": "valid", "_reason": "Ready to import"})

    return {
        "total_rows": total_rows,
        "valid_count": len(valid_records),
        "rejected_count": len(rejected_records),
        "duplicate_count": duplicate_count,
        "missing_value_rows": missing_value_rows,
        "valid_records": valid_records,
        "rejected_records": rejected_records[:100],
        "preview_rows": preview_rows,
        "columns": normalized_fields,
    }
