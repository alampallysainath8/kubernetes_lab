# 📋 Build TODO & Progress Tracker

> **Last Updated:** 2026-12-20  
> **Build Phase:** Shot 6 Complete (Phase 2: Networking & Configuration 100% DONE!) — Moving to Shot 7 (Storage, Probes & Resources)

---

## ✅ Completed (Shots 1, 2, 3, 4, 5, and 6)

### Root Level
- [x] `README.md` — Full project overview, 30-day progress tracker, quick-start, structure tree
- [x] `TODO.md` — This file

### docs/
- [x] `docs/learning-roadmap.md` — 3-phase roadmap with Mermaid flowchart
- [x] `docs/kubernetes-architecture.md` — Deep-dive architecture with all Mermaid diagrams
- [x] `docs/yaml-fundamentals.md` — YAML syntax, K8s patterns, PowerShell tips
- [x] `docs/kubernetes-glossary.md` — 40+ term glossary

### 01-architecture/
- [x] `01-architecture/README.md` — Module overview, lab nav table, checklist
- [x] `01-architecture/concepts.md` — Control loops, kubectl flow, etcd, admission controllers
- [x] `01-architecture/labs/lab-01-explore-cluster.md` — 5 experiments (full PowerShell commands + expected outputs)
- [x] `01-architecture/expected-outputs/cluster-info-output.md` — All expected terminal outputs
- [x] `01-architecture/diagrams/architecture-overview.md` — All Mermaid diagrams

### 02-pods/
- [x] `02-pods/README.md` — Module overview, 3 difficulty levels, LLM prompts, lab index
- [x] `02-pods/concepts.md` — Pod anatomy, pause container, lifecycle, restart policies, field-by-field, multi-container patterns
- [x] `02-pods/yaml/pod-basic.yaml` — Minimalist single container pod
- [x] `02-pods/yaml/pod-with-labels.yaml` — Rich metadata, app/env/team labels & annotations
- [x] `02-pods/yaml/pod-with-resources.yaml` — CPU/memory requests and limits
- [x] `02-pods/yaml/pod-with-env.yaml` — Environment variables & commands
- [x] `02-pods/yaml/pod-multi-container.yaml` — Sidecar logging pattern with shared emptyDir
- [x] `02-pods/yaml/pod-init-container.yaml` — Init container ordering dependency
- [x] `02-pods/yaml/pod-restart-always.yaml` — Loop restart behavior
- [x] `02-pods/yaml/pod-restart-onfailure.yaml` — Failure-triggered restarts
- [x] `02-pods/yaml/pod-restart-never.yaml` — Run to completion
- [x] `02-pods/yaml/pod-command-args.yaml` — command vs args vs Dockerfile ENTRYPOINT/CMD
- [x] `02-pods/yaml/pod-broken-image.yaml` — Intentional ImagePullBackOff lab
- [x] `02-pods/yaml/pod-broken-command.yaml` — Intentional CrashLoopBackOff lab
- [x] `02-pods/labs/lab-02-basic-pods.md` — 7 hands-on experiments with full PowerShell instructions
- [x] `02-pods/labs/lab-02-comparison.md` — Deep side-by-side behavioral comparison matrices
- [x] `02-pods/expected-outputs/pod-describe-output.md` — Line-by-line annotated describe output

### 03-labels-selectors-metadata/
- [x] `03-labels-selectors-metadata/README.md` — Module overview, 3 levels, LLM prompt, checklist
- [x] `03-labels-selectors-metadata/concepts.md` — Loose coupling, RFC 1123 label constraints, equality vs set-based, matchLabels vs matchExpressions
- [x] `03-labels-selectors-metadata/diagrams/labels-selectors-diagrams.md` — Multi-dimensional labels, Endpoints discovery, selector logic
- [x] `03-labels-selectors-metadata/yaml/pod-tier-frontend.yaml` — Frontend production tier
- [x] `03-labels-selectors-metadata/yaml/pod-tier-backend.yaml` — Backend production tier
- [x] `03-labels-selectors-metadata/yaml/pod-tier-db.yaml` — Database production tier
- [x] `03-labels-selectors-metadata/yaml/pod-env-dev.yaml` — Frontend development tier
- [x] `03-labels-selectors-metadata/yaml/pod-with-annotations.yaml` — Rich metadata, git commits, CI/CD, oncall annotations
- [x] `03-labels-selectors-metadata/yaml/pod-invalid-labels.yaml` — Intentional RFC 1123 syntax errors
- [x] `03-labels-selectors-metadata/labs/lab-03-labels-selectors.md` — 6 practical experiments
- [x] `03-labels-selectors-metadata/labs/lab-03-comparison.md` — Equality vs Set-based & Labels vs Annotations matrices
- [x] `03-labels-selectors-metadata/expected-outputs/label-queries-output.md` — Verified command output samples

