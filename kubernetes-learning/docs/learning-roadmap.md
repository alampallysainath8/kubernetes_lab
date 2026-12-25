# 🗺️ Kubernetes Learning Roadmap

> **30 days · 3 phases · From zero to production-ready**

---

## Overview

This roadmap is structured into **3 phases** that build on each other progressively. Each phase has clear learning objectives, prerequisites, and expected daily time investments.

```
Phase 1          Phase 2                Phase 3
(Days 1–7)       (Days 8–17)            (Days 18–30)
Fundamentals  →  Networking & Config  →  Intermediate & Production
```

---

## 🗓️ Phase 1: Fundamentals (Days 1–7)

**Goal:** Understand what Kubernetes is, how its architecture works, and be comfortable creating and managing Pods.

### Prerequisites
- Docker installed and running
- Minikube installed (`minikube version`)
- kubectl installed (`kubectl version --client`)
- Basic understanding of Docker containers and images
- Comfortable with a terminal / PowerShell

### Learning Objectives
By the end of Phase 1 you will be able to:
- [ ] Explain the Kubernetes architecture (control plane + worker nodes) without referring to notes
- [ ] Identify the purpose of each control plane and worker node component
- [ ] Describe the reconciliation loop and why it matters for self-healing
- [ ] Read and write valid Kubernetes YAML manifests
- [ ] Create, inspect, exec into, and delete Pods
- [ ] Understand Pod lifecycle and restart policies
- [ ] Use `kubectl get`, `describe`, `logs`, `exec`, `apply`, `delete` confidently

### Days & Topics

| Day | Topic | Key Concepts | Module |
|-----|-------|--------------|--------|
| 1 | Kubernetes architecture overview | Why K8s, control plane, worker nodes | 01-architecture |
| 2 | Control plane & worker components deep-dive | API server, etcd, scheduler, kubelet | 01-architecture |
| 3 | Lab: Explore the cluster | `kubectl cluster-info`, `get nodes`, `api-resources` | 01-architecture/labs |
| 4 | Lab: Reconciliation & events | Delete pods, watch events, understand controllers | 01-architecture/labs |
| 5 | YAML fundamentals | YAML syntax, K8s manifest structure, validation | docs/yaml-fundamentals |
| 6 | Your first Pod | Pod spec, containers, ports, env vars | 02-pods |
| 7 | Pod lifecycle & advanced features | restartPolicy, init containers, sidecars, lifecycle hooks | 02-pods |

### Daily Time Estimate
- Reading/concepts: 20–30 minutes
- Lab experiments: 30–45 minutes
- Review & notes: 10 minutes
- **Total per day: ~60–75 minutes**

---

## 🗓️ Phase 2: Networking & Configuration (Days 8–17)

**Goal:** Master Kubernetes networking (Services, DNS, NetworkPolicy) and application configuration (ConfigMaps, Secrets, Storage).

### Prerequisites
- Completed Phase 1
- Comfortable creating and debugging Pods
- Understand labels and selectors

### Learning Objectives
By the end of Phase 2 you will be able to:
- [ ] Explain the difference between ClusterIP, NodePort, and LoadBalancer services
- [ ] Troubleshoot service connectivity issues using DNS and pod-to-pod communication
- [ ] Store and mount application configuration using ConfigMaps
- [ ] Store and mount sensitive data using Secrets (correctly, without exposing them)
- [ ] Create Deployments with rolling update strategies
- [ ] Perform rollbacks to previous Deployment revisions
- [ ] Provision persistent storage using PVCs and StorageClasses
- [ ] Understand how NetworkPolicies enforce traffic rules

### Days & Topics

| Day | Topic | Key Concepts | Module |
|-----|-------|--------------|--------|
| 8 | ReplicaSets | ReplicaSet spec, label selectors, scaling | 03-deployments |
| 9 | Deployments | Deployment over ReplicaSet, strategy types | 03-deployments |
| 10 | Rolling updates & rollbacks | `kubectl rollout`, `--record`, history | 03-deployments |
| 11 | Services: ClusterIP | Service spec, label matching, kube-proxy | 04-services-networking |
| 12 | Services: NodePort & LoadBalancer | Minikube tunnel, external access | 04-services-networking |
| 13 | Kubernetes DNS & service discovery | CoreDNS, service FQDN, `nslookup` from pod | 04-services-networking |
| 14 | Network Policies | Ingress/egress rules, pod selectors | 04-services-networking |
| 15 | ConfigMaps | Create from file, literal, env injection, volume mount | 05-configmaps-secrets |
| 16 | Secrets | Opaque, TLS, dockerconfigjson, base64 | 05-configmaps-secrets |
| 17 | PersistentVolumes & PVCs | Access modes, binding, StorageClasses | 06-storage |

### Daily Time Estimate
- Reading/concepts: 25–35 minutes
- Lab experiments: 40–60 minutes
- Review & notes: 10–15 minutes
- **Total per day: ~75–90 minutes**

---

## 🗓️ Phase 3: Intermediate & Production Patterns (Days 18–30)

**Goal:** Apply production-grade patterns: RBAC, health probes, autoscaling, Ingress, Jobs, and deploy a full multi-tier application.

### Prerequisites
- Completed Phase 1 and Phase 2
- Comfortable with Services, Deployments, ConfigMaps, and Secrets
- Familiar with Minikube addons (ingress, metrics-server)

