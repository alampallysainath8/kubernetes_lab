# Diagrams: Namespace Logical Partitioning & Cross-Namespace DNS

Visual architecture explaining how Namespaces divide a single cluster and how CoreDNS resolves service names across boundaries.

---

## 1. Multi-Environment Logical Isolation

```mermaid
graph TD
    subgraph Physical Kubernetes Cluster
        Nodes["Shared Worker Nodes & Control Plane<br/>Cluster-Scoped: Node, PV, StorageClass, ClusterRole"]

        subgraph NS_DEV ["Namespace: dev"]
            DevDeploy["Deployment: api-deploy"]
            DevSvc["Service: api-svc<br/>DNS: api-svc.dev.svc.cluster.local"]
            DevDeploy --> DevSvc
        end

        subgraph NS_PROD ["Namespace: prod"]
            ProdDeploy["Deployment: api-deploy"]
            ProdSvc["Service: api-svc<br/>DNS: api-svc.prod.svc.cluster.local"]
            ProdDeploy --> ProdSvc
        end

        subgraph NS_SYS ["Namespace: kube-system"]
            CoreDNS["CoreDNS"]
            KubeProxy["kube-proxy"]
        end
    end
```

---

## 2. Same-Namespace vs Cross-Namespace DNS Resolution

```mermaid
sequenceDiagram
    autonumber
    participant DevPod as Pod in 'dev' namespace
    participant DNS as CoreDNS
    participant DevSvc as api-svc (dev)
    participant ProdSvc as api-svc (prod)

    DevPod->>DNS: Query "api-svc" (short name)
    Note over DNS: Appends Pod's own namespace:<br/>api-svc.dev.svc.cluster.local
    DNS-->>DevPod: Returns ClusterIP of dev's api-svc
    DevPod->>DevSvc: Connects to dev workload

    DevPod->>DNS: Query "api-svc.prod" (explicit namespace)
    Note over DNS: Resolves:<br/>api-svc.prod.svc.cluster.local
    DNS-->>DevPod: Returns ClusterIP of prod's api-svc
    DevPod->>ProdSvc: Connects across namespace boundary!
```

