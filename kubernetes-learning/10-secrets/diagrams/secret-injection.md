# Diagrams: Secret Storage & Injection

Visual guide to how Secrets flow from `etcd` to a Pod and where security controls apply.

---

## 1. Secret Flow & `tmpfs` Memory Mounting

```mermaid
flowchart LR
    API["kube-apiserver + etcd<br/>(RBAC-protected, optional encryption at rest)"]
    Kubelet["Worker Node Kubelet<br/>(Only receives Secrets referenced by scheduled Pods)"]

    subgraph Pod ["Pod Container"]
        ENV["Env Var: GEMINI_API_KEY<br/>(Frozen at process start)"]
        VOL["Volume Mount: /var/secrets/api-key<br/>(tmpfs in RAM, readOnly, mode 0400)"]
    end

    API -->|"Watches referenced Secret"| Kubelet
    Kubelet -->|"Injected on start"| ENV
    Kubelet -->|"RAM-backed mount (auto-sync)"| VOL
```

