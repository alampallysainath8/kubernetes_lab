@echo off
setlocal
title K8s Lab Studio Server
cd /d "%~dp0"

echo ============================================================
echo   K8s Lab Studio - Interactive Kubernetes Learning Platform
echo ============================================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Install Python 3 from https://www.python.org/downloads/
    pause
    exit /b 1
)

set "PORT=8765"
set "URL=http://127.0.0.1:%PORT%"

echo Starting K8s Lab Studio backend on %URL% ...
echo Opening your default browser in 2 seconds...
echo (Keep this window open while using the app. Press Ctrl+C to stop.)
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul & start "" "%URL%""

python "%~dp0k8s-lab-studio\server.py"
if errorlevel 1 (
    echo.
    echo [ERROR] Server stopped unexpectedly.
    pause
)
endlocal

