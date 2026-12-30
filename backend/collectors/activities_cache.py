import datetime
import glob
import os
import shutil
import sqlite3
import tempfile
from typing import Any, Dict, List


def collect_activities_cache() -> Dict[str, Any]:
    """
    Read-only inspection of Windows Connected Devices Platform ActivitiesCache.db.
    On Windows 11 24H2+/26300 with Activity History disabled, this typically stores
    only privacy consent / encrypted settings rows without foreground app durations.
    """
    cdp = os.path.expandvars(r"%LOCALAPPDATA%\ConnectedDevicesPlatform")
    if not os.path.isdir(cdp):
        return {
            "available": False,
            "reason": "ConnectedDevicesPlatform directory not found",
            "has_foreground_durations": False,
        }

    databases: List[Dict[str, Any]] = []
    total_rows = 0
    rows_with_duration = 0

    for db_path in sorted(glob.glob(os.path.join(cdp, "*", "ActivitiesCache.db"))):
        folder = os.path.basename(os.path.dirname(db_path))
        tmp_path = os.path.join(tempfile.gettempdir(), f"ww26_ac_{folder}.db")
        try:
            shutil.copy2(db_path, tmp_path)
            conn = sqlite3.connect(f"file:{tmp_path}?mode=ro", uri=True)
            cur = conn.cursor()
            cnt = cur.execute("SELECT COUNT(*) FROM Activity").fetchone()[0]
            dur_cnt = cur.execute("SELECT COUNT(*) FROM Activity WHERE EndTime > StartTime AND StartTime > 0").fetchone()[0]
            rng = cur.execute("SELECT MIN(StartTime), MAX(StartTime) FROM Activity WHERE StartTime > 0").fetchone()
            types = cur.execute("SELECT ActivityType, COUNT(*) FROM Activity GROUP BY ActivityType").fetchall()
            conn.close()
            try:
                os.remove(tmp_path)
            except Exception:
                pass
            total_rows += cnt
            rows_with_duration += dur_cnt
            databases.append({
                "folder": folder,
                "rows": cnt,
                "rows_with_duration": dur_cnt,
                "earliest": datetime.datetime.fromtimestamp(rng[0]).isoformat() if rng and rng[0] else None,
                "latest": datetime.datetime.fromtimestamp(rng[1]).isoformat() if rng and rng[1] else None,
                "activity_types": {str(t[0]): t[1] for t in types},
            })
        except Exception as e:
            databases.append({"folder": folder, "error": str(e)})

    return {
        "available": True,
        "source_name": "Windows Connected Devices Platform (ActivitiesCache.db)",
        "classification": "Unavailable" if rows_with_duration == 0 else "Recorded",
        "total_rows": total_rows,
        "rows_with_duration": rows_with_duration,
        "has_foreground_durations": rows_with_duration > 0,
        "databases": databases,
        "note": (
            "No foreground app duration records (EndTime > StartTime) were found; "
            "rows consist of consent, settings, and encrypted metadata entries."
            if rows_with_duration == 0
            else f"Found {rows_with_duration} records with foreground durations."
        ),
    }
