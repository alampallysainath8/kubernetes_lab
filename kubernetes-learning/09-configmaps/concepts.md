# Concepts: ConfigMaps & Externalized Configuration

---

## 1. Concept Introduction

### What is a ConfigMap?
In simple terms, a **ConfigMap** is a Kubernetes dictionary (key-value store) for **non-confidential configuration data** such as feature flags, model names, log levels, API URLs, or entire configuration files (`nginx.conf`, `app.ini`, `settings.json`).

Technically, a `ConfigMap` (`apiVersion: v1`) is a **namespaced** API object stored in `etcd` that decouples configuration artifacts from container images.

### Why Was It Introduced? What Problem Does It Solve?
If you bake `MODEL_NAME=gemini-2.5-flash` or `LOG_LEVEL=debug` directly into your Docker image:
1. Moving from `dev` to `prod` requires building separate images for each environment.
2. Changing a single log level or timeout forces a full rebuild, push, and re-pull.
3. Configuration drift becomes invisible and hard to audit.

With a **ConfigMap**, you build **one immutable Docker image** and supply different ConfigMaps in `dev`, `staging`, and `prod` namespaces.

### When Should We Use It / Avoid It?
- **Use ConfigMaps** for non-sensitive settings (environment names, URLs, timeouts, log levels, feature flags, config files).
- **NEVER use ConfigMaps for secrets** (API keys, database passwords, TLS private keys, tokens). ConfigMaps are stored and readable as plain text—use **Secrets** (Module 10) or external secret managers instead.
- **Avoid storing large files (> 1 MiB)** in a ConfigMap. ConfigMaps are capped at **1 MiB** in `etcd`. Store large model weights or datasets in object storage or PersistentVolumes.

### What Happens When It Fails?
- If a Pod references a ConfigMap (or key) that does not exist (and `optional: true` is not set), the container will NOT start and remains stuck in **`CreateContainerConfigError`** (for env vars) or **`ContainerCreating`** with `FailedMount` events (for volume mounts).

---

## 2. Three Ways to Consume a ConfigMap

1. **Single Environment Variable (`valueFrom.configMapKeyRef`)**: Inject one specific key under a custom env var name (e.g., map key `log_level` → env var `APP_LOG_LEVEL`).
2. **All Keys as Environment Variables (`envFrom.configMapRef`)**: Bulk-load every key in the ConfigMap as an env var inside the container.
3. **Mounted Volume (`volumes[].configMap` + `volumeMounts`)**: Expose every key as a **file** inside a directory in the container (filename = key, file content = value). You can also mount a single key as a single file using **`subPath`**.

---

## 3. Component-by-Component YAML Explanation

```yaml
apiVersion: v1                  # 1. Core API group
kind: ConfigMap                 # 2. Resource kind
metadata:
  name: app-config              # 3. Referenced by Pods in the same namespace
  namespace: default            # 4. Must match the consuming Pod's namespace
data:                           # 5. UTF-8 string key-value pairs
  APP_ENV: "development"        # 6. Always quote values that could parse as bool/int
  LOG_LEVEL: "debug"
  MAX_RETRIES: "3"              # 7. Unquoted 3 fails API validation! Must be string
  app.properties: |             # 8. Multi-line file content using YAML block scalar '|'
    server.port=8080
    feature.streaming=true
binaryData:                     # 9. Optional base64-encoded binary data (rare)
  # icon.png: iVBORw0KGgo...
immutable: false                # 10. Optional: locks data to prevent accidental edits
```

### Field-by-Field Deep Dive

| Field | Mandatory? | Notes & Common Pitfalls |
|---|---|---|
| `apiVersion: v1` | **Yes** | Core API group. |
| `kind: ConfigMap` | **Yes** | Case-sensitive (`ConfigMap`, not `Configmap`). |
| `metadata.name` | **Yes** | Valid DNS subdomain name. |
| `data` | Optional* | Every value **must be a string**. `MAX_RETRIES: 3` or `DEBUG: true` fails validation—always quote as `"3"` and `"true"`. |
| `binaryData` | Optional* | Base64-encoded non-UTF-8 content. Keys in `data` and `binaryData` cannot overlap. |
| `immutable` | Optional (`false`) | When `true`, Kubernetes rejects updates to `data`/`binaryData` and reduces `kube-apiserver` watch load on large clusters. To change values, create a new ConfigMap (e.g., `app-config-v2`) and update the Deployment. |

---

## 4. Crucial Behavior: Live Updates vs Restart Required

| Injection Method | Auto-Updates When ConfigMap Changes? | Why? |
|---|---|---|
| `valueFrom.configMapKeyRef` (env var) | **No** | Environment variables are frozen when the container process starts. Requires Pod restart / rollout. |
| `envFrom.configMapRef` (env vars) | **No** | Same reason—env vars are set once at process creation. |
| Volume mount (directory) | **Yes** (eventually, ~60–120s) | Kubelet periodically syncs ConfigMap files using atomic symlink swaps. Note: your app must re-read the file! |
| Volume mount with **`subPath`** | **No** | Docker/containerd bind-mounts the single file inode directly, bypassing Kubelet's atomic symlink swap. Requires Pod restart. |

> [!TIP]
> **Production Pattern:** When updating a ConfigMap that feeds environment variables, trigger a zero-downtime restart of your Deployment with:
> ```powershell
> kubectl rollout restart deployment <deployment-name>
> ```
> Or include a hash of the ConfigMap in a Pod template annotation so `kubectl apply` triggers a rolling update automatically.

---

## 5. Real-World Production Implications

1. **Always Quote Numbers and Booleans**: In YAML, `true`, `false`, `yes`, `no`, `8080` are parsed as booleans/integers, which causes Kubernetes to reject the ConfigMap with `cannot unmarshal number into Go struct field ConfigMap.data of type string`.
2. **Use `optional: true` Carefully**: Setting `optional: true` prevents `CreateContainerConfigError` if a ConfigMap is absent, but can mask misconfiguration if your app silently falls back to wrong defaults.
3. **Namespace Scoping**: A Pod in `dev` **cannot** reference a ConfigMap in `prod`. Each namespace needs its own ConfigMap (or copy).

