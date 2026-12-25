# Module 06: Rolling Updates, Rollouts, and Rollbacks

Welcome to Module 06! Here you master the core operational superpower of Kubernetes: executing **zero-downtime progressive rollouts**, tuning surge parameters, pausing deployments, and executing instant **rollbacks**.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain how Kubernetes achieves **zero-downtime updates** without dropping client requests.
2. Calculate and configure **`maxSurge`** and **`maxUnavailable`** (as percentages and absolute integers).
3. Monitor rollout progress in real time using `kubectl rollout status`.
4. Annotate releases with `kubernetes.io/change-cause` for auditable change tracking.
5. Pause and resume rollouts (`kubectl rollout pause` / `resume`) for canary testing and batched changes.
6. Diagnose and debug stuck rollouts caused by bad images or failing containers.
7. Execute instant one-command rollbacks to previous revisions (`kubectl rollout undo`).

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 06: Rolling Updates](labs/lab-06-rolling-updates.md)** | | | |
| Experiment 1 | Deploying Base Version 1 | `yaml/deploy-v1-base.yaml` | 10 mins |
| Experiment 2 | Executing a Zero-Downtime Rollout to Version 2 | `yaml/deploy-v2-valid-update.yaml` | 15 mins |
| Experiment 3 | Tuning `maxSurge` and `maxUnavailable` | `yaml/deploy-maxsurge-2.yaml`, `yaml/deploy-maxunavailable-0.yaml` | 15 mins |
| Experiment 4 | Pausing and Resuming a Rollout (Canary testing) | Same | 15 mins |
| Experiment 5 | Simulating a Failed Rollout (Bad Image) | `yaml/deploy-v3-broken-image.yaml` | 15 mins |
| Experiment 6 | Executing Rollbacks (`kubectl rollout undo`) | Same | 10 mins |
| **[Comparison Lab](labs/lab-06-comparison.md)** | Rollout parameter comparison & strategy trade-offs | All YAMLs | 15 mins |

---

## 📂 Directory Structure

```text
06-rolling-updates/
├── README.md                                  # This file
├── concepts.md                                # Deep dive: Surge mathematics, rollback mechanics, failure timeouts
├── diagrams/
│   └── rolling-update-flow.md                 # Visual rollouts, surge limits, rollback state diagrams
├── yaml/
│   ├── deploy-v1-base.yaml                    # Base deployment v1.0 (nginx:1.25)
│   ├── deploy-v2-valid-update.yaml            # Updated deployment v2.0 (nginx:1.26)
│   ├── deploy-v3-broken-image.yaml            # INTENTIONALLY BROKEN: ImagePullBackOff stuck rollout
│   ├── deploy-maxsurge-2.yaml                 # Rapid deployment (maxSurge=2, maxUnavailable=0)
│   └── deploy-maxunavailable-0.yaml           # Strict 100% capacity deployment (maxUnavailable=0)
├── labs/
│   ├── lab-06-rolling-updates.md              # 6 hands-on operational experiments
│   └── lab-06-comparison.md                   # Surge tuning decision guide
└── expected-outputs/
    └── rollout-outputs.md                     # Verified command outputs
```

---

## 🏆 Learning Levels for This Module

- **Level 1 (Understand)**: Explain how `maxSurge` and `maxUnavailable` protect user traffic while upgrading software versions.
- **Level 2 (Execute)**: Use `kubectl rollout status`, `kubectl rollout history`, and `kubectl rollout undo` with total confidence in production.
- **Level 3 (Troubleshoot)**: Identify a stalled rollout using `progressDeadlineSeconds` conditions and safely restore cluster health without downtime.

---

## 🤖 LLM Practice Prompt

```text
"Generate a Kubernetes Deployment YAML for a critical financial payment gateway:
1. Replicas: 4.
2. Must guarantee 100% capacity at all times during updates (zero unavailable pods permitted).
3. Allow up to 2 extra temporary pods to speed up the rollout.
4. Record release description in kubernetes.io/change-cause annotation.
5. Set progressDeadlineSeconds to 180 seconds.
Explain the mathematical bounds of maximum and minimum running pods during an update."
```

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and master the formulas for `maxSurge` and `maxUnavailable`.
- [ ] Review Mermaid diagrams in `diagrams/rolling-update-flow.md`.
- [ ] Complete all 6 experiments in `labs/lab-06-rolling-updates.md`.
- [ ] Intentionally trigger a stuck rollout with `deploy-v3-broken-image.yaml` and undo it.
- [ ] Compare outputs against `expected-outputs/rollout-outputs.md`.
- [ ] Check `labs/lab-06-comparison.md` to learn how to choose surge parameters.
- [ ] You are now ready for **Phase 2: Networking & Configuration (Module 07: Services)**!

