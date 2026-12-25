# 🔬 Lab 01: Explore the Cluster

> **Module:** 01-Architecture  
> **Prerequisites:** Minikube running (`minikube status` shows `Running`)  
> **Estimated time:** 60–90 minutes  
> **Goal:** Use `kubectl` to explore every visible aspect of a running Kubernetes cluster

---

## Setup: Start Your Environment

```powershell
# Open PowerShell and run setup
cd c:\Users\sainath\Downloads\Sai\Learning\ds_devops\devops_proj_course\Kubernetes_practice_labs\kubernetes-learning

# Start Minikube (if not already running)
minikube start --driver=docker

# Verify it's ready
minikube status
```

Expected output:
```
minikube
type: Control Plane
host: Running
kubelet: Running
apiserver: Running
kubeconfig: Configured
```

---

## Experiment 1: Start Minikube and Verify the Cluster

**Goal:** Confirm the cluster is running and understand what the basic cluster info commands show you.

### Step 1.1 — Start Minikube

```powershell
minikube start --driver=docker --cpus=2 --memory=4096
```

**What this does:**
- `--driver=docker`: Uses Docker as the hypervisor (creates a Docker container that acts as a VM)
- `--cpus=2`: Allocates 2 CPU cores to Minikube
- `--memory=4096`: Allocates 4GB RAM
- Minikube downloads a Kubernetes node image, starts it, and configures `~/.kube/config`

**Expected output (first time):**
```
😄  minikube v1.32.0 on Microsoft Windows 11
✨  Using the docker driver based on user configuration
📌  Using Docker Desktop driver with root privileges
👍  Starting control plane node minikube in cluster minikube
🚜  Pulling base image ...
🔥  Creating docker container (CPUs=2, Memory=4096MB) ...
🐳  Preparing Kubernetes v1.28.3 on Docker 24.0.7 ...
    ▪ Generating certificates and keys ...
    ▪ Booting up control plane ...
    ▪ Configuring RBAC rules ...
🔗  Configuring bridge CNI (Container Networking Interface) ...
🔎  Verifying Kubernetes components...
    ▪ Using image gcr.io/k8s-minikube/storage-provisioner:v5
🌟  Enabled addons: storage-provisioner, default-storageclass
🏄  Done! kubectl is now configured to use "minikube" cluster and "default" namespace by default
```

**On subsequent starts (cluster already exists):**
```
😄  minikube v1.32.0 on Microsoft Windows 11
✨  Using the docker driver based on user configuration
👍  Starting control plane node minikube in cluster minikube
🚜  Pulling base image ...
🔄  Restarting existing docker container for "minikube" ...
🐳  Preparing Kubernetes v1.28.3 on Docker 24.0.7 ...
🔎  Verifying Kubernetes components...
🏄  Done! kubectl is now configured to use "minikube" cluster and "default" namespace by default
```

---

### Step 1.2 — Get Cluster Info

```powershell
kubectl cluster-info
```

**Expected output:**
```
Kubernetes control plane is running at https://127.0.0.1:52847
CoreDNS is running at https://127.0.0.1:52847/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy

To further debug and diagnose cluster problems, use 'kubectl cluster-info dump'.
```

**What each line means:**

| Line | Meaning |
|---|---|
| `Kubernetes control plane is running at https://127.0.0.1:52847` | The API Server is accessible at this address. kubectl uses this URL for all commands. The port changes each Minikube start. |
| `CoreDNS is running at .../services/kube-dns:dns/proxy` | The in-cluster DNS server (CoreDNS) is running. This is how Pods resolve Service names to IPs. |

---

### Step 1.3 — List Nodes

```powershell
kubectl get nodes
```

**Expected output:**
```
NAME       STATUS   ROLES           AGE   VERSION
minikube   Ready    control-plane   10m   v1.28.3
```

**What each column means:**

