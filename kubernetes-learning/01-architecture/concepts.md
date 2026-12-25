# 🧠 Module 01: Architecture — Deep Concepts

> Going deeper than the overview — control loops, kubectl internals, etcd, admission control, and how K8s compares to alternatives.

---

## Table of Contents

1. [The Kubernetes Control Loop in Depth](#1-the-kubernetes-control-loop-in-depth)
2. [How kubectl Communicates with the API Server](#2-how-kubectl-communicates-with-the-api-server)
3. [Authentication and Authorization Overview](#3-authentication-and-authorization-overview)
4. [How etcd Stores State](#4-how-etcd-stores-state)
5. [Admission Controllers](#5-admission-controllers)
6. [Custom Resource Definitions (CRDs)](#6-custom-resource-definitions-crds)
7. [K8s vs Docker Compose vs Docker Swarm](#7-kubernetes-vs-docker-compose-vs-docker-swarm)

---

## 1. The Kubernetes Control Loop in Depth

### What Is a Control Loop?

A **control loop** is a continuous process that:
1. Observes the current state of the world
2. Compares it to the desired state
3. Takes action to reconcile any difference
4. Repeats indefinitely

This is not unique to Kubernetes — your home thermostat uses a control loop:
- **Desired state**: 22°C (you set on the dial)
- **Current state**: 19°C (thermometer reading)
- **Action**: Turn on the heater
- **Loop**: Check again in 1 minute

Kubernetes applies this exact model to cluster management.

---

### The Informer Pattern (How Controllers Watch Efficiently)

Controllers don't poll the API Server every second. They use the **Informer** pattern:

```mermaid
flowchart TD
    API["API Server"] -->|Initial LIST all Pods| CACHE["Local Cache\n(Thread-safe store)"]
    API -->|WATCH stream\n(long-lived HTTP connection)| REFLECTOR["Reflector\n(goroutine)"]
    REFLECTOR -->|Events: Added/Modified/Deleted| DELTA_QUEUE["Delta FIFO Queue"]
    DELTA_QUEUE --> CACHE
    CACHE -->|Triggers| HANDLER["Event Handlers\nonAdd / onUpdate / onDelete"]
    HANDLER --> WORK_QUEUE["Work Queue\n(rate-limited, deduplicating)"]
    WORK_QUEUE --> RECONCILER["Reconciler\n(your controller logic)"]
    RECONCILER -->|Create/Update/Delete| API
```

**Why this matters:**
- Controllers work from a **local cache** — they don't hammer the API Server with requests
- If a reconciliation fails, it goes back to the work queue and retries with **exponential backoff**
- The work queue **deduplicates** — if the same object changes 100 times in 1 second, it's only reconciled once

---

### Reconciliation Deep Dive: ReplicaSet Example

```mermaid
flowchart TD
    START["ReplicaSet spec:\nreplicas: 3\nselector: app=nginx"] --> OBSERVE["Observe: List Pods with label app=nginx"]
    OBSERVE --> COUNT["Count running Pods: found 2"]
    COUNT --> COMPARE{"2 == 3?"}
    COMPARE -->|No: deficit| CREATE["Create 1 new Pod\nusing Pod template"]
    COMPARE -->|Yes: match| SLEEP["Sleep until next event"]
    CREATE --> WAIT["Wait for API Server acknowledgment"]
    WAIT --> OBSERVE
    SLEEP --> OBSERVE

    subgraph "Error Handling"
        WAIT -->|Error| BACKOFF["Exponential backoff\n1s → 2s → 4s → ... → 1000s max"]
        BACKOFF --> OBSERVE
    end
```

**Key properties of reconciliation:**
- **Idempotent** — running reconciliation twice with the same state produces the same result
- **Level-triggered, not edge-triggered** — it cares about the current state, not about events that led to it
- **Eventual consistency** — the system will reach desired state, but not necessarily immediately

---

## 2. How kubectl Communicates with the API Server

### The Journey of a `kubectl apply` Command

```mermaid
sequenceDiagram
    actor Dev as Developer
    participant Shell as PowerShell
    participant kubectl
    participant Kubeconfig as ~/.kube/config
    participant APIServer as API Server :6443
    participant AuthN as Authentication
    participant AuthZ as Authorization (RBAC)
    participant AC as Admission Controllers
    participant etcd

    Dev->>Shell: kubectl apply -f deployment.yaml
    Shell->>kubectl: Invoke kubectl binary
    kubectl->>Kubeconfig: Read cluster URL & credentials
    Kubeconfig-->>kubectl: server: https://127.0.0.1:52847\ntoken: eyJhbGci...
    kubectl->>kubectl: Parse & validate YAML locally
    kubectl->>APIServer: POST /apis/apps/v1/namespaces/default/deployments\n(TLS, Bearer token header)

    APIServer->>AuthN: Validate token (who is this?)
    AuthN-->>APIServer: Identity: User "minikube-user"

    APIServer->>AuthZ: Can minikube-user CREATE deployments in default?
    AuthZ-->>APIServer: Allowed ✅

    APIServer->>AC: Run admission controllers (MutatingWebhook, ValidatingWebhook)
    AC->>AC: DefaultStorageClass, LimitRanger, ResourceQuota checks
    AC-->>APIServer: Approved, possibly mutated object

    APIServer->>APIServer: Validate object schema
    APIServer->>etcd: Write Deployment object
    etcd-->>APIServer: Written successfully

    APIServer-->>kubectl: 201 Created\n{name: my-deploy, ...}
    kubectl-->>Shell: deployment.apps/my-deploy created
    Shell-->>Dev: Display result
```

### Where kubectl Finds the API Server

```powershell
# kubectl reads ~/.kube/config (kubeconfig file)
# On Windows: C:\Users\<username>\.kube\config
kubectl config view

# See the current context (which cluster kubectl talks to)
kubectl config current-context

# See all configured clusters
kubectl config get-clusters

# Minikube updates kubeconfig automatically on start
minikube start  # adds/updates "minikube" context
```

### Key kubectl Flags

```powershell
# -v flag sets verbosity — see the actual HTTP calls
kubectl get pods -v 6    # Shows URLs
kubectl get pods -v 8    # Shows request/response bodies
kubectl get pods -v 10   # Maximum verbosity (curl-equivalent)

# Example output with -v 6:
# GET https://127.0.0.1:52847/api/v1/namespaces/default/pods?limit=500
```

---

## 3. Authentication and Authorization Overview

Kubernetes uses a **multi-layer security model**:

```
Request → Authentication → Authorization → Admission Control → etcd
```

### Authentication (Who are you?)

Kubernetes supports multiple authentication methods:

| Method | How It Works | Used By |
|---|---|---|
| **X.509 Client Certificates** | TLS certificate with CN=username, O=groups | Cluster components (kubelet, controller-manager) |
| **Bearer Tokens** | JWT token in `Authorization: Bearer` header | Service Accounts, kubectl (via kubeconfig) |
| **Static Token File** | Token → username mapping file on API Server | Simple setups, testing |
| **OpenID Connect (OIDC)** | Integration with external identity providers (Google, Azure AD, Okta) | Enterprise/cloud |
| **Webhook Token Auth** | External service validates tokens | Custom auth systems |

Minikube uses a **client certificate** stored in `~/.kube/config` for `kubectl`.

### Authorization (What can you do?)

After authentication, Kubernetes checks **RBAC** (Role-Based Access Control):

```
Subject (user/group/serviceaccount)
    + Role (list of allowed verbs on resources)
    = RoleBinding (grants the role to the subject)
```

**Verbs in RBAC:**
- `get`, `list`, `watch` — read operations
- `create`, `update`, `patch` — write operations
- `delete`, `deletecollection` — delete operations

**Check your own permissions:**
```powershell
kubectl auth can-i create pods          # Can I create pods?
kubectl auth can-i delete nodes         # Can I delete nodes?
kubectl auth can-i get secrets --all-namespaces  # Can I read all secrets?
```

---

## 4. How etcd Stores State

### Key-Value Layout

etcd stores every Kubernetes object under a path like:

```
/registry/<group>/<resource>/<namespace>/<name>
```

Examples:
```
/registry/pods/default/nginx-pod
/registry/deployments/apps/default/nginx-deploy
/registry/services/specs/default/nginx-service
/registry/configmaps/default/app-config
/registry/secrets/default/db-credentials
/registry/namespaces/production
/registry/nodes/minikube
```

The value is the protobuf-serialized API object (or JSON in older versions).

### Raft Consensus (Brief Overview)

etcd uses the **Raft distributed consensus algorithm** to remain consistent across multiple nodes:

1. One node is elected **Leader**
2. All **writes** go to the Leader
3. The Leader **replicates** the write to Followers before confirming
4. A write is **committed** only after a **majority (quorum)** of nodes acknowledge it
5. If the Leader fails, Followers elect a new Leader

**Quorum calculation:**

| etcd nodes | Tolerated failures | Quorum needed |
|---|---|---|
| 1 | 0 | 1 |
| 3 | 1 | 2 |
| 5 | 2 | 3 |
| 7 | 3 | 4 |

> ⚠️ Never run 2 etcd nodes — losing one makes quorum impossible (you'd need 2 of 2).

### etcd Performance Impact

- etcd is the **bottleneck** in many large clusters
- Keep etcd storage below 8GB (configure compaction and defragmentation)
- Monitor `etcd_disk_wal_fsync_duration_seconds` — high latency here cascades to API Server slowness
- In production: run etcd on dedicated nodes with fast NVMe SSDs

---

## 5. Admission Controllers

After authentication and authorization, incoming API requests pass through **Admission Controllers** — plugins that can inspect, modify (mutate), or reject requests.

```mermaid
flowchart LR
    REQ["Incoming Request\nAuthenticated & Authorized"] --> MW["Mutating Webhook\nAdmission Controllers"]
    MW --> VW["Validating Webhook\nAdmission Controllers"]
    VW -->|Rejected| ERR["403 Forbidden"]
    VW -->|Approved| ETCD["Write to etcd"]
```

**Key built-in admission controllers:**

| Controller | What it does |
|---|---|
| **LimitRanger** | Applies default resource requests/limits from LimitRange objects |
| **ResourceQuota** | Rejects requests that would exceed namespace ResourceQuota |
| **NamespaceLifecycle** | Prevents creating resources in terminating namespaces |
| **DefaultStorageClass** | Adds default StorageClass to PVCs that don't specify one |
| **MutatingAdmissionWebhook** | Calls external webhook to mutate objects (e.g., inject sidecars) |
| **ValidatingAdmissionWebhook** | Calls external webhook to validate objects (e.g., policy enforcement) |
| **PodSecurity** | Enforces Pod Security Standards (Privileged/Baseline/Restricted) |

**Real-world use case — Istio sidecar injection:**
When you create a Pod in a namespace labeled `istio-injection: enabled`, the Istio MutatingWebhookAdmissionController automatically adds the `istio-proxy` sidecar container to your Pod spec before it's stored in etcd. Your YAML has 1 container; the running Pod has 2.

---

## 6. Custom Resource Definitions (CRDs)

**The problem:** Kubernetes ships with built-in resources (Pod, Deployment, Service...). But what if you want to manage a custom concept like `MySQLCluster` or `KafkaTopic` using Kubernetes?

**The solution:** CRDs let you extend the Kubernetes API with your own types.

```mermaid
flowchart TD
    CRD["CRD Definition\napiVersion: apiextensions.k8s.io/v1\nkind: CustomResourceDefinition\nname: mysqlclusters.db.example.com"] --> API["API Server\nnow understands\nkind: MySQLCluster"]

    CR["Custom Resource\napiVersion: db.example.com/v1\nkind: MySQLCluster\nname: my-database"] --> API

    CTRL["Custom Controller\n(Operator)"] -->|Watches MySQLCluster| API
    CTRL -->|Creates Pods, Services, PVCs| API
```

**Workflow:**
1. Install a CRD → API Server learns about the new resource type
2. Create instances of your custom resource with `kubectl apply`
3. A **custom controller (Operator)** watches these instances and reconciles them (creates real infrastructure)

**Examples of real CRDs in production:**
- `PrometheusRule`, `ServiceMonitor` — Prometheus Operator
- `Certificate`, `ClusterIssuer` — cert-manager
- `KafkaTopic`, `KafkaUser` — Strimzi Kafka Operator
- `MySQLCluster` — MySQL Operator
- `VirtualService`, `DestinationRule` — Istio service mesh

---

## 7. Kubernetes vs Docker Compose vs Docker Swarm

| Feature | Docker Compose | Docker Swarm | Kubernetes |
|---|---|---|---|
| **Purpose** | Local dev multi-container apps | Simple container orchestration | Production-grade orchestration |
| **Scale** | 1 host | Tens of nodes | Thousands of nodes |
| **Self-healing** | ❌ No | ⚠️ Basic (restart policies) | ✅ Full reconciliation |
| **Rolling updates** | ❌ Manual | ✅ Built-in | ✅ Sophisticated strategies |
| **Service discovery** | ✅ DNS via Compose network | ✅ Built-in DNS | ✅ CoreDNS + multiple service types |
| **Load balancing** | ❌ None | ✅ Built-in (VIP) | ✅ Built-in (iptables/IPVS) |
| **Secrets management** | ⚠️ `.env` files | ✅ Swarm Secrets | ✅ Kubernetes Secrets + integrations |
| **Config management** | `.env` files | Configs | ConfigMaps |
| **Storage** | Volume mounts | ⚠️ Limited | ✅ PV/PVC/StorageClass |
| **RBAC / Auth** | ❌ None | ❌ None | ✅ Full RBAC |
| **Resource quotas** | ❌ No | ❌ No | ✅ ResourceQuota, LimitRange |
| **Health checks** | ✅ `healthcheck:` | ✅ Health checks | ✅ Liveness + Readiness + Startup probes |
| **Networking** | Bridge/host/overlay | Overlay | ✅ CNI plugins (Calico, Cilium, Flannel) |
| **Custom extensions** | ❌ No | ❌ No | ✅ CRDs, Operators, Webhooks |
| **Community / Ecosystem** | ⚠️ Medium | ⚠️ Declining | ✅ Massive (CNCF landscape) |
| **Learning curve** | ✅ Low | ✅ Low-Medium | ⚠️ High but rewarding |
| **When to use** | Local development | Simple needs, existing Swarm | Any production workload |

**Decision guide:**
- **Local development**: Docker Compose (simple, fast, no overhead)
- **Learning Kubernetes**: Minikube (this repository!)
- **Small team, simple needs**: Consider k3s or Docker Swarm
- **Production workloads, cloud deployments**: Kubernetes (EKS, GKE, AKS, or self-hosted)
- **Large-scale, complex networking, operator patterns**: Kubernetes is the only choice
