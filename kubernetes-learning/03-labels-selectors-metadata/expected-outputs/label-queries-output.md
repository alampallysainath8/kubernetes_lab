# Expected Outputs: Label Queries and Operations

Verified outputs from running the experiments in `lab-03-labels-selectors.md`.

---

## Experiment 1: `kubectl get pods --show-labels`

```text
NAME                 READY   STATUS    RESTARTS   AGE   LABELS
pod-annotated        1/1     Running   0          45s   app=reporting-service,tier=batch
pod-backend-prod     1/1     Running   0          50s   app.kubernetes.io/name=shop-backend,app.kubernetes.io/part-of=ecommerce-platform,environment=production,tier=backend,version=v1.2.0
pod-db-prod          1/1     Running   0          48s   app.kubernetes.io/name=shop-database,app.kubernetes.io/part-of=ecommerce-platform,environment=production,tier=database,version=v1.0.0
pod-frontend-dev     1/1     Running   0          47s   app.kubernetes.io/name=shop-frontend,app.kubernetes.io/part-of=ecommerce-platform,environment=development,tier=frontend,version=v1.3.0-alpha
pod-frontend-prod    1/1     Running   0          52s   app.kubernetes.io/name=shop-frontend,app.kubernetes.io/part-of=ecommerce-platform,environment=production,tier=frontend,version=v1.2.0
```

---

## Experiment 2: Equality Filtering

### Command: `kubectl get pods -l tier=frontend`
```text
NAME                READY   STATUS    RESTARTS   AGE
pod-frontend-dev    1/1     Running   0          2m10s
pod-frontend-prod   1/1     Running   0          2m15s
```

### Command: `kubectl get pods -l tier=frontend,environment=production`
```text
NAME                READY   STATUS    RESTARTS   AGE
pod-frontend-prod   1/1     Running   0          2m45s
```

---

## Experiment 3: Set-Based Filtering

### Command: `kubectl get pods -l 'tier in (backend, database)'`
```text
NAME               READY   STATUS    RESTARTS   AGE
pod-backend-prod   1/1     Running   0          3m12s
pod-db-prod        1/1     Running   0          3m10s
```

### Command: `kubectl get pods -l '!app.kubernetes.io/part-of'`
```text
NAME            READY   STATUS    RESTARTS   AGE
pod-annotated   1/1     Running   0          3m45s
```

---

## Experiment 4: Imperative Label Modification

### Command: `kubectl label pod pod-frontend-prod team=checkout`
```text
pod/pod-frontend-prod labeled
```

### Command: `kubectl get pod pod-frontend-prod -L team`
```text
NAME                READY   STATUS    RESTARTS   AGE    TEAM
pod-frontend-prod   1/1     Running   0          4m20s  checkout
```

### Command: `kubectl label pod pod-frontend-prod team-`
```text
pod/pod-frontend-prod unlabeled
```

---

## Experiment 6: Rejection of Invalid Labels

### Command: `kubectl apply -f yaml/pod-invalid-labels.yaml`
```text
The Pod "pod-invalid-labels" is invalid: 
* metadata.labels: Invalid value: "invalid@key": name part must consist of alphanumeric characters, '-', '_' or '.', and must start and end with an alphanumeric character
* metadata.labels: Invalid value: "this-is-an-extremely-long-label-value-that-exceeds-the-maximum-allowed-length-of-sixty-three-characters": must be no more than 63 characters
* metadata.labels: Invalid value: "-production": a valid label must start and end with an alphanumeric character
```

