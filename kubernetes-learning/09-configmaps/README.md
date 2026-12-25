# Module 09: ConfigMaps & Externalized Configuration

Welcome to Module 09! In this module, you will learn how to **decouple non-sensitive configuration from container images** using **ConfigMaps**, so the exact same Docker image can run cleanly across `dev`, `staging`, and `prod` without rebuilding.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain why configuration should live outside Docker images (Twelve-Factor App principle).
2. Create ConfigMaps declaratively via YAML (`data` key-value pairs and multi-line config files) and imperatively (`kubectl create configmap`).
3. Inject a single ConfigMap key as an environment variable (`valueFrom.configMapKeyRef`).
4. Bulk-inject all ConfigMap keys as environment variables (`envFrom.configMapRef`).
5. Mount a ConfigMap as a **volume** (`volumes` + `volumeMounts`), including `subPath` single-file mounts.
6. Understand **update behavior**: why volume-mounted ConfigMaps update automatically (eventually), while env vars and `subPath` mounts require a Pod restart.
7. Protect static configuration with **`immutable: true`** in production.
8. Diagnose `CreateContainerConfigError` caused by referencing a missing ConfigMap or key.

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 09: ConfigMaps](labs/lab-09-configmaps.md)** | | | |
| Experiment 1 | Create basic & multi-line file ConfigMaps | `yaml/configmap-basic.yaml`, `yaml/configmap-app-properties.yaml` | 10 mins |
| Experiment 2 | Inject specific keys via `valueFrom.configMapKeyRef` | `yaml/pod-env-single-key.yaml` | 10 mins |
| Experiment 3 | Bulk-inject all keys via `envFrom.configMapRef` | `yaml/pod-env-from-all.yaml` | 10 mins |
| Experiment 4 | Mount ConfigMap as a volume directory | `yaml/pod-volume-mount.yaml` | 15 mins |
| Experiment 5 | Mount a single file with `subPath` | `yaml/pod-volume-subpath.yaml` | 10 mins |
| Experiment 6 | Live ConfigMap update: env vars vs volume mount | `yaml/configmap-basic.yaml`, `yaml/pod-volume-mount.yaml` | 15 mins |
| Experiment 7 | Immutable ConfigMaps & `CreateContainerConfigError` | `yaml/configmap-immutable.yaml`, `yaml/pod-broken-missing-cm.yaml` | 10 mins |
| **[Comparison Lab](labs/lab-09-comparison.md)** | Env vars vs `envFrom` vs Volume vs `subPath` | All YAMLs | 10 mins |

---

## 📂 Directory Structure

```text
09-configmaps/
├── README.md                              # This file
├── concepts.md                            # Deep dive: ConfigMap internals, injection modes, live reload, limits
├── diagrams/
│   └── configmap-injection.md             # Mermaid diagrams: Injection paths & live update behavior
├── yaml/
│   ├── configmap-basic.yaml               # Simple key-value ConfigMap
│   ├── configmap-app-properties.yaml      # Multi-line config file (app.ini / nginx snippet)
│   ├── configmap-immutable.yaml           # Immutable ConfigMap for production safety
│   ├── pod-env-single-key.yaml            # Inject individual keys with valueFrom.configMapKeyRef
│   ├── pod-env-from-all.yaml              # Bulk-inject all keys with envFrom.configMapRef
│   ├── pod-volume-mount.yaml              # Mount ConfigMap as directory of files
│   ├── pod-volume-subpath.yaml            # Mount a single key as a file using subPath
│   └── pod-broken-missing-cm.yaml         # INTENTIONALLY BROKEN: CreateContainerConfigError
├── labs/
│   ├── lab-09-configmaps.md               # 7 guided hands-on experiments (PowerShell)
│   └── lab-09-comparison.md               # Injection strategy & update behavior matrices
└── expected-outputs/
    └── configmap-outputs.md               # Representative terminal outputs
```

---

## 🏆 Learning Levels for This Module

- **Level 1 (Understand)**: Explain the difference between storing configuration inside a Dockerfile vs a Kubernetes ConfigMap, and explain why Secrets—not ConfigMaps—must hold credentials.
- **Level 2 (Execute)**: Inject ConfigMaps using both environment variables and volume mounts, and verify the values inside running containers.
- **Level 3 (Debug & Architect)**: Diagnose `CreateContainerConfigError`, choose between `envFrom` and volume mounts, and trigger safe rollouts when env-var-based ConfigMaps change.

---

## 🤖 LLM Practice Prompt

```text
"Generate a Kubernetes ConfigMap and Deployment pair for a Python FastAPI AI service:
1. ConfigMap named 'ai-api-config' storing MODEL_NAME='gemini-2.5-flash', LOG_LEVEL='INFO', MAX_TOKENS='1024', and a multi-line 'prompts.yaml' file.
2. Deployment named 'ai-api' with 2 replicas that injects MODEL_NAME, LOG_LEVEL, and MAX_TOKENS as environment variables and mounts 'prompts.yaml' at /app/config/prompts.yaml.
3. Explain what happens if I update MAX_TOKENS in the ConfigMap while the Pods are running."
```

**Review Checklist for LLM-Generated ConfigMaps:**
- [ ] Are ALL values in `data:` strings (quoted if they look like numbers or booleans, e.g., `"1024"`, `"true"`)?
- [ ] Does it store NO passwords, API keys, or tokens in a ConfigMap? (Those belong in a **Secret**!)
- [ ] Do ConfigMap names and key names referenced in the Pod spec match the ConfigMap definition **exactly**?
- [ ] Are volume mounts set to `readOnly: true` when the app only reads configuration?
- [ ] Does the total ConfigMap size stay well under the **1 MiB** etcd object limit?

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and understand injection modes and update semantics.
- [ ] Review Mermaid diagrams in `diagrams/configmap-injection.md`.
- [ ] Execute all 7 experiments in `labs/lab-09-configmaps.md`.
- [ ] Verify outputs against `expected-outputs/configmap-outputs.md`.
- [ ] Complete `labs/lab-09-comparison.md`.
- [ ] Advance to **Module 10: Secrets**!

