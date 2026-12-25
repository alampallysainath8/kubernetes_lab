# ☸️ Kubernetes Learning Repository

> **A structured, hands-on journey from zero to production-ready Kubernetes knowledge — built for Windows 11 / Minikube / PowerShell**

---

## 📖 What This Repo Teaches

This repository is a **30-day progressive learning curriculum** that takes you from understanding *what Kubernetes solves* to confidently deploying, networking, configuring, and scaling real applications on Kubernetes.

By the end you will be able to:

- Explain Kubernetes architecture and how every component contributes to self-healing, scalability, and reliability
- Write production-quality Kubernetes YAML manifests for Pods, Deployments, Services, ConfigMaps, Secrets, Ingress, PVCs, and more
- Debug common Kubernetes problems using `kubectl` like a practitioner
- Apply networking concepts: Services, DNS, Ingress, NetworkPolicies
- Manage application configuration and secrets properly
- Understand and use RBAC, Namespaces, and resource quotas
- Implement health checks, rolling updates, HPA, and job scheduling
- Deploy a complete multi-tier application from scratch

---

## 🗺️ How to Use This Repo

This repo follows a **concept → lab → reflection** learning loop:

```
📚 Read concept doc  →  🔬 Run the lab experiments  →  ✍️ Check understanding
        ↑                                                        |
        └────────────── Review expected output ←────────────────┘
```

**Each module contains:**
| Folder | Purpose |
|--------|---------|
| `README.md` | Module overview, learning objectives, checklist |
| `concepts.md` | Deep-dive theory with diagrams |
| `labs/` | Step-by-step hands-on experiments |
| `expected-outputs/` | What your terminal should show |
| `diagrams/` | Mermaid architecture & flow diagrams |

**Recommended daily approach:**
1. Read the module `concepts.md` (15–20 min)
2. Work through each lab experiment one by one
3. Compare your output with the `expected-outputs/` folder
4. Re-read any section that felt unclear
5. Tick off the completion checklist in the module README

---

## ✅ Prerequisites

Before starting, ensure you have:

| Requirement | Why needed | Check command |
|---|---|---|
| **Docker Desktop** (running) | Minikube uses Docker as its driver | `docker version` |
| **Minikube** ≥ 1.32 | Local Kubernetes cluster | `minikube version` |
| **kubectl** ≥ 1.28 | Kubernetes CLI | `kubectl version --client` |
| **PowerShell** 5.1 or 7+ | All scripts use PowerShell syntax | `$PSVersionTable.PSVersion` |
| **Docker knowledge** | You should know images, containers, volumes | — |
| **8 GB RAM** (recommended) | Minikube needs resources | — |

**Install links:**
- Minikube: https://minikube.sigs.k8s.io/docs/start/
- kubectl: https://kubernetes.io/docs/tasks/tools/install-kubectl-windows/
- Docker Desktop: https://www.docker.com/products/docker-desktop/

---

## 🚀 Minikube Quick Start (PowerShell)

```powershell
# Start a Minikube cluster (Docker driver — recommended on Windows)
minikube start --driver=docker --cpus=2 --memory=4096

# Verify the cluster is running
kubectl cluster-info
kubectl get nodes

# Check Minikube status
minikube status

# Enable useful addons
minikube addons enable metrics-server
minikube addons enable ingress
minikube addons list

# Open Kubernetes Dashboard (optional)
minikube dashboard

# Stop the cluster when done for the day
minikube stop

# Delete the cluster entirely (reset everything)
minikube delete
```

---

## 📂 Repository Structure

