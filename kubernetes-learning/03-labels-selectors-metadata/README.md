# Module 03: Labels, Selectors, and Metadata

Welcome to Module 03! In this module, you will master the foundational grouping and querying mechanism of Kubernetes: **Labels**, **Selectors**, and **Annotations**.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain the distinction between identifying metadata (**Labels**) and non-identifying metadata (**Annotations**).
2. Write valid label keys and values according to Kubernetes syntax and character constraints.
3. Use **Equality-based** (`=`, `==`, `!=`) and **Set-based** (`in`, `notin`, `exists`) selectors imperatively in `kubectl`.
4. Implement declarative selectors using `matchLabels` and `matchExpressions`.
5. Execute targeted queries, filtering, and bulk operations across multiple resources.
6. Understand how higher-level controllers (ReplicaSets, Deployments, Services) use selectors to establish loose coupling with Pods.

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 03: Labels & Selectors](labs/lab-03-labels-selectors.md)** | | | |
| Experiment 1 | Deploying a multi-tier labeled topology | `yaml/pod-tier-*.yaml`, `yaml/pod-env-*.yaml` | 15 mins |
| Experiment 2 | Equality-based filtering with `kubectl -l` | Same | 10 mins |
| Experiment 3 | Set-based filtering (`in`, `notin`, key presence) | Same | 15 mins |
| Experiment 4 | Imperative label management (`kubectl label`) | Same | 10 mins |
| Experiment 5 | Annotations vs Labels: Metadata inspection | `yaml/pod-with-annotations.yaml` | 10 mins |
| Experiment 6 | Invalid label validation errors | `yaml/pod-invalid-labels.yaml` | 10 mins |
| **[Comparison Lab](labs/lab-03-comparison.md)** | Side-by-side behavioral comparisons | All YAMLs | 20 mins |

---

## 📂 Directory Structure

```text
03-labels-selectors-metadata/
├── README.md                              # This file
├── concepts.md                            # Detailed conceptual guide
├── diagrams/
│   └── labels-selectors-diagrams.md       # Visual architecture & query flows
├── yaml/
│   ├── pod-tier-frontend.yaml             # Pod with app=shop, tier=frontend, env=prod
│   ├── pod-tier-backend.yaml              # Pod with app=shop, tier=backend, env=prod
│   ├── pod-tier-db.yaml                   # Pod with app=shop, tier=db, env=prod
│   ├── pod-env-dev.yaml                   # Pod with app=shop, tier=frontend, env=dev
│   ├── pod-with-annotations.yaml          # Pod with non-identifying rich metadata
│   └── pod-invalid-labels.yaml            # INTENTIONALLY BROKEN: Syntax errors
├── labs/
│   ├── lab-03-labels-selectors.md         # 6 guided hands-on experiments
│   └── lab-03-comparison.md               # Equality vs Set-based & Labels vs Annotations
└── expected-outputs/
    └── label-queries-output.md            # Verified CLI command outputs
```

---

## 🏆 Learning Levels for This Module

- **Level 1 (Understand)**: Explain why Kubernetes uses loose coupling via key-value tags instead of rigid hierarchical IDs or parent-child pointers.
- **Level 2 (Execute)**: Use `kubectl get pods -l 'tier in (backend,db),environment!=dev'` to isolate resources across namespaces or clusters.
- **Level 3 (Architect)**: Design an organizational labeling schema (e.g., standard Kubernetes recommended labels like `app.kubernetes.io/name`) that scales across microservices.

---

## 🤖 LLM Practice Prompt

Copy and paste this prompt into Gemini to practice manifest generation and review:

```text
"Generate three Kubernetes Pod manifests representing a microservices architecture:
1. 'api-gateway' with labels: app.kubernetes.io/name: gateway, app.kubernetes.io/part-of: ecommerce, env: staging
2. 'orders-service' with labels: app.kubernetes.io/name: orders, app.kubernetes.io/part-of: ecommerce, env: staging
3. 'payment-service' with labels: app.kubernetes.io/name: payments, app.kubernetes.io/part-of: ecommerce, env: staging

Include annotations on each pod for 'build.git/commit' and 'contact/oncall'.
Explain how a Service selector with matchLabels can select only the 'orders' service, and how an operator can select all parts of 'ecommerce'."
```

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and understand RFC 1123 label constraints.
- [ ] Review Mermaid diagrams in `diagrams/labels-selectors-diagrams.md`.
- [ ] Execute all 6 experiments in `labs/lab-03-labels-selectors.md`.
- [ ] Verify query results against `expected-outputs/label-queries-output.md`.
- [ ] Complete the comparison exercises in `labs/lab-03-comparison.md`.
- [ ] Move to **Module 04: ReplicaSets**!

