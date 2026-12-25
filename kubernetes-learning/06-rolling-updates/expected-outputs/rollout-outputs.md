# Expected Outputs: Rolling Updates and Rollback Commands

Verified outputs from running experiments in `lab-06-rolling-updates.md`.

---

## Experiment 1: Deploying Base v1

### Command: `kubectl rollout status deployment rolling-demo`
```text
deployment "rolling-demo" successfully rolled out
```

### Command: `kubectl get rs -l app=rolling-demo`
```text
NAME                      DESIRED   CURRENT   READY   AGE
rolling-demo-679bc8f6d8   4         4         4       25s
```

---

## Experiment 2: Executing Rollout to v2

### Command: `kubectl rollout status deployment rolling-demo`
```text
Waiting for deployment "rolling-demo" rollout to finish: 1 out of 4 new replicas have been updated...
Waiting for deployment "rolling-demo" rollout to finish: 2 out of 4 new replicas have been updated...
Waiting for deployment "rolling-demo" rollout to finish: 3 out of 4 new replicas have been updated...
Waiting for deployment "rolling-demo" rollout to finish: 1 old replicas are pending termination...
deployment "rolling-demo" successfully rolled out
```

### Command: `kubectl rollout history deployment rolling-demo`
```text
deployment.apps/rolling-demo 
REVISION  CHANGE-CAUSE
1         Initial release: v1.0.0 (nginx:1.25-alpine)
2         Upgrade to v2.0.0 (nginx:1.26-alpine with custom header)
```

---

## Experiment 4: Pausing a Deployment

### Command: `kubectl rollout pause deployment rolling-demo`
```text
deployment.apps/rolling-demo paused
```

### Command: `kubectl rollout resume deployment rolling-demo`
```text
deployment.apps/rolling-demo resumed
```

---

## Experiment 5: Stalled Rollout with Bad Image

### Command: `kubectl get pods -l app=rolling-demo`
```text
NAME                            READY   STATUS             RESTARTS   AGE
rolling-demo-5f49d8bc79-4x9qk   1/1     Running            0          4m
rolling-demo-5f49d8bc79-7zp2a   1/1     Running            0          4m
rolling-demo-5f49d8bc79-m41qp   1/1     Running            0          4m
rolling-demo-5f49d8bc79-x88la   1/1     Running            0          4m
rolling-demo-849db76c49-v1kql   0/1     ImagePullBackOff   0          38s
```

### Command: `kubectl describe deployment rolling-demo` (Snippet)
```text
Conditions:
  Type           Status  Reason
  ----           ------  ------
  Available      True    MinimumReplicasAvailable
  Progressing    False   ProgressDeadlineExceeded
```

---

## Experiment 6: Rollback

### Command: `kubectl rollout undo deployment rolling-demo`
```text
deployment.apps/rolling-demo rolled back
```

### Command: `kubectl rollout status deployment rolling-demo`
```text
deployment "rolling-demo" successfully rolled out
```

### Command: `kubectl get rs -l app=rolling-demo`
```text
NAME                      DESIRED   CURRENT   READY   AGE
rolling-demo-5f49d8bc79   4         4         4       6m
rolling-demo-679bc8f6d8   0         0         0       10m
rolling-demo-849db76c49   0         0         0       2m
```
*(Notice the broken ReplicaSet `849db76c49` was scaled to 0 and the stable ReplicaSet `5f49d8bc79` restored to 4).*

