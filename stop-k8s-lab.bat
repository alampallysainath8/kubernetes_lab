@echo off
setlocal
title Stop K8s Lab Studio
echo Stopping any process listening on port 8765...
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":8765" ^| findstr "LISTENING"') do (
    echo   Stopping PID %%P
    taskkill /PID %%P /F >nul 2>&1
)
echo Done.
timeout /t 2 >nul
endlocal

