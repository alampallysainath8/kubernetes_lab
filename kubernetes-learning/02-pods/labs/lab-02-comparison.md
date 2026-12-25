# Lab 02: Comparison Experiments

> **Purpose:** Side-by-side comparisons to build intuition for key Pod concepts.
> These experiments work best after completing the basic lab experiments.

---

## Table of Contents

- [Comparison 1: With vs Without Resource Limits](#comparison-1-with-vs-without-resource-limits)
- [Comparison 2: restartPolicy Always vs OnFailure vs Never](#comparison-2-restartpolicy-always-vs-onfailure-vs-never)
- [Comparison 3: command vs No command (Image Defaults)](#comparison-3-command-vs-no-command-image-defaults)
- [Comparison 4: Single-Container vs Multi-Container Pod](#comparison-4-single-container-vs-multi-container-pod)

---

## Comparison 1: With vs Without Resource Limits

**Goal:** See how `kubectl describe` output differs, and understand scheduling implications.

### Setup — Apply Both Pods

```powershell
# Pod WITHOUT resources (pod-basic.yaml):
kubectl apply -f yaml/pod-basic.yaml

# Pod WITH resources (pod-with-resources.yaml):
kubectl apply -f yaml/pod-with-resources.yaml

kubectl get pods
```

### Side-by-Side kubectl describe Comparison

```powershell
kubectl describe pod pod-basic
kubectl describe pod pod-with-resources
```

**Key differences in output:**

| Section | pod-basic (no limits) | pod-with-resources (with limits) |
|---------|----------------------|---------------------------------|
| **Requests** | `<none>` | `cpu: 100m, memory: 128Mi` |
| **Limits** | `<none>` | `cpu: 500m, memory: 256Mi` |
| **QoS Class** | `BestEffort` | `Burstable` |

### Scheduling Impact

```
pod-basic (BestEffort):
  Scheduler says: "Any node will do — I don't know what this pod needs."
  Result: May land on an already overloaded node.
  Risk: First to be evicted if node runs low on memory.

pod-with-resources (Burstable):
  Scheduler says: "Find a node with ≥100m CPU and ≥128Mi memory free."
  Result: Placed on a node with guaranteed capacity.
  Risk: Evicted before Guaranteed pods, but after BestEffort pods.
```

### Node Capacity View

```powershell
kubectl describe node minikube
# Look for "Allocated resources:" section:
```

**Expected output (excerpt):**
```
Allocated resources:
  (Total limits may be over 100 percent, i.e., overcommitted.)
  Resource           Requests     Limits
  --------           --------     ------
  cpu                350m (8%)    800m (20%)
  memory             256Mi (5%)   512Mi (10%)
```

> The scheduler uses `Requests` to calculate whether a node has capacity.
> `Limits` can be over-committed (more limits than node capacity) — this is intentional.
> Most processes use less than their limit most of the time.

### Practical Guidance

| Scenario | Recommendation |
|----------|----------------|
| Development/experiment | Omit limits (use BestEffort) — flexibility |
| Staging | Set limits slightly above requests — catch runaway processes |
| Production | Set both requests and limits — predictability and stability |
| Stateless microservice (CPU-bound) | CPU limit 2-4x CPU request |
| Stateful service (memory-sensitive) | Memory limit = Memory request (Guaranteed QoS) |

### Cleanup

```powershell
kubectl delete pod pod-basic pod-with-resources
```

---

## Comparison 2: restartPolicy Always vs OnFailure vs Never

**Goal:** See all three policies side by side with identical workloads.

### Scenario A — All Pods Exit Successfully (exit 0)

Create a temporary comparison file:

```powershell
# Apply all three restart policy pods with exit 0
kubectl apply -f yaml/pod-restart-never.yaml    # exits 0
# Temporarily observe pod-restart-always (it also exits 0 but restarts)
kubectl apply -f yaml/pod-restart-always.yaml   # exits 0 but Always restarts
```

For OnFailure with exit 0, let's create a quick in-line pod:

```powershell
kubectl run test-onfailure-success `
  --image=busybox:1.36 `
  --restart=OnFailure `
  -- sh -c "echo success && exit 0"
```

Watch all three:

```powershell
kubectl get pods -w
```

**Expected outcomes:**

| Pod | Exit Code | restartPolicy | Final STATUS |
|-----|-----------|--------------|-------------|
| `pod-restart-always` | 0 | Always | CrashLoopBackOff (restarts forever) |
| `test-onfailure-success` | 0 | OnFailure | Completed (no restart — success!) |
| `pod-restart-never` | 0 | Never | Completed (no restart) |

### Scenario B — All Pods Exit with Failure (exit 1)

```powershell
# Already running from previous experiments:
kubectl apply -f yaml/pod-restart-onfailure.yaml  # exits 1

kubectl run test-always-fail `
  --image=busybox:1.36 `
  --restart=Always `
  -- sh -c "echo failing && exit 1"

kubectl run test-never-fail `
  --image=busybox:1.36 `
  --restart=Never `
  -- sh -c "echo failing && exit 1"
```

**Expected outcomes:**

| Pod | Exit Code | restartPolicy | Final STATUS |
|-----|-----------|--------------|-------------|
| `test-always-fail` | 1 | Always | CrashLoopBackOff (restarts on failure) |
| `pod-restart-onfailure` | 1 | OnFailure | CrashLoopBackOff (restarts on failure) |
| `test-never-fail` | 1 | Never | Error (stays Failed) |

### Complete Comparison Table

| Scenario | Always | OnFailure | Never |
|----------|--------|-----------|-------|
| Container exits **0** | ♻️ Restart → CrashLoopBackOff | ✅ Completed (stop) | ✅ Completed (stop) |
| Container exits **1** | ♻️ Restart → CrashLoopBackOff | ♻️ Restart → CrashLoopBackOff | ❌ Error (stop) |
| Container **OOMKilled** | ♻️ Restart | ♻️ Restart | ❌ Error (stop) |
| Pod **deleted** | Bare pod gone (no controller) | Bare pod gone | Bare pod gone |
| Typical use case | Web servers, APIs | Batch jobs, cron | One-shot tasks, debug |
| Kubernetes controller | Deployment, DaemonSet | Job | (bare Pod) |

### When to Use Each

```
restartPolicy: Always
  ✅ Use when: nginx, Flask API, Redis, any long-running server
  ✅ Use when: you want the service to self-heal on crashes
  ❌ Avoid when: running a one-time task (it will loop forever)

restartPolicy: OnFailure
  ✅ Use when: data processing jobs, database migrations, cron jobs
  ✅ Use when: you want retry on failure but stop on success
  ❌ Avoid when: running a persistent web server

restartPolicy: Never
  ✅ Use when: debugging pods, test runners, one-time setup tasks
  ✅ Use when: you want to inspect exit code and not retry
  ❌ Avoid when: running a service that needs high availability
```

### Cleanup

```powershell
kubectl delete pod pod-restart-always pod-restart-onfailure pod-restart-never --ignore-not-found
kubectl delete pod test-onfailure-success test-always-fail test-never-fail --ignore-not-found
```

---

## Comparison 3: command vs No command (Image Defaults)

**Goal:** Show how `command` and `args` override what's in the Docker image.

### Setup

```powershell
# Pod using image defaults (no command/args override):
kubectl run pod-no-override --image=nginx:1.25 --restart=Never

# Pod with command override (overrides ENTRYPOINT):
kubectl run pod-with-command `
  --image=nginx:1.25 `
  --restart=Never `
  --command -- sleep infinity
```

```powershell
kubectl get pods
```

### Comparison

```powershell
kubectl describe pod pod-no-override | Select-String -Pattern "Command|Args|State" -Context 0,2
kubectl describe pod pod-with-command | Select-String -Pattern "Command|Args|State" -Context 0,2
```

**Expected:**
```
# pod-no-override:
Command:      (from Docker image)
Args:         (from Docker image)
State:        Running   ← nginx started normally

# pod-with-command:
Command: sleep
Args:    infinity
State:   Running   ← sleep started (nginx entrypoint REPLACED)
```

### The busybox Example — What the Image Does by Default

```powershell
# Apply and see what busybox does without a command:
kubectl run test-busybox-default --image=busybox:1.36 --restart=Never
kubectl get pod test-busybox-default
# STATUS: Completed — busybox default CMD runs "sh" with no args → exits immediately
```

```powershell
# With command to keep it running:
kubectl run test-busybox-sleep `
  --image=busybox:1.36 `
  --restart=Never `
  --command -- sh -c "sleep 3600"

kubectl get pod test-busybox-sleep
# STATUS: Running — sleep keeps it alive
```

### Summary Table

| Scenario | Image ENTRYPOINT | K8s `command` | K8s `args` | What runs |
|----------|-----------------|---------------|------------|-----------|
| Neither overridden | `nginx -g daemon off;` | *(none)* | *(none)* | nginx starts normally |
| `args` only | `nginx -g daemon off;` | *(none)* | `["--help"]` | nginx --help |
| `command` only | (replaced) | `["sleep"]` | *(none)* | sleep (no args) |
| Both | (replaced) | `["sh","-c"]` | `["echo hi"]` | sh -c "echo hi" |

### Cleanup

```powershell
kubectl delete pod pod-no-override pod-with-command test-busybox-default test-busybox-sleep --ignore-not-found
```

---

## Comparison 4: Single-Container vs Multi-Container Pod

**Goal:** Understand when to combine containers in a pod vs keeping them separate.

### Setup

```powershell
kubectl apply -f yaml/pod-basic.yaml            # single-container
kubectl apply -f yaml/pod-multi-container.yaml  # multi-container (sidecar)
kubectl get pods
```

### Key Behavioral Differences

| Aspect | Single-Container | Multi-Container |
|--------|-----------------|-----------------|
| `kubectl logs <pod>` | Works directly | Error — must add `-c <name>` |
| `kubectl exec <pod> -- sh` | Works directly | Error — must add `-c <name>` |
| `READY` column | `1/1` | `2/2` or `3/3` etc. |
| Pod IP | 1 IP for 1 container | 1 IP shared by all containers |
| Scaling | Pod scales → container scales | All containers scale together |
| Restart | Container restarts | ANY container restart restarts that container; Pod stays |
| Resource limits | Per-container | Per-container (sum = pod total) |

### Critical Scaling Consideration

```
Scenario: nginx + logger sidecar in one pod.
You need 10x more nginx capacity.

Multi-container Pod:
  kubectl scale deployment nginx-dep --replicas=10
  → Creates 10 pods, each with nginx + logger
  → 10 nginx instances AND 10 logger instances
  → Logger scales with nginx even if you don't need 10 loggers
  → Tight coupling — cannot scale independently

Separate Pods (better for independent scaling):
  nginx pod (can scale to 10)
  logger pod (can stay at 1, shared)
  → But they can no longer share a filesystem easily

The tradeoff:
  Tight coupling (same pod): shared volume, localhost communication
  Loose coupling (separate pods): independent scaling, independent restarts
```

### When to Use Multi-Container Pods

```
✅ Use multi-container when:
  - Sidecar MUST run on the same node as the main app (log shipper, service mesh proxy)
  - Containers share a local filesystem (emptyDir volume communication)
  - Containers need localhost communication (ambassador pattern)
  - Containers are truly inseparable lifecycle-wise

❌ Do NOT use multi-container when:
  - Containers are independent services that need independent scaling
  - Containers belong to different teams (they'd share the pod lifecycle)
  - You're combining containers just for convenience (use separate pods + services)
  - Containers have different resource needs that make co-location inefficient
```

### Practical Test — Shared Network

```powershell
# From inside the logger, reach nginx on localhost:
kubectl exec pod-multi-container -c logger -- wget -qO- localhost
# Returns nginx HTML — both containers share the Pod IP
```

```powershell
# From inside pod-basic (single container), localhost only reaches itself:
kubectl exec pod-basic -- curl -s localhost
# Returns nginx HTML — nginx serves itself
```

### Cleanup

```powershell
kubectl delete pod pod-basic pod-multi-container --ignore-not-found
```

---

## Summary: Key Decision Points

| Decision | Question | Answer |
|----------|----------|--------|
| **Resources** | Should I always set them? | Yes, in staging and production. BestEffort is risky. |
| **restartPolicy** | For a web API? | Always (or use Deployment which enforces it) |
| **restartPolicy** | For a migration script? | OnFailure |
| **restartPolicy** | For a one-time debug task? | Never |
| **Multi-container** | When? | Only when containers MUST share filesystem or localhost |
| **command vs args** | When to override both? | When you need to run something completely different from what the image was designed for |
| **Labels** | Always add them? | Yes — they are required for Services, Deployments, and GitOps tooling |

---

*Back to: [Lab 02 Basic Pods](lab-02-basic-pods.md) | Next Module: [03 Labels & Selectors](../../03-labels-selectors-metadata/README.md)*
