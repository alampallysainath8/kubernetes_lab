@echo off
setlocal enabledelayedexpansion
title Connect Minikube (Docker Desktop)
cd /d "%~dp0"

echo ============================================================
echo   Minikube Connection Helper (Docker Desktop)
echo ============================================================
echo.

echo [1/4] Checking Docker Desktop...
docker version --format "{{.Server.Version}}" >nul 2>&1
if errorlevel 1 (
    echo   [FAIL] Docker Desktop is not running.
    echo   Please launch Docker Desktop, wait until it shows "Engine running", then re-run this script.
    echo.
    pause
    exit /b 1
)
echo   [OK] Docker Desktop is running.
echo.

echo [2/4] Enter connection settings (press Enter for defaults):
set "PROFILE=minikube"
set /p "PROFILE=  Minikube profile [minikube]: "
if "%PROFILE%"=="" set "PROFILE=minikube"

set "DRIVER=docker"
set /p "DRIVER=  Driver [docker]: "
if "%DRIVER%"=="" set "DRIVER=docker"

set "CPUS=2"
set /p "CPUS=  CPUs [2]: "
if "%CPUS%"=="" set "CPUS=2"

set "MEMORY=4096"
set /p "MEMORY=  Memory in MB [4096]: "
if "%MEMORY%"=="" set "MEMORY=4096"

set "ADDONS=metrics-server ingress"
set /p "ADDONS=  Addons to enable (space-separated) [metrics-server ingress]: "
if "%ADDONS%"=="" set "ADDONS=metrics-server ingress"

echo.
echo [3/4] Starting Minikube (%PROFILE%, driver=%DRIVER%, cpus=%CPUS%, memory=%MEMORY%MB)...
minikube start -p "%PROFILE%" --driver="%DRIVER%" --cpus=%CPUS% --memory=%MEMORY%
if errorlevel 1 (
    echo.
    echo   [FAIL] minikube start failed.
    pause
    exit /b 1
)

echo.
echo [4/4] Switching kubectl context & enabling addons...
kubectl config use-context "%PROFILE%"
for %%A in (%ADDONS%) do (
    echo   Enabling addon: %%A
    minikube addons enable %%A -p "%PROFILE%"
)

echo.
echo ============================================================
echo   Cluster Connection Verified
echo ============================================================
kubectl cluster-info
echo.
kubectl get nodes
echo.
echo You can now run start-k8s-lab.bat to practice labs in the UI!
pause
endlocal

