# Diagrams: ConfigMap Injection & Update Behavior

Visual reference showing how a ConfigMap supplies configuration to Pods and how updates propagate.

---

## 1. Three Ways to Inject a ConfigMap into a Pod

```mermaid
flowchart LR
    CM["ConfigMap: app-config<br/>APP_ENV=dev<br/>LOG_LEVEL=debug<br/>app.properties=(multiline)"]

    subgraph Pod ["Pod Container"]
        ENV1["valueFrom.configMapKeyRef<br/>Single Env Var: APP_ENV=dev"]
        ENV2["envFrom.configMapRef<br/>All Keys as Env Vars"]
        VOL["volumes + volumeMounts<br/>/etc/config/APP_ENV<br/>/etc/config/LOG_LEVEL<br/>/etc/config/app.properties"]
    end

    CM -->|"Frozen at startup"| ENV1
    CM -->|"Frozen at startup"| ENV2
    CM -->|"Auto-synced symlink (no subPath)"| VOL
```

---

## 2. Live ConfigMap Update Sequence (Volume Mount vs Env Var)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as DevOps Engineer
    participant API as kube-apiserver / etcd
    participant Kubelet as Worker Node Kubelet
    participant PodVol as Pod (Volume Mount)
    participant PodEnv as Pod (Env Var / subPath)

    Dev->>API: Update ConfigMap (LOG_LEVEL: debug -> info)
    API->>Kubelet: Sync loop polls updated ConfigMap
    Kubelet->>PodVol: Atomic symlink swap (..data -> new dir)
    Note over PodVol: Sees LOG_LEVEL=info after ~60s<br/>(no Pod restart needed)
    Note over PodEnv: Still sees LOG_LEVEL=debug!<br/>Requires: kubectl rollout restart
```

