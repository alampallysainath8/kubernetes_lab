# Concepts: Rolling Updates, Surge Parameters, and Rollbacks

---

## 1. How Rolling Updates Work Internally

When you update a Deployment's `spec.template` (e.g. changing the container image or an environment variable):
1. The **Deployment Controller** detects the change and creates a **new ReplicaSet** (let's call it `RS-v2`).
2. The old ReplicaSet (`RS-v1`) still runs all existing Pods.
3. The controller begins a gradual handover:
   - It scales up `RS-v2` by a few pods.
   - It waits until those new pods pass readiness checks and enter the `Running` and `Ready` state.
   - Only after new pods are ready does it scale down `RS-v1` by a corresponding number of pods.
4. This cycle repeats until `RS-v2` runs 100% of the desired replicas and `RS-v1` is scaled down to `0`.

```mermaid
sequenceDiagram
    autonumber
    participant D as Deployment Controller
    participant RS1 as Old ReplicaSet (v1)
    participant RS2 as New ReplicaSet (v2)
    participant Pods as Cluster Capacity

    Note over RS1,Pods: Initial: RS1 = 3 replicas, RS2 does not exist
    D->>RS2: Create RS2 with hash 'v2' (replicas: 0)
    D->>RS2: Scale RS2 to 1 (Surge new pod)
    RS2->>Pods: Pod v2-1 starts and becomes Ready
    D->>RS1: Scale RS1 down to 2 (Terminate old pod)
    RS1->>Pods: Terminate Pod v1-3
    D->>RS2: Scale RS2 up to 2
    RS2->>Pods: Pod v2-2 starts and becomes Ready
    D->>RS1: Scale RS1 down to 1
    D->>RS2: Scale RS2 up to 3 (Full target reached)
    D->>RS1: Scale RS1 down to 0 (Rollout complete!)
```

---

## 2. The Mathematics of `maxSurge` and `maxUnavailable`

The speed and safety of a rolling update are governed by two parameters under `spec.strategy.rollingUpdate`:

```yaml
spec:
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 25%
      maxUnavailable: 25%
```

Both parameters can be specified as an **absolute integer** (e.g. `1`, `2`) or a **percentage** (e.g. `25%`).

### A. `maxSurge` (Maximum Allowed Extra Pods)
- **Definition:** The maximum number of Pods that can be scheduled *above* the desired number of Pods during an update.
- **Rounding Rule:** If given as a percentage, Kubernetes rounds **UP** to the nearest integer.
- **Example:** Desired = `4`, `maxSurge = 25%` → `4 * 0.25 = 1` extra pod.
  - Maximum total pods running simultaneously = `4 + 1 = 5`.

### B. `maxUnavailable` (Maximum Allowed Inactive Pods)
- **Definition:** The maximum number of Pods that can be unavailable during the update process.
- **Rounding Rule:** If given as a percentage, Kubernetes rounds **DOWN** to the nearest integer.
- **Example:** Desired = `4`, `maxUnavailable = 25%` → `4 * 0.25 = 1` unavailable pod.
  - Minimum available pods guaranteed at all times = `4 - 1 = 3`.

> [!CAUTION]
> Both `maxSurge` and `maxUnavailable` cannot be `0` at the same time! If both were 0, Kubernetes could neither create a new pod nor terminate an old pod, causing a deadlock.

---

## 3. Recommended Surge Configurations for Different Workload Profiles

### Profile 1: Strict Zero-Downtime / Critical Production API
```yaml
rollingUpdate:
  maxUnavailable: 0     # 100% capacity guaranteed at all times
  maxSurge: 1           # Spin up 1 new pod first, verify ready, then kill 1 old pod
```
- **Trade-off:** Rollout is slightly slower, requires 1 extra pod's worth of cluster CPU/Memory.

### Profile 2: High-Velocity Stateless Web App (Plenty of Cluster Headroom)
```yaml
rollingUpdate:
  maxUnavailable: 25%
  maxSurge: 50%
```
- **Trade-off:** Finishes rollouts very quickly because multiple pods update in parallel.

### Profile 3: Constrained Cluster / Edge Device (Zero Extra Capacity)
```yaml
rollingUpdate:
  maxSurge: 0           # Never exceed total quota
  maxUnavailable: 1     # Kill 1 pod first to free resources, then create new pod
```
- **Trade-off:** Capacity drops temporarily by 1 pod during the rollout.

---

## 4. Rollback Mechanics: How `kubectl rollout undo` Works

Kubernetes does **not** store full Docker image tarballs or backup snapshots. Instead, it maintains a history of **ReplicaSet manifests** up to `spec.revisionHistoryLimit` (default: 10).

When you run:
```powershell
kubectl rollout undo deployment my-app
```
Behind the scenes:
1. The Deployment Controller looks up the previous ReplicaSet revision.
2. It copies the `spec.template` from that old ReplicaSet into the Deployment.
3. It performs a standard **RollingUpdate** in reverse, scaling the old ReplicaSet back up to `replicas: 3` and the broken ReplicaSet down to `replicas: 0`.

---

## 5. Pausing and Resuming Deployments (Canary Workflows)

You can pause a Deployment mid-rollout:
```powershell
kubectl rollout pause deployment my-app
```
While paused:
- You can apply multiple changes (change image, change environment variables, tweak resource limits) without triggering multiple intermediate rollouts.
- You can leave a single canary pod running to test live traffic with monitoring tools before committing the rollout.

To resume:
```powershell
kubectl rollout resume deployment my-app
```

---

## 6. Diagnosing Stuck Rollouts (`progressDeadlineSeconds`)

What happens if an image does not exist (`ErrImagePull`) or a container fails immediately upon startup?

1. The new ReplicaSet attempts to start a new Pod.
2. The Pod enters `ImagePullBackOff` or `CrashLoopBackOff`.
3. Because the new Pod never becomes `Ready`, Kubernetes **halts** the rollout.
4. Because `maxUnavailable` is respected, your **old Pods continue serving live user traffic untouched!**
5. After `progressDeadlineSeconds` (default: 600s), Kubernetes updates the Deployment condition to `Type=Progressing, Status=False, Reason=ProgressDeadlineExceeded`.

This design ensures that bad software releases do **not** take down active production services!