```
kubernetes-learning/
│
├── README.md                        ← You are here — project overview & tracker
├── TODO.md                          ← Build progress & pending work
│
├── docs/                            ← Cross-module reference documentation
│   ├── learning-roadmap.md          ← Full 30-day learning plan with phases
│   ├── kubernetes-architecture.md   ← Deep-dive K8s architecture reference
│   ├── yaml-fundamentals.md         ← YAML syntax & K8s YAML patterns
│   └── kubernetes-glossary.md       ← 40+ term glossary
│
├── scripts/                         ← PowerShell utility scripts
│   ├── setup.ps1                    ← Validate & start the environment
│   └── cleanup.ps1                  ← Clean up resources safely
│
├── 01-architecture/                 ← MODULE 1: Cluster Architecture
│   ├── README.md                    ← Module overview & lab nav
│   ├── concepts.md                  ← Architecture deep-dive
│   ├── labs/
│   │   └── lab-01-explore-cluster.md  ← 5 hands-on experiments
│   ├── expected-outputs/
│   │   └── cluster-info-output.md   ← Expected terminal output
│   └── diagrams/
│       └── architecture-overview.md ← Mermaid architecture diagrams
│
├── 02-pods/                         ← MODULE 2: Pods & Containers (coming)
│   └── ...
│
├── 03-deployments/                  ← MODULE 3: Deployments & ReplicaSets (coming)
│   └── ...
│
├── 04-services-networking/          ← MODULE 4: Services & Networking (coming)
│   └── ...
│
├── 05-configmaps-secrets/           ← MODULE 5: Config & Secrets (coming)
│   └── ...
│
├── 06-storage/                      ← MODULE 6: Persistent Storage (coming)
│   └── ...
│
├── 07-namespaces-rbac/              ← MODULE 7: Namespaces & RBAC (coming)
│   └── ...
│
├── 08-health-probes/                ← MODULE 8: Health Checks (coming)
│   └── ...
│
├── 09-scaling/                      ← MODULE 9: HPA & Scaling (coming)
│   └── ...
│
├── 10-ingress/                      ← MODULE 10: Ingress & TLS (coming)
│   └── ...
│
└── 11-capstone/                     ← MODULE 11: Full App Deployment (coming)
    └── ...
```

---

## 📊 30-Day Progress Tracker

> **Status legend:** 🔄 Ready | ✅ Done | ⏳ Pending | 🚧 In Progress

| Day | Topic | Module | Status | Notes |
|-----|-------|--------|--------|-------|
| 1 | Kubernetes architecture overview | 01-architecture | ✅ Ready | Start with `docs/kubernetes-architecture.md` |
| 2 | Cluster components deep-dive | 01-architecture | ✅ Ready | Control plane & worker nodes |
| 3 | Lab: Explore the cluster | 01-architecture | ✅ Ready | Experiments 1–3 |
| 4 | Lab: Reconciliation & events | 01-architecture | ✅ Ready | Experiments 4–5 |
| 5 | YAML fundamentals | docs/ | ✅ Ready | `docs/yaml-fundamentals.md` |
| 6 | Your first Pod | 02-pods | ✅ Ready | Pod anatomy & spec |
| 7 | Pod lifecycle & restart policies | 02-pods | ✅ Ready | Init containers, sidecars, 7 experiments |
| 8 | Metadata, Labels & Annotations | 03-labels-selectors-metadata | ✅ Ready | RFC 1123, equality & set-based queries |
| 9 | ReplicaSets & Self-Healing | 04-replicasets | ✅ Ready | Desired state, scaling, adoption |
| 10 | Deployments & Revision History | 05-deployments | ✅ Ready | Orchestrating ReplicaSets, 3-tier hierarchy |
| 11 | Rolling updates & rollbacks | 06-rolling-updates | ✅ Ready | Zero-downtime, surge math, undo |
| 12 | Services: ClusterIP | 07-services | ✅ Ready | Pod-to-Pod networking, Endpoints, VIP |
| 13 | Services: NodePort & LoadBalancer | 07-services | ✅ Ready | External traffic access on Minikube |
| 14 | Kubernetes DNS & Service Discovery | 07-services | ✅ Ready | CoreDNS, Headless Services, troubleshooting |
| 15 | Namespaces & Resource Isolation | 08-namespaces | ✅ Ready | Multi-tenancy, cross-NS DNS, ResourceQuota |
| 16 | ConfigMaps | 09-configmaps | ✅ Ready | Env vars, envFrom, volume mounts, live reload |
| 17 | Secrets | 10-secrets | ✅ Ready | Opaque, Base64 in PowerShell, tmpfs mounts |
| 18 | Ingress Controllers & Routing | 11-ingress | ✅ Ready | NGINX addon, path/host routing, TLS |
| 19 | Volumes & emptyDir | 12-volumes | ⏳ Pending | Ephemeral container storage |
| 20 | PersistentVolumes & PVCs | 12-volumes | ⏳ Pending | Durable stateful storage |
| 21 | Liveness, Readiness & Startup Probes | 13-probes | ⏳ Pending | Health lifecycle |
| 22 | Resource Requests, Limits & QoS | 14-resources | ⏳ Pending | CPU/Memory tuning |
| 23 | Horizontal Pod Autoscaler (HPA) | 15-hpa | ⏳ Pending | Dynamic scaling with Metrics Server |
| 24 | Jobs & CronJobs | 16-jobs-cronjobs | ⏳ Pending | Batch workloads |
| 25 | RBAC & ServiceAccounts | 17-rbac | ⏳ Pending | Security & permissions |
| 26 | Advanced Scheduling & Affinity | 18-scheduling | ⏳ Pending | NodeSelector & Taints |
| 27 | Troubleshooting Masterclass | troubleshooting/ | ⏳ Pending | CrashLoop, OOMKilled, ImagePullBackOff |
| 28 | Capstone AI App: Architecture & FastAPI | ai-application-project/ | ⏳ Pending | Application code & Dockerfile |
| 29 | Capstone AI App: Multi-Env Manifests | ai-application-project/ | ⏳ Pending | Dev, Staging, Prod overlays |
| 30 | Interview Preparation & Review | interview-questions/ | ⏳ Pending | Beginner & Intermediate question bank |

