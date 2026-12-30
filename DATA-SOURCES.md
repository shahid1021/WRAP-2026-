# Data Sources Availability Report — Windows Wrapped 2026

Generated from read-only inspection of `JARVIS` (`HP EliteBook 840 G6`, Windows 11 Pro Build `26300`, installed `2026-06-05`, timezone `Asia/Kolkata` UTC+05:30).

| Data Source | Accessible | Earliest | Latest | What It Measures | Classification | Limitations |
|---|---|---|---|---|---|---|
| **Windows Battery Report** (`powercfg /batteryreport /xml`) | Yes (no admin) | 2026-03-16 | 2026-12-29 | Active awake screen-on time (AC & DC), connected standby, battery cycles & health | **Recorded** (daily Dec 21–29) / **Reconstructed** (weekly Mar 16–Dec 20) | 4 corrupted weekly rollup anomalies where reported active hours exceeded elapsed wall-clock hours were detected and excluded (Mar/Apr/Jun/Aug spikes). No per-app breakdown. |
| **UserAssist Registry** (`HKCU\...\Explorer\UserAssist`) | Yes (no admin) | 2026-07-09 (last exec) | 2026-12-30 | Per-application foreground focus time (`FocusTime` ms), focus count, launch count | **Recorded** | Windows periodically resets/rolls over UserAssist counters. Represents a recent rolling snapshot (**6h 14m across 37 apps**), **not** the entire 2026 calendar year. |
| **Windows Event Logs** (`System`, `Application`, `Kernel-Boot`, `User Profile Service`, `Winlogon`, `WindowsUpdateClient`) | Yes (no admin) | 2026-06-05 | 2026-12-30 | Startups, shutdowns, unexpected restarts, sleep/wake, app crashes, app hangs, profile logons, uptime | **Recorded** | `System` log retains ~19 days (Dec 11–30). `Application` retains ~90 days (Oct 1–Dec 30). `Kernel-Boot` and `User Profile Service` retain from OS install (Jun 5–Dec 30). |
| **Windows SRUM** (`SRUDB.dat` / `powercfg /srumutil`) | No (requires Admin) | — | — | 30–60 days of official Windows per-app foreground time, energy & network usage | **Unavailable** | Access denied without Administrator privileges. Optional script `scripts/export_srum_admin.bat` included. |
| **SleepStudy** (`powercfg /sleepstudy`) | No (requires Admin) | — | — | Modern Standby & power state transitions | **Unavailable** | Requires elevated Command Prompt. |
| **Connected Devices Platform** (`ActivitiesCache.db`) | Yes (no admin) | 2023-02-21 | 2026-12-30 | Windows Timeline / Activity History | **Unavailable** (no duration rows) | 847 rows found, 0 rows with `EndTime > StartTime`. Contains only privacy consent & encrypted metadata entries. |
| **ActivityWatch / 3rd-Party Trackers** | Not installed | — | — | Continuous local window tracking | **Unavailable** | Optional lightweight tracker provided in `tracker/screen_tracker.py` for 2027. |
| **Storage & Downloads Metadata** | Yes (no admin) | 2026 | 2026 | Drive capacities, Downloads file count & total size | **Recorded** | Metadata only; file contents are never read. |

## Strict Data Integrity Notes

- **Screen-on time** (Battery Report `ActiveAcTime + ActiveDcTime`) is never mixed with **foreground app time** (UserAssist) or **system uptime** (Event Logs).
- **Missing days** (Jan 1–Mar 15, Oct 19–26, and the 4 excluded rollup-anomaly weeks) are rendered with a separate dashed "Missing Data" visual state in the heatmap — never silently zeroed or fabricated.
- **Physical sanity check**: Every daily bucket in the final dataset is ≤ 24.0 hours (`0` days > 24h).
- **No extrapolation**: The 6h 14m UserAssist foreground focus snapshot is never multiplied or annualized to pretend it represents 2,058h of app usage.
