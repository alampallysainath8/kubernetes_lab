# Module 05: Kubernetes Deployments

Welcome to Module 05! In this module, you will learn about the primary abstraction for managing stateless workloads in Kubernetes: **Deployments**.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain what a Deployment is and how it manages underlying **ReplicaSets** and **Pods**.
2. Understand the three-tier hierarchy: **Deployment → ReplicaSet → Pod**.
3. Decode the Pod-Template-Hash (`pod-template-hash`) and understand how Kubernetes tracks workload revisions.
4. Scale deployments declaratively and imperatively.
5. Inspect rollout history and understand the role of `revisionHistoryLimit`.
6. Explain the difference between `RollingUpdate` and `Recreate` deployment strategies.
7. Diagnose deployment failures using `kubectl rollout status` and `kubectl describe deployment`.

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 05: Deployments](labs/lab-05-deployments.md)** | | | |
| Experiment 1 | Deploying your first Deployment | `yaml/deployment-basic.yaml` | 15 mins |
| Experiment 2 | Inspecting the 3-tier hierarchy (Deployment → RS → Pods) | `yaml/deployment-3-replicas.yaml` | 15 mins |
| Experiment 3 | Declarative vs Imperative Scaling | `yaml/deployment-3-replicas.yaml` | 10 mins |
| Experiment 4 | Environment variables and container port mapping | `yaml/deployment-with-env-config.yaml` | 15 mins |
| Experiment 5 | The Recreate deployment strategy | `yaml/deployment-recreate.yaml` | 15 mins |
| Experiment 6 | Immutable selector error handling | `yaml/deployment-invalid-selector.yaml` | 10 mins |
| **[Comparison Lab](labs/lab-05-comparison.md)** | Deployment vs ReplicaSet vs Pod & Strategy comparison | All YAMLs | 15 mins |

---

## 📂 Directory Structure

```text
05-deployments/
├── README.md                                  # This file
├── concepts.md                                # Deep dive: 3-tier hierarchy, controller loop, revision hashes
├── diagrams/
│   └── deployment-architecture.md             # Mermaid diagrams: Hierarchy, rollout flow, controller loops
├── yaml/
│   ├── deployment-basic.yaml                  # Minimal viable 1-replica deployment
│   ├── deployment-3-replicas.yaml             # Standard 3-replica production deployment with resources
│   ├── deployment-with-env-config.yaml        # Deployment with custom env vars and ports
│   ├── deployment-recreate.yaml               # Deployment using Strategy: Recreate
│   └── deployment-invalid-selector.yaml       # INTENTIONALLY BROKEN: Selector mutation / mismatch
├── labs/
│   ├── lab-05-deployments.md                  # 6 guided hands-on experiments
│   └── lab-05-comparison.md                   # Feature comparison matrices
└── expected-outputs/
    └── deployment-outputs.md                  # Verified terminal output samples
```

---

## 🏆 Learning Levels for This Module

- **Level 1 (Understand)**: Explain why you should never deploy bare ReplicaSets in production and how Deployments automate rollout orchestration.
- **Level 2 (Execute)**: Write clean Deployment manifests with proper metadata, resource requests, container ports, and replica counts.
- **Level 3 (Debug & Design)**: Understand how the Deployment Controller generates new ReplicaSets on template changes and how to inspect rollout status.

---

## 🤖 LLM Practice Prompt

```text
"Generate a Kubernetes Deployment named 'order-processing-service' running in namespace 'ecommerce'.
Requirements:
1. apiVersion: apps/v1, kind: Deployment.
2. 3 replicas running python:3.11-slim.
3. Include standard recommended labels (app.kubernetes.io/name, app.kubernetes.io/component).
4. Container command: python -m http.server 8080.
5. Resource requests: 100m CPU, 128Mi Memory; limits: 200m CPU, 256Mi Memory.
6. Environment variable APP_ENV=production.
7. Explain what happens to the underlying ReplicaSets when the image is updated to python:3.12-slim."
```

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and understand the Deployment Controller reconciliation logic.
- [ ] Review Mermaid diagrams in `diagrams/deployment-architecture.md`.
- [ ] Execute all 6 experiments in `labs/lab-05-deployments.md`.
- [ ] Verify outputs against `expected-outputs/deployment-outputs.md`.
- [ ] Complete the comparison exercises in `labs/lab-05-comparison.md`.
- [ ] Proceed to **Module 06: Rolling Updates & Rollbacks**!

