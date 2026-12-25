# Lab 05: Managing Kubernetes Deployments

In this lab, you will deploy and manage Deployments, trace the three-tier hierarchy (Deployment → ReplicaSet → Pod), scale workloads, inspect revision history, and compare strategies.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Namespace clean (`kubectl get pods,rs,deploy`)
- Working directory:
  ```powershell
  cd 05-deployments
  ```

---

## 🧪 Experiment 1: Deploy a Basic Deployment

### Step 1: Apply the basic manifest
```powershell
kubectl apply -f yaml/deployment-basic.yaml
```

### Step 2: Verify the deployment
```powershell
kubectl get deployments
# Shorthand:
kubectl get deploy
```
Look at the output columns:
```text
NAME               READY   UP-TO-DATE   AVAILABLE   AGE
deployment-basic   1/1     1            1           20s
```
- `READY`: Ratio of ready replicas to desired replicas (1/1).
- `UP-TO-DATE`: Replicas that have been updated to achieve desired template state.
- `AVAILABLE`: Replicas ready to serve traffic for more than minReadySeconds.

---

## 🧪 Experiment 2: Inspecting the 3-Tier Hierarchy

### Step 1: Apply the 3-replica production deployment
```powershell
kubectl apply -f yaml/deployment-3-replicas.yaml
```

### Step 2: Inspect the created ReplicaSet
```powershell
kubectl get rs -l app.kubernetes.io/name=shop-frontend
```
Notice the ReplicaSet name has a hash appended: `deployment-production-67d7554b5b`.

### Step 3: Inspect the Pods created by that ReplicaSet
```powershell
kubectl get pods -l app.kubernetes.io/name=shop-frontend --show-labels
```
Notice that every Pod has the label `pod-template-hash=67d7554b5b` injected automatically!

### Step 4: Verify the ownership chain
```powershell
$POD = (kubectl get pods -l app.kubernetes.io/name=shop-frontend -o jsonpath='{.items[0].metadata.name}')
# Pod's owner is the ReplicaSet:
kubectl get pod $POD -o jsonpath='{.metadata.ownerReferences[0].kind}: {.metadata.ownerReferences[0].name}'

# ReplicaSet's owner is the Deployment:
$RS = (kubectl get rs -l app.kubernetes.io/name=shop-frontend -o jsonpath='{.items[0].metadata.name}')
kubectl get rs $RS -o jsonpath='{.metadata.ownerReferences[0].kind}: {.metadata.ownerReferences[0].name}'
```
You have just verified programmatically:
**Deployment `deployment-production` owns ReplicaSet `$RS`, which owns Pod `$POD`!**

---

## 🧪 Experiment 3: Declarative vs Imperative Scaling

### Step 1: Scale imperatively to 5 replicas
```powershell
kubectl scale deployment deployment-production --replicas=5
kubectl rollout status deployment deployment-production
```
Verify 5 Pods are running:
```powershell
kubectl get pods -l app.kubernetes.io/name=shop-frontend
```

### Step 2: Scale declaratively back to 3 replicas
Re-apply the manifest:
```powershell
kubectl apply -f yaml/deployment-3-replicas.yaml
```
Verify the scale-down:
```powershell
kubectl get deploy deployment-production
```
Notice how `kubectl apply` reconciles the replica count back to the declared state of 3.

---

## 🧪 Experiment 4: Inspect Rollout History and Revisions

Kubernetes tracks deployment revisions automatically.

### Step 1: View current history
```powershell
kubectl rollout history deployment deployment-production
```
*Output: Shows Revision 1.*

### Step 2: Inspect details of a specific revision
```powershell
kubectl rollout history deployment deployment-production --revision=1
```
Notice it shows the full pod template blueprint for that specific revision.

---

## 🧪 Experiment 5: The Recreate Deployment Strategy

### Step 1: Apply the Recreate deployment
```powershell
kubectl apply -f yaml/deployment-recreate.yaml
```
Wait until ready:
```powershell
kubectl rollout status deployment deployment-recreate
```

### Step 2: Trigger an update by changing the container image
```powershell
kubectl set image deployment/deployment-recreate worker=nginx:1.26
```

### Step 3: Observe the update behavior
Run this command immediately:
```powershell
kubectl get pods -l app=singleton-processor -w
```
**Observation:**
With `Recreate`, Kubernetes **terminates all old pods first (0/2 available)** before starting any new pods!
Notice the brief period of total unavailability. This is why `Recreate` should only be used when running dual versions simultaneously causes data corruption.

---

## 🧪 Experiment 6: Rejection of Invalid Selectors

Try applying the broken manifest:
```powershell
kubectl apply -f yaml/deployment-invalid-selector.yaml
```

### Observe the error output:
```text
The Deployment "deployment-broken-selector" is invalid: 
spec.template.metadata.labels: Invalid value: map[string]string{"app":"user-dashboard", "tier":"frontend"}: 
`selector` does not match template `labels`
```

---

## 🧹 Cleanup
```powershell
kubectl delete -f yaml/deployment-basic.yaml
kubectl delete -f yaml/deployment-3-replicas.yaml
kubectl delete -f yaml/deployment-recreate.yaml
```
Verify namespace is clean:
```powershell
kubectl get deploy,rs,pods
```

