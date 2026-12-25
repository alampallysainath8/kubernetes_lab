# Lab 04: Managing ReplicaSets and Self-Healing Workloads

In this lab, you will deploy a ReplicaSet, observe the Kubernetes controller reconciliation loop in action, test self-healing by killing Pods, scale the workload, test set-based selectors, and examine Pod adoption.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Default namespace clean (`kubectl get pods`)
- Working directory:
  ```powershell
  cd 04-replicasets
  ```

---

## 🧪 Experiment 1: Deploy a Basic 3-Replica ReplicaSet

### Step 1: Apply the ReplicaSet manifest
```powershell
kubectl apply -f yaml/rs-basic-3-replicas.yaml
```

### Step 2: Inspect the ReplicaSet status
```powershell
kubectl get replicasets
# Shorthand alias:
kubectl get rs
```

### Step 3: Observe the output columns
```text
NAME       DESIRED   CURRENT   READY   AGE
rs-basic   3         3         3       15s
```
- `DESIRED`: The target configured in `spec.replicas`.
- `CURRENT`: How many matching Pods currently exist in the cluster.
- `READY`: How many matching Pods are currently passing readiness checks and serving traffic.

### Step 4: List the Pods created by the ReplicaSet
```powershell
kubectl get pods --show-labels
```
Notice the Pod names follow the format: `<replicaset-name>-<random-hash>` (e.g. `rs-basic-4x9qk`).

### Step 5: Inspect `ownerReferences` on one of the Pods
Extract the Pod name:
```powershell
$POD_NAME = (kubectl get pods -l app=demo-app -o jsonpath='{.items[0].metadata.name}')
kubectl get pod $POD_NAME -o yaml | Select-String -Pattern "ownerReferences" -Context 0,6
```
Notice that `kind: ReplicaSet` and `name: rs-basic` are recorded. The Pod belongs to the controller!

---

## 🧪 Experiment 2: Self-Healing in Action

### Step 1: Manually delete one of the Pods
```powershell
kubectl delete pod $POD_NAME
```

### Step 2: Immediately list the Pods
```powershell
kubectl get pods
```

### Step 3: What happened?
Look at the output! The deleted Pod is gone, but a brand-new Pod with a different randomized name was spawned seconds ago (look at the `AGE` column: `3s`).
The **ReplicaSet Controller** detected that actual count dropped from 3 to 2, and immediately triggered `spec.template` to bring the count back to 3.

---

## 🧪 Experiment 3: Scaling Workloads (Imperative vs Declarative)

### Method A: Imperative Scaling
Scale the running ReplicaSet to 1 replica on the fly:
```powershell
kubectl scale rs rs-basic --replicas=1
```
Verify the scale down:
```powershell
kubectl get pods
```
Notice Kubernetes gracefully terminates 2 Pods, leaving exactly 1 running.

### Method B: Declarative Scaling (Best Practice)
Apply the declarative update manifest:
```powershell
kubectl apply -f yaml/rs-scaled-5-replicas.yaml
```
Verify the scale up:
```powershell
kubectl get rs
kubectl get pods
```
Notice `rs-basic` scaled from 1 to 5 replicas cleanly.

---

## 🧪 Experiment 4: Set-Based Selectors (`matchExpressions`)

### Step 1: Apply the manifest with set-based selector
```powershell
kubectl apply -f yaml/rs-with-matchexpressions.yaml
```

### Step 2: Verify the ReplicaSet and its Pods
```powershell
kubectl get rs rs-matchexpressions
kubectl get pods -l 'tier in (worker, processor)'
```
Notice how `matchExpressions` enables matching across multiple acceptable tiers while enforcing exclusions on environments.

---

## 🧪 Experiment 5: Pod Adoption and Quota Enforcement

What happens if a standalone Pod is created with labels that match an active ReplicaSet?

### Step 1: Check current count of `rs-basic`
Ensure `rs-basic` is running (e.g. 5 replicas):
```powershell
kubectl get rs rs-basic
```

### Step 2: Scale `rs-basic` to 2 replicas
```powershell
kubectl scale rs rs-basic --replicas=2
kubectl get pods -l app=demo-app
```
Now exactly 2 Pods exist.

### Step 3: Deploy an unowned standalone Pod with identical labels
```powershell
kubectl apply -f yaml/rs-standalone-matching-pod.yaml
```

### Step 4: Watch the reconciliation output
```powershell
kubectl get pods -l app=demo-app --show-labels
```
Look closely!
1. The moment `standalone-rogue-pod` was created, total pods matching `app=demo-app` became **3**.
2. The desired count is **2**.
3. The ReplicaSet immediately **killed** one of the Pods (either the rogue Pod or one of the existing Pods) to strictly maintain its 2-replica limit!

---

## 🧪 Experiment 6: Rejection of Selector Mismatch

Try applying the broken manifest where `spec.selector` differs from `template.metadata.labels`:
```powershell
kubectl apply -f yaml/rs-invalid-selector-mismatch.yaml
```

### Observe the error output:
```text
The ReplicaSet "rs-broken-selector" is invalid: 
spec.template.metadata.labels: Invalid value: map[string]string{"app":"user-profile", "tier":"frontend"}: 
`selector` does not match template `labels`
```

**Why this rule exists:**
If Kubernetes permitted this, the ReplicaSet would create a Pod with labels `user-profile`. When searching for its owned Pods, the ReplicaSet would look for `payment-processor`. It would never find them! It would continuously spawn infinite Pods in an uncontrollable infinite loop.

---

## 🧹 Cleanup
```powershell
kubectl delete -f yaml/rs-basic-3-replicas.yaml
kubectl delete -f yaml/rs-with-matchexpressions.yaml
kubectl delete pod standalone-rogue-pod --ignore-not-found
```
Verify namespace is clean:
```powershell
kubectl get rs
kubectl get pods
```

