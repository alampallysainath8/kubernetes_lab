# Lab 09: ConfigMaps & Externalized Configuration

In this hands-on lab, you will create ConfigMaps, inject them via `env`, `envFrom`, volume mounts, and `subPath`, observe live updates vs frozen env vars, test `immutable: true`, and diagnose `CreateContainerConfigError`.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Working directory:
  ```powershell
  cd 09-configmaps
  ```

---

## 🧪 Experiment 1: Create ConfigMaps (Declarative & Imperative)

### Step 1: Apply the YAML ConfigMaps
```powershell
kubectl apply -f yaml/configmap-basic.yaml
kubectl apply -f yaml/configmap-app-properties.yaml
```

### Step 2: Inspect them
```powershell
kubectl get configmaps
# Shorthand:
kubectl get cm
kubectl describe cm app-config-basic
kubectl describe cm app-config-files
```

### Step 3: Imperative creation bonus (from literal values)
```powershell
kubectl create cm cli-demo-cm --from-literal=API_TIMEOUT=30 --from-literal=ENV=local
kubectl get cm cli-demo-cm -o yaml
```

---

## 🧪 Experiment 2: Inject Individual Keys (`valueFrom.configMapKeyRef`)

```powershell
kubectl apply -f yaml/pod-env-single-key.yaml
kubectl wait --for=condition=Ready pod/pod-cm-single-env --timeout=60s
kubectl logs pod-cm-single-env
```
**What to observe:**
`APP_MODE=development MODEL=gemini-2.5-flash` — notice the container env var names (`APP_MODE`, `SELECTED_MODEL`) are decoupled from the ConfigMap key names (`APP_ENV`, `MODEL_NAME`).

---

## 🧪 Experiment 3: Bulk-Inject All Keys (`envFrom.configMapRef`)

```powershell
kubectl apply -f yaml/pod-env-from-all.yaml
kubectl wait --for=condition=Ready pod/pod-cm-envfrom --timeout=60s
kubectl logs pod-cm-envfrom
```
**What to observe:**
Every key from `app-config-basic` (`APP_ENV`, `ENABLE_MOCK_LLM`, `LOG_LEVEL`, `MAX_TOKENS`, `MODEL_NAME`) appears automatically as an environment variable.

---

## 🧪 Experiment 4: Mount ConfigMap as a Directory Volume

```powershell
kubectl apply -f yaml/pod-volume-mount.yaml
kubectl wait --for=condition=Ready pod/pod-cm-volume --timeout=60s
kubectl logs pod-cm-volume
```
Inspect inside the container:
```powershell
kubectl exec pod-cm-volume -- ls -la /etc/app-config
kubectl exec pod-cm-volume -- cat /etc/app-config/MODEL_NAME
```
**What to observe:**
Each key is exposed as a read-only file symlinked through `..data/`, enabling atomic live updates by Kubelet.

---

## 🧪 Experiment 5: Mount a Single File with `subPath`

```powershell
kubectl apply -f yaml/pod-volume-subpath.yaml
kubectl wait --for=condition=Ready pod/pod-cm-subpath --timeout=60s
kubectl logs pod-cm-subpath
```
Check that only `app.properties` was mounted (not `welcome.txt`):
```powershell
kubectl exec pod-cm-subpath -- ls -la /etc/app
```

---

## 🧪 Experiment 6: Live Update — Env Vars vs Volume Mount

### Step 1: Update `LOG_LEVEL` from `debug` to `info`
```powershell
kubectl patch configmap app-config-basic -p '{"data":{"LOG_LEVEL":"info"}}'
```
*(In PowerShell 5.1, escape inner quotes if needed:)*
```powershell
kubectl patch configmap app-config-basic --type merge -p '{\"data\":{\"LOG_LEVEL\":\"info\"}}'
```

### Step 2: Check the env-var Pod immediately
```powershell
kubectl exec pod-cm-envfrom -- printenv LOG_LEVEL
```
**Result:** Still prints `debug`! Env vars never auto-update.

### Step 3: Check the volume-mounted Pod (wait ~60–90 seconds)
```powershell
kubectl exec pod-cm-volume -- cat /etc/app-config/LOG_LEVEL
```
**Result:** Updates automatically to `info` without restarting the Pod!

---

## 🧪 Experiment 7: Immutable ConfigMap & `CreateContainerConfigError`

### Part A: Test `immutable: true`
```powershell
kubectl apply -f yaml/configmap-immutable.yaml
kubectl patch configmap app-config-v1-immutable --type merge -p '{\"data\":{\"REGION\":\"us-east-1\"}}'
```
**Result:** API Server rejects the change: `field is immutable when immutable field is set`.

### Part B: Reproduce `CreateContainerConfigError`
```powershell
kubectl apply -f yaml/pod-broken-missing-cm.yaml
kubectl get pod pod-broken-missing-cm
kubectl describe pod pod-broken-missing-cm
```
Look at the `STATUS` (`CreateContainerConfigError`) and `Events` (`configmap "nonexistent-configmap" not found`).

---

## 🧹 Cleanup
```powershell
kubectl delete -f yaml/pod-env-single-key.yaml
kubectl delete -f yaml/pod-env-from-all.yaml
kubectl delete -f yaml/pod-volume-mount.yaml
kubectl delete -f yaml/pod-volume-subpath.yaml
kubectl delete -f yaml/pod-broken-missing-cm.yaml
kubectl delete -f yaml/configmap-basic.yaml
kubectl delete -f yaml/configmap-app-properties.yaml
kubectl delete -f yaml/configmap-immutable.yaml
kubectl delete cm cli-demo-cm --ignore-not-found
```
Verify clean state:
```powershell
kubectl get pods,cm
```

