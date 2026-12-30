import csv
import datetime
import os
import re
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.config import APP_NAME_OVERRIDES, SRUM_CSV_PATH, YEAR, categorize_app


def _clean_srum_app_name(app_id: str) -> str:
    raw = (app_id or "").strip()
    if not raw:
        return "Unknown App"
    low = raw.lower()
    if low in APP_NAME_OVERRIDES:
        return APP_NAME_OVERRIDES[low]

    # Strip Windows device path prefix like \Device\HarddiskVolume3\...
    if "\\" in raw:
        base = os.path.basename(raw)
        if base.lower() in APP_NAME_OVERRIDES:
            return APP_NAME_OVERRIDES[base.lower()]
        stem = os.path.splitext(base)[0]
        if stem:
            return stem.replace("_", " ")

    # UWP PackageFamilyName!AppId
    if "!" in raw:
        pkg = raw.split("!")[0].split("_")[0]
        pkg = re.sub(r"^[0-9A-Za-z]+\.", "", pkg)
        return pkg.replace("-", " ").replace(".", " ").strip() or raw

    return raw


def _parse_ts(val: str) -> Optional[datetime.datetime]:
    s = (val or "").strip()
    if not s:
        return None
    for fmt in (
        "%Y-%m-%d:%H:%M:%S.%f",
        "%Y-%m-%d:%H:%M:%S",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%dT%H:%M:%S.%fZ",
        "%Y-%m-%dT%H:%M:%SZ",
        "%Y-%m-%dT%H:%M:%S",
    ):
        try:
            dt = datetime.datetime.strptime(s, fmt)
            if fmt.endswith("Z"):
                dt = dt.replace(tzinfo=datetime.timezone.utc).astimezone()
            return dt
        except ValueError:
            continue
    try:
        return datetime.datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone()
    except Exception:
        return None


def _find_col(headers: List[str], candidates: List[str]) -> Optional[str]:
    low_map = {h.strip().lower(): h for h in headers}
    for c in candidates:
        if c.lower() in low_map:
            return low_map[c.lower()]
    for c in candidates:
        cl = c.lower()
        for hl, orig in low_map.items():
            if cl in hl:
                return orig
    return None


def _safe_float(val: Any) -> float:
    try:
        s = str(val).strip().replace(",", "")
        if not s:
            return 0.0
        return float(s)
    except Exception:
        return 0.0