### Learning Objectives
By the end of Phase 3 you will be able to:
- [ ] Create Namespaces and apply ResourceQuotas and LimitRanges
- [ ] Configure RBAC with Roles, ClusterRoles, and RoleBindings
- [ ] Implement liveness, readiness, and startup probes
- [ ] Configure Horizontal Pod Autoscaler (HPA) with CPU metrics
- [ ] Set resource requests and limits and understand QoS classes
- [ ] Configure Ingress with path-based and host-based routing
- [ ] Create Jobs and CronJobs for batch workloads
- [ ] Deploy and troubleshoot a complete multi-tier application

### Days & Topics

| Day | Topic | Key Concepts | Module |
|-----|-------|--------------|--------|
| 18 | Dynamic storage provisioning | StorageClass, PVC lifecycle, StatefulSets intro | 06-storage |
| 19 | Namespaces & resource quotas | Namespace isolation, ResourceQuota, LimitRange | 07-namespaces-rbac |
| 20 | RBAC: Roles & ClusterRoles | Verbs, resources, `kubectl auth can-i` | 07-namespaces-rbac |
| 21 | ServiceAccounts | Pod identity, token projection, IRSA pattern | 07-namespaces-rbac |
| 22 | Liveness & Readiness Probes | HTTP, TCP, exec probes, failure thresholds | 08-health-probes |
| 23 | Startup Probes & Pod Disruption Budgets | Slow-starting apps, `minAvailable`, `maxUnavailable` | 08-health-probes |
| 24 | Resource requests, limits & QoS | Guaranteed, Burstable, BestEffort, OOMKill | 09-scaling |
| 25 | Horizontal Pod Autoscaler | metrics-server, `kubectl top`, scale triggers | 09-scaling |
| 26 | Ingress: Path & host routing | NGINX Ingress controller, `rewrite-target` | 10-ingress |
| 27 | Ingress: TLS termination | Self-signed certs, TLS secrets, HTTPS | 10-ingress |
| 28 | Jobs & CronJobs | completions, parallelism, schedule syntax | 10-ingress |
| 29 | Capstone: Deploy multi-tier app | frontend + backend + DB + Ingress + Secrets | 11-capstone |
| 30 | Capstone: Scale, update, debug | HPA, rolling update, probe debugging | 11-capstone |

### Daily Time Estimate
- Reading/concepts: 20–30 minutes
- Lab experiments: 50–70 minutes
- Review & notes: 15 minutes
- **Total per day: ~90–105 minutes**

---

## 📊 Learning Path Flowchart

```mermaid
flowchart TD
    START([🚀 Start Here]) --> P0

    subgraph P0["Prerequisites Check"]
        A1[Docker installed & running]
        A2[Minikube installed]
        A3[kubectl installed]
        A1 --> A2 --> A3
    end

    P0 --> PHASE1

    subgraph PHASE1["📘 Phase 1: Fundamentals (Days 1–7)"]
        B1[Day 1-2: K8s Architecture] --> B2[Day 3-4: Cluster Labs]
        B2 --> B3[Day 5: YAML Fundamentals]
        B3 --> B4[Day 6-7: Pods & Lifecycle]
    end

    PHASE1 --> CHECK1{Phase 1 Complete?}
    CHECK1 -->|No - review| PHASE1
    CHECK1 -->|Yes| PHASE2

    subgraph PHASE2["📗 Phase 2: Networking & Config (Days 8–17)"]
        C1[Day 8-10: Deployments & Rolling Updates] --> C2[Day 11-14: Services & Networking]
        C2 --> C3[Day 15-16: ConfigMaps & Secrets]
        C3 --> C4[Day 17: Persistent Storage]
    end

    PHASE2 --> CHECK2{Phase 2 Complete?}
    CHECK2 -->|No - review| PHASE2
    CHECK2 -->|Yes| PHASE3

    subgraph PHASE3["📕 Phase 3: Production Patterns (Days 18–30)"]
        D1[Day 18-19: Storage & Namespaces] --> D2[Day 20-21: RBAC & ServiceAccounts]
        D2 --> D3[Day 22-23: Health Probes & PDBs]
        D3 --> D4[Day 24-25: Scaling & HPA]
        D4 --> D5[Day 26-28: Ingress & Jobs]
        D5 --> D6[Day 29-30: Capstone Project]
    end

    PHASE3 --> DONE([🏆 Production Ready!])
```

---

## 🔗 How Concepts Build on Each Other

```mermaid
flowchart LR
    POD[Pod] --> RS[ReplicaSet]
    RS --> DEPLOY[Deployment]
    POD --> SVC[Service]
    SVC --> INGRESS[Ingress]
    POD --> CM[ConfigMap]
    POD --> SECRET[Secret]
    CM --> POD
    SECRET --> POD
    POD --> PVC[PersistentVolumeClaim]
    PVC --> PV[PersistentVolume]
    DEPLOY --> HPA[HPA]
    POD --> PROBE[Health Probes]
    PROBE --> DEPLOY
    NS[Namespace] --> QUOTA[ResourceQuota]
    NS --> RBAC[RBAC]
    RBAC --> SA[ServiceAccount]
    SA --> POD
```

---

## 📌 Tips for Success

1. **Don't skip days** — each day builds on the previous one
2. **Type commands manually** — muscle memory matters; don't just copy-paste
3. **Break things intentionally** — delete running pods, misconfigure probes — then fix them
4. **Read error messages carefully** — `kubectl describe pod <name>` is your best friend
5. **Use `kubectl explain`** — it's built-in documentation for every field
6. **Keep a personal notes file** — write down things that confused you and how you resolved them
7. **Don't memorize YAML** — understand the structure; use `kubectl explain` to look up fields
