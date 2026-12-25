# Comparison Lab: Secrets, Encoding, and Injection Patterns

---

## 1. Secret `data` vs `stringData`

| Field | Format Expected in YAML | Returned by `kubectl get -o yaml`? | Use Case |
|---|---|---|---|
| **`data`** | Valid Base64 strings | ✅ Yes (as Base64) | Machine-generated manifests, binary files (TLS certs) |
| **`stringData`** | Plain UTF-8 strings | ❌ No (converted to `data` on save) | Quick local testing or templating before sealing |

## 2. Secret Injection: Env Vars vs Volume Mount (`tmpfs`)

| Criterion | Env Vars (`secretKeyRef` / `envFrom`) | Volume Mount (`volumes[].secret`) |
|---|---|---|
| **Disk Exposure** | Never on disk | `tmpfs` (RAM only, never on node disk) |
| **File Permissions Control** | N/A | ✅ `defaultMode: 0400` + `readOnly: true` |
| **Live Updates on Rotation** | ❌ No (requires rollout restart) | ✅ Yes (unless `subPath` is used) |
| **Accidental Leak Risk** | Higher (logs/dumps/child processes) | Lower (only readable by processes opening the file) |

