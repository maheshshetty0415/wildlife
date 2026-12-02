"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

# Load .env from project root or backend directory if present
load_dotenv(PROJECT_ROOT / ".env")
load_dotenv(BASE_DIR / ".env")


class Settings:
    DATA_MODE: str = os.getenv("DATA_MODE", "demo").strip().lower()
    HBASE_HOST: str = os.getenv("HBASE_HOST", "localhost").strip()
    HBASE_THRIFT_PORT: int = int(os.getenv("HBASE_THRIFT_PORT", "9090"))
    HBASE_TABLE_PREFIX: str = os.getenv("HBASE_TABLE_PREFIX", "").strip()
    HBASE_TIMEOUT_MS: int = int(os.getenv("HBASE_TIMEOUT_MS", "5000"))

    SAMPLE_CSV_PATH: Path = BASE_DIR / "data" / "wildlife_observations_sample.csv"
    DEMO_STORE_PATH: Path = Path(
        os.getenv("DEMO_STORE_PATH", str(BASE_DIR / "data" / "demo_active_store.json"))
    )
    NOTIFICATION_DB_PATH: Path = Path(
        os.getenv("NOTIFICATION_DB_PATH", str(BASE_DIR / "data" / "notifications.db"))
    )
    FRONTEND_DIST_DIR: Path = Path(
        os.getenv("FRONTEND_DIST_DIR", str(PROJECT_ROOT / "frontend" / "dist"))
    )
    SERVE_FRONTEND: bool = os.getenv("SERVE_FRONTEND", "false").strip().lower() == "true"
    AUTO_INIT_HBASE: bool = os.getenv("AUTO_INIT_HBASE", "false").strip().lower() == "true"
    AUTO_SEED_IF_EMPTY: bool = os.getenv("AUTO_SEED_IF_EMPTY", "false").strip().lower() == "true"

    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
        ).split(",")
        if origin.strip()
    ]


settings = Settings()
