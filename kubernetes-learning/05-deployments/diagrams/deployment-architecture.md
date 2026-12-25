# Diagrams: Deployment Architecture and Controller Mechanics

Visual diagrams explaining how Deployments orchestrate ReplicaSets and manage Pod lifecycles.

---

## 1. The Deployment Controller Architecture

How the `Deployment Controller` interacts with the `ReplicaSet Controller` and `Kubelet`:

```mermaid
sequenceDiagram
    autonumber
    actor Dev as DevOps Engineer
    participant API as kube-apiserver
    participant DC as Deployment Controller
    participant RSC as ReplicaSet Controller
    participant Node as Kubelet (Node)

    Dev->>API: kubectl apply -f deployment.yaml (image: v1)
    API-->>DC: Deployment created event
    DC->>API: Calculate pod-template-hash (e.g. 7b8979c5c)
    DC->>API: Create ReplicaSet 'deploy-7b8979c5c' (replicas: 3)
    API-->>RSC: ReplicaSet created event
    RSC->>API: Create 3 Pods with label pod-template-hash=7b8979c5c
    API->>Node: Schedule & run containers
    Node-->>API: 3 Pods Ready
    API-->>DC: Deployment status: 3/3 available
```

---

## 2. Pod-Template-Hash Calculation & Relationship

```mermaid
graph TD
    subgraph Spec Template
        T["spec.template<br/>Image: nginx:1.25<br/>Labels: app=web"]
    end

    subgraph Hash Function
        H["FNV-1a 32-bit Hash Algorithm"]
    end

    subgraph Generated Objects
        RS["ReplicaSet: web-deploy-7b8979c5c<br/>Labels: pod-template-hash=7b8979c5c"]
        P1["Pod: web-deploy-7b8979c5c-9m4k1"]
        P2["Pod: web-deploy-7b8979c5c-x2pl9"]
    end

    T --> H
    H -->|Result: 7b8979c5c| RS
    RS --> P1
    RS --> P2
```

---

## 3. Scaling vs Rollout Trigger

```mermaid
flowchart TD
    Mod["User Modifies Deployment Spec"] --> Check{"Did spec.template change?"}
    Check -- NO: Only replicas changed (e.g. 3 -> 5) --> ScaleOnly["Deployment Controller updates active ReplicaSet.spec.replicas<br/>(No new ReplicaSet created!)"]
    Check -- YES: Image, env, resources, or labels changed --> RolloutNew["Deployment Controller creates a NEW ReplicaSet<br/>(Old ReplicaSet scaled to 0 gradually)"]
```