### 04-replicasets/
- [x] `04-replicasets/README.md` — Module overview, 3 levels, LLM prompt, checklist
- [x] `04-replicasets/concepts.md` — Desired state, reconciliation loop, ownerReferences, adoption, template immutability
- [x] `04-replicasets/diagrams/replicaset-lifecycle.md` — Self-healing sequence & adoption flowcharts
- [x] `04-replicasets/yaml/rs-basic-3-replicas.yaml` — Standard 3-replica ReplicaSet
- [x] `04-replicasets/yaml/rs-with-matchexpressions.yaml` — Set-based selector manifest
- [x] `04-replicasets/yaml/rs-scaled-5-replicas.yaml` — Declarative scaling manifest
- [x] `04-replicasets/yaml/rs-standalone-matching-pod.yaml` — Rogue pod for adoption/eviction test
- [x] `04-replicasets/yaml/rs-invalid-selector-mismatch.yaml` — Intentional selector mismatch error
- [x] `04-replicasets/labs/lab-04-replicasets.md` — 6 practical experiments (healing, scaling, adoption)
- [x] `04-replicasets/labs/lab-04-comparison.md` — Pod vs ReplicaSet vs Deployment comparison
- [x] `04-replicasets/expected-outputs/replicaset-lifecycle-output.md` — Verified command outputs

### 05-deployments/ (Shot 4 Complete)
- [x] `05-deployments/README.md` — Module overview, 3 levels, LLM prompt, checklist
- [x] `05-deployments/concepts.md` — 3-tier hierarchy, pod-template-hash, rollout triggers, field breakdown
- [x] `05-deployments/diagrams/deployment-architecture.md` — Hierarchy, hash calculation, scaling vs rollout
- [x] `05-deployments/yaml/deployment-basic.yaml` — Minimalist 1-replica deployment
- [x] `05-deployments/yaml/deployment-3-replicas.yaml` — Standard 3-replica production deployment with resources
- [x] `05-deployments/yaml/deployment-with-env-config.yaml` — Deployment with environment variables & ports
- [x] `05-deployments/yaml/deployment-recreate.yaml` — Strategy: Recreate deployment
- [x] `05-deployments/yaml/deployment-invalid-selector.yaml` — Intentional selector mismatch error
- [x] `05-deployments/labs/lab-05-deployments.md` — 6 practical experiments (hierarchy inspection, scaling, Recreate)
- [x] `05-deployments/labs/lab-05-comparison.md` — Workload controller matrices & RollingUpdate vs Recreate
- [x] `05-deployments/expected-outputs/deployment-outputs.md` — Verified command outputs

