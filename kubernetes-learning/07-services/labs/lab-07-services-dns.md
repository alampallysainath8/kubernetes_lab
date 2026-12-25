# Lab 07: Services, Load Balancing, and CoreDNS Discovery

In this lab, you will expose a multi-replica backend deployment using ClusterIP, NodePort, LoadBalancer, and Headless services, verify CoreDNS resolution from inside the cluster, and troubleshoot broken Service configurations.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Default namespace clean (`kubectl get deploy,svc,pods`)
- Working directory:
  ```powershell
  cd 07-services
  ```

---

## 🧪 Experiment 1: Deploy the Backend Workload

### Step 1: Apply the backend deployment
```powershell
kubectl apply -f yaml/backend-deployment.yaml
kubectl rollout status deployment web-backend
```

### Step 2: Inspect the assigned Pod IPs
```powershell
kubectl get pods -l app=web-backend -o wide
```
Notice each of the 3 Pods has a unique internal IP (e.g., `10.244.0.15`, `10.244.0.16`, `10.244.0.17`). Remember: if you delete a Pod, its replacement gets a brand-new IP.

---

## 🧪 Experiment 2: Create and Inspect a `ClusterIP` Service

### Step 1: Apply the ClusterIP Service
```powershell
kubectl apply -f yaml/service-clusterip.yaml
```

### Step 2: Inspect the Service and its Endpoints
```powershell
kubectl get svc web-clusterip-svc
kubectl get endpoints web-clusterip-svc
kubectl describe svc web-clusterip-svc
```
**What to observe:**
- `CLUSTER-IP`: A permanent virtual IP (e.g., `10.96.142.88`) is assigned.
- `PORT(S)`: `8080/TCP` (the Service port).
- `Endpoints`: Lists all 3 backend Pod IPs paired with port `:80` (the resolved `targetPort: http`).

### Step 3: Observe dynamic Endpoint updates (Self-healing networking)
Delete one of the backend Pods and immediately watch Endpoints:
```powershell
$POD = (kubectl get pods -l app=web-backend -o jsonpath='{.items[0].metadata.name}')
kubectl delete pod $POD
kubectl get endpoints web-clusterip-svc
```
Notice the old Pod IP disappears instantly and is replaced by the newly spawned Pod's IP!

---

## 🧪 Experiment 3: Internal Service Discovery via CoreDNS

Verify that Pods inside the cluster can reach `web-clusterip-svc` using only its name!

### Step 1: Launch a temporary interactive debug Pod
```powershell
kubectl run dns-tester --image=busybox:1.36 --rm -it --restart=Never -- sh
```
*(Wait until you see the `/ #` prompt inside the container).*

### Step 2: Test DNS resolution with `nslookup`
Inside the `dns-tester` container shell, run:
```sh
nslookup web-clusterip-svc
```
**What to observe:**
CoreDNS resolves `web-clusterip-svc.default.svc.cluster.local` to the Service's ClusterIP!

### Step 3: Make HTTP requests to the Service
Inside the same shell, run:
```sh
wget -qO- http://web-clusterip-svc:8080 | head -n 5
```
Notice you called port `8080` on the Service, and `kube-proxy` seamlessly translated and forwarded it to port `80` inside one of the nginx Pods!

Exit the temporary Pod (this deletes `dns-tester` automatically):
```sh
exit
```

---

## 🧪 Experiment 4: Expose via `NodePort` (Windows & Minikube Specifics)

### Step 1: Apply the NodePort Service
```powershell
kubectl apply -f yaml/service-nodeport.yaml
kubectl get svc web-nodeport-svc
```
Look at the `PORT(S)` column: `80:30080/TCP`.
- `80` is the internal ClusterIP port.
- `30080` is the external NodePort opened on the Minikube node.

### Step 2: Access the NodePort on Windows 11 (Docker Driver Note!)
> [!NOTE]
> **Windows 11 + Docker Driver Note:** Because Minikube runs inside a Docker container on Windows, the Minikube node IP (`minikube ip`) is isolated inside Docker's Linux VM network and is NOT directly reachable from Windows PowerShell (`curl 192.168.49.2:30080` will time out!).