---

## 🏆 Learning Levels

This curriculum uses three levels of depth:

| Level | Description | How to identify |
|---|---|---|
| **Level 1 — Aware** | You understand *what* something is and *why* it exists | Concepts sections |
| **Level 2 — Practitioner** | You can use it in labs and understand the output | Lab experiments |
| **Level 3 — Debugger** | You can troubleshoot it when it breaks in a real scenario | Advanced sections & capstone |

Each module targets all 3 levels progressively.

---

## 🔗 Quick Navigation

| Resource | Link |
|---|---|
| Learning Roadmap (3 phases) | [docs/learning-roadmap.md](docs/learning-roadmap.md) |
| K8s Architecture Deep Dive | [docs/kubernetes-architecture.md](docs/kubernetes-architecture.md) |
| YAML Fundamentals | [docs/yaml-fundamentals.md](docs/yaml-fundamentals.md) |
| Kubernetes Glossary | [docs/kubernetes-glossary.md](docs/kubernetes-glossary.md) |
| **Module 01: Architecture** | [01-architecture/README.md](01-architecture/README.md) |
| **Module 02: Pods** | [02-pods/README.md](02-pods/README.md) |
| **Module 03: Labels & Selectors** | [03-labels-selectors-metadata/README.md](03-labels-selectors-metadata/README.md) |
| **Module 04: ReplicaSets** | [04-replicasets/README.md](04-replicasets/README.md) |
| **Module 05: Deployments** | [05-deployments/README.md](05-deployments/README.md) |
| **Module 06: Rolling Updates** | [06-rolling-updates/README.md](06-rolling-updates/README.md) |
| **Module 07: Services & DNS** | [07-services/README.md](07-services/README.md) |
| **Module 08: Namespaces** | [08-namespaces/README.md](08-namespaces/README.md) |
| **Module 09: ConfigMaps** | [09-configmaps/README.md](09-configmaps/README.md) |
| **Module 10: Secrets** | [10-secrets/README.md](10-secrets/README.md) |
| **Module 11: Ingress** | [11-ingress/README.md](11-ingress/README.md) |
| Environment Setup Script | [scripts/setup.ps1](scripts/setup.ps1) |
| Cleanup Script | [scripts/cleanup.ps1](scripts/cleanup.ps1) |

---

> 💡 **Tip:** Run `.\scripts\setup.ps1` before starting any lab session to verify your environment is ready.