| Column | Meaning |
|---|---|
| `NAME` | The node's hostname. For Minikube, it's always `minikube`. |
| `STATUS` | `Ready` = node is healthy and can run Pods. `NotReady` = problem (run `kubectl describe node <name>` to investigate). |
| `ROLES` | `control-plane` = this node runs the Kubernetes control plane components. Worker nodes show `<none>` or a custom role. |
| `AGE` | How long since this node joined the cluster. |
| `VERSION` | The Kubernetes version running on this node (the kubelet version). |

---

### Step 1.4 — Get Nodes with More Detail

```powershell
kubectl get nodes -o wide
```

**Expected output:**
```
NAME       STATUS   ROLES           AGE   VERSION   INTERNAL-IP    EXTERNAL-IP   OS-IMAGE             KERNEL-VERSION    CONTAINER-RUNTIME
minikube   Ready    control-plane   10m   v1.28.3   192.168.49.2   <none>        Ubuntu 22.04.3 LTS   5.15.49-linuxkit  docker://24.0.7
```

**Additional columns explained:**

| Column | Meaning |
|---|---|
| `INTERNAL-IP` | The Node's IP address within the cluster network (192.168.49.0/24 is Minikube's default subnet). Pods on this node are assigned IPs from this subnet's range. |
| `EXTERNAL-IP` | Public IP for cloud-provisioned nodes. `<none>` means no external IP (normal for Minikube). |
| `OS-IMAGE` | The operating system of the Node. |
| `CONTAINER-RUNTIME` | The container runtime this Node uses. `docker://24.0.7` = Docker Engine 24.0.7. Modern clusters use `containerd://1.6.x`. |

---

### 🧠 Experiment 1 — Key Takeaways

1. `kubectl cluster-info` tells you where the API Server is — this is what kubectl connects to for every command.
2. A Minikube cluster has **one node** that plays both roles: control plane and worker.
3. `INTERNAL-IP` is the Node's address in the cluster network — Pods get IPs from this same subnet.
4. `Container-Runtime` tells you what's actually running containers on the node.

---

## Experiment 2: Explore Control Plane Components

**Goal:** See the Kubernetes control plane components running as Pods in the `kube-system` namespace.

### Step 2.1 — List System Pods

```powershell
kubectl get pods -n kube-system
```

**Expected output:**
```
NAME                               READY   STATUS    RESTARTS       AGE
coredns-5dd5756b68-7nj4g           1/1     Running   0              15m
etcd-minikube                      1/1     Running   0              15m
kube-apiserver-minikube            1/1     Running   0              15m
kube-controller-manager-minikube   1/1     Running   0              15m
kube-proxy-xm2j4                   1/1     Running   0              15m
kube-scheduler-minikube            1/1     Running   0              15m
storage-provisioner                1/1     Running   1 (14m ago)    15m
```

**What you're looking at:**

| Pod Name | Component | Role |
|---|---|---|
| `coredns-*` | CoreDNS | In-cluster DNS server — resolves Service names to ClusterIPs |
| `etcd-minikube` | etcd | The cluster's database — stores all Kubernetes state |
| `kube-apiserver-minikube` | API Server | Front door to Kubernetes — all kubectl commands go here |
| `kube-controller-manager-minikube` | Controller Manager | Runs all built-in controllers (ReplicaSet, Deployment, Node...) |
| `kube-proxy-*` | kube-proxy | Runs on each Node — manages iptables rules for Service routing |
| `kube-scheduler-minikube` | Scheduler | Assigns Pods to Nodes |
| `storage-provisioner` | Storage Provisioner | Minikube-specific: automatically creates PVs for PVCs |

**Note the naming pattern:**
- `etcd-minikube`, `kube-apiserver-minikube` — suffix is the node name
- These are **Static Pods** — defined by YAML files in `/etc/kubernetes/manifests/` on the node, started by Kubelet directly (not by controllers)

---

### Step 2.2 — Describe a System Pod (CoreDNS example)

First, get the exact name of the CoreDNS pod:
```powershell
kubectl get pods -n kube-system -l k8s-app=kube-dns
```

Then describe it (replace the pod name with yours):
```powershell
kubectl describe pod coredns-5dd5756b68-7nj4g -n kube-system
```

