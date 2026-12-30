import datetime
import json
from collections import defaultdict
from typing import Any, Dict, List

from backend.collectors.activities_cache import collect_activities_cache
from backend.collectors.battery_report import collect_battery_report
from backend.collectors.event_logs import collect_event_logs
from backend.collectors.srum_optional import collect_srum_optional
from backend.collectors.system_info import collect_system_info
from backend.collectors.userassist import collect_userassist
from backend.config import (
    ANALYTICS_JSON_PATH,
    LOCAL_TZ_NAME,
    USER_DISPLAY_NAME,
    USER_FULL_NAME,
    YEAR,
)


def fmt_hm(total_seconds: float) -> Dict[str, Any]:
    s = max(0, int(round(total_seconds)))
    days = s // 86400
    rem = s % 86400
    hours_total = s // 3600
    mins_rem = (s % 3600) // 60
    hours_in_day = rem // 3600
    return {
        "seconds": s,
        "hours_total": hours_total,
        "minutes_rem": mins_rem,
        "decimal_hours": round(s / 3600.0, 2),
        "days": days,
        "hours_in_day": hours_in_day,
        "display_hm": f"{hours_total}h {mins_rem}m",
        "display_dhm": f"{days}d {hours_in_day}h {mins_rem}m" if days > 0 else f"{hours_total}h {mins_rem}m",
    }


MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]
MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


def _determine_routine(hourly_active: List[int]) -> Dict[str, Any]:
    total = sum(hourly_active)
    if total <= 0:
        return {
            "label": "Balanced User",
            "classification": "Unavailable",
            "reason": "No hourly screen-on distribution available.",
            "daytime_pct": 0.0,
            "nighttime_pct": 0.0,
            "peak_hour": None,
            "peak_hour_label": "N/A",
        }
    # Daytime: 06:00 - 17:59, Nighttime: 18:00 - 05:59
    morning = sum(hourly_active[5:12])      # 05-11
    afternoon = sum(hourly_active[12:18])   # 12-17
    evening_night = sum(hourly_active[18:24]) + sum(hourly_active[0:5])  # 18-04
    daytime = sum(hourly_active[6:18])
    nighttime = total - daytime

    morning_pct = morning / total
    afternoon_pct = afternoon / total
    night_pct = evening_night / total

    peak_hour = max(range(24), key=lambda h: hourly_active[h])
    if peak_hour == 0:
        peak_label = "12:00 AM"
    elif peak_hour < 12:
        peak_label = f"{peak_hour}:00 AM"
    elif peak_hour == 12:
        peak_label = "12:00 PM"
    else:
        peak_label = f"{peak_hour - 12}:00 PM"

    if night_pct >= 0.48:
        label = "Night Owl"
        reason = f"{round(night_pct * 100, 1)}% of recent recorded screen-on time occurred between 6:00 PM and 5:00 AM."
    elif morning_pct >= 0.42:
        label = "Early Bird"
        reason = f"{round(morning_pct * 100, 1)}% of recent recorded screen-on time occurred between 5:00 AM and 12:00 PM."
    elif afternoon_pct >= 0.42:
        label = "Afternoon Explorer"
        reason = f"{round(afternoon_pct * 100, 1)}% of recent recorded screen-on time occurred between 12:00 PM and 6:00 PM."
    else:
        label = "Balanced User"
        reason = "Your recent recorded activity is spread relatively evenly across morning, afternoon, and night."

    return {
        "label": label,
        "classification": "Recorded",
        "reason": reason,
        "daytime_pct": round((daytime / total) * 100, 1),
        "nighttime_pct": round((nighttime / total) * 100, 1),
        "morning_pct": round(morning_pct * 100, 1),
        "afternoon_pct": round(afternoon_pct * 100, 1),
        "evening_night_pct": round(night_pct * 100, 1),
        "peak_hour": peak_hour,
        "peak_hour_label": peak_label,
    }


