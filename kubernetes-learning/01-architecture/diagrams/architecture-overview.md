# 🗂️ Architecture Diagrams

> All Mermaid diagrams for Module 01 — Kubernetes Architecture

---

## Diagram 1: Full Kubernetes Cluster Architecture

```mermaid
flowchart TD
    subgraph USER["👤 External Access"]
        DEV["Developer\nkubectl / API clients"]
        BROWSER["Browser / External Traffic"]
    end

    subgraph CP["🧠 Control Plane (runs on master node)"]
        direction TB
        API["🌐 kube-apiserver\nPort: 6443 (HTTPS)\nSingle entry point\nAuthentication + Authorization\nValidation + Admission Control"]
        ETCD["🗄️ etcd\nDistributed key-value store\nAll cluster state lives here\nRaft consensus (3 or 5 nodes in prod)"]
        SCHED["📋 kube-scheduler\nWatches unscheduled Pods\nFilters + Scores nodes\nAssigns nodeName to Pod"]
        CM["⚙️ kube-controller-manager\nRuns all built-in controllers:\n• Node Controller\n• ReplicaSet Controller\n• Deployment Controller\n• Job Controller\n• Namespace Controller\n• and more..."]
        CCM["☁️ cloud-controller-manager\n(cloud clusters only)\nManages cloud resources:\n• Load Balancers\n• Node lifecycle\n• Routes"]

        API <--> ETCD
        API --> SCHED
        API --> CM
        API --> CCM
    end

    subgraph W1["⚙️ Worker Node 1"]
        KL1["🤖 kubelet\nNode agent\nRuns containers\nHealth checks\nReports status"]
        KP1["🔀 kube-proxy\nNetwork rules (iptables/IPVS)\nService routing"]
        CR1["📦 Container Runtime\n(containerd / Docker)"]
        subgraph PODS1["Pods"]
            P1A["Pod A\n[app: web]"]
            P1B["Pod B\n[app: api]"]
        end
        KL1 --> CR1
        CR1 --> P1A
        CR1 --> P1B
    end

    subgraph W2["⚙️ Worker Node 2"]
        KL2["🤖 kubelet"]
        KP2["🔀 kube-proxy"]
        CR2["📦 Container Runtime"]
        subgraph PODS2["Pods"]
            P2A["Pod C\n[app: web]"]
            P2B["Pod D\n[app: db]"]
        end
        KL2 --> CR2
        CR2 --> P2A
        CR2 --> P2B
    end

    DEV -->|"HTTPS REST API"| API
    BROWSER -->|"HTTP/HTTPS via Ingress"| KP1
    BROWSER -->|"HTTP/HTTPS via Ingress"| KP2
    API -->|"Watch for assigned Pods"| KL1
    API -->|"Watch for assigned Pods"| KL2
    API -->|"Watch for Service/Endpoints changes"| KP1
    API -->|"Watch for Service/Endpoints changes"| KP2
```

---

## Diagram 2: Pod Scheduling Sequence

```mermaid
sequenceDiagram
    actor User
    participant kubectl
    participant APIServer as API Server
    participant etcd
    participant Scheduler as kube-scheduler
    participant Kubelet
    participant Runtime as Container Runtime

    User->>kubectl: kubectl apply -f pod.yaml

    rect rgb(230, 245, 255)
        Note over kubectl, etcd: Phase 1: Persistence
        kubectl->>APIServer: POST /api/v1/namespaces/default/pods
        APIServer->>APIServer: Authenticate + Authorize
        APIServer->>APIServer: Validate schema
        APIServer->>APIServer: Run Admission Controllers
        APIServer->>etcd: Write Pod (nodeName = "")
        etcd-->>APIServer: OK
        APIServer-->>kubectl: 201 Created
    end

    rect rgb(255, 245, 230)
        Note over APIServer, etcd: Phase 2: Scheduling
        Scheduler->>APIServer: WATCH /api/v1/pods?fieldSelector=spec.nodeName=""
        APIServer->>Scheduler: Event: New unscheduled Pod
        Scheduler->>Scheduler: Filter: nodes with enough resources
        Scheduler->>Scheduler: Score: rank by available capacity
        Scheduler->>APIServer: PATCH pod: nodeName = "worker-node-1"
        APIServer->>etcd: Update Pod.spec.nodeName
    end

    rect rgb(230, 255, 240)
        Note over APIServer, Runtime: Phase 3: Execution
        Kubelet->>APIServer: WATCH /api/v1/pods?fieldSelector=spec.nodeName=worker-node-1
        APIServer->>Kubelet: Event: Pod assigned to this node
        Kubelet->>Runtime: Pull image (if not cached)
        Runtime-->>Kubelet: Image ready
        Kubelet->>Runtime: Create container
        Kubelet->>Runtime: Start container
        Runtime-->>Kubelet: Container running (IP: 10.244.0.5)
        Kubelet->>APIServer: PATCH pod/status: phase=Running, podIP=10.244.0.5
        APIServer->>etcd: Update Pod.status
    end
```

---

## Diagram 3: kubectl → API Server → etcd Flow

