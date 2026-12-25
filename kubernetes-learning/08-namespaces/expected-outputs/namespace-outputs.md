# Expected Outputs: Namespace Operations

Verified representative terminal outputs for `lab-08-namespaces.md`.

---

## Experiment 1: Built-In Namespaces

### Command: `kubectl get ns`
```text
NAME              STATUS   AGE
default           Active   2d
kube-node-lease   Active   2d
kube-public       Active   2d
kube-system       Active   2d
```

---

## Experiment 3: Identical Service Names Across `dev` and `prod`

### Command: `kubectl get svc -n dev`
```text
NAME      TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE
api-svc   ClusterIP   10.96.45.102   <none>        80/TCP    18s
```

### Command: `kubectl get svc -n prod`
```text
NAME      TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE
api-svc   ClusterIP   10.96.188.74   <none>        80/TCP    15s
```

---

## Experiment 4: Same-Namespace vs Cross-Namespace Calls

### Inside `dev` Pod: `wget -qO- http://api-svc`
```text
Hello from DEV namespace
```

### Inside `dev` Pod: `wget -qO- http://api-svc.prod`
```text
Hello from PROD namespace
```

---

## Experiment 6: ResourceQuota Enforcement

### Command: `kubectl describe resourcequota dev-quota -n dev` (after scaling to 5)
```text
Name:            dev-quota
Namespace:       dev
Resource         Used   Hard
--------         ----   ----
limits.cpu       150m   1
limits.memory    192Mi  1Gi
pods             3      3
requests.cpu     75m    500m
requests.memory  96Mi   512Mi
```
*(ReplicaSet events show `exceeded quota: dev-quota, requested: pods=1, used: pods=3, limited: pods=3`).*

