import json
import sqlite3
from pathlib import Path
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.analytics import run_analytics
from backend.config import ANALYTICS_JSON_PATH, BASE_DIR, TRACKER_DB_PATH

app = FastAPI(title="Windows Wrapped 2026 API", version="1.0.0")

# Localhost-only CORS for Vite dev server & local frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)


def _load_or_build() -> Dict[str, Any]:
    if ANALYTICS_JSON_PATH.exists():
        try:
            with open(ANALYTICS_JSON_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return run_analytics(refresh=False)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "windows-wrapped-2026"}


@app.get("/api/wrapped")
def get_wrapped():
    return _load_or_build()


@app.post("/api/refresh")
def refresh_data():
    try:
        return run_analytics(refresh=True)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Refresh failed: {e}")


@app.get("/api/data-sources")
def get_data_sources():
    data = _load_or_build()
    return {
        "coverage": data.get("meta", {}).get("data_coverage"),
        "sources": data.get("data_sources", []),
    }


@app.get("/api/tracker/status")
def tracker_status():
    if not TRACKER_DB_PATH.exists():
        return {"installed": True, "has_data": False, "rows": 0, "total_tracked_sec": 0}
    try:
        conn = sqlite3.connect(f"file:{TRACKER_DB_PATH}?mode=ro", uri=True)
        cur = conn.cursor()
        cnt, tot = cur.execute("SELECT COUNT(*), COALESCE(SUM(duration_sec), 0) FROM app_usage").fetchone()
        conn.close()
        return {"installed": True, "has_data": cnt > 0, "rows": cnt, "total_tracked_sec": round(tot, 1)}
    except Exception as e:
        return {"installed": True, "has_data": False, "error": str(e)}


# Serve built React frontend in production mode (offline-ready!)
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.exists() and candidate.is_file():
            return FileResponse(str(candidate))
        index_file = FRONTEND_DIST / "index.html"
        if index_file.exists():
            return FileResponse(str(index_file))
        raise HTTPException(status_code=404, detail="Frontend not built yet")
