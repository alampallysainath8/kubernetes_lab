# Lab 06: Executing Zero-Downtime Rollouts, Diagnosing Failures, and Rolling Back

In this lab, you will perform live software updates, observe surge limits, pause/resume deployments, simulate a real release failure with an invalid image tag, diagnose the stuck state, and restore health using `kubectl rollout undo`.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Working directory:
  ```powershell
  cd 06-rolling-updates
  ```

---

## 🧪 Experiment 1: Deploy Base Version 1.0

### Step 1: Apply v1 manifest
```powershell
kubectl apply -f yaml/deploy-v1-base.yaml
```

### Step 2: Track rollout completion
```powershell
kubectl rollout status deployment rolling-demo
```
*Expected: `deployment "rolling-demo" successfully rolled out`.*

### Step 3: Inspect active ReplicaSet and Pods
```powershell
kubectl get rs -l app=rolling-demo
kubectl get pods -l app=rolling-demo -L version
```
Notice all 4 Pods have `VERSION=v1.0.0` and are running `nginx:1.25-alpine`.

---

## 🧪 Experiment 2: Execute a Zero-Downtime Rollout to Version 2.0

### Step 1: Open a terminal to monitor pods in real time
In PowerShell, you can watch the transition:
```powershell
kubectl get pods -l app=rolling-demo -L version -w
```

### Step 2: In your main window, apply Version 2
```powershell
kubectl apply -f yaml/deploy-v2-valid-update.yaml
```

### Step 3: Monitor rollout status
```powershell
kubectl rollout status deployment rolling-demo
```

### Step 4: Inspect the ReplicaSets
```powershell
kubectl get rs -l app=rolling-demo
```
**Look at the output:**
```text
NAME                      DESIRED   CURRENT   READY   AGE
rolling-demo-679bc8f6d8   0         0         0       3m    # Old v1 RS (scaled to 0)
rolling-demo-5f49d8bc79   4         4         4       45s   # New v2 RS (active)
```
Notice that the old ReplicaSet was NOT deleted! It was preserved with `DESIRED=0` so you can roll back instantly if needed.

### Step 5: Check the revision history
```powershell
kubectl rollout history deployment rolling-demo
```
Notice both releases are listed with their human-readable `CHANGE-CAUSE`!

---

## 🧪 Experiment 3: Tuning `maxSurge` and `maxUnavailable`

Compare how changing parameters impacts the swap speed.

### Apply the strict availability strategy (maxUnavailable=0, maxSurge=1):
```powershell
kubectl apply -f yaml/deploy-maxunavailable-0.yaml
```
Observe with:
```powershell
kubectl describe deployment rolling-demo | Select-String -Pattern "RollingUpdateStrategy"
```
*Output: `RollingUpdateStrategy: 0 max unavailable, 1 max surge`.*
Under this policy, Kubernetes will NEVER terminate an existing pod until a replacement pod is completely initialized and passing readiness probes.

---

## 🧪 Experiment 4: Pausing and Resuming a Deployment (Canary Workflow)

### Step 1: Trigger an update and immediately pause it
```powershell
# Set an image update imperatively
kubectl set image deployment/rolling-demo web=nginx:1.25-alpine
# Immediately pause:
kubectl rollout pause deployment rolling-demo
```

### Step 2: Observe paused state
```powershell
kubectl rollout status deployment rolling-demo
kubectl get pods -l app=rolling-demo
```
Notice: 1 canary pod running the new image, while the other 3 remain on the previous version!
In a production environment, you can now run smoke tests and inspect logs on that single canary pod.

### Step 3: Resume the rollout
```powershell
kubectl rollout resume deployment rolling-demo
kubectl rollout status deployment rolling-demo
```
The remaining 3 pods now roll forward smoothly.

---

## 🧪 Experiment 5: Simulating a Failed Release (Stuck Rollout)

What happens when an engineer pushes an invalid image tag?

### Step 1: Apply the intentionally broken manifest
```powershell
kubectl apply -f yaml/deploy-v3-broken-image.yaml
```

### Step 2: Watch the rollout status
```powershell
kubectl rollout status deployment rolling-demo
```
Notice the command **hangs**:
```text
Waiting for deployment "rolling-demo" rollout to finish: 1 out of 4 new replicas have been updated...
```

### Step 3: Inspect the Pod states
```powershell
kubectl get pods -l app=rolling-demo
```
**CRITICAL OBSERVATION:**
```text
NAME                            READY   STATUS             RESTARTS   AGE
rolling-demo-5f49d8bc79-4x9qk   1/1     Running            0          5m
rolling-demo-5f49d8bc79-7zp2a   1/1     Running            0          5m
rolling-demo-5f49d8bc79-m41qp   1/1     Running            0          5m
rolling-demo-5f49d8bc79-x88la   1/1     Running            0          5m
rolling-demo-849db76c49-v1kql   0/1     ImagePullBackOff   0          40s
```
**Your application did NOT crash!**
The 4 healthy v2 pods are still online and answering user traffic. The new broken pod failed safely without taking down production.

### Step 4: Inspect the failure event
```powershell
kubectl describe deployment rolling-demo
```
Look at the `Conditions` section:
`Progressing: False, Reason: ProgressDeadlineExceeded` (Rollout timed out!).

---

## 🧪 Experiment 6: Instant Rollback (`kubectl rollout undo`)

Now restore cluster health with a single command.

### Step 1: Execute the rollback
```powershell
kubectl rollout undo deployment rolling-demo
```
*Output: `deployment.apps/rolling-demo rolled back`.*

### Step 2: Verify the rollout status
```powershell
kubectl rollout status deployment rolling-demo
```
*Output: `deployment "rolling-demo" successfully rolled out`.*

### Step 3: Verify all Pods are healthy
```powershell
kubectl get pods -l app=rolling-demo
```
The broken pod was immediately terminated, and the stable ReplicaSet is back at 4/4 ready pods.

### Step 4: Roll back to a specific older revision
You can also roll back to any historical revision:
```powershell
# View revisions:
kubectl rollout history deployment rolling-demo
# Rollback specifically to revision 1:
kubectl rollout undo deployment rolling-demo --to-revision=1
```

---

## 🧹 Cleanup
```powershell
kubectl delete -f yaml/deploy-v1-base.yaml
```
Verify namespace is clean:
```powershell
kubectl get deploy,rs,pods
```

