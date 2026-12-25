# Module 04: ReplicaSets

Welcome to Module 04! Here you transition from managing individual, fragile Pods to working with your first Kubernetes **Controller**: the **ReplicaSet**.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain what a ReplicaSet is and why it superseded the legacy `ReplicationController`.
2. Understand the **Reconciliation Loop** (`current state == desired state`) in action.
3. Decouple Pod templates from ReplicaSet selectors and understand why selector-template label alignment is mandatory.
4. Scale workloads imperatively and declaratively.
5. Observe **Self-Healing**: delete Pods manually and watch the ReplicaSet controller instantly recreate them.
6. Witness **Pod Adoption and Eviction**: understand how ReplicaSets identify and acquire unowned Pods via label matching and `ownerReferences`.
7. Understand why production systems almost never create ReplicaSets directly, but manage them through **Deployments**.

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 04: ReplicaSets](labs/lab-04-replicasets.md)** | | | |
| Experiment 1 | Deploying a 3-replica ReplicaSet | `yaml/rs-basic-3-replicas.yaml` | 15 mins |
| Experiment 2 | Self-healing: Killing pods and observing recreation | Same | 10 mins |
| Experiment 3 | Scaling up and down (declarative vs imperative) | `yaml/rs-scaled-5-replicas.yaml` | 15 mins |
| Experiment 4 | Set-based selectors (`matchExpressions`) | `yaml/rs-with-matchexpressions.yaml` | 15 mins |
| Experiment 5 | Pod Adoption & Quota Enforcement | `yaml/rs-standalone-matching-pod.yaml` | 15 mins |
| Experiment 6 | Selector mismatch validation error | `yaml/rs-invalid-selector-mismatch.yaml` | 10 mins |
| **[Comparison Lab](labs/lab-04-comparison.md)** | ReplicaSet vs Standalone Pod vs Deployment | All YAMLs | 15 mins |

---

## 📂 Directory Structure

```text
04-replicasets/
├── README.md                                  # This file
├── concepts.md                                # Deep dive: controller loop, adoption, ownerRefs
├── diagrams/
│   └── replicaset-lifecycle.md                # Mermaid sequence and reconciliation flowcharts
├── yaml/
│   ├── rs-basic-3-replicas.yaml               # Standard 3-replica ReplicaSet
│   ├── rs-with-matchexpressions.yaml          # Set-based selector manifest
│   ├── rs-scaled-5-replicas.yaml              # Declaratively scaled manifest
│   ├── rs-standalone-matching-pod.yaml        # Standalone pod to test adoption
│   └── rs-invalid-selector-mismatch.yaml      # INTENTIONALLY BROKEN: Selector doesn't match template
├── labs/
│   ├── lab-04-replicasets.md                  # 6 comprehensive practical experiments
│   └── lab-04-comparison.md                   # Behavioral matrices & architectural comparisons
└── expected-outputs/
    └── replicaset-lifecycle-output.md         # Expected terminal outputs
```

---

## 🏆 Learning Levels for This Module

- **Level 1 (Understand)**: Explain the role of the ReplicaSet Controller inside `kube-controller-manager`.
- **Level 2 (Execute)**: Write valid ReplicaSet YAML manifests and troubleshoot Pod recreation upon node or process failure.
- **Level 3 (Debug & Design)**: Understand why modifying a ReplicaSet's `spec.template` does NOT update already running Pods (a crucial limitation that gave birth to Deployments!).

---

## 🤖 LLM Practice Prompt

```text
"Generate a Kubernetes ReplicaSet manifest named 'data-processor-rs' running 4 replicas of busybox:1.36.
Requirements:
1. Use apiVersion: apps/v1.
2. The selector must use matchExpressions requiring key 'tier' to be in ['processing', 'worker'] and key 'environment' not in ['dev'].
3. The Pod template must have matching labels.
4. Each container should execute a 3600-second sleep and request 50m CPU and 64Mi Memory.
Explain what happens if I manually label an existing standalone Pod with tier=worker and environment=prod."
```

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` to understand reconciliation loops and `ownerReferences`.
- [ ] Review Mermaid diagrams in `diagrams/replicaset-lifecycle.md`.
- [ ] Execute all 6 experiments in `labs/lab-04-replicasets.md`.
- [ ] Observe self-healing by deleting a Pod with `kubectl delete pod`.
- [ ] Compare outputs against `expected-outputs/replicaset-lifecycle-output.md`.
- [ ] Complete the comparison exercises in `labs/lab-04-comparison.md`.
- [ ] Advance to **Module 05: Deployments**!

