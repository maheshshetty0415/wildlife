"""Pydantic schemas and validation rules for wildlife observations and API payloads."""

from datetime import date
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


CONSERVATION_STATUSES = (
    "Critically Endangered",
    "Endangered",
    "Vulnerable",
    "Near Threatened",
    "Least Concern",
)

ACTIVITY_TYPES = (
    "Foraging",
    "Migration",
    "Resting",
    "Nesting",
    "Watering",
    "Territorial Patrol",
    "Grazing",
)


class WildlifeObservationBase(BaseModel):
    animal_id: str = Field(..., min_length=2, max_length=64, examples=["ANI-ELE-01"])
    species: str = Field(..., min_length=2, max_length=100, examples=["Asian Elephant"])
    scientific_name: str = Field(..., min_length=2, max_length=120, examples=["Elephas maximus"])
    region: str = Field(..., min_length=2, max_length=100, examples=["Western Ghats"])
    location: str = Field(..., min_length=2, max_length=150, examples=["Kabini Corridor Sector A"])
    latitude: float = Field(..., ge=-90.0, le=90.0, examples=[11.9416])
    longitude: float = Field(..., ge=-180.0, le=180.0, examples=[76.3422])
    observation_date: str = Field(..., examples=["2026-03-15"])
    population_count: int = Field(..., ge=1, le=100000, examples=[12])
    conservation_status: Literal[
        "Critically Endangered",
        "Endangered",
        "Vulnerable",
        "Near Threatened",
        "Least Concern",
    ]
    activity_type: str = Field(..., min_length=2, max_length=60, examples=["Foraging"])

    @field_validator("observation_date")
    @classmethod
    def validate_iso_date(cls, value: str) -> str:
        try:
            date.fromisoformat(value.strip())
        except ValueError as exc:
            raise ValueError("observation_date must be a valid YYYY-MM-DD date") from exc
        return value.strip()

    @field_validator("animal_id", "species", "scientific_name", "region", "location", "activity_type")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned


class WildlifeObservationCreate(WildlifeObservationBase):
    observation_id: Optional[str] = Field(default=None, max_length=64)


class WildlifeObservationUpdate(BaseModel):
    animal_id: Optional[str] = Field(default=None, min_length=2, max_length=64)
    species: Optional[str] = Field(default=None, min_length=2, max_length=100)
    scientific_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    region: Optional[str] = Field(default=None, min_length=2, max_length=100)
    location: Optional[str] = Field(default=None, min_length=2, max_length=150)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    observation_date: Optional[str] = None
    population_count: Optional[int] = Field(default=None, ge=1, le=100000)
    conservation_status: Optional[
        Literal[
            "Critically Endangered",
            "Endangered",
            "Vulnerable",
            "Near Threatened",
            "Least Concern",
        ]
    ] = None
    activity_type: Optional[str] = Field(default=None, min_length=2, max_length=60)

    @field_validator("observation_date")
    @classmethod
    def validate_optional_date(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        try:
            date.fromisoformat(value.strip())
        except ValueError as exc:
            raise ValueError("observation_date must be a valid YYYY-MM-DD date") from exc
        return value.strip()


class WildlifeObservation(WildlifeObservationBase):
    observation_id: str
    hbase_row_key: Optional[str] = None


class ModeSwitchRequest(BaseModel):
    mode: Literal["demo", "hbase"]
    hbase_host: Optional[str] = None
    hbase_thrift_port: Optional[int] = Field(default=None, ge=1, le=65535)


class HBaseInitRequest(BaseModel):
    hbase_host: Optional[str] = None
    hbase_thrift_port: Optional[int] = Field(default=None, ge=1, le=65535)


class NotificationPreferencesUpdate(BaseModel):
    analytics: Optional[bool] = None
    conservation: Optional[bool] = None
    hbase: Optional[bool] = None
    data_management: Optional[bool] = None
