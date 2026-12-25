# Module 10: Secrets & Sensitive Configuration

Welcome to Module 10! In this module, you will learn how Kubernetes manages sensitive data—such as **API keys, database passwords, and TLS certificates**—using **Secrets**, and critically, why **Base64 encoding is NOT encryption**.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain the difference between **ConfigMaps** and **Secrets** (and why `data` in a Secret is only Base64-encoded, not encrypted).
2. Create Secrets using `data:` (Base64-encoded), `stringData:` (plain-text convenience in YAML), and `kubectl create secret generic`.
3. Understand common Secret types: **`Opaque`**, **`kubernetes.io/tls`**, and **`kubernetes.io/dockerconfigjson`**.
4. Inject Secrets as environment variables (`secretKeyRef` / `envFrom.secretRef`) and as read-only mounted files (`volumes[].secret`).
5. Safely encode and decode Base64 values in **Windows PowerShell** (not just Linux `base64`).
6. Identify real-world production security best practices (never commit Secrets to Git, enable etcd encryption at rest, use RBAC, or adopt External Secrets / Vault).

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 10: Secrets](labs/lab-10-secrets.md)** | | | |
| Experiment 1 | Create an Opaque Secret (Base64 `data` & `stringData`) | `yaml/secret-opaque-base64.yaml`, `yaml/secret-stringdata.yaml` | 15 mins |
| Experiment 2 | Encode & decode Base64 in Windows PowerShell | — | 10 mins |
| Experiment 3 | Inject Secret as env vars (`secretKeyRef`) | `yaml/pod-secret-env.yaml` | 10 mins |
| Experiment 4 | Mount Secret as read-only files (`tmpfs` in memory) | `yaml/pod-secret-volume.yaml` | 15 mins |
| Experiment 5 | Bulk-inject Secrets via `envFrom` | `yaml/pod-secret-envfrom.yaml` | 10 mins |
| Experiment 6 | Diagnose missing Secret (`CreateContainerConfigError`) | `yaml/pod-broken-missing-secret.yaml` | 10 mins |
| **[Comparison Lab](labs/lab-10-comparison.md)** | Secret vs ConfigMap, `data` vs `stringData`, Env vs Volume | All YAMLs | 10 mins |

---

## 📂 Directory Structure

```text
10-secrets/
├── README.md                              # This file
├── concepts.md                            # Deep dive: Base64 myth, Secret types, tmpfs, production security
├── diagrams/
│   └── secret-injection.md                # Mermaid diagrams: Secret injection & security boundaries
├── yaml/
│   ├── secret-opaque-base64.yaml          # Opaque Secret using Base64-encoded data
│   ├── secret-stringdata.yaml             # Opaque Secret using plain-text stringData (demo only!)
│   ├── pod-secret-env.yaml                # Inject single Secret key via secretKeyRef
│   ├── pod-secret-envfrom.yaml            # Bulk-inject all Secret keys via envFrom
│   ├── pod-secret-volume.yaml             # Mount Secret as read-only tmpfs files
│   └── pod-broken-missing-secret.yaml     # INTENTIONALLY BROKEN: CreateContainerConfigError
├── labs/
│   ├── lab-10-secrets.md                  # 6 guided hands-on experiments (PowerShell)
│   └── lab-10-comparison.md               # Security & injection comparison matrices
└── expected-outputs/
    └── secret-outputs.md                  # Representative terminal outputs
```

---

## ⚠️ Security Warning

All credentials in this lab (`fake-gemini-key-12345`, `demo-password`) are **100% synthetic placeholder values** for local Minikube learning. **Never commit real API keys, passwords, or private keys into any Git repository—even Base64-encoded!**

---

## 🤖 LLM Practice Prompt

```text
"Generate a Kubernetes Secret (Opaque) and Deployment snippet for a FastAPI LLM service:
1. Secret named 'llm-credentials' containing placeholder key 'GEMINI_API_KEY'.
2. Deployment mounts only that key into the container as env var 'GEMINI_API_KEY' using valueFrom.secretKeyRef.
3. Explain the security risks of Base64-encoded Secrets in Git and list three production mitigations."
```

**Review Checklist for LLM-Generated Secrets:**
- [ ] Are there NO real/hardcoded credentials in the YAML?
- [ ] Is `stringData:` avoided in committed manifests unless explicitly meant as a template?
- [ ] When mounted as a volume, is `defaultMode: 0400` or `readOnly: true` considered for least privilege?
- [ ] Does the Secret live in the same namespace as the consuming Deployment?
- [ ] Are sensitive keys kept out of `ConfigMap` objects?

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and understand why Base64 ≠ encryption.
- [ ] Review Mermaid diagrams in `diagrams/secret-injection.md`.
- [ ] Execute all 6 experiments in `labs/lab-10-secrets.md`.
- [ ] Verify outputs against `expected-outputs/secret-outputs.md`.
- [ ] Complete `labs/lab-10-comparison.md`.
- [ ] Advance to **Module 11: Ingress**!