**Expected output (truncated):**
```
Name:                 coredns-5dd5756b68-7nj4g
Namespace:            kube-system
Priority:             2000000000
Priority Class Name:  system-cluster-critical
Node:                 minikube/192.168.49.2
Start Time:           Mon, 10 Nov 2026 08:00:00 +0530
Labels:               k8s-app=kube-dns
                      pod-template-hash=5dd5756b68
Annotations:          <none>
Status:               Running
IP:                   10.244.0.3
IPs:
  IP:           10.244.0.3
Controlled By:  ReplicaSet/coredns-5dd5756b68
Containers:
  coredns:
    Container ID:   docker://abc123def456...
    Image:          registry.k8s.io/coredns/coredns:v1.10.1
    Image ID:       registry.k8s.io/coredns/coredns@sha256:...
    Ports:          53/UDP, 53/TCP, 9153/TCP
    Host Ports:     0/UDP, 0/TCP, 0/TCP
    Args:
      -conf
      /etc/coredns/Corefile
    State:          Running
      Started:      Mon, 10 Nov 2026 08:00:05 +0530
    Ready:          True
    Restart Count:  0
    Limits:
      memory:  170Mi
    Requests:
      cpu:        100m
      memory:     70Mi
    Liveness:   http-get http://:8080/health delay=60s timeout=5s period=10s #success=1 #failure=5
    Readiness:  http-get http://:8181/ready delay=0s timeout=1s period=10s #success=1 #failure=3
Events:
  Type    Reason     Age   From               Message
  ----    ------     ----  ----               -------
  Normal  Scheduled  15m   default-scheduler  Successfully assigned kube-system/coredns-... to minikube
  Normal  Pulled     15m   kubelet            Container image "registry.k8s.io/coredns/coredns:v1.10.1" already present
  Normal  Created    15m   kubelet            Created container coredns
  Normal  Started    15m   kubelet            Started container coredns
```

**Key things to observe in `describe` output:**
- `Controlled By` → shows which controller manages this Pod
- `IP` → the Pod's IP address within the cluster network
- `Liveness`/`Readiness` → health probes configured
- `Requests`/`Limits` → resource constraints
- `Events` → the lifecycle history of this Pod (Scheduled → Pulled → Created → Started)

---

### Step 2.3 — Component Status (Deprecated but Educational)

```powershell
kubectl get componentstatuses
```

**Expected output:**
```
Warning: v1 ComponentStatus is deprecated in v1.19+
NAME                 STATUS    MESSAGE   ERROR
scheduler            Healthy   ok
controller-manager   Healthy   ok
etcd-0               Healthy   {"health":"true","reason":""}
```

**Note:** This command is deprecated in Kubernetes 1.19+ and may show incorrect results in some configurations. Modern monitoring uses `kubectl get pods -n kube-system` and dedicated monitoring tools. It's shown here because you may encounter it in older documentation.

---

### 🧠 Experiment 2 — Key Takeaways

1. The control plane components (API Server, etcd, Scheduler, Controller Manager) all run as Pods in `kube-system`.
2. `kubectl describe pod` is your primary debugging tool — it shows health probes, resource limits, and the event history.
3. CoreDNS runs in `kube-system` and handles DNS resolution for all Pods in the cluster.
4. `Priority Class Name: system-cluster-critical` means these Pods are the last to be evicted under resource pressure.

---

## Experiment 3: Explore the API Server

**Goal:** Discover what API versions and resources are available in your cluster.

### Step 3.1 — List API Versions

```powershell
kubectl api-versions
```

**Expected output:**
```
admissionregistration.k8s.io/v1
apiextensions.k8s.io/v1
apiregistration.k8s.io/v1
apps/v1
authentication.k8s.io/v1
authorization.k8s.io/v1
autoscaling/v1
autoscaling/v2
batch/v1
certificates.k8s.io/v1
coordination.k8s.io/v1
discovery.k8s.io/v1
events.k8s.io/v1
flowcontrol.apiserver.k8s.io/v1
flowcontrol.apiserver.k8s.io/v1beta3
networking.k8s.io/v1
node.k8s.io/v1
policy/v1
rbac.authorization.k8s.io/v1
scheduling.k8s.io/v1
storage.k8s.io/v1
v1
```

