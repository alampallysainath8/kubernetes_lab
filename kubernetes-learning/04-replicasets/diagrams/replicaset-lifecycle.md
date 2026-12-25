# Diagrams: ReplicaSet Architecture and Lifecycle

Visual explanations of how ReplicaSets maintain desired counts and heal from node or container failures.

---

## 1. ReplicaSet Self-Healing Sequence

What happens when a Pod is killed or a node crashes:

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Admin or Failure Event
    participant API as kube-apiserver
    participant RSC as ReplicaSet Controller
    participant Sched as kube-scheduler
    participant Node as Worker Node (Kubelet)

    Note over RSC: Desired = 3, Actual = 3
    Dev->>API: kubectl delete pod frontend-rs-xyz
    API->>Node: Terminate container process
    API-->>RSC: Watch Event: Pod frontend-rs-xyz deleted!
    Note over RSC: Reconcile Loop Triggered!<br/>Desired = 3, Actual = 2 (Deficit detected)
    RSC->>API: POST /api/v1/pods (Generate new Pod from spec.template)
    API->>API: Persist new Pod 'frontend-rs-new' (Phase: Pending)
    Sched->>API: Watch: Unscheduled pod detected
    Sched->>API: Assign 'frontend-rs-new' to minikube node
    Node->>API: Watch: Pod scheduled to me
    Node->>Node: Pull image, start container
    Node->>API: Pod Phase: Running
    API-->>RSC: Actual = 3, Desired = 3 (Reconciled!)
```

---

## 2. Pod Adoption Mechanism

How an active ReplicaSet claims existing standalone Pods that share its label selector:

```mermaid
flowchart TD
    subgraph Cluster State
        P1["Standalone Pod: my-manual-pod<br/>Labels: app=web, tier=fe<br/>ownerReferences: NONE"]
        RS["ReplicaSet: web-rs<br/>Desired: 2<br/>Selector: app=web, tier=fe<br/>Currently running: 1 pod (web-rs-aaa)"]
    end

    RS -->|Queries API Server| Query["Search pods with app=web, tier=fe"]
    Query -->|Discovers| P1
    RS -->|Adopts P1| Adopt["Patch P1 metadata.ownerReferences<br/>UID: web-rs-uid"]
    Adopt --> Recalculate{"Actual pods now = 2<br/>Matches desired: 2?"}
    Recalculate -- YES --> Stable["No new pods created. Desired state reached!"]
```

