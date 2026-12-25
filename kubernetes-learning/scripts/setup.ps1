#Requires -Version 5.1
<#
.SYNOPSIS
    Kubernetes Learning Environment Setup Script

.DESCRIPTION
    Validates all prerequisites, starts Minikube if not running,
    and enables useful addons for the Kubernetes learning curriculum.

.USAGE
    PowerShell: .\scripts\setup.ps1

.NOTES
    Target: Windows 11, Minikube with Docker driver, PowerShell 5.1+
#>

# ─────────────────────────────────────────────────────────────────────────────
# Configuration
# ─────────────────────────────────────────────────────────────────────────────

$MINIKUBE_CPUS    = 2
$MINIKUBE_MEMORY  = "4096"
$MINIKUBE_DRIVER  = "docker"
$REQUIRED_ADDONS  = @("metrics-server", "ingress")

# ─────────────────────────────────────────────────────────────────────────────
# Helper Functions
# ─────────────────────────────────────────────────────────────────────────────

function Write-Header {
    param([string]$Text)
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkCyan
    Write-Host "  $Text" -ForegroundColor Cyan
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkCyan
}

function Write-Step {
    param([string]$Text)
    Write-Host "  ► $Text" -ForegroundColor White
}

function Write-Pass {
    param([string]$Text)
    Write-Host "  ✅ $Text" -ForegroundColor Green
}

function Write-Fail {
    param([string]$Text)
    Write-Host "  ❌ $Text" -ForegroundColor Red
}

function Write-Warn {
    param([string]$Text)
    Write-Host "  ⚠️  $Text" -ForegroundColor Yellow
}

function Write-Info {
    param([string]$Text)
    Write-Host "  ℹ️  $Text" -ForegroundColor Gray
}

function Test-CommandExists {
    param([string]$Command)
    $null -ne (Get-Command $Command -ErrorAction SilentlyContinue)
}

# ─────────────────────────────────────────────────────────────────────────────
# Banner
# ─────────────────────────────────────────────────────────────────────────────

Write-Host ""
Write-Host "  ☸️  Kubernetes Learning Environment Setup" -ForegroundColor Cyan
Write-Host "  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkCyan
Write-Host "  Windows 11 · Minikube · Docker · kubectl" -ForegroundColor Gray
Write-Host ""

$allChecksPass = $true

# ─────────────────────────────────────────────────────────────────────────────
# Step 1: Check Docker
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 1: Checking Docker"

if (-not (Test-CommandExists "docker")) {
    Write-Fail "Docker is NOT installed or not in PATH"
    Write-Info "Install Docker Desktop from: https://www.docker.com/products/docker-desktop/"
    $allChecksPass = $false
} else {
    Write-Step "Docker binary found — checking if running..."
    $dockerInfo = docker info 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Fail "Docker is installed but NOT running"
        Write-Info "Please start Docker Desktop and try again"
        $allChecksPass = $false
    } else {
        $dockerVersion = docker version --format "{{.Server.Version}}" 2>$null
        Write-Pass "Docker is running (server version: $dockerVersion)"
    }
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 2: Check Minikube
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 2: Checking Minikube"

