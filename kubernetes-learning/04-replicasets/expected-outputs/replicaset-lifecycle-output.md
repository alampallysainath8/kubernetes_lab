# Expected Outputs: ReplicaSet Operations

Verified CLI outputs for all experiments in `lab-04-replicasets.md`.

---

## Experiment 1: Deploying `rs-basic-3-replicas.yaml`

### Command: `kubectl get rs`
```text
NAME       DESIRED   CURRENT   READY   AGE
rs-basic   3         3         3       18s
```

### Command: `kubectl get pods --show-labels`
```text
NAME             READY   STATUS    RESTARTS   AGE   LABELS
rs-basic-2q8lm   1/1     Running   0          22s   app=demo-app,tier=frontend
rs-basic-7x9qk   1/1     Running   0          22s   app=demo-app,tier=frontend
rs-basic-m41zp   1/1     Running   0          22s   app=demo-app,tier=frontend
```

---

## Experiment 2: Self-Healing After Pod Deletion

### Command: `kubectl delete pod rs-basic-7x9qk`
```text
pod "rs-basic-7x9qk" deleted
```

### Command: `kubectl get pods`
```text
NAME             READY   STATUS    RESTARTS   AGE
rs-basic-2q8lm   1/1     Running   0          65s
rs-basic-m41zp   1/1     Running   0          65s
rs-basic-w99ax   1/1     Running   0          4s
```
*(Notice `rs-basic-w99ax` spawned in 4 seconds to replace the deleted pod).*

---

## Experiment 3: Scaling

### Command: `kubectl scale rs rs-basic --replicas=1`
```text
replicaset.apps/rs-basic scaled
```

### Command: `kubectl get pods`
```text
NAME             READY   STATUS        RESTARTS   AGE
rs-basic-2q8lm   1/1     Running       0          1m30s
rs-basic-m41zp   0/1     Terminating   0          1m30s
rs-basic-w99ax   0/1     Terminating   0          29s
```

---

## Experiment 4: Set-Based Selectors

### Command: `kubectl get rs rs-matchexpressions`
```text
NAME                  DESIRED   CURRENT   READY   AGE
rs-matchexpressions   2         2         2       35s
```

### Command: `kubectl get pods -l 'tier in (worker, processor)'`
```text
NAME                        READY   STATUS    RESTARTS   AGE
rs-matchexpressions-4p8kl   1/1     Running   0          40s
rs-matchexpressions-9b2vt   1/1     Running   0          40s
```

---

## Experiment 6: Selector Mismatch Error

### Command: `kubectl apply -f yaml/rs-invalid-selector-mismatch.yaml`
```text
The ReplicaSet "rs-broken-selector" is invalid: spec.template.metadata.labels: Invalid value: map[string]string{"app":"user-profile", "tier":"frontend"}: `selector` does not match template `labels`
```

