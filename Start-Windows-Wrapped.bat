@echo off
title Windows Wrapped 2026 - Launcher
cd /d "%~dp0"

echo ========================================================
echo   WINDOWS WRAPPED 2026 - Local Private Experience
echo ========================================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    pause
    exit /b 1
)

echo [1/4] Checking Python dependencies...
python -c "import fastapi, uvicorn" >nul 2>&1
if errorlevel 1 (
    python -m pip install -r requirements.txt
)

echo [2/4] Collecting & validating Windows usage statistics...
python -m backend.analytics

echo [3/4] Checking frontend build...
if not exist "frontend\dist\index.html" (
    echo Building React frontend...
    pushd frontend
    if not exist "node_modules" call npm install --no-audit --no-fund
    call npm run build
    popd
)

echo [4/4] Starting local server on http://127.0.0.1:8000 ...
start "Windows Wrapped 2026 Server" cmd /c "python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"
timeout /t 2 /nobreak >nul
start http://127.0.0.1:8000

echo.
echo Launched! Close the server window or run Stop-Windows-Wrapped.bat to stop.
