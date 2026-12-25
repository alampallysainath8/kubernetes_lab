# Lab 11: Ingress & NGINX Ingress Controller

In this lab, you will enable the Minikube NGINX Ingress addon, deploy two internal `ClusterIP` apps, configure path-based and host-based routing, test them from Windows PowerShell using `minikube tunnel`, and diagnose a `503` broken backend.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Working directory:
  ```powershell
  cd 11-ingress
  ```

---

## 🧪 Experiment 1: Enable NGINX Ingress Controller

```powershell
minikube addons enable ingress
kubectl get pods -n ingress-nginx
```
Wait until `ingress-nginx-controller-...` shows **`1/1 Running`**.

---

## 🧪 Experiment 2: Deploy Two `ClusterIP` Backend Apps

```powershell
kubectl apply -f yaml/demo-apps.yaml
kubectl get deploy,svc,pods -l 'app in (app-v1,app-v2)'
```
Notice neither Service is `NodePort` or `LoadBalancer`—both are internal `ClusterIP`.

---

## 🧪 Experiment 3: Path-Based Routing (`/v1` and `/v2`)

### Step 1: Apply the Ingress
```powershell
kubectl apply -f yaml/ingress-path-based.yaml
kubectl get ingress
kubectl describe ingress ingress-path-based
```

### Step 2: Open `minikube tunnel` in a separate PowerShell window
```powershell
minikube tunnel
```
*(Leave it open while testing—it binds `127.0.0.1:80` on Windows).*

### Step 3: Test both paths from your main PowerShell window
```powershell
(Invoke-WebRequest -Uri http://127.0.0.1/v1 -UseBasicParsing).Content
(Invoke-WebRequest -Uri http://127.0.0.1/v2 -UseBasicParsing).Content
```
**What to observe:**
- `/v1` returns `Response from APP-V1`
- `/v2` returns `Response from APP-V2`

---

## 🧪 Experiment 4: Host-Based Routing (`v1.local.test` & `v2.local.test`)

### Step 1: Remove path-based Ingress and apply host-based Ingress
```powershell
kubectl delete -f yaml/ingress-path-based.yaml
kubectl apply -f yaml/ingress-host-based.yaml
```

### Step 2: Test with HTTP `Host` header (no Windows `hosts` file edit required!)
```powershell
curl.exe -H "Host: v1.local.test" http://127.0.0.1/
curl.exe -H "Host: v2.local.test" http://127.0.0.1/
```
*(We use `curl.exe` explicitly in PowerShell because `curl` is an alias for `Invoke-WebRequest`).*

---

## 🧪 Experiment 5: Diagnose Broken Backend (`503 Service Temporarily Unavailable`)

```powershell
kubectl apply -f yaml/ingress-broken-backend.yaml
curl.exe -i http://127.0.0.1/broken
kubectl describe ingress ingress-broken-backend
```
Look at the `Backends:` line in `kubectl describe`—it reports `<error: services "nonexistent-backend-svc" not found>` and returns HTTP `503`.

---

## 🧹 Cleanup
Stop `minikube tunnel` with `Ctrl+C`, then delete the lab resources:
```powershell
kubectl delete -f yaml/ingress-host-based.yaml
kubectl delete -f yaml/ingress-broken-backend.yaml
kubectl delete -f yaml/demo-apps.yaml
```

