# Lab 08: Working with Namespaces & Cross-Namespace DNS

In this lab, you will inspect built-in namespaces, create `dev` and `prod` namespaces, deploy identical Service names simultaneously, verify cross-namespace DNS queries, switch your active `kubectl` context namespace, and enforce a `ResourceQuota`.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Working directory:
  ```powershell
  cd 08-namespaces
  ```

---

## 🧪 Experiment 1: Explore Built-In Namespaces & Resource Scoping

### Step 1: List all namespaces
```powershell
kubectl get namespaces
# Shorthand:
kubectl get ns
```

### Step 2: Inspect system Pods in `kube-system`
Notice `kubectl get pods` only shows `default` namespace Pods. Pass `-n kube-system` or `-A` (`--all-namespaces`):
```powershell
kubectl get pods -n kube-system
kubectl get pods -A
```

### Step 3: Check Namespaced vs Cluster-Scoped resources
```powershell
kubectl api-resources --namespaced=true | Select-Object -First 15
kubectl api-resources --namespaced=false | Select-Object -First 15
```
Notice `pods`, `deployments`, `services` are namespaced, whereas `nodes`, `namespaces`, `persistentvolumes` are cluster-wide.

---

## 🧪 Experiment 2: Create `dev` and `prod` Namespaces

### Step 1: Apply the namespace manifest
```powershell
kubectl apply -f yaml/namespace-dev-prod.yaml
kubectl get ns --show-labels
```

---

## 🧪 Experiment 3: Deploy Identical Resource Names Across Namespaces

### Step 1: Deploy into `dev` and `prod`
```powershell
kubectl apply -f yaml/app-in-dev.yaml
kubectl apply -f yaml/app-in-prod.yaml
```

### Step 2: Inspect both namespaces
```powershell
kubectl get deploy,svc,pods -n dev
kubectl get deploy,svc,pods -n prod
```
**What to observe:**
Both `dev` and `prod` contain a Deployment named `api-deploy` and a Service named `api-svc`—with zero naming conflict and distinct ClusterIPs!

---

## 🧪 Experiment 4: Same-Namespace vs Cross-Namespace DNS

Let's launch a temporary client Pod inside **`dev`** and test calling both `api-svc` (dev) and `api-svc.prod` (prod)!

### Step 1: Launch an interactive busybox Pod inside `dev`
```powershell
kubectl run ns-client -n dev --image=busybox:1.36 --rm -it --restart=Never -- sh
```

### Step 2: Call the short Service name (same namespace)
Inside the Pod shell:
```sh
wget -qO- http://api-svc
```
*Output:* `Hello from DEV namespace`!
Because the Pod runs inside `dev`, short DNS `api-svc` automatically routes to `dev`.

### Step 3: Call `prod`'s Service across the namespace boundary
Inside the Pod shell:
```sh
wget -qO- http://api-svc.prod
wget -qO- http://api-svc.prod.svc.cluster.local
```
*Output:* `Hello from PROD namespace`!
**Takeaway:** Namespaces do NOT block network traffic by default—they only scope DNS and names.

Exit the Pod:
```sh
exit
```

---

## 🧪 Experiment 5: Switching Your Active `kubectl` Context Namespace

Typing `-n dev` repeatedly gets tedious. You can change your active default namespace for the current context:

### Step 1: Switch active namespace to `dev`
```powershell
kubectl config set-context --current --namespace=dev
```

### Step 2: Run commands without `-n`
```powershell
kubectl get pods
kubectl get svc
```
Notice it automatically displays resources inside `dev`!

### Step 3: Switch back to `default` (Important!)
```powershell
kubectl config set-context --current --namespace=default
kubectl config view --minify | Select-String "namespace:"
```

---

## 🧪 Experiment 6: Enforce a `ResourceQuota` in `dev`

### Step 1: Apply the quota to `dev`
```powershell
kubectl apply -f yaml/namespace-quota-example.yaml
kubectl describe resourcequota dev-quota -n dev
```
Notice `pods: 1 / 3` (1 used out of max 3 allowed).

### Step 2: Try scaling `api-deploy` in `dev` to 5 replicas (exceeding quota of 3)
```powershell
kubectl scale deployment api-deploy -n dev --replicas=5
kubectl get deploy api-deploy -n dev
```
Notice `READY` stays `3/5`! Check why by inspecting the ReplicaSet events:
```powershell
kubectl describe rs -n dev
```
You will see: `Error creating: pods "api-deploy-..." is forbidden: exceeded quota: dev-quota, requested: pods=1, used: pods=3, limited: pods=3`.

---

## 🧹 Cleanup
> [!WARNING]
> Deleting a Namespace automatically deletes ALL resources inside it!

```powershell
kubectl delete -f yaml/namespace-dev-prod.yaml
```
Verify namespaces are terminating/gone:
```powershell
kubectl get ns
```

