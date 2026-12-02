"""Generate a realistic synthetic wildlife observation dataset (180+ records)
for demonstration of temporal, spatial, species, migration, and anomaly patterns.
All records and coordinates are synthetic demonstration data.
"""

import csv
import os
import random
from datetime import date, timedelta

random.seed(42)

SPECIES_CATALOG = [
    {
        "species": "Asian Elephant",
        "scientific_name": "Elephas maximus",
        "status": "Endangered",
        "code": "ELE",
        "count_range": (2, 18),
        "regions": ["Western Ghats", "Kaziranga Reserve", "Corbett Foothills", "Eastern Plains"],
        "activities": ["Migration", "Foraging", "Watering", "Resting"],
    },
    {
        "species": "Bengal Tiger",
        "scientific_name": "Panthera tigris tigris",
        "status": "Endangered",
        "code": "TIG",
        "count_range": (1, 4),
        "regions": ["Sundarbans Delta", "Corbett Foothills", "Central Highlands", "Kaziranga Reserve"],
        "activities": ["Territorial Patrol", "Resting", "Watering", "Migration"],
    },
    {
        "species": "Indian Leopard",
        "scientific_name": "Panthera pardus fusca",
        "status": "Vulnerable",
        "code": "LEO",
        "count_range": (1, 3),
        "regions": ["Western Ghats", "Central Highlands", "Corbett Foothills", "Eastern Plains"],
        "activities": ["Territorial Patrol", "Resting", "Foraging"],
    },
    {
        "species": "Indian Rhinoceros",
        "scientific_name": "Rhinoceros unicornis",
        "status": "Vulnerable",
        "code": "RHI",
        "count_range": (1, 7),
        "regions": ["Kaziranga Reserve", "Eastern Plains"],
        "activities": ["Grazing", "Watering", "Resting", "Migration"],
    },
    {
        "species": "Spotted Deer",
        "scientific_name": "Axis axis",
        "status": "Least Concern",
        "code": "DEE",
        "count_range": (8, 42),
        "regions": ["Central Highlands", "Corbett Foothills", "Western Ghats", "Eastern Plains"],
        "activities": ["Grazing", "Foraging", "Watering", "Migration"],
    },
    {
        "species": "Sloth Bear",
        "scientific_name": "Melursus ursinus",
        "status": "Vulnerable",
        "code": "BEA",
        "count_range": (1, 4),
        "regions": ["Central Highlands", "Western Ghats", "Eastern Plains"],
        "activities": ["Foraging", "Resting", "Territorial Patrol"],
    },
    {
        "species": "Gaur",
        "scientific_name": "Bos gaurus",
        "status": "Vulnerable",
        "code": "GAU",
        "count_range": (4, 22),
        "regions": ["Western Ghats", "Central Highlands", "Eastern Plains"],
        "activities": ["Grazing", "Migration", "Watering", "Resting"],
    },
    {
        "species": "Indian Peafowl",
        "scientific_name": "Pavo cristatus",
        "status": "Least Concern",
        "code": "PEA",
        "count_range": (3, 16),
        "regions": ["Central Highlands", "Western Ghats", "Corbett Foothills", "Eastern Plains"],
        "activities": ["Foraging", "Nesting", "Resting"],
    },
    {
        "species": "Gharial",
        "scientific_name": "Gavialis gangeticus",
        "status": "Critically Endangered",
        "code": "GHA",
        "count_range": (1, 6),
        "regions": ["Corbett Foothills", "Eastern Plains"],
        "activities": ["Resting", "Nesting", "Watering"],
    },
]

# Sample/synthetic region hubs and sub-locations (clearly labeled as demonstration coordinates)
REGION_LOCATIONS = {
    "Western Ghats": [
        ("Kabini Corridor Sector A", 11.9416, 76.3422),
        ("Bandipur Grassland Zone", 11.6694, 76.6295),
        ("Nagarhole Riverbank", 12.0315, 76.1204),
        ("Mudumalai Ridge", 11.5623, 76.5341),
    ],
    "Kaziranga Reserve": [
        ("Bagori Wetland Range", 26.5775, 93.1711),
        ("Kohora Central Basin", 26.5882, 93.4018),
        ("Agoratoli Floodplain", 26.6521, 93.5129),
    ],
    "Sundarbans Delta": [
        ("Sajnekhali Mangrove Creek", 22.1243, 88.8312),
        ("Sudhanyakhali Watch Zone", 22.0981, 88.7985),
        ("Dobanki Estuary", 21.9884, 88.7542),
    ],
    "Corbett Foothills": [
        ("Dhikala Savanna", 29.5300, 78.7747),
        ("Bijrani Sal Woodland", 29.4718, 79.0924),
        ("Ramganga River Bend", 29.5122, 78.8911),
    ],
    "Central Highlands": [
        ("Kanha Meadow Sector", 22.3345, 80.6115),
        ("Bandhavgarh Bamboo Belt", 23.7225, 81.0243),
        ("Pench Buffer Corridor", 21.7412, 79.3105),
    ],
    "Eastern Plains": [
        ("Similipal Plateau", 21.9301, 86.3402),
        ("Satkosia Gorge Basin", 20.5318, 84.8124),
        ("Bhitarkanika Marsh", 20.7155, 86.8671),
    ],
}


