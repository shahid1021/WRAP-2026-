# Windows Wrapped 2026

A privacy-first interactive storytelling app inspired by Spotify Wrapped and Windows 11 Fluent Design. Analyze your real Windows 11 usage with **zero fabricated statistics and zero cloud uploads**.

---

## Two Operating Modes

### Mode A — Online (Vercel / Static Web)
Visitors can:
1. Open the website and experience the existing intro & animations.
2. **Download `WindowsWrapped-Scanner.exe`** (from GitHub Releases).
3. Run the scanner locally (no Python required) to save `windows-wrapped-2026.json`.
4. **Import My Data** via drag-and-drop — validated & processed **100% inside the browser** (never uploaded).
5. **Explore Demo** — clearly labeled fictional `DEMO MODE` preview.
6. Export their summary card as a high-resolution PNG.

### Mode B — Local (Automatic Windows Detection)
When running locally on Windows 11, double-click **`Start-Windows-Wrapped.bat`**.
It automatically runs the read-only Python/FastAPI backend (`127.0.0.1:8000`), collects real Windows usage statistics, validates them, and opens the app in your browser.

---

## Vercel Deployment (Fixes `FASTAPI_ENTRYPOINT_NOT_FOUND`)

Vercel previously scanned the repo root, detected `fastapi` inside `requirements.txt` and `backend/main.py`, and attempted to deploy the local Windows Python backend as a serverless app.

This repo now includes [`vercel.json`](vercel.json) and [`.vercelignore`](.vercelignore) so Vercel deploys **only** the static React + Vite frontend (`frontend/`).

### Exact Vercel Dashboard Settings
- **Framework Preset:** `Vite`
- **Root Directory:** *(leave blank / repo root — `vercel.json` handles `frontend/`)*
- **Install Command:** `cd frontend && npm install --no-audit --no-fund`
- **Build Command:** `cd frontend && npm run build`
- **Output Directory:** `frontend/dist`

---

## Standalone Windows Scanner (`WindowsWrapped-Scanner.exe`)

Build locally on Windows with PyInstaller:
```bat
scanner\build_scanner.bat
```
Output: `dist\WindowsWrapped-Scanner.exe`

To make the website's **Download Scanner** button work publicly:
1. Go to your GitHub repo **Releases → Draft a new release**.
2. Upload `dist\WindowsWrapped-Scanner.exe` as a release asset.
3. Publish the release. The website links to:
   `https://github.com/shahid1021/WRAP-2026-/releases/latest/download/WindowsWrapped-Scanner.exe`

---

## Local Scripts & Privacy

- **`Start-Windows-Wrapped.bat`** — One-click local launch (Mode B).
- **`Refresh-Data.bat`** — Re-run read-only Windows data collection.
- **`Stop-Windows-Wrapped.bat`** — Stop the local server on port `8000`.
- **`scripts\export_srum_admin.bat`** — Optional elevated SRUM export (`powercfg /srumutil`).
- **`tracker\screen_tracker.py --tray`** — Optional lightweight tracker for 2027 (no auto-start, no keystrokes, no screenshots).
- **Privacy:** All raw databases, reports, and `windows-wrapped-2026.json` are excluded from Git and Vercel.
