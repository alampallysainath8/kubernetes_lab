# Lab 02: Hands-On Pod Experiments

> **Setup:** Minikube must be running. Run `minikube status` before starting.
> All commands are written for **PowerShell on Windows**.

```powershell
# Verify your environment before starting
minikube status
kubectl cluster-info
kubectl get nodes
```

---

## Table of Contents

- [Experiment 1: Create and Explore a Basic Pod](#experiment-1-create-and-explore-a-basic-pod)
- [Experiment 2: Resource Inspection Deep-Dive](#experiment-2-resource-inspection-deep-dive)
- [Experiment 3: Environment Variables](#experiment-3-environment-variables)
- [Experiment 4: Multi-Container Pod](#experiment-4-multi-container-pod)
- [Experiment 5: Init Container](#experiment-5-init-container)
- [Experiment 6: Restart Policy Comparison](#experiment-6-restart-policy-comparison)
- [Experiment 7: Troubleshooting Broken Pods](#experiment-7-troubleshooting-broken-pods)

---

## Experiment 1: Create and Explore a Basic Pod

**Files used:** [`../yaml/pod-basic.yaml`](../yaml/pod-basic.yaml)
**Duration:** ~15 minutes
**Goals:** Apply a pod, inspect it deeply, access nginx, observe no-controller behavior.

---

### Step 1.1 — Apply the Pod

```powershell
kubectl apply -f yaml/pod-basic.yaml
```

**Expected output:**
```
pod/pod-basic created
```

> `created` means the API server accepted and stored the pod spec. The pod may not be Running yet.

---

### Step 1.2 — Basic Status Check

```powershell
kubectl get pods
```

**Expected output:**
```
NAME        READY   STATUS    RESTARTS   AGE
pod-basic   1/1     Running   0          12s
```

**Column meanings:**
| Column | Meaning |
|--------|---------|
| `NAME` | Pod name from `metadata.name` |
| `READY` | `1/1` = 1 container running out of 1 total. `0/1` = not ready yet |
| `STATUS` | Current phase: `Pending`, `ContainerCreating`, `Running`, `Completed`, etc. |
| `RESTARTS` | How many times containers have been restarted by kubelet |
| `AGE` | Time since pod was created (not since it became Running) |

> If STATUS shows `ContainerCreating`, wait a few seconds — Minikube is pulling the nginx image.

---

### Step 1.3 — Wide Output (Node and IP)

```powershell
kubectl get pods -o wide
```

**Expected output:**
```
NAME        READY   STATUS    RESTARTS   AGE   IP           NODE       NOMINATED NODE   READINESS GATES
pod-basic   1/1     Running   0          45s   10.244.0.5   minikube   <none>           <none>
```

**Additional columns:**
| Column | Meaning |
|--------|---------|
| `IP` | The Pod's IP address within the cluster network |
| `NODE` | Which node (worker) the pod was scheduled onto |
| `NOMINATED NODE` | Used by preemption — which node is targeted to free space |
| `READINESS GATES` | Additional readiness conditions (advanced topic) |

> The IP `10.244.x.x` is the Pod Network CIDR — only reachable from inside the cluster.
> You cannot `curl 10.244.0.5` from your Windows machine — it's inside Minikube's network.

---

### Step 1.4 — Describe the Pod (Deep Inspection)

```powershell
kubectl describe pod pod-basic
```

**Expected output (annotated):**
```
Name:             pod-basic           ← metadata.name
Namespace:        default             ← defaulted because we omitted namespace
Priority:         0                   ← scheduling priority (0 = default)
Service Account:  default             ← identity used to call Kubernetes API
Node:             minikube/192.168.49.2  ← node name / node IP
Start Time:       Mon, 10 Jan 2024 10:00:00 +0530  ← when pod was scheduled
Labels:           <none>              ← no labels (pod-basic.yaml had none)
Annotations:      <none>
Status:           Running             ← current phase

IP:               10.244.0.5          ← Pod IP (cluster-internal)
IPs:
  IP:  10.244.0.5

Containers:
  nginx:                              ← container name from spec.containers[].name
    Container ID:   containerd://abc123...  ← runtime-assigned container ID
    Image:          nginx:1.25        ← the image we specified
    Image ID:       docker.io/.../nginx@sha256:...  ← resolved image digest
    Port:           80/TCP            ← from containerPort
    Host Port:      0/TCP             ← hostPort not set → 0
    State:          Running           ← container state
      Started:      Mon, 10 Jan 2024 10:00:05 +0530
    Ready:          True              ← container passed readiness check
    Restart Count:  0                 ← not restarted yet
    Environment:    <none>            ← no env vars in pod-basic.yaml
    Mounts:
      /var/run/secrets/kubernetes.io/serviceaccount from kube-api-access-xxx (ro)
      ← K8s automatically mounts a service account token (read-only)

Conditions:
  Type              Status
  Initialized       True    ← all init containers done (none here)
  Ready             True    ← pod is ready to serve requests
  ContainersReady   True    ← all containers are ready
  PodScheduled      True    ← pod was assigned to a node

Volumes:
  kube-api-access-xxx:        ← auto-mounted service account token
    Type:                    Projected
    TokenExpirationSeconds:  3607

QoS Class: BestEffort        ← no requests/limits set → BestEffort QoS class

Node-Selectors:  <none>      ← no nodeSelector
Tolerations:     node.kubernetes.io/not-ready:NoExecute op=Exists for 300s
                 node.kubernetes.io/unreachable:NoExecute op=Exists for 300s
                 ← default tolerations: pod survives 300s of node issues

Events:                      ← VERY IMPORTANT for debugging
  Type    Reason     Age   From               Message
  ----    ------     ----  ----               -------
  Normal  Scheduled  60s   default-scheduler  Successfully assigned default/pod-basic to minikube
  Normal  Pulling    58s   kubelet            Pulling image "nginx:1.25"
  Normal  Pulled     55s   kubelet            Successfully pulled image in 3.2s
  Normal  Created    55s   kubelet            Created container nginx
  Normal  Started    55s   kubelet            Started container nginx
```

> **The Events section is your first stop when debugging.** It tells you exactly what Kubernetes did and any errors that occurred.

---

### Step 1.5 — Get the Full YAML (What K8s Stored)

```powershell
kubectl get pod pod-basic -o yaml
```

Compare what you submitted (pod-basic.yaml) with what Kubernetes returns. Notice:

**Fields Kubernetes ADDED (not in your original YAML):**
```yaml
# In status section (Kubernetes-generated, never in your spec):
status:
  conditions:
  - lastProbeTime: null
    lastTransitionTime: "2024-01-10T04:30:00Z"
    status: "True"
    type: Ready
  containerStatuses:
  - containerID: containerd://abc123...
    image: nginx:1.25
    imageID: docker.io/library/nginx@sha256:...
    lastState: {}
    name: nginx
    ready: true
    restartCount: 0
    state:
      running:
        startedAt: "2024-01-10T04:30:05Z"
  hostIP: 192.168.49.2
  phase: Running
  podIP: 10.244.0.5
  startTime: "2024-01-10T04:30:00Z"

# In metadata section (Kubernetes-generated):
metadata:
  creationTimestamp: "2024-01-10T04:30:00Z"
  resourceVersion: "12345"    ← version for optimistic concurrency
  uid: "a1b2c3d4-..."          ← unique ID assigned by K8s

# In spec section (Kubernetes defaulted):
spec:
  dnsPolicy: ClusterFirst         ← default if omitted
  restartPolicy: Always           ← default if omitted
  schedulerName: default-scheduler
  terminationGracePeriodSeconds: 30  ← default if omitted
  serviceAccountName: default
```

> **Key insight:** You submit a **desired state** (minimal spec). Kubernetes enriches it with defaults and tracks the **actual state** (status). This gap between spec and status is the foundation of Kubernetes reconciliation.

---

### Step 1.6 — View Logs

```powershell
kubectl logs pod-basic
```

**Expected output:** nginx access and error log output (may be blank initially, or nginx startup messages).

```powershell
# Follow logs in real time (-f = follow, like tail -f):
kubectl logs pod-basic -f
# Press Ctrl+C to stop following
```

---

### Step 1.7 — Access nginx via Port-Forward

```powershell
# Forward local port 8080 → pod port 80
kubectl port-forward pod/pod-basic 8080:80
```

**Expected output:**
```
Forwarding from 127.0.0.1:8080 -> 80
Forwarding from [::1]:8080 -> 80
```

Leave this running in one PowerShell window. Open another PowerShell and:

```powershell
# Test nginx is responding:
curl http://localhost:8080
# Or use Invoke-WebRequest:
Invoke-WebRequest -Uri http://localhost:8080 | Select-Object -ExpandProperty Content
```

**Expected output:** HTML content of nginx's default page.

Go back to the first window and press **Ctrl+C** to stop port-forwarding.

---

### Step 1.8 — Delete the Pod and Observe No-Controller Behavior

```powershell
# Delete the pod:
kubectl delete pod pod-basic
```

**Expected output:**
```
pod "pod-basic" deleted
```

```powershell
# Check if the pod came back:
kubectl get pods
```

**Expected output:**
```
No resources found in default namespace.
```

> **This is a fundamental Kubernetes concept:** Bare pods (without a Deployment or ReplicaSet) do NOT come back when deleted. Only pods managed by a **controller** (Deployment, StatefulSet, DaemonSet) are automatically recreated. This is why you use Deployments in production, not bare pods.

---

### Cleanup

```powershell
kubectl delete pod pod-basic --ignore-not-found
```

---

## Experiment 2: Resource Inspection Deep-Dive

**Files used:** [`../yaml/pod-with-resources.yaml`](../yaml/pod-with-resources.yaml)
**Duration:** ~10 minutes
**Goals:** See requests/limits in describe output, understand QoS classes.

---

### Step 2.1 — Apply the Pod

```powershell
kubectl apply -f yaml/pod-with-resources.yaml
kubectl get pods -w
# Wait until Running, then Ctrl+C
```

---

### Step 2.2 — Inspect Resources in Describe

```powershell
kubectl describe pod pod-with-resources
```

**Look for the Containers section:**
```
Containers:
  nginx:
    ...
    Limits:
      cpu:     500m        ← Maximum CPU allowed
      memory:  256Mi       ← Maximum memory — exceed this = OOMKilled
    Requests:
      cpu:     100m        ← Minimum guaranteed CPU (scheduler uses this)
      memory:  128Mi       ← Minimum guaranteed memory
    ...

QoS Class: Burstable      ← requests != limits → Burstable (medium eviction priority)
```

**Compare QoS classes:**
| QoS Class | Condition | Eviction Priority |
|-----------|-----------|-----------------|
| `Guaranteed` | requests == limits for ALL containers | Last evicted (highest priority) |
| `Burstable` | requests < limits (our pod-with-resources) | Medium priority |
| `BestEffort` | No requests or limits (pod-basic) | First evicted (lowest priority) |

---

### Step 2.3 — Try Metrics (Optional — requires metrics-server)

```powershell
# Check if metrics-server is running in Minikube:
kubectl get pods -n kube-system | Select-String metrics

# If not running, enable it:
minikube addons enable metrics-server

# Wait 60 seconds, then:
kubectl top pod pod-with-resources
```

**Expected output:**
```
NAME                  CPU(cores)   MEMORY(bytes)
pod-with-resources    1m           3Mi
```

> nginx at idle uses very little CPU and memory — well within our limits.

---

### Cleanup

```powershell
kubectl delete pod pod-with-resources
```

---

## Experiment 3: Environment Variables

**Files used:** [`../yaml/pod-with-env.yaml`](../yaml/pod-with-env.yaml)
**Duration:** ~10 minutes
**Goals:** Inject env vars, verify them inside the container.

---

### Step 3.1 — Apply and Wait for Logs

```powershell
kubectl apply -f yaml/pod-with-env.yaml
# Wait for Running:
kubectl get pod pod-with-env -w
# When Running, press Ctrl+C
```

---

### Step 3.2 — View Startup Logs (Env Vars Printed)

```powershell
kubectl logs pod-with-env
```

**Expected output (excerpt):**
```
=== Environment Variables ===
APP_ENV=staging
APP_PORT=8080
DB_HOST=postgres-service.default.svc.cluster.local
DB_NAME=myapp_staging
DB_PORT=5432
FEATURE_BETA_UI=false
FEATURE_X_ENABLED=true
LOG_LEVEL=debug
MAX_WORKERS=4
REQUEST_TIMEOUT_MS=5000
...plus Kubernetes-injected env vars like KUBERNETES_SERVICE_HOST...

=== Specific Variables ===
APP_ENV     = staging
APP_PORT    = 8080
LOG_LEVEL   = debug
DB_HOST     = postgres-service.default.svc.cluster.local
DB_PORT     = 5432
FEATURE_X   =
MAX_WORKERS = 4
=== Done printing. Sleeping for inspection... ===
```

> Notice Kubernetes also injects env vars for Services (like `KUBERNETES_SERVICE_HOST`).
> Every Service in the same namespace gets an auto-injected env var with its ClusterIP.

---

### Step 3.3 — Exec Into Container and Verify

```powershell
# Run a single command inside the container:
kubectl exec pod-with-env -- env
```

**Expected output:** Same env vars, but only what's currently set in the running container.

```powershell
# Check a specific var:
kubectl exec pod-with-env -- sh -c "echo APP_ENV is: `$APP_ENV"
# PowerShell note: backtick ` escapes the $ so it's not expanded by PowerShell
```

**Expected output:**
```
APP_ENV is: staging
```

---

### Step 3.4 — Interactive Shell

```powershell
# Open an interactive shell inside the pod:
kubectl exec -it pod-with-env -- sh
```

Inside the shell, try:
```sh
echo $APP_ENV
echo $DB_HOST
env | grep DB_
printenv LOG_LEVEL
exit
```

---

### Cleanup

```powershell
kubectl delete pod pod-with-env
```

---

## Experiment 4: Multi-Container Pod

**Files used:** [`../yaml/pod-multi-container.yaml`](../yaml/pod-multi-container.yaml)
**Duration:** ~15 minutes
**Goals:** Logs per container, shared volume, shared network namespace.

---

### Step 4.1 — Apply and Wait

```powershell
kubectl apply -f yaml/pod-multi-container.yaml
kubectl get pod pod-multi-container -w
# Wait until READY shows 2/2, then Ctrl+C
```

**Expected:**
```
NAME                   READY   STATUS    RESTARTS   AGE
pod-multi-container    2/2     Running   0          15s
```

> `2/2` means both containers (nginx and logger) are running and ready.

---

### Step 4.2 — View Logs Per Container

```powershell
# Without -c: error if multiple containers
kubectl logs pod-multi-container
# Error: a container name must be specified...

# View nginx access logs:
kubectl logs pod-multi-container -c nginx

# View sidecar logger output:
kubectl logs pod-multi-container -c logger
```

**Expected logger output:**
```
Logger sidecar started. Writing to /logs/activity.log
2024-01-10T04:30:05Z [INFO] Log entry #1 written
2024-01-10T04:30:10Z [INFO] Log entry #2 written
...
```

```powershell
# Follow logger output in real time:
kubectl logs pod-multi-container -c logger -f
# Press Ctrl+C to stop
```

---

### Step 4.3 — Verify Shared Volume

```powershell
# Exec into nginx container and read the shared log file:
kubectl exec -it pod-multi-container -c nginx -- sh
```

Inside the shell:
```sh
# The logger sidecar writes to /logs, which is mounted as /var/log/shared in nginx:
ls /var/log/shared/
cat /var/log/shared/activity.log
exit
```

```powershell
# Or without entering the shell:
kubectl exec pod-multi-container -c nginx -- cat /var/log/shared/activity.log
```

**Expected output:** Log entries written by the logger sidecar container.

> Both containers are writing/reading the same underlying directory on the node's filesystem, mounted at different paths inside each container.

---

### Step 4.4 — Verify Shared Network Namespace

```powershell
# From inside the logger container, curl the nginx container on localhost:
kubectl exec pod-multi-container -c logger -- wget -qO- http://localhost:80
```

**Expected output:** nginx HTML default page.

> This works because both containers share the same network namespace (same IP address). localhost inside the logger sidecar IS the same interface that nginx listens on.

```powershell
# Verify they have the same IP:
kubectl exec pod-multi-container -c nginx -- hostname -i
kubectl exec pod-multi-container -c logger -- hostname -i
# Both should return the same Pod IP
```

---

### Step 4.5 — Exec Into a Specific Container

```powershell
# Interactive shell in nginx container:
kubectl exec -it pod-multi-container -c nginx -- sh

# Interactive shell in logger container:
kubectl exec -it pod-multi-container -c logger -- sh
```

---

### Cleanup

```powershell
kubectl delete pod pod-multi-container
```

---

## Experiment 5: Init Container

**Files used:** [`../yaml/pod-init-container.yaml`](../yaml/pod-init-container.yaml)
**Duration:** ~10 minutes
**Goals:** Watch phase transitions, verify init container completed before main started.

---

### Step 5.1 — Apply and Watch Phase Transitions

Open two PowerShell windows.

**Window 1 — Apply the pod:**
```powershell
kubectl apply -f yaml/pod-init-container.yaml
```

**Window 2 — Watch in real time:**
```powershell
kubectl get pod pod-init -w
```

**Expected progression (in Window 2):**
```
NAME       READY   STATUS     RESTARTS   AGE
pod-init   0/1     Pending    0          1s      ← pod accepted, not scheduled yet
pod-init   0/1     Init:0/1   0          2s      ← init container running (0 of 1 done)
pod-init   0/1     PodInitializing   0   13s    ← init done, main container starting
pod-init   1/1     Running    0          15s     ← main container running
```

> `Init:0/1` means 0 out of 1 init containers have completed.
> The pod stays in this state for ~10 seconds (our sleep 10).

---

### Step 5.2 — Describe the Pod After It's Running

```powershell
kubectl describe pod pod-init
```

**Look for the Init Containers section:**
```
Init Containers:
  wait-and-setup:
    Container ID:  containerd://abc123...
    Image:         busybox:1.36
    State:          Terminated         ← init container is DONE
      Reason:       Completed
      Exit Code:    0                  ← exited successfully
      Started:      Mon, 10 Jan 2024 10:00:02 +0530
      Finished:     Mon, 10 Jan 2024 10:00:12 +0530
    Ready:          True

Containers:
  nginx:
    State:          Running            ← main container started AFTER init
      Started:      Mon, 10 Jan 2024 10:00:13 +0530
```

---

### Step 5.3 — View Init Container Logs

```powershell
# Logs from the init container (even though it's terminated):
kubectl logs pod-init -c wait-and-setup
```

**Expected output:**
```
=== Init Container: wait-and-setup ===
Simulating dependency check...
Sleeping 10 seconds to simulate wait...
Dependency is ready! Performing setup...
Writing configuration to shared volume...
=== Init Container complete. Config written. Exiting 0. ===
```

```powershell
# Verify the config file written by init container is visible in main container:
kubectl exec pod-init -c nginx -- cat /etc/app-config/app.conf
```

**Expected output:**
```
server_port=80
log_level=info
initialized_at=2024-01-10T04:30:12Z
```

---

### Cleanup

```powershell
kubectl delete pod pod-init
```

---

## Experiment 6: Restart Policy Comparison

**Files used:** `yaml/pod-restart-always.yaml`, `yaml/pod-restart-onfailure.yaml`, `yaml/pod-restart-never.yaml`
**Duration:** ~15 minutes
**Goals:** Observe STATUS and RESTARTS for each policy.

---

### Step 6.1 — Apply All Three Pods

```powershell
kubectl apply -f yaml/pod-restart-always.yaml
kubectl apply -f yaml/pod-restart-onfailure.yaml
kubectl apply -f yaml/pod-restart-never.yaml
```

---

### Step 6.2 — Watch All Three in Real Time

```powershell
kubectl get pods -w -l app=restart-demo
```

**Expected progression over ~2 minutes:**
```
NAME                     READY   STATUS      RESTARTS   AGE
pod-restart-always       1/1     Running     0          2s
pod-restart-never        0/1     Completed   0          2s   ← done immediately
pod-restart-onfailure    1/1     Running     0          2s

pod-restart-always       0/1     Completed   0          7s   ← exited 0, but Always restarts
pod-restart-always       1/1     Running     1          8s   ← restarted
pod-restart-onfailure    0/1     Error       0          5s   ← exited 1, OnFailure restarts
pod-restart-onfailure    1/1     Running     1          6s   ← restarted

pod-restart-always       0/1     Completed   1          13s  ← exits again
pod-restart-always       0/1     CrashLoopBackOff 1    15s  ← backoff starting
...
```

Press **Ctrl+C** after observing the patterns.

---

### Step 6.3 — Check Final States

```powershell
kubectl get pods -l app=restart-demo
```

**Expected state after several minutes:**
```
NAME                     READY   STATUS             RESTARTS   AGE
pod-restart-always       0/1     CrashLoopBackOff   5          3m
pod-restart-never        0/1     Completed          0          3m
pod-restart-onfailure    0/1     CrashLoopBackOff   4          3m
```

---

### Step 6.4 — Comparison Table

| Pod | restartPolicy | Exit Code | STATUS | RESTARTS | Explanation |
|-----|--------------|-----------|--------|----------|-------------|
| `pod-restart-always` | Always | 0 | CrashLoopBackOff | Many | Restarts on EVERY exit — even success |
| `pod-restart-onfailure` | OnFailure | 1 | CrashLoopBackOff | Many | Restarts on failure (exit 1) |
| `pod-restart-never` | Never | 0 | Completed | 0 | Never restarts — stays Completed |

> **Note:** `CrashLoopBackOff` does NOT always mean the app is crashing badly. It means Kubernetes applied exponential backoff after multiple restarts. Even exit 0 with `restartPolicy: Always` shows CrashLoopBackOff.

---

### Step 6.5 — View Previous Container Logs

```powershell
# See logs from the PREVIOUS (crashed/exited) container instance:
kubectl logs --previous pod-restart-always
kubectl logs --previous pod-restart-onfailure
```

> `--previous` is essential when the current container has already restarted and you want to see what the last run printed before it exited.

---

### Cleanup

```powershell
kubectl delete pod pod-restart-always pod-restart-onfailure pod-restart-never
```

---

## Experiment 7: Troubleshooting Broken Pods

**Files used:** `yaml/pod-broken-image.yaml`, `yaml/pod-broken-command.yaml`
**Duration:** ~15 minutes
**Goals:** Diagnose and understand ImagePullBackOff and CrashLoopBackOff.

---

### Part A — ImagePullBackOff

#### Step 7A.1 — Apply the Broken Image Pod

```powershell
kubectl apply -f yaml/pod-broken-image.yaml
kubectl get pod pod-broken-image -w
```

**Expected progression:**
```
NAME               READY   STATUS             RESTARTS   AGE
pod-broken-image   0/1     Pending            0          1s
pod-broken-image   0/1     ErrImagePull       0          5s
pod-broken-image   0/1     ImagePullBackOff   0          15s
```

#### Step 7A.2 — Diagnose with Describe

```powershell
kubectl describe pod pod-broken-image
```

**Look at the Events section at the bottom:**
```
Events:
  Type     Reason     Age                From               Message
  ----     ------     ----               ----               -------
  Normal   Scheduled  30s                default-scheduler  Successfully assigned default/pod-broken-image to minikube
  Normal   Pulling    29s                kubelet            Pulling image "nginx:this-tag-does-not-exist"
  Warning  Failed     27s                kubelet            Failed to pull image "nginx:this-tag-does-not-exist": ...
                                                            manifest for nginx:this-tag-does-not-exist not found
  Warning  Failed     27s                kubelet            Error: ErrImagePull
  Normal   BackOff    15s (x2 over 25s)  kubelet            Back-off pulling image "nginx:this-tag-does-not-exist"
  Warning  Failed     15s (x2 over 25s)  kubelet            Error: ImagePullBackOff
```

> The Events section tells you **exactly** what failed and why. Always check Events first when debugging pod startup issues.

#### Step 7A.3 — Fix the Pod

```powershell
# Delete the broken pod:
kubectl delete pod pod-broken-image

# Apply the corrected version (edit the YAML in-place):
# Change: image: nginx:this-tag-does-not-exist
# To:     image: nginx:1.25
# Then:
kubectl apply -f yaml/pod-broken-image.yaml
# OR create a quick fix directly:
kubectl run pod-fixed-image --image=nginx:1.25 --restart=Never
kubectl get pod pod-fixed-image
kubectl delete pod pod-fixed-image
```

---

### Part B — CrashLoopBackOff

#### Step 7B.1 — Apply the Broken Command Pod

```powershell
kubectl apply -f yaml/pod-broken-command.yaml
kubectl get pod pod-broken-cmd -w
```

**Expected progression:**
```
NAME             READY   STATUS             RESTARTS   AGE
pod-broken-cmd   0/1     Pending            0          1s
pod-broken-cmd   0/1     Error              0          3s   ← command failed instantly
pod-broken-cmd   0/1     CrashLoopBackOff   1          12s  ← backoff applied
pod-broken-cmd   1/1     Running            2          22s  ← retried, fails again
pod-broken-cmd   0/1     Error              2          23s
pod-broken-cmd   0/1     CrashLoopBackOff   2          36s
```

#### Step 7B.2 — Diagnose

```powershell
# Check describe — look at Last State in Containers section:
kubectl describe pod pod-broken-cmd
```

**Look for:**
```
Containers:
  broken-container:
    State:          Waiting
      Reason:       CrashLoopBackOff
    Last State:     Terminated         ← previous run info
      Reason:       Error
      Exit Code:    127                ← 127 = command not found
      Started:      Mon, 10 Jan 2024 10:05:00 +0530
      Finished:     Mon, 10 Jan 2024 10:05:00 +0530
    Ready:          False
    Restart Count:  3
```

**Common exit codes:**
| Exit Code | Meaning |
|-----------|---------|
| 0 | Success |
| 1 | General application error |
| 127 | Command not found (like our /bin/nonexistent-command) |
| 137 | SIGKILL (OOMKilled or manual kill) |
| 143 | SIGTERM (graceful shutdown) |

#### Step 7B.3 — Get Previous Container Logs

```powershell
# Current container may not have any logs (crashed instantly):
kubectl logs pod-broken-cmd
# Output may be empty

# Get logs from the PREVIOUS terminated container:
kubectl logs --previous pod-broken-cmd
```

**Expected output:**
```
/bin/sh: /bin/nonexistent-command: not found
```

> `--previous` is the most important troubleshooting flag for CrashLoopBackOff. If you skip it and the container has already restarted, the current container's logs may be empty.

#### Step 7B.4 — Fix the Pod

```powershell
kubectl delete pod pod-broken-cmd
```

Edit `yaml/pod-broken-command.yaml` and replace:
```yaml
command: ["/bin/nonexistent-command"]
```
with:
```yaml
command: ["sh", "-c"]
args: ["echo 'Fixed!' && sleep 3600"]
```

```powershell
kubectl apply -f yaml/pod-broken-command.yaml
kubectl get pod pod-broken-cmd
# Should show Running
kubectl logs pod-broken-cmd
# Should show: Fixed!
kubectl delete pod pod-broken-cmd
```

---

### Troubleshooting Reference Card

| STATUS | Cause | First Command | What to Look For |
|--------|-------|---------------|-----------------|
| `ImagePullBackOff` | Bad image name/tag, registry auth | `kubectl describe pod` | Events: "Failed to pull image" message |
| `ErrImagePull` | Same as above, still retrying | `kubectl describe pod` | Events: manifest not found, auth error |
| `CrashLoopBackOff` | Container exits immediately | `kubectl logs --previous` | Error output, exit code |
| `Pending` | No node has capacity, unschedulable | `kubectl describe pod` | Events: "0/1 nodes available" |
| `OOMKilled` | Container exceeded memory limit | `kubectl describe pod` | Last State: Reason: OOMKilled |
| `ContainerCreating` | Image is being pulled, volumes being mounted | Wait, or `kubectl describe pod` | Events: Pulling image... |

---

### Full Lab Cleanup

```powershell
kubectl delete pod pod-broken-image pod-broken-cmd --ignore-not-found
kubectl delete pods -l app=restart-demo --ignore-not-found
kubectl delete pod pod-basic pod-with-labels pod-with-resources pod-with-env --ignore-not-found
kubectl delete pod pod-multi-container pod-init pod-command-args --ignore-not-found
```

---

*Next: [Lab 02 Comparison Experiments](lab-02-comparison.md)*