**What you're looking at:**
Each line is an **API group and version**. This is what goes in the `apiVersion` field of your YAML files:
- `v1` → Core group (Pods, Services, ConfigMaps, Secrets)
- `apps/v1` → Deployments, ReplicaSets, StatefulSets, DaemonSets
- `batch/v1` → Jobs, CronJobs
- `networking.k8s.io/v1` → Ingress, NetworkPolicy
- `rbac.authorization.k8s.io/v1` → Roles, ClusterRoles, RoleBindings

---

### Step 3.2 — List All API Resources

```powershell
kubectl api-resources
```

**Expected output (truncated):**
```
NAME                              SHORTNAMES   APIVERSION                             NAMESPACED   KIND
bindings                                       v1                                     true         Binding
componentstatuses                 cs           v1                                     false        ComponentStatus
configmaps                        cm           v1                                     true         ConfigMap
endpoints                         ep           v1                                     true         Endpoints
events                            ev           v1                                     true         Event
limitranges                       limits       v1                                     true         LimitRange
namespaces                        ns           v1                                     false        Namespace
nodes                             no           v1                                     false        Node
persistentvolumeclaims            pvc          v1                                     true         PersistentVolumeClaim
persistentvolumes                 pv           v1                                     false        PersistentVolume
pods                              po           v1                                     true         Pod
replicationcontrollers            rc           v1                                     true         ReplicationController
resourcequotas                    quota        v1                                     true         ResourceQuota
secrets                                        v1                                     true         Secret
serviceaccounts                   sa           v1                                     true         ServiceAccount
services                          svc          v1                                     true         Service
controllerrevisions                            apps/v1                                true         ControllerRevision
daemonsets                        ds           apps/v1                                true         DaemonSet
deployments                       deploy       apps/v1                                true         Deployment
replicasets                       rs           apps/v1                                true         ReplicaSet
statefulsets                      sts          apps/v1                                true         StatefulSet
cronjobs                          cj           batch/v1                               true         CronJob
jobs                                           batch/v1                               true         Job
ingresses                         ing          networking.k8s.io/v1                   true         Ingress
networkpolicies                   netpol       networking.k8s.io/v1                   true         NetworkPolicy
```

**Column explanations:**

| Column | Meaning |
|---|---|
| `NAME` | Plural name used in kubectl (e.g., `kubectl get pods`) |
| `SHORTNAMES` | Shorthand aliases (e.g., `kubectl get po`, `kubectl get svc`) |
| `APIVERSION` | The `apiVersion` to use in YAML manifests |
| `NAMESPACED` | `true` = resource lives within a namespace; `false` = cluster-scoped |
| `KIND` | The `kind` to use in YAML manifests |

---

### Step 3.3 — List Only Namespaced Resources

```powershell
kubectl api-resources --namespaced=true
```

This filters to only resources that live within a namespace (Pods, Services, Deployments, etc.). Cluster-scoped resources (Nodes, PersistentVolumes, Namespaces themselves) are excluded.

---

### Step 3.4 — Use `kubectl explain` as Built-in Documentation

```powershell
# Top-level Pod documentation
kubectl explain pod
```

**Expected output:**
```
KIND:       Pod
VERSION:    v1

DESCRIPTION:
    Pod is a collection of containers that can run on a host. This resource is
    created by clients and scheduled onto hosts.

FIELDS:
  apiVersion    <string>
    APIVersion defines the versioned schema of this representation of an
    object. ...

  kind    <string>
    Kind is a string value representing the REST resource this object
    represents. ...

  metadata    <ObjectMeta>
    Standard object's metadata. ...

  spec    <PodSpec>
    Specification of the desired behavior of the pod. ...

  status    <PodStatus>
    Most recently observed status of the pod. ...
```

