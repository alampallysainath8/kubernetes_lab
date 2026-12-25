# Lab 10: Kubernetes Secrets & PowerShell Base64

In this lab, you will create Secrets using `data:` and `stringData:`, encode/decode Base64 in Windows PowerShell, inject Secrets via environment variables and `tmpfs` volumes, and troubleshoot `CreateContainerConfigError`.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Working directory:
  ```powershell
  cd 10-secrets
  ```

---

## 🧪 Experiment 1: Create Opaque Secrets (`data` & `stringData`)

```powershell
kubectl apply -f yaml/secret-opaque-base64.yaml
kubectl apply -f yaml/secret-stringdata.yaml
kubectl get secrets
kubectl describe secret app-secret-base64
```
Notice `kubectl describe` hides the actual values and only displays byte lengths (`GEMINI_API_KEY: 21 bytes`)!
Now inspect `app-secret-stringdata` as YAML:
```powershell
kubectl get secret app-secret-stringdata -o yaml
```
Notice Kubernetes converted `stringData` into Base64-encoded `data:` automatically.

---

## 🧪 Experiment 2: Base64 Encode & Decode in Windows PowerShell

Linux tutorials use `echo -n "val" | base64`, which doesn't exist natively in Windows PowerShell. Use `.NET` instead:

```powershell
# Encode a string to Base64:
[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("demo-gemini-key-12345"))

# Decode Base64 back to plain text:
[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("ZGVtby1nZW1pbmkta2V5LTEyMzQ1"))
```
*(Bonus: prove anyone can decode a Secret straight from `kubectl`:)*
```powershell
$B64 = kubectl get secret app-secret-base64 -o jsonpath='{.data.GEMINI_API_KEY}'
[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($B64))
```
**Key takeaway:** Base64 is **encoding**, NOT encryption!

---

## 🧪 Experiment 3: Inject a Secret Key as an Environment Variable

```powershell
kubectl apply -f yaml/pod-secret-env.yaml
kubectl wait --for=condition=Ready pod/pod-secret-env --timeout=60s
kubectl logs pod-secret-env
```
Output confirms the container received the **decoded** plain-text value (length `21`), not the Base64 string.

---

## 🧪 Experiment 4: Mount a Secret as Read-Only `tmpfs` Files

```powershell
kubectl apply -f yaml/pod-secret-volume.yaml
kubectl wait --for=condition=Ready pod/pod-secret-volume --timeout=60s
kubectl logs pod-secret-volume
```
Look at the `df -h /etc/secrets` line: the filesystem is **`tmpfs`** (stored in RAM, never on disk!), and permissions are `0400` (`-r--------`).

---

## 🧪 Experiment 5: Bulk-Inject Secret Keys via `envFrom`

```powershell
kubectl apply -f yaml/pod-secret-envfrom.yaml
kubectl wait --for=condition=Ready pod/pod-secret-envfrom --timeout=60s
kubectl logs pod-secret-envfrom
```

---

## 🧪 Experiment 6: Missing Secret (`CreateContainerConfigError`)

```powershell
kubectl apply -f yaml/pod-broken-missing-secret.yaml
kubectl get pod pod-broken-missing-secret
kubectl describe pod pod-broken-missing-secret
```
Look at `STATUS` (`CreateContainerConfigError`) and `Events` (`secret "nonexistent-secret" not found`).

---

## 🧹 Cleanup
```powershell
kubectl delete -f yaml/pod-secret-env.yaml
kubectl delete -f yaml/pod-secret-envfrom.yaml
kubectl delete -f yaml/pod-secret-volume.yaml
kubectl delete -f yaml/pod-broken-missing-secret.yaml
kubectl delete -f yaml/secret-opaque-base64.yaml
kubectl delete -f yaml/secret-stringdata.yaml
```