def _determine_personality(
    top_apps: List[Dict[str, Any]],
    category_breakdown: List[Dict[str, Any]],
    routine: Dict[str, Any],
    total_active_sec: float,
    covered_days: int,
) -> Dict[str, Any]:
    cat_map = {c["category"]: c["percentage"] for c in category_breakdown}
    dev_pct = cat_map.get("Development", 0.0)
    browse_pct = cat_map.get("Browsing", 0.0)
    ent_pct = cat_map.get("Entertainment", 0.0)
    prod_pct = cat_map.get("Productivity", 0.0)
    comm_pct = cat_map.get("Communication", 0.0)
    is_night = routine.get("label") == "Night Owl"

    if dev_pct >= 15 and is_night:
        title = "The Midnight Developer"
        rule = f"Triggered because Development tools account for {dev_pct}% of foreground focus time and your peak routine is Night Owl."
        desc = "Late nights, open editors, and an HP EliteBook running well past reasonable hours."
    elif browse_pct >= 30 and ent_pct >= 20:
        title = "The Browser & Stream Voyager"
        rule = f"Triggered because Browsing ({browse_pct}%) and Entertainment ({ent_pct}%) together lead your measured foreground usage."
        desc = "Tabs open like constellations, switching seamlessly between Brave, YouTube, and everything in between."
    elif browse_pct >= 35:
        title = "The Browser King"
        rule = f"Triggered because Browsing accounts for {browse_pct}% of your measured foreground focus time."
        desc = "Your browser basically runs the operating system at this point."
    elif prod_pct + dev_pct >= 35:
        title = "The Productivity Architect"
        rule = f"Triggered because Productivity ({prod_pct}%) and Development ({dev_pct}%) combined represent {round(prod_pct + dev_pct, 1)}% of foreground focus time."
        desc = "Focused sessions, AI co-pilots, and building real things."
    elif len(top_apps) >= 5 and top_apps[0]["percentage"] < 30:
        title = "The Multitasking Machine"
        rule = f"Triggered because no single app exceeds 30% of focus time (top app is {top_apps[0]['percentage']}%), showing wide app switching."
        desc = "Always juggling multiple worlds — browser, code, chat, and utilities in constant rotation."
    else:
        title = "The Digital Explorer"
        rule = f"Balanced usage across {len(category_breakdown)} active categories with {covered_days} days of recorded system history."
        desc = "Curious, versatile, and always finding a new corner of Windows 11 to test."

    return {
        "title": title,
        "description": desc,
        "rule": rule,
        "classification": "Estimated",
    }


def _generate_roasts(
    total_active: Dict[str, Any],
    avg_daily_hrs: float,
    top_apps: List[Dict[str, Any]],
    battery: Dict[str, Any],
    events: Dict[str, Any],
    routine: Dict[str, Any],
    downloads: Dict[str, Any],
    drives: List[Dict[str, Any]],
) -> List[Dict[str, str]]:
    roasts: List[Dict[str, str]] = []

    if total_active["days"] >= 20:
        roasts.append({
            "headline": "Your laptop deserves paid leave.",
            "evidence": f"{total_active['display_hm']} of recorded awake time — that's {total_active['days']} full days of staying powered on.",
        })
    elif total_active["hours_total"] > 0:
        roasts.append({
            "headline": "Quietly putting in serious screen hours.",
            "evidence": f"{total_active['display_hm']} recorded across covered days ({avg_daily_hrs:.1f}h/day average).",
        })

    if top_apps:
        t1 = top_apps[0]
        roasts.append({
            "headline": f"{t1['name']} is basically paying rent on your RAM.",
            "evidence": f"Ranked #1 in UserAssist foreground focus with {t1['percentage']}% ({t1['duration']['display_hm']}) of your recent measured focus snapshot.",
        })

    if routine.get("label") == "Night Owl":
        roasts.append({
            "headline": "Your sleep schedule has left the chat.",
            "evidence": f"{routine['nighttime_pct']}% of recent active screen-on time happened between 6 PM and 6 AM (peak hour: {routine['peak_hour_label']}).",
        })

    c_drive = next((d for d in drives if d["drive"] == "C:"), None)
    if c_drive and c_drive["used_percent"] >= 88:
        roasts.append({
            "headline": "Drive C: is holding its breath.",
            "evidence": f"{c_drive['used_gb']} GB used out of {c_drive['total_gb']} GB ({c_drive['used_percent']}% full — only {c_drive['free_gb']} GB free).",
        })

    if downloads.get("files_2026", 0) >= 200:
        roasts.append({
            "headline": "Your Downloads folder is a museum of 'I'll sort this later.'",
            "evidence": f"{downloads['total_files']:,} files totaling {downloads['total_gb']} GB sitting in Downloads.",
        })

    if battery.get("cycles_added", 0) > 20:
        roasts.append({
            "headline": "That battery has seen some things.",
            "evidence": f"Cycle count climbed from {battery['cycle_count_start']} to {battery['cycle_count_end']} (+{battery['cycles_added']} cycles) during the battery report window.",
        })

    if events.get("app_crashes", 0) >= 5:
        roasts.append({
            "headline": "Windows tried its best to keep up with you.",
            "evidence": f"{events['app_crashes']} application crash events logged since October 1, 2026.",
        })

    if not roasts:
        roasts.append({
            "headline": "Honestly? Suspiciously clean behavior.",
            "evidence": "Not enough chaotic system events recorded to properly roast you yet.",
        })

    return roasts[:6]


