#Requires -Version 5.1
<#
.SYNOPSIS
    Kubernetes Learning Environment Cleanup Script

.DESCRIPTION
    Safely cleans up Kubernetes resources used during lab sessions.
    Provides options to clean default namespace, specific namespaces,
    or stop/delete the Minikube cluster entirely.

.USAGE
    PowerShell: .\scripts\cleanup.ps1
    With options: .\scripts\cleanup.ps1 -DeleteCluster -SkipPrompts

.PARAMETER DeleteCluster
    If specified, stops and deletes the entire Minikube cluster after cleanup.

.PARAMETER SkipPrompts
    If specified, skips all confirmation prompts. Use with caution!

.PARAMETER Namespace
    Namespace to clean up. Defaults to "default". Use "all" to clean all non-system namespaces.

.NOTES
    Target: Windows 11, Minikube, PowerShell 5.1+
    Safe namespaces (never touched): kube-system, kube-public, kube-node-lease
#>

param(
    [switch]$DeleteCluster,
    [switch]$SkipPrompts,
    [string]$Namespace = "default"
)

# ─────────────────────────────────────────────────────────────────────────────
# Constants
# ─────────────────────────────────────────────────────────────────────────────

$SAFE_NAMESPACES = @("kube-system", "kube-public", "kube-node-lease")

# ─────────────────────────────────────────────────────────────────────────────
# Helper Functions
# ─────────────────────────────────────────────────────────────────────────────

function Write-Header {
    param([string]$Text)
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkYellow
    Write-Host "  $Text" -ForegroundColor Yellow
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkYellow
}

function Write-Step  { param([string]$T); Write-Host "  ► $T" -ForegroundColor White }
function Write-Pass  { param([string]$T); Write-Host "  ✅ $T" -ForegroundColor Green }
function Write-Fail  { param([string]$T); Write-Host "  ❌ $T" -ForegroundColor Red }
function Write-Warn  { param([string]$T); Write-Host "  ⚠️  $T" -ForegroundColor Yellow }
function Write-Info  { param([string]$T); Write-Host "  ℹ️  $T" -ForegroundColor Gray }

function Confirm-Action {
    param([string]$Message)
    if ($SkipPrompts) { return $true }
    Write-Host ""
    Write-Host "  ⚠️  $Message" -ForegroundColor Yellow
    $response = Read-Host "  Continue? (y/N)"
    return $response -match "^[yY]$"
}

function Remove-NamespaceResources {
    param([string]$NS)

    # Safety guard
    if ($SAFE_NAMESPACES -contains $NS) {
        Write-Warn "Skipping system namespace: $NS (protected)"
        return
    }

    Write-Step "Cleaning namespace: $NS"

    # Resources to delete, in order (controllers before pods to avoid churn)
    $resourceTypes = @(
        "deployments",
        "statefulsets",
        "daemonsets",
        "replicasets",
        "jobs",
        "cronjobs",
        "pods",
        "services",
        "ingresses",
        "configmaps",
        "secrets",
        "persistentvolumeclaims",
        "serviceaccounts",
        "roles",
        "rolebindings",
        "networkpolicies",
        "horizontalpodautoscalers"
    )

    foreach ($resource in $resourceTypes) {
        $items = kubectl get $resource -n $NS --no-headers 2>$null
        if ($items -and $items -notmatch "No resources found") {
            Write-Step "  Deleting all $resource in $NS..."
            kubectl delete $resource --all -n $NS --timeout=60s 2>$null
            if ($LASTEXITCODE -eq 0) {
                Write-Pass "  Deleted all $resource in $NS"
            } else {
                Write-Warn "  Some $resource in $NS may not have been deleted cleanly"
            }
        }
    }
}

# ─────────────────────────────────────────────────────────────────────────────
# Banner
# ─────────────────────────────────────────────────────────────────────────────

Write-Host ""
Write-Host "  🧹 Kubernetes Learning Environment Cleanup" -ForegroundColor Yellow
Write-Host "  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkYellow
Write-Host ""

# ─────────────────────────────────────────────────────────────────────────────
# Preflight: Check cluster is accessible
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Preflight: Cluster Connectivity"

$clusterInfo = kubectl cluster-info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Warn "kubectl cannot reach the cluster. Minikube may not be running."
    Write-Info "Run: minikube start --driver=docker"

    if ($DeleteCluster) {
        Write-Step "Attempting to delete the cluster anyway..."
        if (Confirm-Action "Delete the Minikube cluster? This is irreversible.") {
            minikube delete
            Write-Pass "Minikube cluster deleted"
        }
    }
    exit 0
}