```powershell
# Drill into the spec
kubectl explain pod.spec

# See container fields
kubectl explain pod.spec.containers

# See what resource fields look like
kubectl explain pod.spec.containers.resources

# See probe configuration
kubectl explain pod.spec.containers.livenessProbe
```

> 💡 **Pro tip:** `kubectl explain` is built-in documentation. Use it instead of Googling when you can't remember a field name or structure.

---

### 🧠 Experiment 3 — Key Takeaways

1. `kubectl api-versions` shows all API groups — these are the valid values for `apiVersion` in YAML.
2. `kubectl api-resources` shows all resource types — the `KIND` and `APIVERSION` columns together give you the YAML header.
3. Use `SHORTNAMES` to save typing: `kubectl get po` instead of `kubectl get pods`.
4. `NAMESPACED=false` resources (Nodes, PVs, Namespaces) are cluster-global — not scoped to any namespace.
5. `kubectl explain` is the fastest way to look up any field.

---

## Experiment 4: Watch Reconciliation in Action

**Goal:** Understand why a standalone Pod is NOT self-healing, and why we need controllers.

### Step 4.1 — Create a Standalone Pod

Create a file `single-pod.yaml`:

```powershell
@"
apiVersion: v1
kind: Pod
metadata:
  name: standalone-nginx
  labels:
    app: standalone
spec:
  containers:
    - name: nginx
      image: nginx:1.25
      ports:
        - containerPort: 80
      resources:
        requests:
          cpu: "50m"
          memory: "64Mi"
        limits:
          cpu: "200m"
          memory: "128Mi"
"@ | Out-File -Encoding utf8 single-pod.yaml
```

```powershell
kubectl apply -f single-pod.yaml
```

**Expected output:**
```
pod/standalone-nginx created
```

Watch the Pod come up:
```powershell
kubectl get pods -w
```

**Expected output (watch mode — Ctrl+C to exit):**
```
NAME               READY   STATUS              RESTARTS   AGE
standalone-nginx   0/1     ContainerCreating   0          2s
standalone-nginx   1/1     Running             0          8s
```

---

### Step 4.2 — Inspect the Running Pod

```powershell
kubectl get pod standalone-nginx -o wide
```

**Expected output:**
```
NAME               READY   STATUS    RESTARTS   AGE   IP           NODE       NOMINATED NODE   READINESS GATES
standalone-nginx   1/1     Running   0          30s   10.244.0.5   minikube   <none>           <none>
```

```powershell
kubectl describe pod standalone-nginx
```

Notice at the bottom:
```
Events:
  Type    Reason     Age   From               Message
  ----    ------     ----  ----               -------
  Normal  Scheduled  30s   default-scheduler  Successfully assigned default/standalone-nginx to minikube
  Normal  Pulling    29s   kubelet            Pulling image "nginx:1.25"
  Normal  Pulled     25s   kubelet            Successfully pulled image "nginx:1.25"
  Normal  Created    25s   kubelet            Created container nginx
  Normal  Started    24s   kubelet            Started container nginx
```

This is the **complete lifecycle** of a Pod: Scheduled → Pulling → Pulled → Created → Started.

Also notice: **`Controlled By:` is absent** — this Pod has no owner. It is standalone.

---

### Step 4.3 — Delete the Standalone Pod and Watch

Open a second PowerShell window (or tab) and start watching:
```powershell
kubectl get pods -w
```

In your first window, delete the pod:
```powershell
kubectl delete pod standalone-nginx
```

**Expected output in the watch window:**
```
NAME               READY   STATUS    RESTARTS   AGE
standalone-nginx   1/1     Running   0          2m
standalone-nginx   1/1     Terminating   0       2m
standalone-nginx   0/1     Terminating   0       2m
# (pod disappears — no replacement is created)
```

**After deletion:**
```powershell
kubectl get pods
```
```
No resources found in default namespace.
```

> 🔑 **Key insight:** A standalone Pod is NOT recreated when deleted. There's no controller watching it. This is why in production you **always** use Deployments or other controllers — never bare Pods.

