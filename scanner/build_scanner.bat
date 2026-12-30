@echo off
title Build WindowsWrapped-Scanner.exe
cd /d "%~dp0\.."

echo ========================================================
echo   Building Standalone WindowsWrapped-Scanner.exe
echo ========================================================
python -m pip show pyinstaller >nul 2>&1
if errorlevel 1 (
    python -m pip install pyinstaller
)

pyinstaller --onefile --clean --noconfirm --paths . --name WindowsWrapped-Scanner --distpath dist --workpath build\pyinstaller --specpath build scanner\scanner_app.py

echo.
if exist "dist\WindowsWrapped-Scanner.exe" (
    echo [OK] Built: dist\WindowsWrapped-Scanner.exe
) else (
    echo [ERROR] Build failed.
)
pause
