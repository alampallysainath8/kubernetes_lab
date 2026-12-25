# 📦 Module 01: Kubernetes Architecture

> **Understand the cluster from the inside out — before you deploy a single line of YAML**

---

## 🎯 Learning Objectives

By completing this module you will be able to:

- [ ] Describe the purpose and role of every Kubernetes control plane component (API Server, etcd, Scheduler, Controller Manager)
- [ ] Describe the purpose and role of every worker node component (Kubelet, kube-proxy, Container Runtime)
- [ ] Explain the reconciliation loop and why it makes Kubernetes self-healing
- [ ] Trace the full lifecycle of a Pod from `kubectl apply` to a running container
- [ ] Use `kubectl` to inspect cluster components, running system Pods, API resources, and events
- [ ] Demonstrate why a standalone Pod (without a controller) is not self-healing
- [ ] Read and interpret Kubernetes cluster events

---

## 📋 Prerequisites

Before starting this module:

| Requirement | Verification |
|---|---|
| Docker Desktop is running | `docker version` → shows server info |
| Minikube is installed | `minikube version` → shows version |
| kubectl is installed | `kubectl version --client` → shows version |
| Minikube cluster is started | `minikube status` → shows `Running` |

**Quick start if cluster is not running:**
```powershell
.\scripts\setup.ps1
# or manually:
minikube start --driver=docker
```

---

## 📚 Topics Covered

| # | Topic | Resource |
|---|---|---|
| 1 | High-level K8s architecture overview | [docs/kubernetes-architecture.md](../docs/kubernetes-architecture.md) |
| 2 | Control plane deep-dive (API Server, etcd, Scheduler, CM) | [concepts.md](concepts.md) |
| 3 | Worker node components (Kubelet, kube-proxy, runtime) | [concepts.md](concepts.md) |
| 4 | The reconciliation / control loop | [concepts.md](concepts.md) |
| 5 | How kubectl talks to the API Server | [concepts.md](concepts.md) |
| 6 | Authentication & Authorization overview | [concepts.md](concepts.md) |
| 7 | etcd internals & Raft consensus (brief) | [concepts.md](concepts.md) |
| 8 | Comparison: K8s vs Docker Compose vs Swarm | [concepts.md](concepts.md) |

---

## 🔬 Lab Navigation

| Lab | Experiments | Description | Difficulty |
|-----|-------------|-------------|------------|
| [lab-01-explore-cluster.md](labs/lab-01-explore-cluster.md) | Exp 1 | Start Minikube, verify the cluster | ⭐ Beginner |
| [lab-01-explore-cluster.md](labs/lab-01-explore-cluster.md) | Exp 2 | Explore control plane Pods in kube-system | ⭐ Beginner |
| [lab-01-explore-cluster.md](labs/lab-01-explore-cluster.md) | Exp 3 | Explore the API Server: versions, resources, explain | ⭐⭐ Intermediate |
| [lab-01-explore-cluster.md](labs/lab-01-explore-cluster.md) | Exp 4 | Watch reconciliation in action — lone Pod vs controller | ⭐⭐ Intermediate |
| [lab-01-explore-cluster.md](labs/lab-01-explore-cluster.md) | Exp 5 | Explore cluster events | ⭐⭐ Intermediate |

**Expected time per experiment:** 10–20 minutes  
**Total module time:** ~90–120 minutes

---

## 🏁 Expected Completion Checklist

After completing this module, verify you can answer these questions from memory:

- [ ] What component is the single entry point for all Kubernetes operations?
- [ ] What happens to `kubectl` commands if the API Server goes down?
- [ ] What happens to running Pods if the API Server goes down?
- [ ] What is etcd and what does it store?
- [ ] What is the difference between the Scheduler and the Controller Manager?
- [ ] What does the Kubelet do?
- [ ] What does kube-proxy do?
- [ ] What is a reconciliation loop, in your own words?
- [ ] Why does deleting a standalone Pod not trigger a replacement?
- [ ] What information do cluster events contain?

---

## 📁 Module File Structure

```
01-architecture/
├── README.md                        ← This file
├── concepts.md                      ← Architecture theory + diagrams
├── labs/
│   └── lab-01-explore-cluster.md   ← 5 hands-on experiments
├── expected-outputs/
│   └── cluster-info-output.md      ← Expected terminal output for all experiments
└── diagrams/
    └── architecture-overview.md    ← Mermaid architecture diagrams
```

---

## ➡️ Next Module

After completing Module 01, proceed to:

**[Module 02: Pods](../02-pods/README.md)**

> In Module 02 you will create your first Pods, explore the Pod lifecycle, understand init containers and sidecar patterns, and use `kubectl exec`, `logs`, and `port-forward`.
