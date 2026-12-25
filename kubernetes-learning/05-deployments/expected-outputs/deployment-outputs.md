# Expected Outputs: Deployment Operations

Verified terminal outputs from running experiments in `lab-05-deployments.md`.

---

## Experiment 1: Basic Deployment

### Command: `kubectl get deploy deployment-basic`
```text
NAME               READY   UP-TO-DATE   AVAILABLE   AGE
deployment-basic   1/1     1            1           25s
```

### Command: `kubectl rollout status deployment deployment-basic`
```text
deployment "deployment-basic" successfully rolled out
```

---

## Experiment 2: Inspecting Hierarchy and Ownership

### Command: `kubectl get rs -l app.kubernetes.io/name=shop-frontend`
```text
NAME                             DESIRED   CURRENT   READY   AGE
deployment-production-67d7554b5b 3         3         3       32s
```

### Command: `kubectl get pods -l app.kubernetes.io/name=shop-frontend --show-labels`
```text
NAME                                           READY   STATUS    RESTARTS   AGE   LABELS
deployment-production-67d7554b5b-4q9zm        1/1     Running   0          38s   app.kubernetes.io/name=shop-frontend,environment=production,pod-template-hash=67d7554b5b
deployment-production-67d7554b5b-8pl2v        1/1     Running   0          38s   app.kubernetes.io/name=shop-frontend,environment=production,pod-template-hash=67d7554b5b
deployment-production-67d7554b5b-x71kf        1/1     Running   0          38s   app.kubernetes.io/name=shop-frontend,environment=production,pod-template-hash=67d7554b5b
```

---

## Experiment 3: Scaling

### Command: `kubectl scale deployment deployment-production --replicas=5`
```text
deployment.apps/deployment-production scaled
```

### Command: `kubectl get deploy deployment-production`
```text
NAME                    READY   UP-TO-DATE   AVAILABLE   AGE
deployment-production   5/5     5            5           1m45s
```

---

## Experiment 4: Rollout History

### Command: `kubectl rollout history deployment deployment-production`
```text
deployment.apps/deployment-production 
REVISION  CHANGE-CAUSE
1         <none>
```

---

## Experiment 6: Selector Mismatch Error

### Command: `kubectl apply -f yaml/deployment-invalid-selector.yaml`
```text
The Deployment "deployment-broken-selector" is invalid: spec.template.metadata.labels: Invalid value: map[string]string{"app":"user-dashboard", "tier":"frontend"}: `selector` does not match template `labels`
```

