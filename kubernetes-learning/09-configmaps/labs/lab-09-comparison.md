# Comparison Lab: ConfigMap Injection Methods

Choose the right ConfigMap consumption pattern for your workload.

---

## 1. Injection Strategy Matrix

| Feature | `valueFrom.configMapKeyRef` | `envFrom.configMapRef` | Volume Mount (Directory) | Volume Mount (`subPath`) |
|---|---|---|---|---|
| **Injected As** | Single env var | All keys as env vars | Files in a directory | Single file |
| **Rename Key?** | ✅ Yes | ❌ Uses key name verbatim | ❌ Filename = key (unless `items` set) | ✅ Yes (via `mountPath`) |
| **Auto-Updates Live?** | ❌ No (restart required) | ❌ No (restart required) | ✅ Yes (~60–120s symlink swap) | ❌ No (restart required) |
| **Preserves Existing Dir Files?** | N/A | N/A | ❌ Masks existing directory contents | ✅ Yes |
| **Best For** | Renaming/cherry-picking a few settings | Standard 12-Factor apps (FastAPI, Node, Go) | Config files (`nginx.conf`, `prompts.yaml`) with reload | Injecting 1 file into `/etc/` without wiping siblings |

---

## 2. ConfigMap vs Secret vs Baking into Image

| Criterion | Baked in Docker Image | `ConfigMap` | `Secret` |
|---|---|---|---|
| **Rebuild needed to change?** | ✅ Yes | ❌ No | ❌ No |
| **Safe for API keys/passwords?** | ❌ Never | ❌ No (plain text) | ✅ Better (base64 + RBAC + etcd encryption at rest) |
| **Same image across dev/staging/prod?** | ❌ No | ✅ Yes | ✅ Yes |
| **Max Size** | Image layer limit | **1 MiB** | **1 MiB** |

