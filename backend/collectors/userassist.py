import codecs
import datetime
import json
import os
import re
import struct
import winreg
from pathlib import Path
from typing import Any, Dict, List

from backend.config import APP_NAME_OVERRIDES, YEAR, categorize_app

KNOWN_FOLDERS = {
    "{6D809377-6AF0-444B-8957-A3773F02200E}": r"C:\Program Files",
    "{7C5A40EF-A0FB-4BFC-874A-C0F2E0B9FA8E}": r"C:\Program Files (x86)",
    "{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}": r"C:\Windows\System32",
    "{F38BF404-1D43-42F2-9305-67DE0B28FC23}": r"C:\Windows",
    "{B4BFCC3A-DB2C-424C-B029-7FE99A87C641}": os.path.expandvars(r"%USERPROFILE%\Desktop"),
    "{374DE290-123F-4565-9164-39C4925E467B}": os.path.expandvars(r"%USERPROFILE%\Downloads"),
}


def filetime_to_dt(ft: int) -> datetime.datetime | None:
    if not ft or ft <= 0:
        return None
    try:
        dt_utc = datetime.datetime(1601, 1, 1, tzinfo=datetime.timezone.utc) + datetime.timedelta(microseconds=ft // 10)
        return dt_utc.astimezone()
    except Exception:
        return None


def _resolve_friendly_name(raw_name: str) -> str:
    lower = raw_name.lower().strip()
    if lower in APP_NAME_OVERRIDES:
        return APP_NAME_OVERRIDES[lower]

    # Expand known folder GUIDs
    expanded = raw_name
    for guid, path in KNOWN_FOLDERS.items():
        if raw_name.startswith(guid):
            expanded = raw_name.replace(guid, path)
            break

    # Check executable basename
    if expanded.lower().endswith((".exe", ".lnk")):
        base = os.path.basename(expanded)
        base_lower = base.lower()
        if base_lower in APP_NAME_OVERRIDES:
            return APP_NAME_OVERRIDES[base_lower]
        # Clean up exe name
        stem = os.path.splitext(base)[0]
        if len(stem) >= 2:
            # Split camel/snake/hyphen nicely only if messy
            if stem.islower() or "_" in stem:
                stem = stem.replace("_", " ").title()
            return stem

    # Check UWP PackageFamilyName!AppId pattern
    if "!" in raw_name:
        pkg = raw_name.split("!")[0]
        pkg_clean = pkg.split("_")[0]
        pkg_clean = re.sub(r"^[0-9A-Za-z]+\.", "", pkg_clean) if pkg_clean.count(".") >= 1 else pkg_clean
        pkg_clean = pkg_clean.replace("-", " ").replace(".", " ")
        if pkg_clean:
            return pkg_clean

    # Check Brave/Chrome PWA _crx_<id>
    if "_crx_" in lower:
        m = re.search(r"([a-z]+)\._crx_([a-z0-9]+)", lower)
        if m:
            browser, app_id = m.group(1).title(), m.group(2)
            resolved = _lookup_pwa_name(app_id)
            if resolved:
                return f"{resolved} ({browser} App)"
            return f"{browser} Web App"

    # Strip Windows prefix noise
    if lower.startswith("microsoft."):
        return raw_name[10:].replace(".", " ")
    return raw_name


def _lookup_pwa_name(app_id_prefix: str) -> str | None:
    """Read-only lookup of installed Brave/Chrome Web App manifest name by ID prefix."""
    search_roots = [
        Path(os.path.expandvars(r"%LOCALAPPDATA%\BraveSoftware\Brave-Browser\User Data\Default\Web Applications")),
        Path(os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\User Data\Default\Web Applications")),
    ]
    for root in search_roots:
        if not root.exists():
            continue
        for pref_name in ("Manifest Resources", "_crx_"):
            sub = root / pref_name
            if not sub.exists():
                continue
            for child in sub.iterdir():
                if child.name.lower().startswith(app_id_prefix.lower()):
                    # Try reading any shortcut or folder metadata without touching user history
                    ico = list(child.glob("*.ico"))
                    if ico:
                        return None
    # Known common Chromium PWA IDs
    known_pwas = {
        "agimnkijcamfeangaknmldooml": "YouTube",
        "mjoklplbddpnokjaffbmgbkkgg": "WhatsApp Web",
        "hnpfjngllnobngcgfapefoaidbinmjnm": "WhatsApp Web",
        "fmgjjmmmlfnkbppncabfkddbjimcfncm": "Gmail",
        "fhihpiojkbmbpdjeoajapmgkhlnakfjf": "Google Sheets",
        "mpnpojknpmmopombnjdcgaaiekajbnjb": "Google Docs",
        "aghbiahbpaijignceidepookljebhfak": "Google Drive",
        "cadlkienfkclaiaibeoongdcgmdikeeg": "ChatGPT",
    }
    for k, v in known_pwas.items():
        if k.startswith(app_id_prefix.lower()):
            return v
    return None


def collect_userassist() -> Dict[str, Any]:
    base = r"Software\Microsoft\Windows\CurrentVersion\Explorer\UserAssist"
    raw_items: List[Dict[str, Any]] = []
    merged: Dict[str, Dict[str, Any]] = {}

    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, base) as bk:
            i = 0
            while True:
                try:
                    sub_name = winreg.EnumKey(bk, i)
                    i += 1
                except OSError:
                    break
                count_path = f"{base}\\{sub_name}\\Count"
                try:
                    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, count_path) as ck:
                        j = 0
                        while True:
                            try:
                                name_rot, data, _ = winreg.EnumValue(ck, j)
                                j += 1
                            except OSError:
                                break
                            decoded = codecs.decode(name_rot, "rot_13")
                            if decoded.startswith("UEME_"):
                                continue
                            if not isinstance(data, bytes) or len(data) < 72:
                                continue
                            run_count = struct.unpack_from("<I", data, 4)[0]
                            focus_count = struct.unpack_from("<I", data, 8)[0]
                            focus_ms = struct.unpack_from("<I", data, 12)[0]
                            ft = struct.unpack_from("<Q", data, 60)[0]
                            last_dt = filetime_to_dt(ft)
                            last_iso = last_dt.isoformat() if last_dt else None

                            friendly = _resolve_friendly_name(decoded)
                            category = categorize_app(friendly, decoded)
                            entry = {
                                "raw_id": decoded,
                                "name": friendly,
                                "category": category,
                                "run_count": run_count,
                                "focus_count": focus_count,
                                "focus_ms": focus_ms,
                                "focus_sec": round(focus_ms / 1000.0, 2),
                                "last_executed": last_iso,
                                "last_year": last_dt.year if last_dt else None,
                            }
                            raw_items.append(entry)

                            # Aggregate entries resolving to the same friendly app name
                            agg_key = friendly.lower()
                            if agg_key not in merged:
                                merged[agg_key] = {
                                    "name": friendly,
                                    "category": category,
                                    "raw_ids": [decoded],
                                    "run_count": run_count,
                                    "focus_count": focus_count,
                                    "focus_ms": focus_ms,
                                    "focus_sec": round(focus_ms / 1000.0, 2),
                                    "last_executed": last_iso,
                                }
                            else:
                                m = merged[agg_key]
                                m["raw_ids"].append(decoded)
                                m["run_count"] += run_count
                                m["focus_count"] += focus_count
                                m["focus_ms"] += focus_ms
                                m["focus_sec"] = round(m["focus_ms"] / 1000.0, 2)
                                if last_iso and (not m["last_executed"] or last_iso > m["last_executed"]):
                                    m["last_executed"] = last_iso
                except OSError:
                    pass
    except OSError as e:
        return {"available": False, "reason": str(e)}

    # Sort by foreground focus time (NOT launch count!)
    apps_with_focus = [v for v in merged.values() if v["focus_ms"] > 0]
    apps_with_focus.sort(key=lambda x: x["focus_ms"], reverse=True)

    # Compute percentages of measured foreground usage
    total_focus_ms = sum(a["focus_ms"] for a in apps_with_focus)
    for a in apps_with_focus:
        a["percentage"] = round((a["focus_ms"] / total_focus_ms) * 100, 2) if total_focus_ms > 0 else 0.0

    # Date ranges
    all_dates = [x["last_executed"] for x in raw_items if x["last_executed"]]
    focus_dates = [x["last_executed"] for x in raw_items if x["focus_ms"] > 0 and x["last_executed"]]

    return {
        "available": True,
        "source_name": "Windows Explorer UserAssist Registry",
        "classification": "Recorded",
        "note": (
            "UserAssist stores foreground focus time in milliseconds accumulated by Windows Explorer. "
            "Windows periodically resets these counters, so this represents a recent foreground-focus "
            "snapshot rather than the entire 2026 calendar year."
        ),
        "total_raw_entries": len(raw_items),
        "apps_with_focus_count": len(apps_with_focus),
        "total_focus_ms": total_focus_ms,
        "total_focus_sec": round(total_focus_ms / 1000.0, 2),
        "earliest_last_exec": min(all_dates) if all_dates else None,
        "latest_last_exec": max(all_dates) if all_dates else None,
        "earliest_focus_exec": min(focus_dates) if focus_dates else None,
        "latest_focus_exec": max(focus_dates) if focus_dates else None,
        "apps": apps_with_focus,
    }