---

### Step 4.4 — Now Prove Reconciliation Works with a Deployment

```powershell
kubectl create deployment nginx-deploy --image=nginx:1.25 --replicas=2
```

Watch:
```powershell
kubectl get pods -w
```
```
NAME                            READY   STATUS              RESTARTS   AGE
nginx-deploy-7d9d8b9f74-k2plt   0/1     ContainerCreating   0          2s
nginx-deploy-7d9d8b9f74-p8jvt   0/1     ContainerCreating   0          2s
nginx-deploy-7d9d8b9f74-k2plt   1/1     Running             0          8s
nginx-deploy-7d9d8b9f74-p8jvt   1/1     Running             0          9s
```

Now delete one of the Pods (replace with your actual pod name):
```powershell
kubectl delete pod nginx-deploy-7d9d8b9f74-k2plt
```

**Watch window shows:**
```
nginx-deploy-7d9d8b9f74-k2plt   1/1     Terminating   0          1m
nginx-deploy-7d9d8b9f74-k2plt   0/1     Terminating   0          1m
nginx-deploy-7d9d8b9f74-k2plt   0/0     Terminating   0          1m
nginx-deploy-7d9d8b9f74-xn7rs   0/1     Pending       0          0s     ← NEW Pod!
nginx-deploy-7d9d8b9f74-xn7rs   0/1     ContainerCreating   0   0s
nginx-deploy-7d9d8b9f74-xn7rs   1/1     Running       0          6s
```

> 🔑 **This is reconciliation.** The ReplicaSet Controller saw only 1 running Pod (desired: 2), and immediately created a replacement. This happened automatically, with no human intervention.

**Clean up:**
```powershell
kubectl delete deployment nginx-deploy
kubectl delete -f single-pod.yaml
```

---

### 🧠 Experiment 4 — Key Takeaways

1. A standalone Pod is **not** self-healing — if it's deleted, it's gone.
2. A Pod managed by a Deployment/ReplicaSet **is** self-healing — the controller reconciles the count.
3. The reconciliation happens within **seconds** — it's nearly instantaneous.
4. Use `kubectl get pods -w` to watch Pod state changes in real time.
5. **In production: never create bare Pods.** Always use Deployments (or StatefulSets, DaemonSets for specific cases).

---

## Experiment 5: Explore Cluster Events

**Goal:** Use Kubernetes events to understand what happened in your cluster and when.

### Step 5.1 — Get All Events Sorted by Time

```powershell
kubectl get events --sort-by=.metadata.creationTimestamp
```

**Expected output:**
```
LAST SEEN   TYPE      REASON              OBJECT                             MESSAGE
15m         Normal    NodeReady           node/minikube                      Node minikube status is now: NodeReady
15m         Normal    Starting            node/minikube                      Starting kube-proxy
15m         Normal    Scheduled           pod/standalone-nginx               Successfully assigned default/standalone-nginx to minikube
15m         Normal    Pulling             pod/standalone-nginx               Pulling image "nginx:1.25"
14m         Normal    Pulled              pod/standalone-nginx               Successfully pulled image "nginx:1.25" in 12.345s
14m         Normal    Created             pod/standalone-nginx               Created container nginx
14m         Normal    Started             pod/standalone-nginx               Started container nginx
5m          Normal    Killing             pod/standalone-nginx               Stopping container nginx
5m          Normal    Scheduled           pod/nginx-deploy-7d9d8b9f74-k2plt  Successfully assigned default/...
5m          Normal    Pulled              pod/nginx-deploy-7d9d8b9f74-k2plt  Container image "nginx:1.25" already present on machine
5m          Normal    Created             pod/nginx-deploy-7d9d8b9f74-k2plt  Created container nginx
5m          Normal    Started             pod/nginx-deploy-7d9d8b9f74-k2plt  Started container nginx
1m          Normal    Killing             pod/nginx-deploy-7d9d8b9f74-k2plt  Stopping container nginx
1m          Normal    SuccessfulCreate    replicaset/nginx-deploy-7d9d...    Created pod: nginx-deploy-7d9d8b9f74-xn7rs
1m          Normal    Scheduled           pod/nginx-deploy-7d9d8b9f74-xn7rs  Successfully assigned default/...
```

