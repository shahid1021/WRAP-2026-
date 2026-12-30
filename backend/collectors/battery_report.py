import datetime
import re
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List, Tuple

from backend.config import BATTERY_XML_PATH, YEAR

ISO_DUR_RE = re.compile(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?")


def parse_iso_duration(s: str | None) -> int:
    if not s:
        return 0
    m = ISO_DUR_RE.match(s)
    if not m:
        return 0
    days, hrs, mins, secs = (int(x) if x else 0 for x in m.groups())
    return days * 86400 + hrs * 3600 + mins * 60 + secs


def parse_local_dt(s: str | None) -> datetime.datetime | None:
    if not s:
        return None
    try:
        # Format like '2026-12-29T18:29:59'
        return datetime.datetime.fromisoformat(s.replace("Z", ""))
    except Exception:
        return None


def refresh_battery_report(output_path: Path = BATTERY_XML_PATH) -> bool:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        res = subprocess.run(
            ["powercfg", "/batteryreport", "/xml", "/output", str(output_path)],
            capture_output=True,
            text=True,
            timeout=30,
        )
        return res.returncode == 0 and output_path.exists()
    except Exception:
        return output_path.exists()


def _deduplicate_history_entries(entries: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    Windows battery-report.xml History contains weekly summary intervals followed by
    daily intervals for the most recent week. We must:
      1. Exclude physically impossible Windows rollup anomalies (active time > interval wall-clock duration).
      2. Never double-count overlapping intervals (prefer daily over weekly when they overlap).
    """
    parsed = []
    anomalies: List[Dict[str, Any]] = []
    for e in entries:
        sdt = parse_local_dt(e.get("local_start"))
        edt = parse_local_dt(e.get("local_end"))
        if not sdt or not edt or edt <= sdt:
            continue
        if sdt.year != YEAR and edt.year != YEAR:
            continue
        span_sec = (edt - sdt).total_seconds()
        tot_sec = e["active_ac_sec"] + e["active_dc_sec"]
        # Physical sanity check: a laptop cannot be active for more seconds than elapsed wall-clock time
        if tot_sec > span_sec * 1.01:
            anomalies.append({
                "local_start": e.get("local_start"),
                "local_end": e.get("local_end"),
                "span_hours": round(span_sec / 3600.0, 2),
                "reported_active_hours": round(tot_sec / 3600.0, 2),
                "reason": "Windows battery-report rollup anomaly: reported active time exceeds elapsed wall-clock duration.",
            })
            continue
        parsed.append({**e, "_sdt": sdt, "_edt": edt, "_span": span_sec})

    # Sort by start time, then shorter span first (prefer daily over weekly)
    parsed.sort(key=lambda x: (x["_sdt"], x["_span"]))

    # Keep daily entries (span <= 26h) and keep weekly entries only for portions not covered by daily entries
    daily = [x for x in parsed if x["_span"] <= 26 * 3600]
    weekly = [x for x in parsed if x["_span"] > 26 * 3600]

    kept: List[Dict[str, Any]] = []
    for d in daily:
        if any(abs((d["_sdt"] - k["_sdt"]).total_seconds()) < 60 and abs((d["_edt"] - k["_edt"]).total_seconds()) < 60 for k in kept):
            continue
        kept.append(d)

    for w in weekly:
        overlap = 0.0
        for d in daily:
            s = max(w["_sdt"], d["_sdt"])
            e = min(w["_edt"], d["_edt"])
            if e > s:
                overlap += (e - s).total_seconds()
        if w["_span"] > 0 and overlap / w["_span"] > 0.5:
            continue
        kept.append(w)

    kept.sort(key=lambda x: x["_sdt"])
    for k in kept:
        k.pop("_sdt", None)
        k.pop("_edt", None)
        k.pop("_span", None)
    return kept, anomalies


def distribute_to_daily(entries: List[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    """
    Distribute HistoryEntry active seconds proportionally by exact wall-clock overlap
    with each calendar day in YEAR (prevents Monday double-stacking!).
    Daily entries (<= 26h) are marked reconstructed=False; multi-day entries reconstructed=True.
    """
    daily_map: Dict[str, Dict[str, Any]] = {}
    for e in entries:
        sdt = parse_local_dt(e["local_start"])
        edt = parse_local_dt(e["local_end"])
        if not sdt or not edt or edt <= sdt:
            continue
        ac_sec = e["active_ac_sec"]
        dc_sec = e["active_dc_sec"]
        tot_sec = ac_sec + dc_sec
        cs_sec = e["cs_ac_sec"] + e["cs_dc_sec"]
        total_span = (edt - sdt).total_seconds()
        is_multi_day = total_span > 26 * 3600

        if not is_multi_day:
            dk = sdt.strftime("%Y-%m-%d")
            if sdt.year != YEAR:
                continue
            bucket = daily_map.setdefault(dk, {
                "date": dk,
                "active_ac_sec": 0,
                "active_dc_sec": 0,
                "active_total_sec": 0,
                "cs_total_sec": 0,
                "reconstructed": False,
                "source_granularity": "daily",
            })
            bucket["active_ac_sec"] += ac_sec
            bucket["active_dc_sec"] += dc_sec
            bucket["active_total_sec"] += tot_sec
            bucket["cs_total_sec"] += cs_sec
        else:
            # Weight proportionally by exact seconds of the interval falling on each calendar date
            cur = sdt
            while cur < edt:
                next_midnight = datetime.datetime.combine(cur.date() + datetime.timedelta(days=1), datetime.time.min)
                seg_end = min(edt, next_midnight)
                weight = (seg_end - cur).total_seconds() / total_span
                if cur.year == YEAR:
                    dk = cur.strftime("%Y-%m-%d")
                    bucket = daily_map.setdefault(dk, {
                        "date": dk,
                        "active_ac_sec": 0,
                        "active_dc_sec": 0,
                        "active_total_sec": 0,
                        "cs_total_sec": 0,
                        "reconstructed": True,
                        "source_granularity": "weekly_distributed",
                    })
                    bucket["active_ac_sec"] += round(ac_sec * weight)
                    bucket["active_dc_sec"] += round(dc_sec * weight)
                    bucket["active_total_sec"] += round(tot_sec * weight)
                    bucket["cs_total_sec"] += round(cs_sec * weight)
                    bucket["reconstructed"] = True
                    bucket["source_granularity"] = "weekly_distributed"
                cur = seg_end

    return daily_map


def collect_battery_report(refresh: bool = False) -> Dict[str, Any]:
    if refresh or not BATTERY_XML_PATH.exists():
        refresh_battery_report(BATTERY_XML_PATH)

    if not BATTERY_XML_PATH.exists():
        return {
            "available": False,
            "reason": "powercfg /batteryreport XML not generated",
        }

    tree = ET.parse(BATTERY_XML_PATH)
    root = tree.getroot()
    ns_uri = root.tag.split("}")[0].strip("{") if "}" in root.tag else ""
    ns = {"b": ns_uri} if ns_uri else {}

    def findall(path: str):
        return root.findall(path, ns) if ns else root.findall(path.replace("b:", ""))

    def findtext(parent, tag: str) -> str:
        el = parent.find(f"b:{tag}", ns) if ns else parent.find(tag)
        return el.text.strip() if el is not None and el.text else ""

    # System & battery meta
    sys_el = root.find("b:SystemInformation", ns) if ns else root.find("SystemInformation")
    report_el = root.find("b:ReportInformation", ns) if ns else root.find("ReportInformation")
    batteries = []
    for bat in findall(".//b:Batteries/b:Battery"):
        design_cap = int(findtext(bat, "DesignCapacity") or 0)
        full_cap = int(findtext(bat, "FullChargeCapacity") or 0)
        cycle_cnt = int(findtext(bat, "CycleCount") or 0)
        health_pct = round((full_cap / design_cap) * 100, 1) if design_cap > 0 else None
        batteries.append({
            "id": findtext(bat, "Id"),
            "manufacturer": findtext(bat, "Manufacturer"),
            "design_capacity_mwh": design_cap,
            "full_charge_capacity_mwh": full_cap,
            "cycle_count": cycle_cnt,
            "health_percent": health_pct,
        })

    raw_history = []
    for h in findall(".//b:History/b:HistoryEntry"):
        a = h.attrib
        ac_sec = parse_iso_duration(a.get("ActiveAcTime"))
        dc_sec = parse_iso_duration(a.get("ActiveDcTime"))
        cs_ac = parse_iso_duration(a.get("CsAcTime"))
        cs_dc = parse_iso_duration(a.get("CsDcTime"))
        # Guard against corrupted uint64 overflow values (> 365 days in a single entry)
        max_reasonable = 31 * 86400
        if ac_sec > max_reasonable:
            ac_sec = 0
        if dc_sec > max_reasonable:
            dc_sec = 0
        raw_history.append({
            "local_start": a.get("LocalStartDate", ""),
            "local_end": a.get("LocalEndDate", ""),
            "active_ac_sec": ac_sec,
            "active_dc_sec": dc_sec,
            "cs_ac_sec": cs_ac if cs_ac <= max_reasonable else 0,
            "cs_dc_sec": cs_dc if cs_dc <= max_reasonable else 0,
            "cycle_count": int(a.get("CycleCount") or 0),
            "full_charge_capacity": int(a.get("FullChargeCapacity") or 0),
            "design_capacity": int(a.get("DesignCapacity") or 0),
        })

    dedup_history, anomalies = _deduplicate_history_entries(raw_history)
    daily_map = distribute_to_daily(dedup_history)

    total_ac_sec = sum(e["active_ac_sec"] for e in dedup_history)
    total_dc_sec = sum(e["active_dc_sec"] for e in dedup_history)
    total_active_sec = total_ac_sec + total_dc_sec
    total_cs_sec = sum(e["cs_ac_sec"] + e["cs_dc_sec"] for e in dedup_history)

    # Parse RecentUsage (exact hourly distribution for recent days)
    recent_usage = []
    hourly_active_sec = [0] * 24
    for u in findall(".//b:RecentUsage/b:UsageEntry"):
        a = u.attrib
        entry_type = a.get("EntryType", "")
        local_ts = a.get("LocalTimestamp", "")
        dur_raw = int(a.get("Duration") or 0)
        # Duration in XML is in 100-ns ticks (Windows FILETIME delta); guard against uint64 underflow
        if dur_raw <= 0 or dur_raw > 7 * 86400 * 10_000_000:
            dur_sec = 0.0
        else:
            dur_sec = dur_raw / 10_000_000.0
        recent_usage.append({
            "local_timestamp": local_ts,
            "entry_type": entry_type,
            "ac": a.get("Ac") == "1",
            "duration_sec": round(dur_sec, 1),
        })
        if entry_type == "Active" and dur_sec > 0:
            dt = parse_local_dt(local_ts)
            if dt and dt.year == YEAR:
                rem = dur_sec
                cur = dt
                while rem > 0:
                    next_hr = (cur.replace(minute=0, second=0, microsecond=0) + datetime.timedelta(hours=1))
                    chunk = min(rem, (next_hr - cur).total_seconds())
                    hourly_active_sec[cur.hour] += chunk
                    rem -= chunk
                    cur = next_hr

    earliest = dedup_history[0]["local_start"] if dedup_history else None
    latest = dedup_history[-1]["local_end"] if dedup_history else None

    cycle_start = dedup_history[0]["cycle_count"] if dedup_history else 0
    cycle_end = dedup_history[-1]["cycle_count"] if dedup_history else 0

    return {
        "available": True,
        "source_name": "Windows Battery Report (powercfg /batteryreport /xml)",
        "classification": "Recorded",
        "earliest_record": earliest,
        "latest_record": latest,
        "raw_entry_count": len(raw_history),
        "dedup_entry_count": len(dedup_history),
        "anomalies_excluded": anomalies,
        "anomalies_excluded_count": len(anomalies),
        "total_active_ac_sec": total_ac_sec,
        "total_active_dc_sec": total_dc_sec,
        "total_active_sec": total_active_sec,
        "total_cs_sec": total_cs_sec,
        "cycle_count_start": cycle_start,
        "cycle_count_end": cycle_end,
        "cycles_added": max(0, cycle_end - cycle_start),
        "batteries": batteries,
        "history": dedup_history,
        "daily": daily_map,
        "recent_usage_count": len(recent_usage),
        "recent_hourly_active_sec": [round(x) for x in hourly_active_sec],
        "report_generated": findtext(report_el, "LocalScanTime") if report_el is not None else "",
        "computer_name": findtext(sys_el, "ComputerName") if sys_el is not None else "",
        "system_manufacturer": findtext(sys_el, "SystemManufacturer") if sys_el is not None else "",
        "system_product_name": findtext(sys_el, "SystemProductName") if sys_el is not None else "",
        "os_build": findtext(sys_el, "OSBuild") if sys_el is not None else "",
    }