if (-not (Test-CommandExists "minikube")) {
    Write-Fail "Minikube is NOT installed or not in PATH"
    Write-Info "Install guide: https://minikube.sigs.k8s.io/docs/start/"
    Write-Info "Windows: winget install Kubernetes.minikube"
    $allChecksPass = $false
} else {
    $minikubeVersion = minikube version --short 2>$null
    Write-Pass "Minikube found (version: $minikubeVersion)"
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 3: Check kubectl
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 3: Checking kubectl"

if (-not (Test-CommandExists "kubectl")) {
    Write-Fail "kubectl is NOT installed or not in PATH"
    Write-Info "Install guide: https://kubernetes.io/docs/tasks/tools/install-kubectl-windows/"
    Write-Info "Windows: winget install Kubernetes.kubectl"
    $allChecksPass = $false
} else {
    $kubectlVersion = kubectl version --client --output=json 2>$null | ConvertFrom-Json
    $clientVersion = $kubectlVersion.clientVersion.gitVersion
    Write-Pass "kubectl found (version: $clientVersion)"
}

# ─────────────────────────────────────────────────────────────────────────────
# Stop if prerequisites fail
# ─────────────────────────────────────────────────────────────────────────────

if (-not $allChecksPass) {
    Write-Host ""
    Write-Fail "Prerequisites check FAILED. Please install missing tools and re-run this script."
    Write-Host ""
    exit 1
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 4: Check Minikube cluster status and start if needed
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 4: Starting Minikube Cluster"

$minikubeStatus = minikube status --format "{{.Host}}" 2>$null
Write-Step "Current Minikube host status: $minikubeStatus"

if ($minikubeStatus -eq "Running") {
    Write-Pass "Minikube is already running"
} else {
    Write-Step "Starting Minikube with docker driver (CPU=$MINIKUBE_CPUS, Memory=$MINIKUBE_MEMORY MB)..."
    Write-Info "This may take 2–5 minutes on first run (downloading the node image)"
    Write-Host ""

    minikube start `
        --driver=$MINIKUBE_DRIVER `
        --cpus=$MINIKUBE_CPUS `
        --memory=$MINIKUBE_MEMORY

    if ($LASTEXITCODE -ne 0) {
        Write-Fail "Minikube failed to start. See output above for details."
        Write-Info "Common fixes:"
        Write-Info "  • Make sure Docker Desktop is running"
        Write-Info "  • Try: minikube delete  then re-run this script"
        Write-Info "  • Check Docker resource allocation (needs 2 CPU, 4GB RAM)"
        exit 1
    }

    Write-Pass "Minikube started successfully"
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 5: Verify cluster connectivity
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 5: Verifying Cluster Connectivity"

Write-Step "Running: kubectl cluster-info"
kubectl cluster-info
if ($LASTEXITCODE -ne 0) {
    Write-Fail "kubectl cannot reach the cluster"
    exit 1
}
Write-Pass "Cluster is reachable"

Write-Step "Checking node status..."
$nodeStatus = kubectl get nodes --no-headers 2>$null
Write-Host $nodeStatus
if ($nodeStatus -match "Ready") {
    Write-Pass "Node is Ready"
} else {
    Write-Warn "Node may not be fully ready yet. Wait 30 seconds and check: kubectl get nodes"
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 6: Enable useful addons
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 6: Enabling Minikube Addons"

foreach ($addon in $REQUIRED_ADDONS) {
    Write-Step "Enabling addon: $addon"
    $addonStatus = minikube addons list --output=json 2>$null | ConvertFrom-Json |
        Where-Object { $_.Name -eq $addon } |
        Select-Object -ExpandProperty Status

    if ($addonStatus -eq "enabled") {
        Write-Pass "Addon '$addon' is already enabled"
    } else {
        minikube addons enable $addon
        if ($LASTEXITCODE -eq 0) {
            Write-Pass "Addon '$addon' enabled"
        } else {
            Write-Warn "Failed to enable addon '$addon' — it may not be supported in your version"
        }
    }
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 7: Final status summary
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 7: Final Status"

Write-Host ""
Write-Host "  Cluster Summary:" -ForegroundColor Cyan
Write-Host ""
kubectl get nodes -o wide
Write-Host ""
Write-Host "  System Pods:" -ForegroundColor Cyan
Write-Host ""
kubectl get pods -n kube-system
Write-Host ""

Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGreen
Write-Host "  🚀 Environment is READY for Kubernetes labs!" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGreen
Write-Host ""
Write-Host "  Quick reference:" -ForegroundColor Gray
Write-Host "  • Start learning: open 01-architecture/README.md" -ForegroundColor Gray
Write-Host "  • First lab:      01-architecture/labs/lab-01-explore-cluster.md" -ForegroundColor Gray
Write-Host "  • K8s dashboard:  minikube dashboard" -ForegroundColor Gray
Write-Host "  • Stop cluster:   minikube stop" -ForegroundColor Gray
Write-Host "  • Delete cluster: minikube delete" -ForegroundColor Gray
Write-Host ""