```mermaid
flowchart LR
    subgraph CLIENT["Client Side"]
        KUBECTL["kubectl"]
        KUBECONFIG["~/.kube/config\n• cluster URL\n• certificate/token\n• namespace"]
    end

    subgraph APISERVER["API Server Pipeline"]
        AUTH_N["1. Authentication\nWho are you?\n• Client certificate\n• Bearer token\n• OIDC"]
        AUTH_Z["2. Authorization\nWhat can you do?\n• RBAC check\n• kubectl auth can-i"]
        ADMISSION["3. Admission Control\n• LimitRanger (add defaults)\n• ResourceQuota (check budget)\n• MutatingWebhook (inject sidecars)\n• ValidatingWebhook (policy check)"]
        VALIDATE["4. Schema Validation\nIs the YAML well-formed?\nAre all required fields present?"]
        PERSIST["5. Persist to etcd\nWrite the object\nNotify watchers"]
    end

    subgraph STORAGE["Storage"]
        ETCD["etcd\n/registry/pods/default/my-pod"]
    end

    subgraph WATCHERS["Downstream Consumers"]
        SCHEDULER["kube-scheduler"]
        CONTROLLER["kube-controller-manager"]
        KUBELET["kubelet"]
    end

    KUBECTL -->|"reads"| KUBECONFIG
    KUBECONFIG -->|"server URL + credentials"| KUBECTL
    KUBECTL -->|"HTTPS POST with Bearer token"| AUTH_N
    AUTH_N --> AUTH_Z
    AUTH_Z --> ADMISSION
    ADMISSION --> VALIDATE
    VALIDATE --> PERSIST
    PERSIST --> ETCD
    PERSIST -->|"Watch event"| SCHEDULER
    PERSIST -->|"Watch event"| CONTROLLER
    PERSIST -->|"Watch event"| KUBELET
```

---

## Diagram 4: Reconciliation Loop Flowchart

```mermaid
flowchart TD
    START(["Controller Starts"]) --> SYNC["Initial LIST\nGet all current resources\nBuild local cache"]
    SYNC --> WATCH["WATCH API Server\nfor change events"]

    WATCH --> EVENT{Event type?}

    EVENT -->|"ADD / UPDATE"| GET_DESIRED["Get desired state\nfrom object spec"]
    EVENT -->|"DELETE"| GET_DESIRED
    EVENT -->|"No events"| WATCH

    GET_DESIRED --> GET_CURRENT["Observe current state\n(list child resources)"]
    GET_CURRENT --> COMPARE{Desired == Current?}

    COMPARE -->|"Yes - in sync"| WATCH
    COMPARE -->|"No - drift detected"| ACTION["Take corrective action\n• Create missing resources\n• Delete extra resources\n• Update mismatched resources"]

    ACTION --> SUCCESS{Action succeeded?}
    SUCCESS -->|"Yes"| UPDATE_STATUS["Update .status in API Server"]
    SUCCESS -->|"No - error"| BACKOFF["Add to work queue\nwith exponential backoff\n1s → 2s → 4s → 1000s max"]

    UPDATE_STATUS --> WATCH
    BACKOFF --> GET_DESIRED
```

---

## Diagram 5: Self-Healing — Node Failure Scenario

```mermaid
flowchart TD
    NORMAL["✅ Normal State\nNode1: 2 Pods (web-1, web-2)\nNode2: 1 Pod (web-3)\nDeployment: replicas=3"] --> FAIL

    FAIL["💥 Node1 Hardware Failure\nNode1 becomes unreachable"]

    FAIL --> NC_DETECT["Node Controller\nNo heartbeat from Node1 for 40s\nMarks Node1 → NotReady"]

    NC_DETECT --> NC_EVICT["Node Controller\nAfter node-monitor-grace-period (5m)\nAdds NoExecute taint to Node1\nEvicts: web-1, web-2"]

    NC_EVICT --> PODS_TERM["Pod objects: web-1, web-2\nStatus: Terminating\n(node is unreachable, cannot confirm stop)"]

    PODS_TERM --> RS_DETECT["ReplicaSet Controller\nSees only 1 running Pod (web-3)\nDesired: 3  Current: 1  Deficit: 2"]

    RS_DETECT --> RS_CREATE["ReplicaSet Controller\nCreates 2 new Pod specs\nnodeName = '' (unscheduled)"]

    RS_CREATE --> SCHED["Scheduler\nAssigns both new Pods\nto Node2 (only Ready node)"]

    SCHED --> KUBELET["Kubelet on Node2\nPulls images, starts containers"]

    KUBELET --> RECOVERED["✅ Recovered State\nNode2: 3 Pods (web-3, web-4, web-5)\nAll Running\nT+6 minutes since failure"]

    style NORMAL fill:#2e7d32,color:#fff
    style FAIL fill:#c62828,color:#fff
    style RECOVERED fill:#2e7d32,color:#fff
```

---

## Diagram 6: Kubernetes Namespace Isolation

```mermaid
flowchart TD
    subgraph CLUSTER["☸️ Kubernetes Cluster"]
        subgraph NS_DEFAULT["Namespace: default"]
            POD_DEFAULT["my-web Pod\nClusterIP: 10.96.100.1"]
        end

        subgraph NS_DEV["Namespace: development"]
            POD_DEV["my-web Pod\nClusterIP: 10.96.100.2"]
            SVC_DEV["Service: my-web-svc\nDNS: my-web-svc.development.svc.cluster.local"]
        end

        subgraph NS_PROD["Namespace: production"]
            POD_PROD["my-web Pod\nClusterIP: 10.96.100.3"]
            SVC_PROD["Service: my-web-svc\nDNS: my-web-svc.production.svc.cluster.local"]
            QUOTA_PROD["ResourceQuota\ncpu: 50 cores\nmemory: 100Gi\npods: 50"]
        end

        subgraph NS_SYSTEM["Namespace: kube-system"]
            DNS["CoreDNS"]
            APISERVER_POD["kube-apiserver"]
            ETCD_POD["etcd"]
        end

        CLUSTER_SCOPED["Cluster-scoped resources\n(no namespace):\n• Nodes\n• PersistentVolumes\n• ClusterRoles\n• Namespaces themselves"]
    end

    DNS -->|"Resolves"| SVC_DEV
    DNS -->|"Resolves"| SVC_PROD
```
