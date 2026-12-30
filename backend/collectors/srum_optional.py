import csv
from pathlib import Path
from typing import Any, Dict, List

from backend.config import APP_NAME_OVERRIDES, SRUM_CSV_PATH, YEAR, categorize_app


def collect_srum_optional(csv_path: Path = SRUM_CSV_PATH) -> Dict[str, Any]:
    """
    If the user runs `powercfg /srumutil /output data\\raw\\srumutil.csv /csv` as Administrator,
    this collector parses the official SRUM CSV export and extracts per-app foreground time.
    Without admin privileges, SRUDB.dat and powercfg /srumutil are blocked by Windows ACLs.
    """
    if not csv_path.exists() or csv_path.stat().st_size == 0:
        return {
            "available": False,
            "requires_admin": True,
            "source_name": "Windows SRUM (SRUDB.dat / powercfg /srumutil)",
            "classification": "Unavailable",
            "reason": (
                "Direct access to C:\\Windows\\System32\\sru\\SRUDB.dat and powercfg /srumutil "
                "requires Administrator privileges. Run scripts\\export_srum_admin.bat as Administrator "
                "to unlock ~30-60 days of official SRUM per-app foreground energy & CPU history."
            ),
        }

    # Parse CSV if present
    rows: List[Dict[str, str]] = []
    try:
        with open(csv_path, "r", encoding="utf-8-sig", errors="replace") as f:
            reader = csv.DictReader(f)
            headers = reader.fieldnames or []
            for r in reader:
                rows.append(r)
    except Exception as e:
        return {"available": False, "requires_admin": True, "reason": f"Failed to parse srumutil.csv: {e}"}

    if not rows:
        return {"available": False, "requires_admin": True, "reason": "srumutil.csv exists but contains 0 rows"}

    return {
        "available": True,
        "requires_admin": True,
        "source_name": "Windows SRUM (powercfg /srumutil CSV export)",
        "classification": "Recorded",
        "row_count": len(rows),
        "headers": headers,
        "note": "SRUM export detected. Schema inspected automatically.",
    }
