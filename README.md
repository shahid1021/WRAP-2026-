# Windows Wrapped 2026 — Shahid

A 100% local, privacy-first interactive storytelling app inspired by Spotify Wrapped and Windows 11 Fluent Design. It analyzes real historical usage recovered from this Windows 11 laptop — **zero fabricated data, zero hardcoded statistics, zero cloud uploads**.

## Quick Launch

Double-click **`Start-Windows-Wrapped.bat`**.

It automatically:
1. Checks Python dependencies (`fastapi`, `uvicorn`, etc.).
2. Collects & validates real Windows usage statistics (`python -m backend.analytics`).
3. Builds the React frontend if `frontend/dist` is not present.
4. Starts the local FastAPI server strictly on `http://127.0.0.1:8000` and opens your browser.

To refresh data later: run **`Refresh-Data.bat`** (or click **Refresh Data** inside the app).  
To stop the server: run **`Stop-Windows-Wrapped.bat`**.

## Controls

- **Arrow keys / Scroll wheel / Swipe**: Navigate scenes
- **Spacebar**: Play / pause auto-play mode
- **F**: Toggle fullscreen
- **Top progress bar**: Jump directly to any of the 14 scenes
- **Coverage badge**: Open the full Dashboard & Data Transparency modal
- **Sound icon**: Optional gentle ambient audio (disabled until you click)
- **Scene 13**: Export your summary card as a high-resolution PNG

## Optional: Accurate 2027 Tracking

Want complete, exact per-app foreground hours for 2027? Run the optional lightweight tracker:

```powershell
python tracker\screen_tracker.py --tray
```

- Records **only** the foreground executable name, category, timestamps, and duration into `data/tracker.db`.
- No keystrokes, no clipboard, no screenshots, no browser URLs, no startup registration.
- To delete collected tracker data: `python tracker\screen_tracker.py --delete-data`.

## Optional: Unlock SRUM Data (Admin)

Windows restricts `C:\Windows\System32\sru\SRUDB.dat` and `powercfg /srumutil` to Administrators. If you wish to unlock ~30–60 days of official Windows per-app energy & foreground data:

1. Right-click `scripts\export_srum_admin.bat` → **Run as administrator**.
2. Run **`Refresh-Data.bat`**.

## Troubleshooting

- **Backend not reachable**: Make sure port `8000` isn't blocked or already in use. Run `Stop-Windows-Wrapped.bat` then `Start-Windows-Wrapped.bat`.
- **No frontend build**: Run `cd frontend && npm install && npm run build`.
- **Privacy**: Everything in `data/` (raw XML, caches, SQLite DBs, JSON reports) is listed in `.gitignore`. Do not commit personal usage reports.