def run_analytics(refresh: bool = False) -> Dict[str, Any]:
    battery = collect_battery_report(refresh=refresh)
    userassist = collect_userassist()
    events = collect_event_logs(refresh=refresh)
    sysinfo = collect_system_info()
    activities = collect_activities_cache()
    srum = collect_srum_optional()

    # --- 1. Daily Screen-On Time (from Battery Report XML) ---
    daily_map = battery.get("daily", {}) if battery.get("available") else {}
    today = datetime.date.today()
    cutoff = min(today, datetime.date(YEAR, 12, 31))

    heatmap_days: List[Dict[str, Any]] = []
    monthly_totals: Dict[int, Dict[str, Any]] = {
        m: {"month": m, "name": MONTH_NAMES[m - 1], "short": MONTH_SHORT[m - 1], "active_sec": 0, "ac_sec": 0, "dc_sec": 0, "covered_days": 0, "has_reconstructed": False}
        for m in range(1, 13)
    }
    weekday_totals = [0] * 7
    weekday_counts = [0] * 7

    cur_d = datetime.date(YEAR, 1, 1)
    end_d = datetime.date(YEAR, 12, 31)
    covered_days = 0
    recorded_exact_days = 0
    reconstructed_days = 0
    max_day_sec = -1
    max_day_date = None

    while cur_d <= end_d:
        dk = cur_d.strftime("%Y-%m-%d")
        if cur_d > cutoff:
            heatmap_days.append({"date": dk, "active_sec": None, "hours": None, "status": "future"})
        elif dk in daily_map:
            entry = daily_map[dk]
            sec = entry["active_total_sec"]
            status = "reconstructed" if entry["reconstructed"] else "recorded"
            covered_days += 1
            if entry["reconstructed"]:
                reconstructed_days += 1
            else:
                recorded_exact_days += 1
            heatmap_days.append({
                "date": dk,
                "active_sec": sec,
                "hours": round(sec / 3600.0, 2),
                "ac_sec": entry["active_ac_sec"],
                "dc_sec": entry["active_dc_sec"],
                "status": status,
            })
            m = monthly_totals[cur_d.month]
            m["active_sec"] += sec
            m["ac_sec"] += entry["active_ac_sec"]
            m["dc_sec"] += entry["active_dc_sec"]
            m["covered_days"] += 1
            if entry["reconstructed"]:
                m["has_reconstructed"] = True

            # Only count exact daily entries for weekday comparison if we want precision,
            # otherwise fall back to all covered days labeled clearly
            wd = cur_d.weekday()
            weekday_totals[wd] += sec
            weekday_counts[wd] += 1

            if not entry["reconstructed"] and sec > max_day_sec:
                max_day_sec = sec
                max_day_date = dk
        else:
            heatmap_days.append({"date": dk, "active_sec": None, "hours": None, "status": "missing"})
        cur_d += datetime.timedelta(days=1)

    # If no exact daily entries had > 0, pick max across all covered days
    if max_day_date is None and daily_map:
        best_dk, best_val = max(daily_map.items(), key=lambda kv: kv[1]["active_total_sec"])
        max_day_date = best_dk
        max_day_sec = best_val["active_total_sec"]

    total_active_sec = battery.get("total_active_sec", 0) if battery.get("available") else 0
    total_active_fmt = fmt_hm(total_active_sec)
    total_ac_fmt = fmt_hm(battery.get("total_active_ac_sec", 0))
    total_dc_fmt = fmt_hm(battery.get("total_active_dc_sec", 0))

    avg_daily_sec = (total_active_sec / covered_days) if covered_days > 0 else 0
    avg_weekly_sec = avg_daily_sec * 7 if covered_days > 0 else 0
    days_elapsed_in_2026 = (cutoff - datetime.date(YEAR, 1, 1)).days + 1
    coverage_pct = round((covered_days / days_elapsed_in_2026) * 100, 1) if days_elapsed_in_2026 > 0 else 0.0

    # Monthly list
    monthly_list = []
    for m in range(1, 13):
        mt = monthly_totals[m]
        monthly_list.append({
            **mt,
            "hours": round(mt["active_sec"] / 3600.0, 2),
            "display_hm": fmt_hm(mt["active_sec"])["display_hm"],
            "status": "missing" if mt["covered_days"] == 0 else ("reconstructed" if mt["has_reconstructed"] else "recorded"),
        })
    busiest_month = max(monthly_list, key=lambda x: x["active_sec"]) if any(m["active_sec"] > 0 for m in monthly_list) else None

    # Weekday averages
    weekday_list = []
    for i in range(7):
        avg_s = (weekday_totals[i] / weekday_counts[i]) if weekday_counts[i] > 0 else 0
        weekday_list.append({
            "weekday": WEEKDAY_NAMES[i],
            "short": WEEKDAY_NAMES[i][:3],
            "total_sec": weekday_totals[i],
            "avg_sec": round(avg_s),
            "avg_hours": round(avg_s / 3600.0, 2),
            "days_sampled": weekday_counts[i],
        })
    most_active_weekday = max(weekday_list, key=lambda x: x["avg_sec"]) if any(w["avg_sec"] > 0 for w in weekday_list) else None

    # --- 2. Hourly Digital Routine (from battery RecentUsage active intervals) ---
    hourly_active_sec = battery.get("recent_hourly_active_sec", [0] * 24) if battery.get("available") else [0] * 24
    hourly_routine_data = [
        {
            "hour": h,
            "label": f"{h:02d}:00",
            "short": ("12a" if h == 0 else (f"{h}a" if h < 12 else ("12p" if h == 12 else f"{h-12}p"))),
            "active_sec": hourly_active_sec[h],
            "active_minutes": round(hourly_active_sec[h] / 60.0, 1),
        }
        for h in range(24)
    ]
    routine = _determine_routine(hourly_active_sec)

    # --- 3. Foreground Applications (prefer official SRUM durations if exported, else UserAssist FocusTime) ---
    use_srum_apps = bool(srum.get("available") and srum.get("has_foreground_durations") and srum.get("apps"))
    if use_srum_apps:
        app_source_raw = srum.get("apps", [])
        total_focus_sec = float(srum.get("total_focus_sec", 0.0))
        app_source_note = srum.get("note", "Official Windows SRUM foreground durations.")
        app_source_earliest = srum.get("earliest")
        app_source_latest = srum.get("latest")
        app_window_label = "Official Windows SRUM export (foreground duration)"
    else:
        app_source_raw = userassist.get("apps", []) if userassist.get("available") else []
        total_focus_sec = userassist.get("total_focus_sec", 0.0) if userassist.get("available") else 0.0
        app_source_note = userassist.get("note", "")
        app_source_earliest = userassist.get("earliest_focus_exec")
        app_source_latest = userassist.get("latest_focus_exec")
        app_window_label = "UserAssist foreground snapshot (rolling counter, not full-year 2026)"

    apps_formatted = []
    for idx, a in enumerate(app_source_raw, start=1):
        apps_formatted.append({
            "rank": idx,
            "name": a["name"],
            "category": a["category"],
            "focus_ms": a["focus_ms"],
            "focus_sec": a["focus_sec"],
            "duration": fmt_hm(a["focus_sec"]),
            "percentage": a["percentage"],
            "run_count": a["run_count"],
            "focus_count": a["focus_count"],
            "last_executed": a["last_executed"],
            "raw_ids": a["raw_ids"],
        })
    total_focus_fmt = fmt_hm(total_focus_sec)

    # Category Breakdown (from measured foreground focus time)
    cat_sec_map: Dict[str, float] = defaultdict(float)
    cat_app_count: Dict[str, int] = defaultdict(int)
    for a in apps_formatted:
        cat_sec_map[a["category"]] += a["focus_sec"]
        cat_app_count[a["category"]] += 1

    category_breakdown = []
    for cat, sec in sorted(cat_sec_map.items(), key=lambda x: x[1], reverse=True):
        category_breakdown.append({
            "category": cat,
            "seconds": round(sec, 2),
            "duration": fmt_hm(sec),
            "percentage": round((sec / total_focus_sec) * 100, 1) if total_focus_sec > 0 else 0.0,
            "app_count": cat_app_count[cat],
        })

    # Developer Era tools
    dev_apps = [a for a in apps_formatted if a["category"] == "Development"]
    dev_total_sec = sum(a["focus_sec"] for a in dev_apps)
    dev_pct = round((dev_total_sec / total_focus_sec) * 100, 1) if total_focus_sec > 0 else 0.0

    # Productivity vs Entertainment comparison
    prod_sec = cat_sec_map.get("Productivity", 0.0) + cat_sec_map.get("Development", 0.0)
    ent_sec = cat_sec_map.get("Entertainment", 0.0) + cat_sec_map.get("Gaming", 0.0)
    browse_sec = cat_sec_map.get("Browsing", 0.0)
    comm_sec = cat_sec_map.get("Communication", 0.0)
    other_sec = max(0.0, total_focus_sec - (prod_sec + ent_sec + browse_sec + comm_sec))

    # --- 4. Personality & Roasts ---
    personality = _determine_personality(apps_formatted, category_breakdown, routine, total_active_sec, covered_days)
    roasts = _generate_roasts(
        total_active=total_active_fmt,
        avg_daily_hrs=avg_daily_sec / 3600.0,
        top_apps=apps_formatted,
        battery=battery,
        events=events,
        routine=routine,
        downloads=sysinfo.get("downloads", {}),
        drives=sysinfo.get("drives", []),
    )

    # --- 5. Data Availability Report ---
    data_sources_report = [
        {
            "id": "battery_report",
            "name": "Windows Battery Report (powercfg /batteryreport /xml)",
            "status": "available" if battery.get("available") else "unavailable",
            "classification": "Recorded",
            "earliest": battery.get("earliest_record"),
            "latest": battery.get("latest_record"),
            "measures": "Screen-on / active awake time (AC & DC), connected standby, battery cycles & health",
            "limitations": "Weekly intervals before Dec 2026 are evenly distributed (marked Reconstructed). Does not include per-app breakdowns.",
            "foreground_or_system": "System Active (Awake, excludes sleep/shutdown)",
        },
        {
            "id": "userassist",
            "name": "Windows Explorer UserAssist Registry",
            "status": "available" if userassist.get("available") else "unavailable",
            "classification": "Recorded",
            "earliest": userassist.get("earliest_focus_exec") or userassist.get("earliest_last_exec"),
            "latest": userassist.get("latest_focus_exec") or userassist.get("latest_last_exec"),
            "measures": "Per-application foreground focus time (ms), focus count, launch count",
            "limitations": "Windows periodically resets UserAssist counters. Represents a recent foreground-focus snapshot (~6.2h), NOT full-year 2026.",
            "foreground_or_system": "Foreground Application Activity",
        },
        {
            "id": "event_logs",
            "name": "Windows Event Logs (System, Application, Winlogon, Updates, Boot)",
            "status": "available" if events.get("available") else "unavailable",
            "classification": "Recorded",
            "earliest": (events.get("log_ranges", {}).get("Microsoft-Windows-Kernel-Boot/Operational", {}) or {}).get("oldest"),
            "latest": (events.get("log_ranges", {}).get("System", {}) or {}).get("newest"),
            "measures": "Startups, shutdowns, unexpected restarts, crashes, hangs, sleep/wake, Windows updates, uptime",
            "limitations": "System log rolls over (~Dec 11–30 here); Application log covers Oct–Dec; Kernel-Boot & Profile Service cover Jun 5–Dec 30 (OS install date).",
            "foreground_or_system": "System Lifecycle Events",
        },
        {
            "id": "srum",
            "name": "Windows SRUM (SRUDB.dat / powercfg /srumutil)",
            "status": "available" if srum.get("available") else "requires_admin",
            "classification": "Recorded" if srum.get("available") else "Unavailable",
            "earliest": srum.get("earliest"),
            "latest": srum.get("latest"),
            "measures": "30-60 days of official Windows per-app foreground time, energy & network usage",
            "limitations": srum.get("note") if srum.get("available") else "Access denied without Administrator privileges. Optional script scripts/export_srum_admin.bat provided.",
            "foreground_or_system": "Foreground + Background Per-App",
        },
        {
            "id": "activities_cache",
            "name": "Connected Devices Platform (ActivitiesCache.db)",
            "status": "no_durations" if not activities.get("has_foreground_durations") else "available",
            "classification": "Unavailable" if not activities.get("has_foreground_durations") else "Recorded",
            "earliest": None,
            "latest": None,
            "measures": "Windows Timeline / Activity History",
            "limitations": activities.get("note", "No EndTime > StartTime duration rows found."),
            "foreground_or_system": "Consent / Metadata Only",
        },
        {
            "id": "activitywatch",
            "name": "ActivityWatch / Third-Party Trackers",
            "status": "unavailable",
            "classification": "Unavailable",
            "earliest": None,
            "latest": None,
            "measures": "Continuous local window-tracking database",
            "limitations": "Not installed on this machine. Optional local tracker included in tracker/ for accurate 2027 tracking.",
            "foreground_or_system": "Foreground Application Activity",
        },
    ]

    # Longest uptime
    longest_uptime_sec = (events.get("longest_uptime_hours", 0) or 0) * 3600

    # Assemble final payload
    payload: Dict[str, Any] = {
        "schema_version": "1.0",
        "meta": {
            "user_display_name": USER_DISPLAY_NAME,
            "user_full_name": USER_FULL_NAME,
            "year": YEAR,
            "timezone": LOCAL_TZ_NAME,
            "generated_at": datetime.datetime.now().astimezone().isoformat(),
            "cutoff_date": cutoff.isoformat(),
            "data_coverage": {
                "earliest_screen_on": battery.get("earliest_record"),
                "latest_screen_on": battery.get("latest_record"),
                "covered_days": covered_days,
                "exact_daily_days": recorded_exact_days,
                "reconstructed_weekly_days": reconstructed_days,
                "days_elapsed_2026": days_elapsed_in_2026,
                "coverage_percent": coverage_pct,
                "app_focus_window_note": app_window_label,
                "app_focus_earliest": app_source_earliest,
                "app_focus_latest": app_source_latest,
            },
            "hardware": sysinfo.get("hardware", {}),
            "battery_health": battery.get("batteries", [{}])[0] if battery.get("batteries") else None,
        },
        "primary": {
            "screen_time": {
                "total": total_active_fmt,
                "ac": total_ac_fmt,
                "dc": total_dc_fmt,
                "avg_daily": fmt_hm(avg_daily_sec),
                "avg_weekly": fmt_hm(avg_weekly_sec),
                "classification": "Recorded",
                "anomalies_excluded_count": battery.get("anomalies_excluded_count", 0),
                "anomalies_excluded": battery.get("anomalies_excluded", []),
                "note": "Sum of deduplicated ActiveAcTime + ActiveDcTime from Windows Battery Report XML (excludes sleep, standby, shutdown, and corrupted rollup weeks).",
            },
            "foreground_focus": {
                "total": total_focus_fmt,
                "app_count": len(apps_formatted),
                "classification": "Recorded",
                "is_full_year": False,
                "source": "srum" if use_srum_apps else "userassist",
                "note": app_source_note,
            },
            "top_app": apps_formatted[0] if apps_formatted else None,
            "top_10_apps": apps_formatted[:10],
            "all_apps": apps_formatted,
            "most_active_month": busiest_month,
            "most_active_day": {
                "date": max_day_date,
                "duration": fmt_hm(max_day_sec) if max_day_sec >= 0 else None,
                "classification": "Recorded" if max_day_date and not daily_map.get(max_day_date, {}).get("reconstructed") else "Reconstructed",
            } if max_day_date else None,
            "most_active_weekday": most_active_weekday,
            "peak_hour": routine.get("peak_hour_label"),
            "longest_uptime": fmt_hm(longest_uptime_sec),
        },
        "monthly": monthly_list,
        "weekdays": weekday_list,
        "hourly_routine": hourly_routine_data,
        "routine_summary": routine,
        "heatmap": heatmap_days,
        "developer_era": {
            "apps": dev_apps,
            "total": fmt_hm(dev_total_sec),
            "percentage": dev_pct,
            "classification": "Recorded",
            "disclaimer": "Represents measured foreground window focus time for development tools. Not all editor time was necessarily spent actively writing code.",
        },
        "categories": category_breakdown,
        "productivity_vs_entertainment": {
            "productivity_dev": {"seconds": round(prod_sec, 2), "duration": fmt_hm(prod_sec), "percentage": round((prod_sec / total_focus_sec) * 100, 1) if total_focus_sec else 0.0},
            "entertainment_gaming": {"seconds": round(ent_sec, 2), "duration": fmt_hm(ent_sec), "percentage": round((ent_sec / total_focus_sec) * 100, 1) if total_focus_sec else 0.0},
            "browsing": {"seconds": round(browse_sec, 2), "duration": fmt_hm(browse_sec), "percentage": round((browse_sec / total_focus_sec) * 100, 1) if total_focus_sec else 0.0},
            "communication": {"seconds": round(comm_sec, 2), "duration": fmt_hm(comm_sec), "percentage": round((comm_sec / total_focus_sec) * 100, 1) if total_focus_sec else 0.0},
            "other_utilities": {"seconds": round(other_sec, 2), "duration": fmt_hm(other_sec), "percentage": round((other_sec / total_focus_sec) * 100, 1) if total_focus_sec else 0.0},
            "classification": "Recorded",
        },
        "windows_struggles": {
            "startups": events.get("startups_sys", 0),
            "shutdowns": events.get("shutdowns_sys", 0),
            "unexpected_restarts": events.get("unexpected_restarts", 0),
            "sleep_events": events.get("sleep_events", 0),
            "wake_events": events.get("wake_events", 0),
            "app_crashes": events.get("app_crashes", 0),
            "app_hangs": events.get("app_hangs", 0),
            "windows_updates": events.get("windows_updates", 0),
            "profile_logons_since_jun": events.get("profile_logons_since_jun", 0),
            "winlogon_sessions_recent": events.get("winlogon_sessions_recent", 0),
            "longest_uptime": fmt_hm(longest_uptime_sec),
            "current_uptime": fmt_hm((events.get("current_uptime_hours", 0) or 0) * 3600),
            "top_crashing_apps": events.get("top_crashing_apps", []),
            "wer_report_count": sysinfo.get("wer_report_archive_count", 0),
            "crash_dumps_local": sysinfo.get("crash_dumps_local", 0),
            "battery_cycles_added": battery.get("cycles_added", 0),
            "battery_cycle_start": battery.get("cycle_count_start", 0),
            "battery_cycle_end": battery.get("cycle_count_end", 0),
            "log_ranges": events.get("log_ranges", {}),
            "classification": "Recorded",
        },
        "system_storage": {
            "drives": sysinfo.get("drives", []),
            "downloads": sysinfo.get("downloads", {}),
            "classification": "Recorded",
        },
        "personality": personality,
        "roasts": roasts,
        "data_sources": data_sources_report,
    }

    ANALYTICS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(ANALYTICS_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    return payload


if __name__ == "__main__":
    res = run_analytics(refresh=False)
    print(f"Screen-on time: {res['primary']['screen_time']['total']['display_hm']} ({res['primary']['screen_time']['total']['days']} days)")
    print(f"Covered days: {res['meta']['data_coverage']['covered_days']} / {res['meta']['data_coverage']['days_elapsed_2026']} ({res['meta']['data_coverage']['coverage_percent']}%)")
    print(f"Foreground focus snapshot: {res['primary']['foreground_focus']['total']['display_hm']} across {res['primary']['foreground_focus']['app_count']} apps")
    print("Top 5 apps:")
    for a in res["primary"]["top_10_apps"][:5]:
        print(f"  #{a['rank']} {a['name']}: {a['duration']['display_hm']} ({a['percentage']}%) [{a['category']}]")
