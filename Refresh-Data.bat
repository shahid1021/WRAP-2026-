@echo off
title Windows Wrapped 2026 - Refresh Data
cd /d "%~dp0"

echo ========================================================
echo   Refreshing Windows Wrapped 2026 Data (Read-Only)
echo ========================================================
python -m backend.analytics
echo.
echo Done! Click Refresh inside the app or reload the page.
pause
