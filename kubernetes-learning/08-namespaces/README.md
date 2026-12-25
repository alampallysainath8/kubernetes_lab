# Module 08: Namespaces & Cross-Namespace DNS

Welcome to Module 08! In this module, you will learn how Kubernetes organizes resources into **virtual sub-clusters** called **Namespaces**, enabling clean isolation between environments (`dev`, `staging`, `prod`) and teams, as well as cross-namespace Service communication.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain what **Namespaces** are and examine the four default Kubernetes namespaces (`default`, `kube-system`, `kube-public`, `kube-node-lease`).
2. Distinguish between **Namespaced** resources (Pods, Deployments, Services) and **Cluster-Scoped** resources (Nodes, PersistentVolumes, Namespaces).
3. Deploy identically named Applications and Services into separate namespaces (`dev` and `prod`) without collisions.
4. Resolve Services across namespace boundaries using Kubernetes FQDN DNS (`<svc>.<namespace>.svc.cluster.local`).
5. Switch your active `kubectl` context namespace cleanly so you don't need `-n <ns>` on every command.
6. Apply basic `ResourceQuota` constraints to prevent one team/environment from starving the entire cluster.

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 08: Namespaces](labs/lab-08-namespaces.md)** | | | |
| Experiment 1 | Explore built-in namespaces & cluster-scoped objects | — | 10 mins |
| Experiment 2 | Create `dev` and `prod` namespaces | `yaml/namespace-dev-prod.yaml` | 10 mins |
| Experiment 3 | Deploy identical Service names across `dev` & `prod` | `yaml/app-in-dev.yaml`, `yaml/app-in-prod.yaml` | 15 mins |
| Experiment 4 | Cross-namespace DNS communication (`api-svc.prod`) | Same | 15 mins |
| Experiment 5 | Switching active `kubectl` context namespace | Same | 10 mins |
| Experiment 6 | Enforcing `ResourceQuota` inside a namespace | `yaml/namespace-quota-example.yaml` | 15 mins |
| **[Comparison Lab](labs/lab-08-comparison.md)** | Namespaced vs Cluster-Scoped & Multi-Namespace vs Multi-Cluster | — | 10 mins |

---

## 📂 Directory Structure

```text
08-namespaces/
├── README.md                              # This file
├── concepts.md                            # Deep dive: Logical partitioning, DNS boundaries, scoping
├── diagrams/
│   └── namespace-isolation.md             # Mermaid diagrams: Multi-env partitioning & cross-NS DNS
├── yaml/
│   ├── namespace-dev-prod.yaml            # Defines 'dev' and 'prod' namespaces
│   ├── app-in-dev.yaml                    # Deployment + 'api-svc' Service in namespace 'dev'
│   ├── app-in-prod.yaml                   # Deployment + 'api-svc' Service in namespace 'prod'
│   └── namespace-quota-example.yaml       # ResourceQuota capping max Pods & CPU in 'dev'
├── labs/
│   ├── lab-08-namespaces.md               # 6 hands-on experiments
│   └── lab-08-comparison.md               # Resource scoping & isolation trade-off matrices
└── expected-outputs/
    └── namespace-outputs.md               # Verified command outputs
```

---

## 🏆 Learning Levels for This Module

- **Level 1 (Understand)**: Explain what happens to DNS and resource naming when a workload is deployed to a custom namespace instead of `default`.
- **Level 2 (Execute)**: Manage multi-environment deployments safely without accidentally deleting production Pods while targeting `dev`.
- **Level 3 (Architect)**: Design namespace boundaries for dev/staging/prod environments and explain why Namespaces provide *logical* isolation (not *network* isolation without NetworkPolicies).

---

## 🤖 LLM Practice Prompt

```text
"Generate Kubernetes YAML manifests to create an isolated namespace named 'ai-staging':
1. A Namespace object named 'ai-staging' with label 'env: staging'.
2. A ResourceQuota named 'staging-quota' inside 'ai-staging' limiting total CPU requests to 2, memory requests to 2Gi, and maximum Pods to 10.
3. A Deployment of nginx:1.25 inside 'ai-staging' with 2 replicas and proper resource requests.
Explain what happens if an engineer forgets to include 'namespace: ai-staging' when running kubectl apply."
```

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and understand built-in namespaces and resource scoping.
- [ ] Review Mermaid diagrams in `diagrams/namespace-isolation.md`.
- [ ] Execute all 6 experiments in `labs/lab-08-namespaces.md`.
- [ ] Verify outputs against `expected-outputs/namespace-outputs.md`.
- [ ] Complete `labs/lab-08-comparison.md`.
- [ ] Advance to **Module 09: ConfigMaps**!