def collect_srum_optional(csv_path: Path = SRUM_CSV_PATH) -> Dict[str, Any]:
    """
    Parse an optional Administrator-exported `powercfg /srumutil /csv` file.

    Strict accuracy rules:
    - Never converts CPU/energy consumption into screen time or foreground hours.
    - Only populates `apps` with foreground durations when a genuine duration column
      is present in the exported CSV schema.
    - Filters records strictly to calendar year 2026 in local time.
    """
    if not csv_path.exists() or csv_path.stat().st_size == 0:
        return {
            "available": False,
            "requires_admin": True,
            "has_foreground_durations": False,
            "source_name": "Windows SRUM (SRUDB.dat / powercfg /srumutil)",
            "classification": "Unavailable",
            "reason": (
                "Direct access to C:\\Windows\\System32\\sru\\SRUDB.dat and powercfg /srumutil "
                "requires Administrator privileges. Run scripts\\export_srum_admin.bat as Administrator "
                "to unlock official Windows SRUM history."
            ),
        }

    headers: List[str] = []
    rows_2026 = 0
    total_rows = 0
    timestamps: List[datetime.datetime] = []

    app_dur_sec: Dict[str, float] = defaultdict(float)
    app_energy_mj: Dict[str, float] = defaultdict(float)
    app_samples: Dict[str, int] = defaultdict(int)
    app_last_ts: Dict[str, str] = {}
    app_raw_ids: Dict[str, set] = defaultdict(set)

    try:
        with open(csv_path, "r", encoding="utf-8-sig", errors="replace") as f:
            reader = csv.DictReader(f)
            headers = [h.strip() for h in (reader.fieldnames or []) if h]
            app_col = _find_col(headers, ["AppId", "Application", "AppName", "ExeName", "Package"])
            ts_col = _find_col(headers, ["TimeStamp", "Timestamp", "LocalTime", "DateTime"])
            dur_col = _find_col(
                headers,
                [
                    "ForegroundDuration",
                    "ForegroundTime",
                    "FgDuration",
                    "ForegroundSeconds",
                    "ForegroundMs",
                    "ScreenOnDuration",
                    "ActiveDuration",
                ],
            )
            energy_col = _find_col(
                headers,
                ["TotalEnergyConsumption", "EnergyConsumption", "CPUEnergyConsumption"],
            )
            screen_col = _find_col(headers, ["ScreenOn", "IsScreenOn"])

            dur_is_ms = bool(dur_col and ("ms" in dur_col.lower() or "milli" in dur_col.lower()))
            if not app_col:
                return {
                    "available": False,
                    "requires_admin": True,
                    "has_foreground_durations": False,
                    "source_name": "Windows SRUM (powercfg /srumutil CSV export)",
                    "classification": "Unavailable",
                    "headers": headers,
                    "reason": "Exported SRUM CSV does not contain an AppId column.",
                }

            for row in reader:
                total_rows += 1
                raw_app = (row.get(app_col) or "").strip()
                if not raw_app or raw_app.lower() in ("total", "summary", "unknown"):
                    continue

                dt = _parse_ts(row.get(ts_col, "")) if ts_col else None
                if dt is not None:
                    if dt.year != YEAR:
                        continue
                    timestamps.append(dt)
                rows_2026 += 1

                # Skip explicitly ScreenOn=FALSE rows if ScreenOn flag exists
                if screen_col:
                    sv = str(row.get(screen_col, "")).strip().lower()
                    if sv in ("0", "false", "no"):
                        continue

                friendly = _clean_srum_app_name(raw_app)
                app_samples[friendly] += 1
                app_raw_ids[friendly].add(raw_app)
                if dt is not None:
                    iso = dt.isoformat()
                    if friendly not in app_last_ts or iso > app_last_ts[friendly]:
                        app_last_ts[friendly] = iso

                if dur_col:
                    val = _safe_float(row.get(dur_col))
                    if val > 0:
                        sec = (val / 1000.0) if dur_is_ms else val
                        app_dur_sec[friendly] += sec

                if energy_col:
                    ev = _safe_float(row.get(energy_col))
                    if ev > 0:
                        app_energy_mj[friendly] += ev

    except Exception as e:
        return {
            "available": False,
            "requires_admin": True,
            "has_foreground_durations": False,
            "reason": f"Failed to parse srumutil.csv: {e}",
        }

    earliest = min(timestamps).isoformat() if timestamps else None
    latest = max(timestamps).isoformat() if timestamps else None

    has_durations = sum(app_dur_sec.values()) > 0
    apps_out: List[Dict[str, Any]] = []
    if has_durations:
        total_sec = sum(app_dur_sec.values())
        for name, sec in sorted(app_dur_sec.items(), key=lambda x: x[1], reverse=True):
            raw_list = sorted(app_raw_ids[name])
            apps_out.append({
                "name": name,
                "category": categorize_app(name, raw_list[0] if raw_list else ""),
                "raw_ids": raw_list,
                "run_count": 0,
                "focus_count": app_samples[name],
                "focus_ms": round(sec * 1000),
                "focus_sec": round(sec, 2),
                "percentage": round((sec / total_sec) * 100, 2) if total_sec > 0 else 0.0,
                "last_executed": app_last_ts.get(name),
            })

    # Energy summary (never converted to hours!)
    top_energy = []
    total_energy = sum(app_energy_mj.values())
    if total_energy > 0:
        for name, mj in sorted(app_energy_mj.items(), key=lambda x: x[1], reverse=True)[:15]:
            top_energy.append({
                "name": name,
                "energy_mj": round(mj, 1),
                "share_percent": round((mj / total_energy) * 100, 2),
                "samples": app_samples[name],
            })

    return {
        "available": True,
        "requires_admin": True,
        "has_foreground_durations": has_durations,
        "source_name": "Windows SRUM (powercfg /srumutil CSV export)",
        "classification": "Recorded",
        "total_rows": total_rows,
        "rows_2026": rows_2026,
        "headers": headers,
        "earliest": earliest,
        "latest": latest,
        "duration_column": dur_col,
        "energy_column": energy_col,
        "total_focus_sec": round(sum(app_dur_sec.values()), 2),
        "apps": apps_out,
        "top_energy_apps": top_energy,
        "note": (
            f"Parsed {rows_2026} official SRUM 2026 rows with verified foreground duration column ({dur_col})."
            if has_durations
            else (
                f"Parsed {rows_2026} official SRUM 2026 energy rows ({energy_col or 'no duration column'}). "
                "Energy consumption is NOT converted into screen-on or foreground hours."
            )
        ),
    }
