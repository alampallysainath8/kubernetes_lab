# Lab 03: Querying and Managing Labels and Selectors

In this hands-on lab, you will deploy a multi-tier microservices fleet and practice querying, filtering, updating, and troubleshooting labels and selectors using `kubectl`.

---

## 🛠️ Prerequisites
- Minikube running (`minikube status`)
- Current namespace clean or verified (`kubectl get pods`)
- Working directory set to module root:
  ```powershell
  cd 03-labels-selectors-metadata
  ```

---

## 🧪 Experiment 1: Deploy a Multi-Tier Labeled Pod Fleet

### Step 1: Deploy all valid pods
```powershell
kubectl apply -f yaml/pod-tier-frontend.yaml
kubectl apply -f yaml/pod-tier-backend.yaml
kubectl apply -f yaml/pod-tier-db.yaml
kubectl apply -f yaml/pod-env-dev.yaml
kubectl apply -f yaml/pod-with-annotations.yaml
```

### Step 2: List all pods with their labels printed
```powershell
kubectl get pods --show-labels
```

### Step 3: Observe the output
Notice how the `LABELS` column prints all key-value pairs assigned to each Pod.
You now have a heterogeneous fleet spanning multiple tiers (`frontend`, `backend`, `database`, `batch`) and environments (`production`, `development`).

---

## 🧪 Experiment 2: Equality-Based Filtering

Equality selectors use `=`, `==`, or `!=` via the `-l` (or `--selector`) flag.

### Task A: Find all Pods in the frontend tier
```powershell
kubectl get pods -l tier=frontend
```
*Expected: Returns `pod-frontend-prod` and `pod-frontend-dev`.*

### Task B: Find all Production Pods
```powershell
kubectl get pods -l environment=production
```
*Expected: Returns `pod-frontend-prod`, `pod-backend-prod`, and `pod-db-prod`.*

### Task C: Combine multiple conditions (Logical AND)
To match multiple equality conditions, separate them with a comma:
```powershell
kubectl get pods -l tier=frontend,environment=production
```
*Expected: Returns ONLY `pod-frontend-prod`.*

### Task D: Negative matching (`!=`)
Find all Pods that are NOT in production:
```powershell
kubectl get pods -l 'environment!=production'
```
*Expected: Returns `pod-frontend-dev` and `pod-annotated` (which lacks the environment label).*

---

## 🧪 Experiment 3: Set-Based Filtering

Set-based selectors allow matching against lists (`in`, `notin`) and key existence.

### Task A: Match across multiple acceptable values (`in`)
Find all compute or data tier pods (both `backend` and `database`):
```powershell
kubectl get pods -l 'tier in (backend, database)'
```
*Expected: Returns `pod-backend-prod` and `pod-db-prod`.*

### Task B: Exclude specific environments (`notin`)
Find all pods where environment is neither `development` nor `staging`:
```powershell
kubectl get pods -l 'environment notin (development, staging)'
```

### Task C: Filter by key existence (regardless of value)
Find all pods that have an `app.kubernetes.io/part-of` label defined:
```powershell
kubectl get pods -l 'app.kubernetes.io/part-of'
```
*Expected: Returns all 4 ecommerce pods.*

### Task D: Filter by key non-existence (`!key`)
Find all pods that DO NOT belong to the ecommerce platform:
```powershell
kubectl get pods -l '!app.kubernetes.io/part-of'
```
*Expected: Returns `pod-annotated`.*

---

## 🧪 Experiment 4: Imperative Label Management

Labels are mutable. You can add, modify, or remove labels on running resources without recreating them.

### Step 1: Add a new label to `pod-frontend-prod`
```powershell
kubectl label pod pod-frontend-prod team=checkout
```
Verify the new label:
```powershell
kubectl get pod pod-frontend-prod -L team
```
*(The `-L` flag adds a custom column to the output table displaying the value of that label!)*

### Step 2: Overwrite an existing label value
If you try to change an existing label without `--overwrite`, Kubernetes rejects it for safety:
```powershell
kubectl label pod pod-frontend-prod team=payments
```
*Output: `error: 'team' already has a value (checkout), and --overwrite is false`*

Now supply the `--overwrite` flag:
```powershell
kubectl label pod pod-frontend-prod team=payments --overwrite
```

### Step 3: Delete a label
To delete a label, append a minus sign (`-`) to the label key:
```powershell
kubectl label pod pod-frontend-prod team-
```
Verify the label is gone:
```powershell
kubectl get pod pod-frontend-prod -L team
```

---

## 🧪 Experiment 5: Annotations vs Labels

### Step 1: Query by annotation (Observe failure)
Attempt to filter pods using an annotation:
```powershell
kubectl get pods -l 'contact/oncall'
```
*Output: `No resources found in default namespace.`*
**Takeaway:** Kubernetes selectors cannot query annotations.

### Step 2: View annotations with `kubectl describe` or jsonpath
```powershell
kubectl describe pod pod-annotated
```
Look under the `Annotations:` header to inspect the build commit, branch, and configuration description.

Or extract a specific annotation using jsonpath:
```powershell
kubectl get pod pod-annotated -o jsonpath='{.metadata.annotations.contact/oncall}'
```

---

## 🧪 Experiment 6: API Rejection of Invalid Labels

Try applying the invalid label manifest:
```powershell
kubectl apply -f yaml/pod-invalid-labels.yaml
```

### Observe the error output:
```text
The Pod "pod-invalid-labels" is invalid: 
* metadata.labels: Invalid value: "invalid@key": name part must consist of alphanumeric characters, '-', '_' or '.', and must start and end with an alphanumeric character
* metadata.labels: Invalid value: "this-is-an-extremely-long-label-value-that-exceeds-the-maximum-allowed-length-of-sixty-three-characters": must be no more than 63 characters
* metadata.labels: Invalid value: "-production": a valid label must start and end with an alphanumeric character
```

**Takeaway:** The Kubernetes API Server validates RFC 1123 label formats during admission before persisting anything to `etcd`.

---

## 🧹 Cleanup
```powershell
kubectl delete -f yaml/pod-tier-frontend.yaml
kubectl delete -f yaml/pod-tier-backend.yaml
kubectl delete -f yaml/pod-tier-db.yaml
kubectl delete -f yaml/pod-env-dev.yaml
kubectl delete -f yaml/pod-with-annotations.yaml
```
Verify namespace is clean:
```powershell
kubectl get pods
```

