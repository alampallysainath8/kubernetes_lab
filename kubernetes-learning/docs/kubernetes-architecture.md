# ☸️ Kubernetes Architecture: Deep Dive

> A comprehensive reference for understanding every component of a Kubernetes cluster — what it does, why it exists, and what happens when things go wrong.

---

## Table of Contents

1. [What is Kubernetes?](#what-is-kubernetes)
2. [High-Level Architecture](#high-level-architecture)
3. [Control Plane Components](#control-plane-components)
4. [Worker Node Components](#worker-node-components)
5. [How a Pod Gets Scheduled](#how-a-pod-gets-scheduled)
6. [Kubernetes API Objects Overview](#kubernetes-api-objects-overview)
7. [The Reconciliation Loop](#the-reconciliation-loop)
8. [Self-Healing Walkthrough](#self-healing-walkthrough)
9. [Production Notes](#production-notes)

---

## What is Kubernetes?

### The Problem It Solves

Imagine you have a web application composed of 5 services, each needing to run as a Docker container. You need to:

- Run multiple copies of each service for reliability
- Automatically restart crashed containers
- Balance load across container instances
- Roll out new versions without downtime
- Scale up during traffic spikes and scale down to save cost
- Route traffic between services that may be on different machines
- Store sensitive config like passwords securely
- Manage storage that persists even if a container dies

You could script all of this with Docker and shell scripts — but you'd be reinventing the wheel, and it would be fragile. **Kubernetes is the production-grade solution to this problem.**

### Brief History

| Year | Milestone |
|------|-----------|
| 2003 | Google develops **Borg** — internal cluster management system running billions of containers/week |
| 2013 | Google develops **Omega** — improved successor to Borg |
| 2014 | Google open-sources **Kubernetes** (Greek for "helmsman/governor"), inspired by Borg |
| 2016 | CNCF (Cloud Native Computing Foundation) takes stewardship |
| 2018 | Kubernetes v1.10 — mature, all major clouds have managed K8s offerings |
| 2024 | Kubernetes v1.30+ — industry standard, runs on every cloud, bare metal, and local |

### Core Philosophy

Kubernetes uses a **declarative model**:
- You declare **what you want** (desired state) in YAML
- Kubernetes continuously works to make **what exists** (current state) match what you declared
- If something drifts (a container crashes, a node goes down), Kubernetes fixes it automatically

This is fundamentally different from imperative scripting ("do step 1, then step 2").

---

## High-Level Architecture

A Kubernetes cluster consists of:
- **Control Plane** — the "brain" that manages the cluster
- **Worker Nodes** — machines that run your application workloads (Pods)

```mermaid
flowchart TD
    subgraph CP["🧠 Control Plane (Master Node)"]
        API["🌐 API Server\n(kube-apiserver)\nSingle entry point for all operations"]
        ETCD["🗄️ etcd\nDistributed key-value store\nSource of truth for all cluster state"]
        SCHED["📋 Scheduler\n(kube-scheduler)\nDecides which node runs each Pod"]
        CM["⚙️ Controller Manager\n(kube-controller-manager)\nRuns all built-in control loops"]
    end

    subgraph W1["⚙️ Worker Node 1"]
        KL1["Kubelet"]
        KP1["kube-proxy"]
        CR1["Container Runtime\n(Docker/containerd)"]
        P1["Pod A"]
        P2["Pod B"]
    end

    subgraph W2["⚙️ Worker Node 2"]
        KL2["Kubelet"]
        KP2["kube-proxy"]
        CR2["Container Runtime"]
        P3["Pod C"]
        P4["Pod D"]
    end

    USER["👤 User / kubectl"] -->|HTTPS REST API| API
    API <-->|read/write state| ETCD
    API --> SCHED
    API --> CM
    API -->|desired state| KL1
    API -->|desired state| KL2
    KL1 --> CR1
    KL2 --> CR2
    CR1 --> P1
    CR1 --> P2
    CR2 --> P3
    CR2 --> P4
```

---

## Control Plane Components

### 1. API Server (`kube-apiserver`)

**What it does:**
The API Server is the **single front door** to the Kubernetes control plane. Every operation — from `kubectl get pods` to a controller updating a Pod's status — goes through the API Server.

It:
- Exposes the Kubernetes REST API over HTTPS (default port 6443)
- Validates and authenticates all requests
- Persists resource state to etcd (and only the API Server talks to etcd directly)
- Sends watch notifications to controllers and the kubelet

**Why it exists:**
Centralizing all access through one component makes it possible to:
- Enforce consistent authentication and authorization
- Provide a single audit trail
- Allow etcd to be protected (only one component writes to it)

**What happens if it fails:**
- `kubectl` commands stop working immediately
- Controllers cannot receive updates (but they continue reconciling from their last known state)
- Kubelets continue running existing Pods (they cached state locally)
- **New Pods cannot be scheduled** — the cluster keeps running but cannot change

**Key detail:** The API server is **stateless** — it stores nothing itself. All state lives in etcd. This means API Server can be scaled horizontally (multiple replicas behind a load balancer).

---

### 2. etcd

**What it does:**
etcd is a **distributed, strongly consistent key-value store**. It is the persistent memory of the Kubernetes cluster — every resource (every Pod, Deployment, Service, ConfigMap, etc.) is stored here as a JSON/protobuf value under a key like `/registry/pods/default/my-pod`.

**Why it exists:**
Kubernetes needs a **single source of truth** for cluster state. Using a distributed system (Raft consensus algorithm) means:
- If one etcd node fails, others continue serving reads/writes
- Data is consistent — no split-brain scenarios

**What happens if it fails:**
- **Cluster state becomes read-only** — the API Server can still serve cached reads but cannot persist new state
- No new resources can be created, updated, or deleted
- Existing workloads continue running (Kubelets don't depend on etcd directly)
- **This is a critical failure** — restore from backup immediately

**Key detail:** etcd uses the **Raft consensus algorithm**. For a cluster of N nodes, it can tolerate `(N-1)/2` failures. For production: run 3 or 5 etcd nodes. Never run 2 (losing one makes quorum impossible).

**What's stored in etcd:**
```
/registry/pods/default/my-nginx
/registry/deployments/apps/default/my-deploy
/registry/services/specs/default/my-service
/registry/configmaps/default/app-config
/registry/secrets/default/db-credentials
```

---

### 3. Scheduler (`kube-scheduler`)

**What it does:**
The Scheduler watches for newly created Pods that have no `nodeName` assigned. For each such Pod, it **selects the best Worker Node** to run it on and writes that Node's name into the Pod's spec.

The scheduling decision considers:
- **Filtering** (hard constraints): Node has enough CPU/memory? Node has the required taints/tolerations? Node matches affinity rules? Port conflicts?
- **Scoring** (soft preferences): Node with least allocated resources? Node where the image is already pulled? Spread Pods across zones?

**Why it exists:**
You shouldn't have to manually decide which machine runs each container. The Scheduler automates optimal placement.

**What happens if it fails:**
- Existing Pods continue running
- **New Pods remain in `Pending` state indefinitely** — they exist in etcd but no Node is assigned
- The scheduler is stateless — restarting it recovers normal operation

**Key detail:** You can write **custom schedulers** and tell specific Pods to use them (`schedulerName: my-custom-scheduler`).

---

### 4. Controller Manager (`kube-controller-manager`)

**What it does:**
The Controller Manager is a single binary that runs **dozens of built-in controllers** as goroutines. Each controller runs a **reconciliation loop**:

```
Watch API Server for resource changes
  → Compare desired state vs. current state
  → If they differ: take action to reconcile
  → Repeat forever
```

Key built-in controllers:

| Controller | What it manages |
|---|---|
| **Node Controller** | Monitors Node health; marks Pods for eviction if a Node goes down |
| **ReplicaSet Controller** | Ensures the correct number of Pod replicas are running |
| **Deployment Controller** | Manages rollouts by creating/updating ReplicaSets |
| **Job Controller** | Tracks completed Pods; creates retries on failure |
| **CronJob Controller** | Creates Jobs on a cron schedule |
| **Service Account Controller** | Creates default ServiceAccounts in new Namespaces |
| **Namespace Controller** | Cleans up resources when a Namespace is deleted |
| **Endpoints Controller** | Keeps the list of Pod IPs in a Service's Endpoints updated |

**Why it exists:**
Separating the control logic into controllers makes the system **modular, extensible, and fault-tolerant**. Each controller is independently responsible for one resource type.

**What happens if it fails:**
- Existing Pods continue running
- **Self-healing stops** — crashed Pods won't be replaced, ReplicaSets won't scale
- Cluster state can drift from desired state

---

## Worker Node Components

### 1. Kubelet

**What it does:**
The Kubelet is the **primary node agent** running on every Worker Node. It:
- Registers the Node with the API Server
- Watches the API Server for Pods assigned to its Node
- Instructs the container runtime to start/stop containers
- Runs health checks (liveness, readiness, startup probes) and reports results to the API Server
- Reports Node and Pod status back to the API Server
- Mounts volumes into Pods

**Why it exists:**
Something needs to be the bridge between Kubernetes' desired state (in etcd) and the actual containers running on each machine.

**What happens if it fails:**
- The Node is marked as `NotReady` by the Node Controller
- After a timeout (~5 min default), Pods on that Node are marked for eviction and rescheduled elsewhere
- **New Pods cannot start on that Node**

**Key detail:** Kubelet does NOT use `kubectl` or the Kubernetes client library. It talks directly to the API Server's REST API.

---

### 2. kube-proxy

**What it does:**
kube-proxy runs on every Node and maintains **network rules** (iptables or IPVS) that allow network communication to Pods from inside or outside the cluster. It implements the **Service abstraction** at the network level.

When a Service is created, kube-proxy adds rules so that traffic sent to the Service's `ClusterIP:port` gets forwarded to one of the backing Pod IPs.

**Why it exists:**
Pods have ephemeral IPs that change when they restart. Services need a stable IP. kube-proxy makes the stable Service IP actually work at the networking layer.

**What happens if it fails:**
- Existing connections may continue (iptables rules persist)
- **New Services won't have network rules** — traffic to new Services is dropped
- DNS-based discovery breaks for new Services

**Key detail:** In modern clusters, kube-proxy uses `iptables` (default) or `ipvs` mode. Some CNI plugins (like Cilium with eBPF) replace kube-proxy entirely.

---

### 3. Container Runtime

**What it does:**
The container runtime is the software that **actually runs containers**. The Kubelet talks to it via the **CRI (Container Runtime Interface)**. The runtime handles:
- Pulling images from registries
- Creating and destroying containers
- Managing container filesystems
- Reporting container status to the Kubelet

**Common runtimes:**
| Runtime | Notes |
|---|---|
| **containerd** | Default in most modern K8s distributions; lightweight |
| **Docker Engine** | Was the original default; deprecated in K8s 1.24+ as CRI |
| **CRI-O** | Lightweight, designed specifically for Kubernetes |

**Key detail:** Minikube on Windows typically uses `containerd` as the container runtime inside the Minikube VM.

---

## How a Pod Gets Scheduled

Here is the complete step-by-step flow from `kubectl apply` to a running container:

```mermaid
sequenceDiagram
    actor User
    participant kubectl
    participant APIServer as API Server
    participant etcd
    participant Scheduler
    participant ControllerMgr as Controller Manager
    participant Kubelet
    participant Runtime as Container Runtime

    User->>kubectl: kubectl apply -f pod.yaml
    kubectl->>APIServer: POST /api/v1/namespaces/default/pods (HTTPS)
    APIServer->>APIServer: Authenticate & Authorize
    APIServer->>APIServer: Validate Pod spec
    APIServer->>etcd: Write Pod object (nodeName = "")
    APIServer-->>kubectl: 201 Created

    Note over Scheduler: Watching API Server for unscheduled Pods
    APIServer->>Scheduler: Watch event: new Pod with no nodeName
    Scheduler->>Scheduler: Filter nodes (resources, taints, affinity)
    Scheduler->>Scheduler: Score remaining nodes
    Scheduler->>APIServer: PATCH pod/status: nodeName = "worker-node-1"
    APIServer->>etcd: Update Pod with nodeName

    Note over Kubelet: Watching API Server for Pods on its Node
    APIServer->>Kubelet: Watch event: Pod assigned to worker-node-1
    Kubelet->>Runtime: Pull image (if not cached)
    Runtime-->>Kubelet: Image ready
    Kubelet->>Runtime: Create and start container
    Runtime-->>Kubelet: Container running (PID, IP)
    Kubelet->>APIServer: PATCH pod/status: phase=Running, podIP=10.0.0.5
    APIServer->>etcd: Update Pod status
```

---

## Kubernetes API Objects Overview

Every resource in Kubernetes is an **API object** with a standard structure:

```yaml
apiVersion: <group>/<version>   # Which API group and version
kind: <ResourceType>            # The type of object
metadata:                       # Object identity and metadata
  name: <name>
  namespace: <namespace>
  labels: {}
  annotations: {}
spec:                           # Desired state (what you want)
  ...
status:                         # Current state (set by K8s, read-only for you)
  ...
```

**Key API groups:**

| Group | Examples |
|---|---|
| `v1` (core) | Pod, Service, ConfigMap, Secret, Namespace, PersistentVolume |
| `apps/v1` | Deployment, ReplicaSet, StatefulSet, DaemonSet |
| `batch/v1` | Job, CronJob |
| `networking.k8s.io/v1` | Ingress, NetworkPolicy |
| `rbac.authorization.k8s.io/v1` | Role, ClusterRole, RoleBinding |
| `autoscaling/v2` | HorizontalPodAutoscaler |
| `storage.k8s.io/v1` | StorageClass |

---

## The Reconciliation Loop

The reconciliation loop (also called the **control loop**) is the fundamental operating pattern of every Kubernetes controller.

```mermaid
flowchart TD
    WATCH["👁️ Watch API Server\nfor resource events"] --> EVENT["📨 Event received\n(Add / Update / Delete)"]
    EVENT --> OBSERVE["🔍 Observe current state\nWhat does the cluster actually look like?"]
    OBSERVE --> COMPARE["⚖️ Compare desired vs current\nAre they the same?"]
    COMPARE -->|Same| WATCH
    COMPARE -->|Different| ACT["⚡ Take corrective action\nCreate / Update / Delete resources"]
    ACT --> REPORT["📝 Update status in API Server"]
    REPORT --> WATCH

    style WATCH fill:#1a73e8,color:#fff
    style ACT fill:#e53935,color:#fff
    style COMPARE fill:#fb8c00,color:#fff
```

**Example: ReplicaSet Controller reconciliation**

| Desired State | Current State | Action |
|---|---|---|
| 3 replicas | 3 running | No action |
| 3 replicas | 2 running (1 crashed) | Create 1 new Pod |
| 3 replicas | 4 running (extra created) | Delete 1 Pod |
| 0 replicas | 3 running (scale to 0) | Delete 3 Pods |

**Why this design is powerful:**
- It is **eventually consistent** — even if actions fail temporarily, the loop retries
- It **tolerates partial failures** — each reconciliation is independent
- Controllers don't need to know *why* state changed — they just fix it
- **Any drift is automatically corrected** — if someone manually deletes a Pod that a ReplicaSet manages, the controller creates a replacement

---

## Self-Healing Walkthrough

Scenario: A Deployment manages 3 replicas of an nginx Pod. One Node crashes.

```mermaid
flowchart TD
    A["✅ Normal State\n3 Pods on 2 Nodes\nNode1: 2 Pods, Node2: 1 Pod"] --> B["💥 Node1 becomes unreachable\nNetwork partition / power loss"]
    B --> C["Node Controller detects\nNode1 not reporting for 40s\nMarks Node1 as NotReady"]
    C --> D["After node-monitor-grace-period (5m)\nNode Controller evicts Pods from Node1"]
    D --> E["Pod objects have deletionTimestamp\nStatus: Terminating"]
    E --> F["ReplicaSet Controller sees\nonly 1 running Pod (need 3)"]
    F --> G["Creates 2 new Pod specs\nnodeName empty, waits for Scheduler"]
    G --> H["Scheduler assigns both new Pods\nto Node2 (only available node)"]
    H --> I["Kubelet on Node2 starts containers\nReports phase=Running"]
    I --> J["✅ Recovered State\n3 Pods running on Node2\nAutomatic, no human intervention"]

    style A fill:#2e7d32,color:#fff
    style B fill:#c62828,color:#fff
    style J fill:#2e7d32,color:#fff
```

**Timeline:**
- T+0: Node1 crashes
- T+40s: Node Controller marks Node1 `NotReady`
- T+5m 40s: Pods on Node1 are marked for eviction
- T+5m 45s: Scheduler assigns new Pods to Node2
- T+5m 50s: Containers start, Pods enter `Running`
- T+6m: Full capacity restored automatically

---

## Production Notes

| Concern | Best Practice |
|---|---|
| **etcd backup** | Backup etcd regularly (every hour in prod). Store snapshots off-cluster. |
| **Control plane HA** | Run 3+ control plane nodes; put etcd on dedicated nodes for large clusters |
| **API server** | Put a load balancer in front of multiple API server replicas |
| **Node failure budget** | Plan for N-1 node failures; use PodDisruptionBudgets |
| **Resource limits** | Always set CPU/memory requests and limits on every container |
| **Scheduler** | Use `topologySpreadConstraints` to spread Pods across zones/nodes |
| **etcd size** | etcd struggles above 8GB; use `kubectl` to audit large resources |
| **Monitoring** | Monitor etcd latency, API server response times, and scheduler queue depth |