**Event columns:**

| Column | Meaning |
|---|---|
| `LAST SEEN` | How long ago the event last occurred |
| `TYPE` | `Normal` = informational; `Warning` = something may be wrong |
| `REASON` | A short keyword describing what happened (Scheduled, Pulled, OOMKilled, BackOff...) |
| `OBJECT` | The Kubernetes resource this event is about |
| `MESSAGE` | Human-readable description |

---

### Step 5.2 — Get System Events

```powershell
kubectl get events -n kube-system --sort-by=.metadata.creationTimestamp
```

You'll see events for the control plane Pods starting up — API Server health, etcd elections, CoreDNS readiness, etc.

---

### Step 5.3 — Get Events for a Specific Resource

```powershell
# Events for a specific pod (shown in describe output too)
kubectl describe pod standalone-nginx   # Events at the bottom

# Events for a specific deployment
kubectl describe deployment nginx-deploy

# Filter events by field (get only Warning events)
kubectl get events --field-selector type=Warning
```

---

### Step 5.4 — Generate and Watch a Warning Event

Let's intentionally cause a warning by using a bad image:

```powershell
kubectl run bad-pod --image=nginx:this-tag-does-not-exist
```

```powershell
kubectl get pods -w
```
```
NAME      READY   STATUS             RESTARTS   AGE
bad-pod   0/1     ImagePullBackOff   0          30s
```

```powershell
kubectl get events --sort-by=.metadata.creationTimestamp
```
```
...
30s   Warning   Failed     pod/bad-pod   Failed to pull image "nginx:this-tag-does-not-exist": ...
30s   Warning   Failed     pod/bad-pod   Error: ErrImagePull
20s   Normal    BackOff    pod/bad-pod   Back-off pulling image "nginx:this-tag-does-not-exist"
20s   Warning   Failed     pod/bad-pod   Error: ImagePullBackOff
```

> This is what `Warning` events look like in real life. **`ImagePullBackOff`** means Kubernetes tried to pull the image, failed, and is now backing off (waiting longer each retry).

**Clean up:**
```powershell
kubectl delete pod bad-pod
```

---

### 🧠 Experiment 5 — Key Takeaways

1. Events are the **audit trail** of your cluster — they tell you *what happened* and *when*.
2. `Warning` type events flag problems — always investigate them.
3. `kubectl get events --sort-by=.metadata.creationTimestamp` shows events in chronological order.
4. `kubectl describe` on any resource shows its relevant events at the bottom — this is your **first debugging step**.
5. Events have a **1-hour default TTL** — they are garbage collected after an hour. For long-term audit, use an event storage solution.

**Common event REASON values to know:**

| Reason | Type | Meaning |
|---|---|---|
| `Scheduled` | Normal | Pod assigned to a Node |
| `Pulling` | Normal | Image download started |
| `Pulled` | Normal | Image downloaded |
| `Created` | Normal | Container created |
| `Started` | Normal | Container started |
| `Killing` | Normal | Container being stopped |
| `BackOff` | Warning | Restart back-off (container keeps crashing) |
| `Failed` | Warning | Action failed (image pull, volume mount, etc.) |
| `OOMKilled` | Warning | Container exceeded memory limit and was killed |
| `Unhealthy` | Warning | Health probe failed |
| `FailedScheduling` | Warning | No suitable Node found for the Pod |

---

## 🏆 Module 01 Lab Complete!

You have:
- ✅ Started Minikube and verified the cluster
- ✅ Explored control plane Pods in `kube-system`
- ✅ Discovered API versions and resources
- ✅ Used `kubectl explain` for inline documentation
- ✅ Demonstrated the reconciliation loop
- ✅ Used cluster events for observability

**Next:** Proceed to Module 02 — [Pods](../../02-pods/README.md)
