import json
from pathlib import Path

p = Path("data/processed/wrapped_2026.json")
d = json.loads(p.read_text(encoding="utf-8"))

print("=== SCREEN TIME VALIDATION ===")
st = d["primary"]["screen_time"]
print(f"Total: {st['total']['display_hm']} ({st['total']['display_dhm']})")
print(f"  AC Active: {st['ac']['display_hm']} | DC Active: {st['dc']['display_hm']}")
print(f"  Avg daily: {st['avg_daily']['display_hm']} | Avg weekly: {st['avg_weekly']['display_hm']}")
cov = d["meta"]["data_coverage"]
print(f"  Range: {cov['earliest_screen_on']} -> {cov['latest_screen_on']}")
print(f"  Covered: {cov['covered_days']} / {cov['days_elapsed_2026']} ({cov['coverage_percent']}%)")
print(f"  Exact daily days: {cov['exact_daily_days']} | Reconstructed weekly days: {cov['reconstructed_weekly_days']}")

print("\n=== MONTHLY BREAKDOWN ===")
for m in d["monthly"]:
    if m["covered_days"] > 0:
        avg = m["hours"] / m["covered_days"]
        print(f"  {m['short']}: {m['display_hm']:>8s} | days={m['covered_days']:2d} | avg={avg:5.2f}h/d | {m['status']}")

print("\n=== SANITY CHECK (>24h/day?) ===")
bad = [h for h in d["heatmap"] if h["hours"] is not None and h["hours"] > 24.0]
print(f"  Days > 24h: {len(bad)}")
for b in bad[:5]:
    print("   ", b)

print("\n=== TOP 10 APPS (USERASSIST FOCUS TIME) ===")
for a in d["primary"]["top_10_apps"]:
    print(f"  #{a['rank']:2d} {a['name']:30s} {a['duration']['display_hm']:>7s} ({a['percentage']:5.2f}%) [{a['category']}]")

print("\n=== DIGITAL ROUTINE ===")
r = d["routine_summary"]
print(f"  Label: {r['label']} | Peak: {r['peak_hour_label']} | Day: {r['daytime_pct']}% | Night: {r['nighttime_pct']}%")
print(f"  Reason: {r['reason']}")

print("\n=== WINDOWS STRUGGLES ===")
ws = d["windows_struggles"]
for k in ("startups", "shutdowns", "unexpected_restarts", "sleep_events", "wake_events", "app_crashes", "app_hangs", "windows_updates", "profile_logons_since_jun", "battery_cycles_added", "wer_report_count"):
    print(f"  {k}: {ws[k]}")
print(f"  longest_uptime: {ws['longest_uptime']['display_hm']}")
print("  top_crashing_apps:", ws["top_crashing_apps"][:5])

print("\n=== PERSONALITY & ROASTS ===")
print(" ", d["personality"]["title"], "|", d["personality"]["rule"])
for ro in d["roasts"]:
    print("  *", ro["headline"], "—", ro["evidence"])
