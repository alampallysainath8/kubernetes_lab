# Comparison Lab: Standalone Pod vs ReplicaSet vs Deployment

Understanding where ReplicaSets excel and where their limitations require Deployments.

---

## 1. Feature Comparison Matrix

| Feature | Standalone Pod (`kind: Pod`) | ReplicaSet (`kind: ReplicaSet`) | Deployment (`kind: Deployment`) |
|---|---|---|---|
| **Self-Healing on Node Failure** | ❌ No (lost forever) | ✅ Yes (recreated on healthy node) | ✅ Yes (via underlying ReplicaSet) |
| **Horizontal Scaling** | ❌ Manual creation of N files | ✅ Instant declarative/imperative scaling | ✅ Instant declarative/imperative scaling |
| **Auto-Updating on Template Change** | ❌ N/A | ❌ **No!** Existing pods are untouched | ✅ **Yes!** Automatic Rolling Update |
| **Rollback to Previous Version** | ❌ No | ❌ No version history | ✅ `kubectl rollout undo` supported |
| **Pausable / Resumable Rollouts** | ❌ No | ❌ No | ✅ Yes (`kubectl rollout pause/resume`) |
| **Direct Production Usage** | ⚠️ Debugging/one-off tasks only | ⚠️ Rarely created directly | ✅ **Standard for all stateless services** |

---

## 2. Behavioral Experiment: Updating a Pod Template

Why Deployments are needed:

### The Experiment:
Suppose you have an active ReplicaSet running image `nginx:1.25`:
```powershell
kubectl apply -f yaml/rs-basic-3-replicas.yaml
```

Now you edit the YAML and change the container image to `nginx:1.26`:
```powershell
kubectl set image rs/rs-basic web=nginx:1.26
```

### The Result:
1. Run `kubectl get pods -o jsonpath='{.items[*].spec.containers[*].image}'`.
2. Notice: **All 3 pods are STILL running `nginx:1.25`!**
3. Why? The ReplicaSet only evaluates **count**, not **content** of existing Pods. As long as 3 pods exist with matching labels, it takes zero action.
4. Only if you manually delete a Pod will its replacement receive `nginx:1.26`.

**Conclusion:**
ReplicaSets provide count management, not rollout lifecycle management. For zero-downtime progressive rollouts, you need **Deployments** (Module 05).

