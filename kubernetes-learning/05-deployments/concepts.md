# Concepts: Kubernetes Deployments

---

## 1. What is a Deployment?

A **Deployment** is a higher-level declarative Kubernetes object that provides declarative updates for Pods and ReplicaSets.

You describe a *desired state* in a Deployment, and the **Deployment Controller** changes the actual state to the desired state at a controlled rate.

```mermaid
graph TD
    subgraph Deployment Object
        D["Deployment: web-deploy<br/>Replicas: 3<br/>Strategy: RollingUpdate"]
    end

    subgraph ReplicaSets
        RS1["ReplicaSet v1 (active)<br/>Hash: 7b8979c5c<br/>Replicas: 3"]
        RS2["ReplicaSet v2 (historical)<br/>Hash: 6d5f49b8a<br/>Replicas: 0"]
    end

    subgraph Pods
        P1["Pod: web-deploy-7b8979c5c-1"]
        P2["Pod: web-deploy-7b8979c5c-2"]
        P3["Pod: web-deploy-7b8979c5c-3"]
    end

    D -->|Manages lifecycle of| RS1
    D -->|Keeps in history| RS2
    RS1 -->|Maintains| P1
    RS1 -->|Maintains| P2
    RS1 -->|Maintains| P3
```

---

## 2. Why Were Deployments Introduced?

In earlier modules, you learned that:
1. **Pods** do not self-heal when a node dies.
2. **ReplicaSets** provide self-healing and scaling, but **cannot perform rolling updates**. If you update a ReplicaSet's container image, existing Pods are completely unaffected!

Before Deployments, operators had to run client-side scripts (`kubectl rolling-update`) that manually created a second ReplicaSet, scaled it up pod-by-pod, and scaled down the old one. If the client machine crashed or lost network halfway through, the cluster was left in an inconsistent hybrid state.

**Deployments solved this by moving rollout orchestration into the Kubernetes Control Plane.**

---

## 3. The Three-Tier Hierarchy: Deployment → ReplicaSet → Pod

It is vital to understand that a Deployment does **NOT** manage Pods directly!

1. The **Deployment** manages **ReplicaSets**.
2. The **ReplicaSet** manages **Pods**.
3. The **Pod** runs the **Containers**.

### Why this design?
By keeping historical ReplicaSets around with `replicas: 0`, Kubernetes retains the exact blueprint of previous versions. A rollback (`kubectl rollout undo`) simply scales up the old ReplicaSet and scales down the current one!

---

## 4. The `pod-template-hash` Label

Whenever a Deployment is applied, the Deployment controller calculates a 32-bit FNV-1a hash of the `spec.template` (e.g. `7b8979c5c`).

It attaches this hash as a label:
```text
pod-template-hash: 7b8979c5c
```
- The ReplicaSet name becomes: `<deployment-name>-<hash>` (e.g., `web-deploy-7b8979c5c`).
- The Pod names become: `<deployment-name>-<hash>-<random-5-chars>` (e.g., `web-deploy-7b8979c5c-4x9qk`).

This hash ensures that the Deployment controller can distinguish between Pods belonging to version 1 and Pods belonging to version 2 during a progressive rollout.

> [!WARNING]
> Never manually add or modify the `pod-template-hash` label on your Pods or selectors. It is reserved exclusively for Kubernetes internal tracking.

---

## 5. Field-by-Field Breakdown of a Deployment YAML

```yaml
apiVersion: apps/v1                # 1. API group & version
kind: Deployment                   # 2. Resource Kind
metadata:
  name: shop-frontend              # 3. Unique Deployment name
  namespace: default               # 4. Target namespace
  labels:
    app: shop                      # 5. Metadata labels for the Deployment object
    tier: frontend
spec:
  replicas: 3                      # 6. Desired number of Pods
  revisionHistoryLimit: 10         # 7. How many old ReplicaSets to retain
  progressDeadlineSeconds: 600     # 8. Timeout before rollout is flagged as failed
  strategy:                        # 9. Rollout strategy definition
    type: RollingUpdate            # RollingUpdate (default) or Recreate
    rollingUpdate:
      maxSurge: 25%                # Max extra pods allowed during rollout
      maxUnavailable: 25%          # Max pods that can be offline during rollout
  selector:                        # 10. Label selector to target owned Pods
    matchLabels:
      app: shop
      tier: frontend
  template:                        # 11. Pod Template Blueprint
    metadata:
      labels:
        app: shop
        tier: frontend
    spec:                          # 12. Pod Specification
      containers:
      - name: nginx
        image: nginx:1.25
        ports:
        - containerPort: 80
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 250m
            memory: 256Mi
```

### Detailed Field Explanation:

| Field | Mandatory? | Default | Explanation |
|---|---|---|---|
| `spec.replicas` | No | `1` | Desired number of identical pods. |
| `spec.selector` | **Yes** | — | Label query over pods. Must match `template.metadata.labels`. **Immutable after creation!** |
| `spec.template` | **Yes** | — | The pod blueprint. Any change to this field triggers a new rollout. |
| `spec.strategy.type` | No | `RollingUpdate` | Either `RollingUpdate` (zero-downtime gradual swap) or `Recreate` (kill all old pods first). |
| `spec.revisionHistoryLimit` | No | `10` | The number of old ReplicaSets to keep in etcd to allow rollback. Setting to `0` disables rollback. |
| `spec.progressDeadlineSeconds` | No | `600` (10m) | Number of seconds Kubernetes waits before marking a stalled rollout as failed in status conditions. |

---

## 6. What Triggers a Deployment Rollout?

A rollout is **ONLY** triggered when the Deployment's **`spec.template`** is modified!

### Modifications that TRIGGER a rollout (New ReplicaSet created):
- Updating container image (`nginx:1.25` → `nginx:1.26`).
- Changing environment variables.
- Modifying resource requests or limits.
- Adding or changing container ports, probes, or volume mounts.
- Updating Pod template labels or annotations.

### Modifications that DO NOT trigger a rollout (Existing ReplicaSet scaled):
- Changing `spec.replicas` (e.g. 3 → 5). Only causes the current ReplicaSet to scale up.
- Modifying `revisionHistoryLimit`.
- Changing `progressDeadlineSeconds`.

---

## 7. Common Failure Modes and Anti-Patterns

1. **Selector Mutation**: Attempting to change `spec.selector` on an existing Deployment is prohibited by the API server. If you must change selectors, you must delete the Deployment and recreate it.
2. **Missing `resources`**: Deployments running without CPU/Memory limits can consume all node resources, leading to node starvation and cascading evictions.
3. **Using `latest` image tag**: If you use `image: myapp:latest` and push a new image with the same tag, Kubernetes will NOT detect a change in `spec.template` unless the `imagePullPolicy` is set to `Always` and pods are manually restarted. Always use immutable version tags (e.g. `v1.2.0` or git SHA).