Write-Pass "Cluster is reachable"

# ─────────────────────────────────────────────────────────────────────────────
# Step 1: Show current state
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 1: Current Cluster State"

Write-Step "Resources in namespace '$Namespace':"
Write-Host ""
kubectl get all -n $Namespace 2>$null
Write-Host ""

if ($Namespace -eq "all") {
    Write-Step "All namespaces:"
    kubectl get namespaces 2>$null
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 2: Clean up resources
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 2: Cleaning Up Resources"

if ($Namespace -eq "all") {
    # Get all non-system namespaces
    $allNamespaces = kubectl get namespaces --no-headers -o custom-columns=":metadata.name" 2>$null
    $targetNamespaces = $allNamespaces | Where-Object { $_ -and ($SAFE_NAMESPACES -notcontains $_) }

    Write-Step "Will clean namespaces: $($targetNamespaces -join ', ')"

    if (Confirm-Action "Delete ALL resources in namespaces: $($targetNamespaces -join ', ')?") {
        foreach ($ns in $targetNamespaces) {
            Remove-NamespaceResources -NS $ns
        }
    } else {
        Write-Info "Cleanup cancelled"
        exit 0
    }
} else {
    # Single namespace
    if (Confirm-Action "Delete all lab resources in namespace '$Namespace'?") {
        Remove-NamespaceResources -NS $Namespace
    } else {
        Write-Info "Cleanup cancelled"
        exit 0
    }
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 3: Clean up cluster-scoped resources (if requested)
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 3: Cluster-Scoped Resources"

# Check for any lab-created PersistentVolumes (not PVCs — those were deleted above)
$pvList = kubectl get persistentvolumes --no-headers 2>$null | Where-Object { $_ -notmatch "^$" }
if ($pvList) {
    Write-Step "Found PersistentVolumes:"
    Write-Host $pvList
    if (Confirm-Action "Delete all PersistentVolumes? (This deletes any persistent data!)") {
        kubectl delete persistentvolumes --all --timeout=60s 2>$null
        Write-Pass "PersistentVolumes deleted"
    }
} else {
    Write-Pass "No PersistentVolumes to clean up"
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 4: Optionally stop or delete Minikube
# ─────────────────────────────────────────────────────────────────────────────

Write-Header "Step 4: Minikube Cluster"

if ($DeleteCluster) {
    Write-Warn "DeleteCluster flag is set — this will PERMANENTLY delete the cluster and all data!"
    if (Confirm-Action "PERMANENTLY DELETE the Minikube cluster? (All cluster data will be lost!)") {
        Write-Step "Deleting Minikube cluster..."
        minikube delete
        if ($LASTEXITCODE -eq 0) {
            Write-Pass "Minikube cluster deleted successfully"
        } else {
            Write-Fail "Failed to delete Minikube cluster"
        }
    } else {
        Write-Info "Cluster deletion cancelled — stopping instead"
        minikube stop
        Write-Pass "Minikube stopped"
    }
} else {
    Write-Step "Leave cluster running? (Recommended for lab sessions)"
    $stopChoice = Read-Host "  Stop Minikube? (y/N — saves resources when done for the day)"
    if ($stopChoice -match "^[yY]$") {
        Write-Step "Stopping Minikube..."
        minikube stop
        Write-Pass "Minikube stopped. Run 'minikube start' or '.\scripts\setup.ps1' to resume."
    } else {
        Write-Pass "Minikube is still running — ready for more labs!"
    }
}

# ─────────────────────────────────────────────────────────────────────────────
# Step 5: Final state
# ─────────────────────────────────────────────────────────────────────────────

$minikubeRunning = (minikube status --format "{{.Host}}" 2>$null) -eq "Running"

if ($minikubeRunning) {
    Write-Header "Final State"
    Write-Step "Resources remaining in namespace '$Namespace':"
    kubectl get all -n $Namespace 2>$null
    Write-Host ""
}

Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGreen
Write-Host "  🧹 Cleanup complete!" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGreen
Write-Host ""
Write-Host "  Next steps:" -ForegroundColor Gray
Write-Host "  • Resume labs:  .\scripts\setup.ps1" -ForegroundColor Gray
Write-Host "  • Full reset:   .\scripts\cleanup.ps1 -DeleteCluster" -ForegroundColor Gray
Write-Host ""