### 06-rolling-updates/ (Shot 4 Complete)
- [x] `06-rolling-updates/README.md` — Module overview, 3 levels, LLM prompt, checklist
- [x] `06-rolling-updates/concepts.md` — Zero-downtime mechanics, maxSurge/maxUnavailable math, change-cause, rollback internals
- [x] `06-rolling-updates/diagrams/rolling-update-flow.md` — Swap progression, surge bounds, rollback recovery
- [x] `06-rolling-updates/yaml/deploy-v1-base.yaml` — Base v1.0 deployment
- [x] `06-rolling-updates/yaml/deploy-v2-valid-update.yaml` — Upgraded v2.0 deployment with change-cause
- [x] `06-rolling-updates/yaml/deploy-v3-broken-image.yaml` — Intentional ImagePullBackOff / stuck rollout
- [x] `06-rolling-updates/yaml/deploy-maxsurge-2.yaml` — Fast rollout (maxSurge=2, maxUnavailable=0)
- [x] `06-rolling-updates/yaml/deploy-maxunavailable-0.yaml` — Strict availability (maxUnavailable=0, maxSurge=1)
- [x] `06-rolling-updates/labs/lab-06-rolling-updates.md` — 6 practical experiments (pause/resume, failed rollout, undo)
- [x] `06-rolling-updates/labs/lab-06-comparison.md` — Surge configuration trade-off matrix
- [x] `06-rolling-updates/expected-outputs/rollout-outputs.md` — Verified rollout command outputs

### 07-services/ (Shot 5 Complete)
- [x] `07-services/README.md` — Module overview, 3 levels, LLM prompt & review checklist
- [x] `07-services/concepts.md` — ClusterIP, NodePort, LoadBalancer, Headless, Endpoints/EndpointSlices, CoreDNS, kube-proxy
- [x] `07-services/diagrams/service-networking.md` — Service->Endpoints->Pod, CoreDNS sequence, Exposure hierarchy
- [x] `07-services/yaml/backend-deployment.yaml` — 3-replica backend nginx deployment
- [x] `07-services/yaml/service-clusterip.yaml` — ClusterIP internal VIP service
- [x] `07-services/yaml/service-nodeport.yaml` — NodePort external port 30080
- [x] `07-services/yaml/service-loadbalancer.yaml` — LoadBalancer service for `minikube tunnel`
- [x] `07-services/yaml/service-headless.yaml` — Headless `clusterIP: None` DNS A-records
- [x] `07-services/yaml/service-multiport.yaml` — Named multi-port configuration
- [x] `07-services/yaml/service-broken-selector.yaml` — Intentional selector typo (0 Endpoints)
- [x] `07-services/yaml/service-broken-targetport.yaml` — Intentional targetPort mismatch (Connection refused)
- [x] `07-services/labs/lab-07-services-dns.md` — 7 hands-on experiments (Windows/Minikube notes included)
- [x] `07-services/labs/lab-07-comparison.md` — Service types & diagnostic failure matrix
- [x] `07-services/expected-outputs/service-outputs.md` — Verified kubectl & nslookup outputs

### 08-namespaces/ (Shot 5 Complete)
- [x] `08-namespaces/README.md` — Module overview, 3 levels, LLM prompt, checklist
- [x] `08-namespaces/concepts.md` — Logical partitioning, built-in namespaces, namespaced vs cluster-scoped, cross-NS DNS
- [x] `08-namespaces/diagrams/namespace-isolation.md` — Multi-env partitioning & cross-NS DNS sequence
- [x] `08-namespaces/yaml/namespace-dev-prod.yaml` — `dev` and `prod` namespaces
- [x] `08-namespaces/yaml/app-in-dev.yaml` — `api-deploy` + `api-svc` in `dev`
- [x] `08-namespaces/yaml/app-in-prod.yaml` — `api-deploy` + `api-svc` in `prod`
- [x] `08-namespaces/yaml/namespace-quota-example.yaml` — `ResourceQuota` in `dev`
- [x] `08-namespaces/labs/lab-08-namespaces.md` — 6 hands-on experiments
- [x] `08-namespaces/labs/lab-08-comparison.md` — Resource scoping & Multi-Namespace vs Multi-Cluster matrix
- [x] `08-namespaces/expected-outputs/namespace-outputs.md` — Verified command outputs

### 09-configmaps/ (Shot 6 Complete)
- [x] `09-configmaps/README.md` — Module overview, 3 levels, LLM prompt & review checklist
- [x] `09-configmaps/concepts.md` — Externalized config, injection modes, live updates vs restart, `immutable: true`
- [x] `09-configmaps/diagrams/configmap-injection.md` — Injection paths & live update sequence diagram
- [x] `09-configmaps/yaml/` — 8 YAMLs (basic, multi-line files, immutable, single env, envFrom, volume, subPath, broken missing CM)
- [x] `09-configmaps/labs/lab-09-configmaps.md` — 7 hands-on PowerShell experiments
- [x] `09-configmaps/labs/lab-09-comparison.md` — Injection strategy & ConfigMap vs Secret matrices
- [x] `09-configmaps/expected-outputs/configmap-outputs.md` — Representative command outputs