To expose the NodePort cleanly to Windows, run Minikube's built-in service tunnel command:
```powershell
minikube service web-nodeport-svc --url
```
Minikube creates a local loopback tunnel (e.g., `http://127.0.0.1:54321`) and prints it. Leave that terminal running or copy the printed URL into a second PowerShell window:
```powershell
Invoke-WebRequest -Uri http://127.0.0.1:<printed-port> -UseBasicParsing | Select-Object StatusCode
```
Press `Ctrl+C` in the `minikube service` terminal when finished.

---

## 🧪 Experiment 5: `LoadBalancer` Service with `minikube tunnel`

### Step 1: Apply the LoadBalancer Service
```powershell
kubectl apply -f yaml/service-loadbalancer.yaml
kubectl get svc web-lb-svc
```
Notice `EXTERNAL-IP` shows `<pending>` because Minikube has no cloud provider (AWS/GCP) by default.

### Step 2: Start `minikube tunnel` (in a separate PowerShell window)
Open a **new PowerShell window** (may prompt for Windows UAC elevation to bind port 80) and run:
```powershell
minikube tunnel
```

### Step 3: Check `EXTERNAL-IP` in your main window
```powershell
kubectl get svc web-lb-svc
```
`EXTERNAL-IP` changes from `<pending>` to `127.0.0.1`!
Test it directly in PowerShell:
```powershell
Invoke-WebRequest -Uri http://127.0.0.1:80 -UseBasicParsing | Select-Object StatusCode
```
Stop `minikube tunnel` with `Ctrl+C` when done.

---

## 🧪 Experiment 6: Headless Service (`clusterIP: None`)

### Step 1: Apply the Headless Service
```powershell
kubectl apply -f yaml/service-headless.yaml
kubectl get svc web-headless-svc
```
Notice `CLUSTER-IP` is literally **`None`**.

### Step 2: Query CoreDNS for the Headless Service
Run a one-shot DNS lookup:
```powershell
kubectl run dns-check --image=busybox:1.36 --rm -it --restart=Never -- nslookup web-headless-svc
```
**What to observe:**
Instead of returning 1 Virtual IP, CoreDNS returns **all 3 individual Pod IPs** directly!

---

## 🧪 Experiment 7: Troubleshooting Broken Services

### Scenario A: Selector Typo (Zero Endpoints)
```powershell
kubectl apply -f yaml/service-broken-selector.yaml
kubectl get endpoints web-broken-selector-svc
```
**Observation:** `ENDPOINTS` shows **`<none>`**!
When you check `kubectl describe svc web-broken-selector-svc`, verify `Selector: app=web-backnd,tier=api` and compare it to `kubectl get pods --show-labels`.

### Scenario B: Wrong `targetPort` (Connection Refused)
```powershell
kubectl apply -f yaml/service-broken-targetport.yaml
kubectl get endpoints web-broken-port-svc
```
**Observation:** `ENDPOINTS` shows `10.244.0.15:9999,...`!
Now test connecting to it from a temporary Pod:
```powershell
kubectl run test-port --image=busybox:1.36 --rm -it --restart=Never -- wget -T 3 -qO- http://web-broken-port-svc
```
*Output:* `wget: can't connect to remote host: Connection refused`.
**Why:** The selector matched the Pods, so Endpoints exist, **but** nginx listens on port `80`, not `9999`!

---

## 🧹 Cleanup
```powershell
kubectl delete -f yaml/backend-deployment.yaml
kubectl delete -f yaml/service-clusterip.yaml
kubectl delete -f yaml/service-nodeport.yaml
kubectl delete -f yaml/service-loadbalancer.yaml
kubectl delete -f yaml/service-headless.yaml
kubectl delete -f yaml/service-broken-selector.yaml
kubectl delete -f yaml/service-broken-targetport.yaml
```
Verify namespace is clean:
```powershell
kubectl get deploy,svc,endpoints,pods
```
*(Only the built-in `kubernetes` ClusterIP Service should remain).*
