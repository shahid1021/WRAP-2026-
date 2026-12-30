@echo off
title Export Windows SRUM (Optional Admin Step)
echo ======================================================
echo  Windows Wrapped 2026 - Optional SRUM Export (Admin)
echo ======================================================
echo This script runs the built-in Windows command:
echo   powercfg /srumutil /output "data\raw\srumutil.csv" /csv
echo.
echo Why Admin is needed:
echo   Windows protects System32\sru\SRUDB.dat with ACLs.
echo   This read-only export unlocks ~30-60 days of official
echo   Windows per-app foreground time & energy history.
echo.
cd /d "%~dp0\.."
if not exist "data\raw" mkdir "data\raw"
powercfg /srumutil /output "data\raw\srumutil.csv" /csv
echo.
echo Done. Now run Refresh-Data.bat to include SRUM data.
pause
