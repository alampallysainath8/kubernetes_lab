# Concepts: Kubernetes Secrets & Security Fundamentals

---

## 1. Concept Introduction

### What is a Kubernetes Secret?
In simple terms, a **Secret** is Kubernetes' dedicated object for storing sensitive values—passwords, OAuth tokens, LLM API keys, SSH keys, and TLS certificates—separately from your application code and container images.

Technically, a `Secret` (`apiVersion: v1`) is a namespaced object that behaves similarly to a `ConfigMap`, with extra security safeguards:
1. `kube-apiserver` sends Secrets only to Nodes that actually schedule a Pod referencing that Secret.
2. When mounted as a volume, Kubelet mounts Secrets into an in-memory **`tmpfs`** filesystem (never written to the node's disk!).
3. Access can be tightly restricted using **RBAC** (`Roles`/`RoleBindings`) separately from ConfigMaps.
4. Clusters can enable **Encryption at Rest** in `etcd` specifically for `Secret` resources.

### The #1 Myth: "Base64 Means Encrypted"
> [!CAUTION]
> **Base64 is ENCODING, NOT ENCRYPTION!** Anyone with `kubectl get secret <name> -o yaml` permission can decode any Base64 string in one second without needing a key or password.

Base64 exists in Kubernetes Secrets only to allow arbitrary binary data (like TLS certificates or keyfiles) to be safely represented inside JSON/YAML text.

---

## 2. Common Secret Types

| Type | Purpose | Expected Keys (Convention) |
|---|---|---|
| **`Opaque`** (default) | Arbitrary user-defined key-value pairs (API keys, DB passwords) | Any key names |
| **`kubernetes.io/tls`** | TLS certificate + private key for Ingress HTTPS | `tls.crt`, `tls.key` |
| **`kubernetes.io/dockerconfigjson`** | Credentials for pulling images from private registries | `.dockerconfigjson` |
| **`kubernetes.io/service-account-token`** | Legacy auto-generated token for a ServiceAccount | `token`, `ca.crt` |

---

## 3. `data` vs `stringData` in Secret YAML

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: llm-api-secret
type: Opaque
data:
  # Must be valid Base64-encoded strings:
  # "mock-gemini-key" -> bW9jay1nZW1pbmkta2V5
  GEMINI_API_KEY: bW9jay1nZW1pbmkta2V5
stringData:
  # Write-only convenience field: Kubernetes accepts plain text
  # and automatically Base64-encodes it into `data:` in etcd.
  DB_PASSWORD: "demo-only-password"
```

- When you run `kubectl get secret llm-api-secret -o yaml` afterward, Kubernetes displays **only `data:`** (everything converted to Base64)—`stringData` is never returned!
- **Pitfall:** If you accidentally put plain text inside `data:` instead of `stringData:`, `kubectl apply` rejects it with `illegal base64 data`.

---

## 4. Environment Variables vs Mounted Secret Files

1. **Env vars (`secretKeyRef` / `envFrom`)**:
   - Convenient for 12-Factor apps (like FastAPI reading `os.getenv("GEMINI_API_KEY")`).
   - **Risk:** Env vars can leak in crash dumps, debug endpoints, or `kubectl describe` / child process inheritance. Also do NOT auto-update when the Secret changes.
2. **Volume mount (`volumes[].secret`)**:
   - Stored in `tmpfs` (RAM), never on disk.
   - Supports **live updates** (unless using `subPath`).
   - Supports strict Linux file permissions via `defaultMode: 0400` (owner read-only).

---

## 5. Production Best Practices

1. **Never commit real Secrets to Git** — use `.gitignore`, sealed-secrets, or external secret stores (AWS Secrets Manager, GCP Secret Manager, Azure Key Vault, HashiCorp Vault) with External Secrets Operator.
2. **Enable Encryption at Rest** for `etcd` on managed/self-hosted clusters.
3. **Apply Least-Privilege RBAC** — most developers/CI jobs should NOT have `get secrets` permission in `prod`.
4. **Rotate Credentials Regularly** and trigger `kubectl rollout restart deployment <name>` if injected as env vars.
5. **Respect the 1 MiB Size Limit** per Secret.

