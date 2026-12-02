"""Analytics & Pattern Discovery engine powered by Pandas and NumPy."""

from __future__ import annotations

from typing import Any, Optional
import numpy as np
import pandas as pd


STATUS_ORDER = [
    "Critically Endangered",
    "Endangered",
    "Vulnerable",
    "Near Threatened",
    "Least Concern",
]

ENDANGERED_STATUSES = {"Critically Endangered", "Endangered"}


def _month_to_season(month: int) -> str:
    if month in (12, 1, 2):
        return "Winter (Dec-Feb)"
    if month in (3, 4, 5):
        return "Summer (Mar-May)"
    if month in (6, 7, 8, 9):
        return "Monsoon (Jun-Sep)"
    return "Post-Monsoon (Oct-Nov)"


def _to_dataframe(records: list[dict[str, Any]]) -> pd.DataFrame:
    if not records:
        return pd.DataFrame(
            columns=[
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
        )
    df = pd.DataFrame(records).copy()
    df["dt"] = pd.to_datetime(df["observation_date"], errors="coerce")
    df = df.dropna(subset=["dt"])
    df["population_count"] = pd.to_numeric(df["population_count"], errors="coerce").fillna(1).astype(int)
    df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce").fillna(0.0)
    df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce").fillna(0.0)
    df["year"] = df["dt"].dt.year
    df["month"] = df["dt"].dt.month
    df["year_month"] = df["dt"].dt.strftime("%Y-%m")
    df["month_name"] = df["dt"].dt.strftime("%b")
    df["season"] = df["month"].apply(_month_to_season)
    return df


def compute_dashboard(records: list[dict[str, Any]]) -> dict[str, Any]:
    df = _to_dataframe(records)
    if df.empty:
        return {
            "kpis": {
                "total_observations": 0,
                "total_population_observed": 0,
                "total_species": 0,
                "endangered_species": 0,
                "regions_monitored": 0,
                "monthly_wildlife_activity": 0,
                "latest_month_label": "N/A",
                "total_data_records_stored": 0,
            },
            "observation_trends": [],
            "species_distribution": [],
            "population_by_region": [],
            "endangered_overview": [],
            "recent_activity": [],
            "conservation_insights": ["No observation records found in active storage."],
        }

    total_observations = int(len(df))
    total_population = int(df["population_count"].sum())
    total_species = int(df["species"].nunique())
    endangered_species = int(
        df[df["conservation_status"].isin(ENDANGERED_STATUSES)]["species"].nunique()
    )
    regions_monitored = int(df["region"].nunique())

    latest_ym = str(df["year_month"].max())
    monthly_activity = int((df["year_month"] == latest_ym).sum())

    # Observation trends (monthly)
    monthly_grp = (
        df.groupby("year_month", as_index=False)
        .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
        .sort_values("year_month")
    )
    observation_trends = [
        {
            "period": row["year_month"],
            "observations": int(row["observations"]),
            "population": int(row["population"]),
        }
        for _, row in monthly_grp.iterrows()
    ]

    # Species distribution
    sp_grp = (
        df.groupby(["species", "conservation_status"], as_index=False)
        .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
        .sort_values("observations", ascending=False)
    )
    species_distribution = [
        {
            "species": row["species"],
            "conservation_status": row["conservation_status"],
            "observations": int(row["observations"]),
            "population": int(row["population"]),
            "share_pct": round((int(row["observations"]) / total_observations) * 100, 1),
        }
        for _, row in sp_grp.iterrows()
    ]

    # Population by region
    reg_grp = (
        df.groupby("region", as_index=False)
        .agg(
            observations=("observation_id", "count"),
            population=("population_count", "sum"),
            species_count=("species", "nunique"),
        )
        .sort_values("observations", ascending=False)
    )
    population_by_region = [
        {
            "region": row["region"],
            "observations": int(row["observations"]),
            "population": int(row["population"]),
            "species_count": int(row["species_count"]),
        }
        for _, row in reg_grp.iterrows()
    ]

    # Endangered overview
    status_grp = (
        df.groupby("conservation_status", as_index=False)
        .agg(
            species_count=("species", "nunique"),
            observations=("observation_id", "count"),
            population=("population_count", "sum"),
        )
    )
    status_rank = {name: i for i, name in enumerate(STATUS_ORDER)}
    status_grp["rank"] = status_grp["conservation_status"].map(lambda s: status_rank.get(s, 99))
    status_grp = status_grp.sort_values("rank")
    endangered_overview = [
        {
            "status": row["conservation_status"],
            "species_count": int(row["species_count"]),
            "observations": int(row["observations"]),
            "population": int(row["population"]),
        }
        for _, row in status_grp.iterrows()
    ]

    # Recent wildlife activity
    recent_df = df.sort_values(["dt", "observation_id"], ascending=[False, False]).head(8)
    recent_activity = recent_df[
        [
            "observation_id",
            "animal_id",
            "species",
            "region",
            "location",
            "observation_date",
            "population_count",
            "conservation_status",
            "activity_type",
        ]
    ].to_dict(orient="records")

    # Dynamically generated conservation insights
    top_region = population_by_region[0]
    top_species = species_distribution[0]
    season_grp = df.groupby("season")["observation_id"].count().sort_values(ascending=False)
    peak_season = str(season_grp.index[0])
    peak_season_count = int(season_grp.iloc[0])
    endangered_obs_count = int(df[df["conservation_status"].isin(ENDANGERED_STATUSES)].shape[0])
    endangered_pct = round((endangered_obs_count / total_observations) * 100, 1)

    insights = [
        f"{top_region['region']} recorded the highest monitoring activity with {top_region['observations']} observations ({top_region['population']} individuals across {top_region['species_count']} species).",
        f"{top_species['species']} is the most frequently observed species ({top_species['observations']} sightings, {top_species['share_pct']}% of total observations).",
        f"{endangered_pct}% of all recorded sightings ({endangered_obs_count} of {total_observations}) involve Endangered or Critically Endangered species requiring priority habitat monitoring.",
        f"Seasonal pattern analysis shows peak sighting frequency during {peak_season} with {peak_season_count} documented observations.",
    ]

    return {
        "kpis": {
            "total_observations": total_observations,
            "total_population_observed": total_population,
            "total_species": total_species,
            "endangered_species": endangered_species,
            "regions_monitored": regions_monitored,
            "monthly_wildlife_activity": monthly_activity,
            "latest_month_label": latest_ym,
            "total_data_records_stored": total_observations,
        },
        "observation_trends": observation_trends,
        "species_distribution": species_distribution,
        "population_by_region": population_by_region,
        "endangered_overview": endangered_overview,
        "recent_activity": recent_activity,
        "conservation_insights": insights,
    }


def compute_trends(
    records: list[dict[str, Any]],
    granularity: str = "monthly",
    year: Optional[int] = None,
) -> dict[str, Any]:
    df = _to_dataframe(records)
    if df.empty:
        return {"granularity": granularity, "available_years": [], "series": [], "seasonal": []}

    available_years = sorted([int(y) for y in df["year"].unique()])
    filtered = df[df["year"] == year] if year else df

    if granularity == "yearly":
        grp = (
            filtered.groupby("year", as_index=False)
            .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
            .sort_values("year")
        )
        series = [
            {
                "period": str(int(r["year"])),
                "observations": int(r["observations"]),
                "population": int(r["population"]),
            }
            for _, r in grp.iterrows()
        ]
    else:
        grp = (
            filtered.groupby("year_month", as_index=False)
            .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
            .sort_values("year_month")
        )
        series = [
            {
                "period": str(r["year_month"]),
                "observations": int(r["observations"]),
                "population": int(r["population"]),
            }
            for _, r in grp.iterrows()
        ]

    seasonal_order = [
        "Winter (Dec-Feb)",
        "Summer (Mar-May)",
        "Monsoon (Jun-Sep)",
        "Post-Monsoon (Oct-Nov)",
    ]
    s_grp = (
        filtered.groupby("season", as_index=False)
        .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
    )
    s_map = {r["season"]: r for _, r in s_grp.iterrows()}
    seasonal = [
        {
            "season": s,
            "observations": int(s_map[s]["observations"]) if s in s_map else 0,
            "population": int(s_map[s]["population"]) if s in s_map else 0,
        }
        for s in seasonal_order
    ]

    return {
        "granularity": granularity,
        "year": year,
        "available_years": available_years,
        "series": series,
        "seasonal": seasonal,
    }


def compute_species_analysis(
    records: list[dict[str, Any]],
    selected_species: Optional[str] = None,
) -> dict[str, Any]:
    df = _to_dataframe(records)
    if df.empty:
        return {
            "total_species": 0,
            "most_observed": None,
            "least_observed": None,
            "species_summary": [],
            "endangered_distribution": [],
            "selected_species": None,
            "selected_trends": [],
            "selected_regions": [],
            "selected_activities": [],
        }

    sp_grp = (
        df.groupby(["species", "scientific_name", "conservation_status"], as_index=False)
        .agg(
            observations=("observation_id", "count"),
            total_population=("population_count", "sum"),
            avg_group_size=("population_count", "mean"),
            regions_count=("region", "nunique"),
            last_observed=("observation_date", "max"),
        )
        .sort_values("observations", ascending=False)
    )

    species_summary = [
        {
            "species": r["species"],
            "scientific_name": r["scientific_name"],
            "conservation_status": r["conservation_status"],
            "observations": int(r["observations"]),
            "total_population": int(r["total_population"]),
            "avg_group_size": round(float(r["avg_group_size"]), 1),
            "regions_count": int(r["regions_count"]),
            "last_observed": str(r["last_observed"]),
        }
        for _, r in sp_grp.iterrows()
    ]

    most_observed = species_summary[0]
    least_observed = species_summary[-1]

    end_grp = (
        df.groupby("conservation_status", as_index=False)
        .agg(
            species_count=("species", "nunique"),
            observations=("observation_id", "count"),
            total_population=("population_count", "sum"),
        )
    )
    endangered_distribution = [
        {
            "status": r["conservation_status"],
            "species_count": int(r["species_count"]),
            "observations": int(r["observations"]),
            "total_population": int(r["total_population"]),
        }
        for _, r in end_grp.iterrows()
    ]

    target_species = selected_species if selected_species in set(df["species"]) else most_observed["species"]
    sp_df = df[df["species"] == target_species]

    trend_grp = (
        sp_df.groupby("year_month", as_index=False)
        .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
        .sort_values("year_month")
    )
    selected_trends = [
        {
            "period": r["year_month"],
            "observations": int(r["observations"]),
            "population": int(r["population"]),
        }
        for _, r in trend_grp.iterrows()
    ]

    reg_grp = (
        sp_df.groupby("region", as_index=False)
        .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
        .sort_values("observations", ascending=False)
    )
    selected_regions = [
        {"region": r["region"], "observations": int(r["observations"]), "population": int(r["population"])}
        for _, r in reg_grp.iterrows()
    ]

    act_grp = (
        sp_df.groupby("activity_type", as_index=False)
        .agg(observations=("observation_id", "count"))
        .sort_values("observations", ascending=False)
    )
    selected_activities = [
        {"activity": r["activity_type"], "observations": int(r["observations"])}
        for _, r in act_grp.iterrows()
    ]

    return {
        "total_species": len(species_summary),
        "most_observed": most_observed,
        "least_observed": least_observed,
        "species_summary": species_summary,
        "endangered_distribution": endangered_distribution,
        "selected_species": target_species,
        "selected_trends": selected_trends,
        "selected_regions": selected_regions,
        "selected_activities": selected_activities,
    }


def compute_migration(records: list[dict[str, Any]]) -> dict[str, Any]:
    df = _to_dataframe(records)
    disclaimer = (
        "Analytical demonstration using synthetic and historical observation records. "
        "Does not represent live GPS tracking of wild animals."
    )
    if df.empty:
        return {
            "disclaimer": disclaimer,
            "movement_records": [],
            "region_flows": [],
            "monthly_movement_trends": [],
            "frequently_visited_regions": [],
            "seasonal_activity_patterns": [],
        }

    sorted_df = df.sort_values(["animal_id", "dt"])
    movement_records = []
    flow_counts: dict[tuple[str, str], dict[str, Any]] = {}

    for animal_id, grp in sorted_df.groupby("animal_id"):
        rows = grp.to_dict(orient="records")
        for i in range(1, len(rows)):
            prev_row = rows[i - 1]
            curr_row = rows[i]
            if prev_row["region"] != curr_row["region"]:
                movement_records.append({
                    "animal_id": animal_id,
                    "species": curr_row["species"],
                    "conservation_status": curr_row["conservation_status"],
                    "from_region": prev_row["region"],
                    "to_region": curr_row["region"],
                    "departure_date": prev_row["observation_date"],
                    "arrival_date": curr_row["observation_date"],
                    "population_count": int(curr_row["population_count"]),
                    "activity_type": curr_row["activity_type"],
                })
                pair = (prev_row["region"], curr_row["region"])
                if pair not in flow_counts:
                    flow_counts[pair] = {
                        "corridor": f"{prev_row['region']} -> {curr_row['region']}",
                        "from_region": prev_row["region"],
                        "to_region": curr_row["region"],
                        "transitions": 0,
                        "individuals": 0,
                    }
                flow_counts[pair]["transitions"] += 1
                flow_counts[pair]["individuals"] += int(curr_row["population_count"])

    movement_records.sort(key=lambda r: r["arrival_date"], reverse=True)
    region_flows = sorted(flow_counts.values(), key=lambda x: x["transitions"], reverse=True)

    # Monthly movement trends (both explicit Migration activity & inter-region transitions)
    mig_df = df[df["activity_type"].str.lower() == "migration"]
    m_all = df.groupby("year_month")["observation_id"].count()
    m_mig = mig_df.groupby("year_month")["observation_id"].count()
    all_months = sorted(df["year_month"].unique())
    monthly_movement_trends = [
        {
            "period": ym,
            "migration_observations": int(m_mig.get(ym, 0)),
            "total_observations": int(m_all.get(ym, 0)),
        }
        for ym in all_months
    ]

    # Frequently visited regions
    vis_grp = (
        df.groupby("region", as_index=False)
        .agg(
            total_visits=("observation_id", "count"),
            migration_events=("activity_type", lambda s: int((s == "Migration").sum())),
            unique_animals=("animal_id", "nunique"),
            total_population=("population_count", "sum"),
        )
        .sort_values("total_visits", ascending=False)
    )
    frequently_visited_regions = [
        {
            "region": r["region"],
            "total_visits": int(r["total_visits"]),
            "migration_events": int(r["migration_events"]),
            "unique_animals": int(r["unique_animals"]),
            "total_population": int(r["total_population"]),
        }
        for _, r in vis_grp.iterrows()
    ]

    # Seasonal activity patterns
    seasons = ["Winter (Dec-Feb)", "Summer (Mar-May)", "Monsoon (Jun-Sep)", "Post-Monsoon (Oct-Nov)"]
    activities = sorted(df["activity_type"].unique())
    piv = pd.pivot_table(
        df,
        index="season",
        columns="activity_type",
        values="observation_id",
        aggfunc="count",
        fill_value=0,
    )
    seasonal_activity_patterns = []
    for s in seasons:
        entry: dict[str, Any] = {"season": s}
        for act in activities:
            entry[act] = int(piv.loc[s, act]) if (s in piv.index and act in piv.columns) else 0
        seasonal_activity_patterns.append(entry)

    return {
        "disclaimer": disclaimer,
        "total_transitions": len(movement_records),
        "tracked_migratory_animals": len({m["animal_id"] for m in movement_records}),
        "movement_records": movement_records,
        "region_flows": region_flows,
        "monthly_movement_trends": monthly_movement_trends,
        "frequently_visited_regions": frequently_visited_regions,
        "seasonal_activity_patterns": seasonal_activity_patterns,
        "activity_keys": activities,
    }


def compute_regions(
    records: list[dict[str, Any]],
    region_filter: Optional[str] = None,
    species_filter: Optional[str] = None,
) -> dict[str, Any]:
    df = _to_dataframe(records)
    if df.empty:
        return {"disclaimer": "Sample coordinates for demonstration only.", "regions": [], "markers": []}

    filtered = df
    if region_filter:
        filtered = filtered[filtered["region"].str.lower() == region_filter.lower()]
    if species_filter:
        filtered = filtered[filtered["species"].str.lower() == species_filter.lower()]

    reg_grp = (
        filtered.groupby("region", as_index=False)
        .agg(
            observations=("observation_id", "count"),
            total_population=("population_count", "sum"),
            unique_species=("species", "nunique"),
            endangered_observations=(
                "conservation_status",
                lambda s: int(s.isin(ENDANGERED_STATUSES).sum()),
            ),
            center_lat=("latitude", "mean"),
            center_lon=("longitude", "mean"),
        )
        .sort_values("observations", ascending=False)
    )
    regions = [
        {
            "region": r["region"],
            "observations": int(r["observations"]),
            "total_population": int(r["total_population"]),
            "unique_species": int(r["unique_species"]),
            "endangered_observations": int(r["endangered_observations"]),
            "center_lat": round(float(r["center_lat"]), 4),
            "center_lon": round(float(r["center_lon"]), 4),
        }
        for _, r in reg_grp.iterrows()
    ]

    markers = filtered[
        [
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
    ].to_dict(orient="records")

    return {
        "disclaimer": (
            "Coordinates shown are synthetic/sample demonstration locations for academic visualization "
            "and do not represent verified live wildlife positions."
        ),
        "available_regions": sorted(df["region"].unique().tolist()),
        "available_species": sorted(df["species"].unique().tolist()),
        "regions": regions,
        "markers": markers,
    }


def compute_patterns(records: list[dict[str, Any]]) -> dict[str, Any]:
    df = _to_dataframe(records)
    if df.empty:
        return {
            "temporal": {},
            "spatial": {},
            "species": {},
            "anomalies": [],
            "insights": [],
            "recommendations": [],
        }

    # A. Temporal Pattern Discovery
    monthly = (
        df.groupby("year_month", as_index=False)
        .agg(observations=("observation_id", "count"), population=("population_count", "sum"))
        .sort_values("year_month")
    )
    monthly["mom_change_pct"] = monthly["observations"].pct_change().fillna(0.0) * 100.0
    seasonal = (
        df.groupby("season", as_index=False)
        .agg(observations=("observation_id", "count"), avg_population=("population_count", "mean"))
        .sort_values("observations", ascending=False)
    )
    peak_month_row = monthly.loc[monthly["observations"].idxmax()]
    low_month_row = monthly.loc[monthly["observations"].idxmin()]

    temporal = {
        "peak_period": str(peak_month_row["year_month"]),
        "peak_observations": int(peak_month_row["observations"]),
        "lowest_period": str(low_month_row["year_month"]),
        "lowest_observations": int(low_month_row["observations"]),
        "peak_season": str(seasonal.iloc[0]["season"]),
        "quietest_season": str(seasonal.iloc[-1]["season"]),
        "monthly_series": [
            {
                "period": r["year_month"],
                "observations": int(r["observations"]),
                "population": int(r["population"]),
                "mom_change_pct": round(float(r["mom_change_pct"]), 1),
            }
            for _, r in monthly.iterrows()
        ],
        "seasonal_summary": [
            {
                "season": r["season"],
                "observations": int(r["observations"]),
                "avg_population": round(float(r["avg_population"]), 1),
            }
            for _, r in seasonal.iterrows()
        ],
    }

    # B. Spatial Pattern Discovery
    max_dt = df["dt"].max()
    cutoff_recent = max_dt - pd.Timedelta(days=180)
    cutoff_prev = max_dt - pd.Timedelta(days=360)

    spatial_rows = []
    for region, r_df in df.groupby("region"):
        recent_cnt = int((r_df["dt"] > cutoff_recent).sum())
        prev_cnt = int(((r_df["dt"] <= cutoff_recent) & (r_df["dt"] > cutoff_prev)).sum())
        change_pct = ((recent_cnt - prev_cnt) / prev_cnt * 100.0) if prev_cnt > 0 else (100.0 if recent_cnt > 0 else 0.0)
        spatial_rows.append({
            "region": region,
            "total_observations": int(len(r_df)),
            "total_population": int(r_df["population_count"].sum()),
            "share_pct": round(len(r_df) / len(df) * 100.0, 1),
            "recent_6m_observations": recent_cnt,
            "prior_6m_observations": prev_cnt,
            "change_pct": round(float(change_pct), 1),
        })
    spatial_rows.sort(key=lambda x: x["total_observations"], reverse=True)
    significant_changes = [r for r in spatial_rows if abs(r["change_pct"]) >= 20.0]

    spatial = {
        "top_region": spatial_rows[0]["region"],
        "top_region_obs": spatial_rows[0]["total_observations"],
        "top_region_share_pct": spatial_rows[0]["share_pct"],
        "region_comparison": spatial_rows,
        "significant_changes": significant_changes,
    }

    # C. Species Pattern Discovery
    df["is_endangered"] = df["conservation_status"].isin(ENDANGERED_STATUSES)
    sp_freq = (
        df.groupby(["species", "conservation_status"], as_index=False)
        .agg(
            observations=("observation_id", "count"),
            population=("population_count", "sum"),
            avg_count=("population_count", "mean"),
        )
        .sort_values("observations", ascending=False)
    )
    end_comp = (
        df.groupby("is_endangered", as_index=False)
        .agg(
            species_count=("species", "nunique"),
            observations=("observation_id", "count"),
            population=("population_count", "sum"),
        )
    )
    endangered_vs_non = []
    for _, r in end_comp.iterrows():
        label = "Endangered & Critically Endangered" if bool(r["is_endangered"]) else "Vulnerable & Least Concern"
        endangered_vs_non.append({
            "category": label,
            "species_count": int(r["species_count"]),
            "observations": int(r["observations"]),
            "population": int(r["population"]),
            "share_pct": round(int(r["observations"]) / len(df) * 100.0, 1),
        })

    species_patterns = {
        "most_common_species": str(sp_freq.iloc[0]["species"]),
        "most_common_count": int(sp_freq.iloc[0]["observations"]),
        "endangered_vs_non": endangered_vs_non,
        "species_frequency": [
            {
                "species": r["species"],
                "conservation_status": r["conservation_status"],
                "observations": int(r["observations"]),
                "population": int(r["population"]),
                "avg_count": round(float(r["avg_count"]), 1),
            }
            for _, r in sp_freq.iterrows()
        ],
    }

    # D. Anomaly Detection (NumPy Z-score on species population counts + monthly volume spikes)
    anomalies: list[dict[str, Any]] = []
    for sp_name, sp_df in df.groupby("species"):
        counts = sp_df["population_count"].to_numpy(dtype=float)
        if len(counts) < 4:
            continue
        mean_val = float(np.mean(counts))
        std_val = float(np.std(counts, ddof=1)) if len(counts) > 1 else 0.0
        if std_val <= 0.0:
            continue
        z_scores = (counts - mean_val) / std_val
        for idx, z in enumerate(z_scores):
            if abs(z) >= 2.0:
                row = sp_df.iloc[idx]
                direction = "Unusually High Count" if z > 0 else "Unusually Low Count"
                anomalies.append({
                    "anomaly_id": f"ANOM-{row['observation_id']}",
                    "type": "Species Group-Size Anomaly",
                    "observation_id": row["observation_id"],
                    "species": sp_name,
                    "region": row["region"],
                    "observation_date": row["observation_date"],
                    "observed_value": int(row["population_count"]),
                    "baseline_mean": round(mean_val, 1),
                    "z_score": round(float(z), 2),
                    "severity": "warning" if abs(z) >= 2.5 else "elevated",
                    "direction": direction,
                    "description": (
                        f"{direction} for {sp_name} in {row['region']} on {row['observation_date']}: "
                        f"observed {int(row['population_count'])} vs species baseline mean {round(mean_val, 1)} "
                        f"(z={round(float(z), 2)}). Observation requires further field investigation."
                    ),
                })

    # Monthly volume anomaly detection
    m_counts = monthly["observations"].to_numpy(dtype=float)
    if len(m_counts) >= 4:
        m_mean = float(np.mean(m_counts))
        m_std = float(np.std(m_counts, ddof=1))
        if m_std > 0:
            for _, m_row in monthly.iterrows():
                z = (float(m_row["observations"]) - m_mean) / m_std
                if abs(z) >= 1.8:
                    direction = "Activity Surge" if z > 0 else "Activity Drop"
                    anomalies.append({
                        "anomaly_id": f"ANOM-VOL-{m_row['year_month']}",
                        "type": "Temporal Volume Anomaly",
                        "observation_id": None,
                        "species": "All Species",
                        "region": "All Monitored Regions",
                        "observation_date": m_row["year_month"],
                        "observed_value": int(m_row["observations"]),
                        "baseline_mean": round(m_mean, 1),
                        "z_score": round(float(z), 2),
                        "severity": "warning" if abs(z) >= 2.2 else "elevated",
                        "direction": direction,
                        "description": (
                            f"Monthly {direction.lower()} detected in {m_row['year_month']}: "
                            f"{int(m_row['observations'])} sightings vs monthly average {round(m_mean, 1)} "
                            f"(z={round(float(z), 2)}). Observation requires further investigation."
                        ),
                    })

    anomalies.sort(key=lambda a: abs(a["z_score"]), reverse=True)

    # E. Conservation Insights & Recommendations
    insights = [
        {
            "title": "Seasonal Visibility & Monitoring Window",
            "category": "Temporal Pattern",
            "summary": (
                f"Observations peak during {temporal['peak_season']} and drop during {temporal['quietest_season']}, "
                f"with {temporal['peak_period']} reaching {temporal['peak_observations']} sightings."
            ),
        },
        {
            "title": "High-Density Regional Corridors",
            "category": "Spatial Pattern",
            "summary": (
                f"{spatial['top_region']} accounts for {spatial['top_region_share_pct']}% of all sightings, "
                f"making it the primary conservation hotspot in the current dataset."
            ),
        },
        {
            "title": "Priority Threatened Species Monitoring",
            "category": "Species Pattern",
            "summary": (
                f"{species_patterns['most_common_species']} leads total observations ({species_patterns['most_common_count']}), "
                f"while Endangered & Critically Endangered taxa represent a critical share of monitoring effort."
            ),
        },
        {
            "title": "Statistical Anomaly Alert Summary",
            "category": "Anomaly Detection",
            "summary": (
                f"{len(anomalies)} statistically significant observation anomalies (|z| >= 1.8) were flagged "
                f"for ecological review and field verification."
            ),
        },
    ]

    recommendations = [
        f"Increase survey frequency in {temporal['quietest_season']} using automated camera traps to verify whether lower counts reflect reduced visibility or habitat shifts.",
        f"Prioritize habitat corridor protection in {spatial['top_region']} and regions showing >20% observation shifts across consecutive 6-month windows.",
        "Conduct targeted field verification for flagged statistical anomalies (unusually large congregations or sudden drops) before drawing ecological conclusions.",
        "Maintain HBase region-indexed scans on Endangered and Critically Endangered species to enable rapid multi-year baseline comparisons.",
    ]

    return {
        "temporal": temporal,
        "spatial": spatial,
        "species": species_patterns,
        "anomalies": anomalies,
        "insights": insights,
        "recommendations": recommendations,
    }


def generate_report(
    records: list[dict[str, Any]],
    report_type: str = "summary",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> dict[str, Any]:
    df = _to_dataframe(records)
    if start_date:
        df = df[df["observation_date"] >= start_date]
    if end_date:
        df = df[df["observation_date"] <= end_date]

    filtered_records = df.drop(columns=["dt", "year", "month", "year_month", "month_name", "season"], errors="ignore").to_dict(orient="records")

    report_meta = {
        "report_type": report_type,
        "start_date": start_date or (str(df["observation_date"].min()) if not df.empty else None),
        "end_date": end_date or (str(df["observation_date"].max()) if not df.empty else None),
        "record_count": len(filtered_records),
    }

    if report_type == "species":
        data = compute_species_analysis(filtered_records)
        rows = data["species_summary"]
    elif report_type == "region":
        data = compute_regions(filtered_records)
        rows = data["regions"]
    elif report_type == "migration":
        data = compute_migration(filtered_records)
        rows = data["movement_records"]
    elif report_type == "conservation":
        dash = compute_dashboard(filtered_records)
        data = {"endangered_overview": dash["endangered_overview"], "insights": dash["conservation_insights"]}
        rows = dash["endangered_overview"]
    elif report_type == "patterns":
        data = compute_patterns(filtered_records)
        rows = data["anomalies"]
    else:
        data = compute_dashboard(filtered_records)
        rows = data["recent_activity"]

    return {
        "meta": report_meta,
        "data": data,
        "table_rows": rows,
    }