### 10-secrets/ (Shot 6 Complete)
- [x] `10-secrets/README.md` — Module overview, security warning, LLM prompt & review checklist
- [x] `10-secrets/concepts.md` — Base64 ≠ encryption, Secret types, `data` vs `stringData`, `tmpfs`, production security
- [x] `10-secrets/diagrams/secret-injection.md` — Secret flow & `tmpfs` memory mount diagram
- [x] `10-secrets/yaml/` — 6 YAMLs (base64, stringData, env, envFrom, tmpfs volume, broken missing Secret)
- [x] `10-secrets/labs/lab-10-secrets.md` — 6 hands-on experiments (including PowerShell Base64 encode/decode)
- [x] `10-secrets/labs/lab-10-comparison.md` — `data` vs `stringData` & env vs volume comparison
- [x] `10-secrets/expected-outputs/secret-outputs.md` — Representative command outputs

### 11-ingress/ (Shot 6 Complete)
- [x] `11-ingress/README.md` — Module overview, Minikube addon prerequisite, LLM prompt & review checklist
- [x] `11-ingress/concepts.md` — Ingress vs Ingress Controller, `pathType`, TLS, HTTP error codes
- [x] `11-ingress/diagrams/ingress-traffic-flow.md` — Ingress → Service → Pod routing flowchart
- [x] `11-ingress/yaml/` — 5 YAMLs (demo apps, path-based, host-based, TLS reference, broken backend)
- [x] `11-ingress/labs/lab-11-ingress.md` — 5 hands-on experiments (`minikube tunnel`, `curl.exe -H`)
- [x] `11-ingress/labs/lab-11-comparison.md` — NodePort vs LoadBalancer vs Ingress matrix
- [x] `11-ingress/expected-outputs/ingress-outputs.md` — Representative command outputs

### scripts/
- [x] `scripts/setup.ps1` — Full environment validation & startup script
- [x] `scripts/cleanup.ps1` — Safe cleanup with confirmation prompts

---

## ⏳ Pending (Shots 7–11)

### Shot 7: Storage, Probes & Resources
- [ ] `12-volumes/` — emptyDir, PersistentVolume, PersistentVolumeClaim, StorageClass
- [ ] `13-probes/` — Liveness, Readiness, Startup probes
- [ ] `14-resources/` — Requests, limits, QoS classes (Guaranteed, Burstable, BestEffort)

### Shot 8: Autoscaling, Batch & Security
- [ ] `15-hpa/` — Metrics Server, HorizontalPodAutoscaler (`autoscaling/v2`)
- [ ] `16-jobs-cronjobs/` — Batch workloads (`batch/v1`)
- [ ] `17-rbac/` — ServiceAccounts, Roles, RoleBindings (`rbac.authorization.k8s.io/v1`)

### Shot 9: Troubleshooting Labs
- [ ] `troubleshooting/` — CrashLoopBackOff, ImagePullBackOff, Pending, OOMKilled, CreateContainerConfigError, Service unreachable, Probe failures, Immutable fields

### Shot 10: Final Capstone AI Application Project
- [ ] `ai-application-project/` — FastAPI + mock/configurable LLM (`/health`, `/ready`, `/chat`), Dockerfile, `k8/dev/`, `k8/staging/`, `k8/prod/`

### Shot 11: Interview Questions & Final Validation
- [ ] `interview-questions/` — `beginner.md` & `intermediate.md`

---

## 📌 Notes

- All content targets **Minikube on Windows 11 with Docker driver**
- PowerShell commands use Windows-compatible syntax (no bash-isms)
- All Kubernetes YAML uses stable, current APIs (`apps/v1`, `v1`, etc.)
- Mermaid diagrams use `flowchart TD` and `sequenceDiagram` (supported everywhere)
