# Diagrams: Labels, Selectors, and Metadata

Visual diagrams explaining how labels and selectors decouple workloads and drive Kubernetes routing and orchestration.

---

## 1. N-Dimensional Labeling Grid

Unlike a single-parent hierarchy, a Pod can be selected along multiple dimensions simultaneously (Environment, Tier, Team, Release, Region).

```mermaid
graph TD
    subgraph Multi-Dimensional Labels
        P1["Pod 1<br/>app=shop<br/>tier=frontend<br/>env=prod<br/>canary=false"]
        P2["Pod 2<br/>app=shop<br/>tier=frontend<br/>env=prod<br/>canary=true"]
        P3["Pod 3<br/>app=shop<br/>tier=backend<br/>env=prod"]
        P4["Pod 4<br/>app=shop<br/>tier=frontend<br/>env=dev"]
    end

    subgraph Queries & Controllers
        Q1["Query: env=prod"]
        Q2["Query: tier=frontend, env=prod"]
        Q3["Query: canary=true"]
    end

    Q1 --> P1
    Q1 --> P2
    Q1 --> P3

    Q2 --> P1
    Q2 --> P2

    Q3 --> P2
```

---

## 2. Service Endpoints Discovery via Labels

How the `kube-controller-manager` Endpoints Controller watches Pod labels to maintain the active list of backend IPs.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as DevOps Engineer
    participant API as kube-apiserver
    participant EPC as Endpoints Controller
    participant EP as Service Endpoints Object
    participant Pod as Pod Fleet

    Admin->>API: kubectl apply pod (labels: app=web, tier=fe)
    API->>Pod: Schedule & Start Pod (Allocated IP: 10.244.0.22)
    EPC->>API: Watch Pods with matching labels (app=web, tier=fe)
    API-->>EPC: New Pod Ready! IP=10.244.0.22
    EPC->>API: Update Service Endpoints: Add 10.244.0.22:80
    API->>EP: Store active endpoint
    Note over EP: kube-proxy on all worker nodes<br/>updates iptables/IPVS to route traffic to 10.244.0.22
```

---

## 3. Label Selector Matching Logic (AND vs OR)

Within a selector, conditions are combined using logical `AND`. To achieve `OR`, use set-based `In` expressions.

```mermaid
flowchart TD
    Start["Evaluate Pod Labels against Selector"] --> Check1{"Match app == 'shop'?"}
    Check1 -- No --> Reject["Exclude from Endpoints / Controller"]
    Check1 -- Yes --> Check2{"tier IN ('frontend', 'api')?"}
    Check2 -- No --> Reject
    Check2 -- Yes --> Check3{"env != 'dev'?"}
    Check3 -- No --> Reject
    Check3 -- Yes --> Accept["Include in Endpoints / Managed ReplicaSet"]
```

