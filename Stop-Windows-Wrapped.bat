@echo off
title Windows Wrapped 2026 - Stop Server
echo Stopping Windows Wrapped 2026 local server on port 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000" ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)
echo Done.
timeout /t 2 /nobreak >nul