def generate_records() -> list[dict]:
    records = []
    obs_counter = 1

    # 1. Create tracked individual/group animal IDs that migrate across seasons/regions
    tracked_animals = [
        ("ANI-ELE-01", "Asian Elephant", [
            ("2024-02-14", "Western Ghats", 8, "Foraging"),
            ("2024-05-19", "Central Highlands", 9, "Migration"),
            ("2024-08-22", "Eastern Plains", 7, "Watering"),
            ("2024-11-10", "Western Ghats", 10, "Migration"),
            ("2025-02-18", "Western Ghats", 11, "Foraging"),
            ("2025-06-12", "Central Highlands", 9, "Migration"),
            ("2025-10-05", "Western Ghats", 12, "Watering"),
            ("2026-02-11", "Western Ghats", 10, "Foraging"),
            ("2026-06-20", "Central Highlands", 11, "Migration"),
        ]),
        ("ANI-ELE-02", "Asian Elephant", [
            ("2024-03-08", "Kaziranga Reserve", 6, "Watering"),
            ("2024-07-15", "Eastern Plains", 7, "Migration"),
            ("2024-12-03", "Kaziranga Reserve", 6, "Foraging"),
            ("2025-04-21", "Corbett Foothills", 8, "Migration"),
            ("2025-09-14", "Kaziranga Reserve", 7, "Grazing"),
            ("2026-03-19", "Eastern Plains", 8, "Migration"),
            ("2026-08-27", "Kaziranga Reserve", 9, "Watering"),
        ]),
        ("ANI-TIG-01", "Bengal Tiger", [
            ("2024-01-20", "Corbett Foothills", 2, "Territorial Patrol"),
            ("2024-05-04", "Central Highlands", 2, "Migration"),
            ("2024-10-18", "Corbett Foothills", 3, "Resting"),
            ("2025-01-25", "Corbett Foothills", 2, "Territorial Patrol"),
            ("2025-07-09", "Central Highlands", 2, "Migration"),
            ("2025-11-28", "Corbett Foothills", 3, "Watering"),
            ("2026-04-14", "Central Highlands", 2, "Migration"),
            ("2026-09-21", "Corbett Foothills", 3, "Territorial Patrol"),
        ]),
        ("ANI-TIG-02", "Bengal Tiger", [
            ("2024-04-11", "Sundarbans Delta", 1, "Territorial Patrol"),
            ("2024-09-02", "Eastern Plains", 2, "Migration"),
            ("2025-03-16", "Sundarbans Delta", 2, "Watering"),
            ("2025-08-19", "Eastern Plains", 2, "Migration"),
            ("2026-01-30", "Sundarbans Delta", 2, "Territorial Patrol"),
        ]),
        ("ANI-RHI-01", "Indian Rhinoceros", [
            ("2024-02-05", "Kaziranga Reserve", 4, "Grazing"),
            ("2024-07-23", "Eastern Plains", 5, "Migration"),
            ("2024-11-19", "Kaziranga Reserve", 4, "Watering"),
            ("2025-03-11", "Kaziranga Reserve", 5, "Grazing"),
            ("2025-08-05", "Eastern Plains", 4, "Migration"),
            ("2026-02-24", "Kaziranga Reserve", 5, "Resting"),
        ]),
        ("ANI-GAU-01", "Gaur", [
            ("2024-01-12", "Western Ghats", 14, "Grazing"),
            ("2024-06-18", "Central Highlands", 12, "Migration"),
            ("2024-12-09", "Western Ghats", 15, "Grazing"),
            ("2025-05-29", "Central Highlands", 13, "Migration"),
            ("2025-11-04", "Western Ghats", 16, "Watering"),
            ("2026-05-15", "Central Highlands", 14, "Migration"),
        ]),
        ("ANI-DEE-01", "Spotted Deer", [
            ("2024-03-14", "Central Highlands", 24, "Grazing"),
            ("2024-08-11", "Eastern Plains", 22, "Migration"),
            ("2025-01-17", "Central Highlands", 28, "Grazing"),
            ("2025-07-26", "Western Ghats", 20, "Migration"),
            ("2026-01-08", "Central Highlands", 26, "Foraging"),
            ("2026-07-19", "Eastern Plains", 24, "Migration"),
        ]),
    ]

    species_lookup = {s["species"]: s for s in SPECIES_CATALOG}

    for animal_id, sp_name, sightings in tracked_animals:
        sp = species_lookup[sp_name]
        for obs_date, region, count, activity in sightings:
            loc_name, base_lat, base_lon = random.choice(REGION_LOCATIONS[region])
            records.append({
                "observation_id": f"OBS-{obs_counter:04d}",
                "animal_id": animal_id,
                "species": sp_name,
                "scientific_name": sp["scientific_name"],
                "region": region,
                "location": loc_name,
                "latitude": round(base_lat + random.uniform(-0.04, 0.04), 4),
                "longitude": round(base_lon + random.uniform(-0.04, 0.04), 4),
                "observation_date": obs_date,
                "population_count": count,
                "conservation_status": sp["status"],
                "activity_type": activity,
            })
            obs_counter += 1

    # 2. Generate seasonal baseline observations across 2024-01 to 2026-10
    # Winter/Dry seasons (Nov-Mar) and Post-monsoon (Oct-Nov) have higher visibility/observations
    start_dt = date(2024, 1, 1)
    end_dt = date(2026, 11, 20)
    total_days = (end_dt - start_dt).days

    # Bias weights per month to produce clear seasonal trends
    month_weights = {
        1: 1.35, 2: 1.45, 3: 1.3, 4: 1.0, 5: 0.9, 6: 0.65,
        7: 0.55, 8: 0.6, 9: 0.85, 10: 1.2, 11: 1.45, 12: 1.4,
    }

    target_additional = 140
    generated = 0
    while generated < target_additional:
        rand_day = start_dt + timedelta(days=random.randint(0, total_days))
        if random.random() > month_weights[rand_day.month] / 1.5:
            continue

        sp = random.choices(
            SPECIES_CATALOG,
            weights=[18, 14, 12, 11, 22, 10, 12, 14, 6],
            k=1,
        )[0]
        region = random.choice(sp["regions"])
        loc_name, base_lat, base_lon = random.choice(REGION_LOCATIONS[region])
        animal_num = random.randint(3, 14)
        animal_id = f"ANI-{sp['code']}-{animal_num:02d}"
        min_c, max_c = sp["count_range"]
        pop_count = random.randint(min_c, max_c)
        activity = random.choice(sp["activities"])

        records.append({
            "observation_id": f"OBS-{obs_counter:04d}",
            "animal_id": animal_id,
            "species": sp["species"],
            "scientific_name": sp["scientific_name"],
            "region": region,
            "location": loc_name,
            "latitude": round(base_lat + random.uniform(-0.06, 0.06), 4),
            "longitude": round(base_lon + random.uniform(-0.06, 0.06), 4),
            "observation_date": rand_day.isoformat(),
            "population_count": pop_count,
            "conservation_status": sp["status"],
            "activity_type": activity,
        })
        obs_counter += 1
        generated += 1

    # 3. Inject deliberate statistical anomalies (unusual spikes / drops) for Pattern Discovery testing
    anomalies = [
        # Sudden high congregation of Spotted Deer & Asian Elephant in Central Highlands (2026-03)
        ("ANI-DEE-09", "Spotted Deer", "Central Highlands", "2026-03-11", 86, "Migration"),
        ("ANI-ELE-08", "Asian Elephant", "Central Highlands", "2026-03-18", 34, "Watering"),
        ("ANI-GAU-07", "Gaur", "Western Ghats", "2025-11-19", 48, "Grazing"),
        # Unusual late-year spike in Kaziranga Reserve
        ("ANI-RHI-06", "Indian Rhinoceros", "Kaziranga Reserve", "2026-10-14", 19, "Migration"),
        # Unusually low/isolated single sightings in Sundarbans or spike
        ("ANI-TIG-08", "Bengal Tiger", "Sundarbans Delta", "2026-10-22", 8, "Territorial Patrol"),
    ]
    for animal_id, sp_name, region, obs_date, count, activity in anomalies:
        sp = species_lookup[sp_name]
        loc_name, base_lat, base_lon = REGION_LOCATIONS[region][0]
        records.append({
            "observation_id": f"OBS-{obs_counter:04d}",
            "animal_id": animal_id,
            "species": sp_name,
            "scientific_name": sp["scientific_name"],
            "region": region,
            "location": loc_name,
            "latitude": round(base_lat + 0.012, 4),
            "longitude": round(base_lon - 0.015, 4),
            "observation_date": obs_date,
            "population_count": count,
            "conservation_status": sp["status"],
            "activity_type": activity,
        })
        obs_counter += 1

    # Sort by date ascending and reassign sequential observation IDs for neatness
    records.sort(key=lambda r: (r["observation_date"], r["animal_id"]))
    for idx, rec in enumerate(records, start=1):
        rec["observation_id"] = f"OBS-{idx:04d}"

    out_path = os.path.join(os.path.dirname(__file__), "wildlife_observations_sample.csv")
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
    with open(out_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)

    print(f"Generated {len(records)} synthetic wildlife observations at {out_path}")


if __name__ == "__main__":
    generate_records()
