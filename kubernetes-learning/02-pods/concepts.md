# Pod Concepts — Deep Dive

> This is the theory companion to the hands-on labs. Read a section, then run the corresponding experiment.

---

## Table of Contents

- [A. What is a Pod?](#a-what-is-a-pod)
- [B. Pod Internals](#b-pod-internals)
- [C. Pod Lifecycle](#c-pod-lifecycle)
- [D. Restart Policies](#d-restart-policies)
- [E. Field-by-Field YAML Guide](#e-field-by-field-yaml-guide)
- [F. Multi-Container Pod Patterns](#f-multi-container-pod-patterns)
- [G. Init Containers](#g-init-containers)
- [H. LLM Practice](#h-llm-practice)

---

## A. What is a Pod?

### The Apartment Analogy

Think of a **Pod** as an **apartment unit** in a large apartment building (the Node):

- The **building** (Node) provides power, plumbing, and internet (CPU, memory, network)
- Each **apartment** (Pod) is a self-contained unit with its own address (IP)
- The **roommates** (containers) inside the apartment share utilities — same kitchen, same front door — but have their own bedrooms (filesystem/processes)
- Roommates can talk to each other through the internal hallways (localhost), not through the building's public address system

This analogy captures the key insight: **containers inside a Pod are tightly coupled** — they were designed to work together as a single logical service.

### Technical Definition

A **Pod** is the **smallest deployable unit** in Kubernetes. It is:

- A wrapper around **one or more containers** that must run together on the same machine
- A unit with a **single IP address** shared by all containers inside it
- A unit with **shared IPC namespace** — containers can communicate via shared memory and semaphores
- A unit with **shared volumes** — containers can read/write the same filesystem paths

```
Pod IP: 10.244.1.5
├── container: nginx        → listens on :80  → reachable at 10.244.1.5:80
├── container: metrics      → listens on :9090 → reachable at 10.244.1.5:9090
└── shared volume: /var/log → both containers can read/write here
```

> **Critical insight:** Two containers inside the same Pod communicate via `localhost`. Two containers in **different** Pods communicate via the cluster network using Pod IPs.

### Why Pods Exist (vs Running Containers Directly)

You might wonder: *"Why not just run Docker containers directly?"*

| Concern | Docker containers alone | Pods |
|---------|------------------------|------|
| Co-location guarantee | No — scheduler might place them anywhere | Yes — always on same node |
| Shared network namespace | No — each container has its own IP | Yes — single IP shared |
| Coordinated startup/shutdown | No — no native concept | Yes — lifecycle is unified |
| Atomic scheduling | No — containers scheduled independently | Yes — Pod is scheduled as one unit |
| Health checking | Per-container only | Per-Pod with readiness/liveness probes |

Pods give Kubernetes a **scheduling unit** that maps to a logical application component. When you need to run nginx + a metrics sidecar + a log shipper together, you express that grouping as a single Pod.

### One Container vs Multi-Container Pods

**Single-container Pods** (most common):
- One app container per Pod
- Simple to reason about
- Independent scaling
- Use when: running a standalone web server, worker, or microservice

**Multi-container Pods** (sidecar pattern):
- Multiple containers that MUST run together
- Same lifecycle — start together, die together, scale together
- Use when: containers are genuinely inseparable (a log shipper tailing a specific app's log file, an Envoy proxy injected by a service mesh)

> **Rule of thumb:** If you can imagine deploying the two containers independently and they'd still work, they belong in **separate Pods**. If one literally cannot function without the other on the same machine, consider a multi-container Pod.

### Pod vs Container: The Critical Distinction

| Concept | Container | Pod |
|---------|-----------|-----|
| Created by | Docker / containerd | Kubernetes |
| Has its own IP | Yes (normally) | Yes — shared with all its containers |
| Exists in | Docker namespace | Kubernetes namespace |
| Scheduled by | Docker daemon | Kubernetes scheduler |
| Restarted by | Docker restart policy | Kubernetes kubelet + restartPolicy |
| Monitored by | docker inspect | kubectl describe pod |
| Unit of scaling | N/A — not natively | Pod replica count |

When you `kubectl apply` a Pod, Kubernetes tells the **kubelet** (node agent) to create the containers. The kubelet talks to the **container runtime** (containerd/Docker) to actually start them. You never talk to Docker directly in Kubernetes.

---

## B. Pod Internals

### The Pause Container (Infrastructure Container)

Here is something that surprises most beginners: **every Pod actually contains a hidden container you never defined** — the **pause container** (also called the **infra container**).

```
$ kubectl get pod pod-basic
$ # On the node itself, running docker ps would show:
# k8s_POD_pod-basic_default_xxx  ← this is the pause container
# k8s_nginx_pod-basic_default_xxx ← this is your nginx
```

**Why does the pause container exist?**

The pause container solves a fundamental problem: *how do you share a network namespace between containers?*

Linux network namespaces are created by processes. If container A creates the namespace and container B joins it, then when container A dies, the namespace is destroyed and container B loses its network. This creates a fragile dependency.

The **pause container** is the solution:
1. It starts first and **creates** the network namespace
2. It then immediately pauses (does nothing — literally runs `pause()` syscall)
3. All other containers in the Pod **join** the pause container's namespace
4. Even if your app container crashes and restarts, the pause container keeps the namespace alive
5. The Pod's IP address is stable as long as the pause container lives

```
Pod's network namespace (owned by pause container)
├── pause container       ← creates namespace, holds the IP
├── nginx container       ← joins namespace, listens on :80
└── sidecar container     ← joins namespace, listens on :9090
```

### Shared Network Namespace

Because all containers share the pause container's network namespace:

- They all have **the same IP address**
- They all see the **same network interfaces** (eth0, lo)
- They **cannot** bind to the same port (port conflicts work the same as on a single machine)
- They communicate with each other via `localhost` (127.0.0.1) — no DNS lookup needed

```
# From inside container "nginx" in a multi-container pod:
curl localhost:9090   # reaches the "metrics" container directly
curl localhost:80     # reaches itself
```

### Shared Volumes Within a Pod

Pods can define **volumes** at the Pod level, and individual containers **mount** those volumes at their chosen paths.

```yaml
spec:
  volumes:
  - name: shared-logs          # volume defined at Pod level
    emptyDir: {}               # created fresh when Pod starts, destroyed when Pod ends

  containers:
  - name: app
    volumeMounts:
    - name: shared-logs
      mountPath: /var/log/app  # app writes logs here

  - name: log-shipper
    volumeMounts:
    - name: shared-logs
      mountPath: /logs         # log-shipper reads from same directory
```

The `emptyDir` volume lives on the node's disk. It is created when the Pod is assigned to a node and deleted when the Pod leaves that node.

### Mermaid: Pod Internals

```mermaid
flowchart TD
    subgraph Node["🖥️ Node (Worker Machine)"]
        subgraph Pod["📦 Pod — Single IP: 10.244.1.5"]
            PAUSE["⏸️ pause container\n(holds network namespace)\nIP: 10.244.1.5"]
            APP["🌐 nginx container\nport :80\njoins pause namespace"]
            SIDECAR["📋 logger sidecar\njoins pause namespace"]
            VOL["💾 emptyDir volume\n/var/log/shared"]

            PAUSE -->|"creates namespace\nshares with"| APP
            PAUSE -->|"creates namespace\nshares with"| SIDECAR
            APP -->|"writes logs to"| VOL
            SIDECAR -->|"reads logs from"| VOL
            APP <-->|"localhost communication\n(same netns)"| SIDECAR
        end
    end

    USER["👤 User / Client"]
    USER -->|"10.244.1.5:80"| APP
```

---

## C. Pod Lifecycle

### Pod Phases

A Pod moves through these phases during its lifetime:

| Phase | Meaning |
|-------|---------|
| **Pending** | Pod accepted by the API server but not yet scheduled to a node, or containers are being pulled/started |
| **Running** | Pod has been bound to a node; at least one container is running (or starting/restarting) |
| **Succeeded** | All containers exited with code 0 and will not be restarted |
| **Failed** | All containers have terminated; at least one exited with non-zero code or was killed |
| **Unknown** | Node communication lost — kubelet cannot report pod status |

### Mermaid: Pod Phase State Diagram

```mermaid
stateDiagram-v2
    [*] --> Pending : kubectl apply / Pod created

    Pending --> Running : Scheduled to node\nImage pulled\nContainers started

    Pending --> Failed : Image pull failed permanently\nNode has no capacity

    Running --> Succeeded : All containers exit 0\n(restartPolicy: Never or OnFailure)

    Running --> Failed : Container exits non-zero\n(restartPolicy: Never)

    Running --> Running : Container crashes and restarts\n(restartPolicy: Always or OnFailure)

    Running --> Unknown : Node loses connectivity

    Succeeded --> [*] : Terminal state
    Failed --> [*] : Terminal state

    note right of Pending
        kubectl get pod shows:
        STATUS = Pending
        May show: Unschedulable,
        ContainerCreating,
        Init:0/1
    end note

    note right of Running
        kubectl get pod shows:
        STATUS = Running
        or CrashLoopBackOff
        if restarting rapidly
    end note
```

### What Happens at Each Phase

**Pending:**
1. API server accepts the Pod spec and stores it in etcd
2. Scheduler watches for unscheduled pods, finds this one, selects a node, writes the node assignment back to etcd
3. The kubelet on that node sees the assignment, pulls container images (if not cached)
4. Pod stays Pending during: image pulling, volume mounting, init container execution

**Running:**
1. At least one container is live
2. kubelet runs liveness/readiness probes
3. If a container crashes, kubelet applies the restartPolicy

**Succeeded:**
1. Every container has exited with code 0
2. No more restarts will happen
3. Pod remains visible in `kubectl get pods` with STATUS `Completed`

**Failed:**
1. At least one container exited non-zero (and restartPolicy prevented restart)
2. Pod remains visible with STATUS `Error`

### Container States

Each container within a Pod has its own state:

| Container State | Meaning |
|----------------|---------|
| **Waiting** | Not running yet — pulling image, waiting for init containers, etc. The `reason` field tells you why |
| **Running** | Container process is executing |
| **Terminated** | Container has stopped; `exitCode` and `reason` tell you what happened |

```bash
# See container states:
kubectl describe pod <name>
# Look for the "Containers:" section — each container shows State, Reason, Exit Code
```

### Pod Conditions

Conditions are boolean checks that give finer-grained status than the phase:

| Condition | Meaning |
|-----------|---------|
| `PodScheduled` | Pod has been assigned to a node |
| `Initialized` | All init containers have completed successfully |
| `ContainersReady` | All containers in the Pod are ready |
| `Ready` | Pod is able to serve requests (passes readiness probe) |

```bash
kubectl describe pod <name>
# Look for "Conditions:" table:
# Type              Status
# Initialized       True
# Ready             True
# ContainersReady   True
# PodScheduled      True
```

---

## D. Restart Policies

The `spec.restartPolicy` field controls what the **kubelet** does when a container in the Pod terminates.

> **Important:** restartPolicy applies to ALL containers in the Pod equally. You cannot have different restart policies per container.

### Always (Default)

```yaml
spec:
  restartPolicy: Always
```

- Kubelet restarts the container **regardless of exit code** (0 or non-zero)
- After multiple rapid restarts, kubelet applies **exponential backoff** (10s → 20s → 40s... up to 5 minutes)
- This backoff state is what you see as `CrashLoopBackOff` in `kubectl get pods`
- **Real-world use:** Web servers, APIs, long-running services — anything that should always be running

**Scenario:** An nginx web server crashes due to an OOM error. With `restartPolicy: Always`, kubelet will restart it, and the service resumes (possibly with a new container process).

### OnFailure

```yaml
spec:
  restartPolicy: OnFailure
```

- Kubelet restarts the container **only if it exits with a non-zero exit code**
- If the container exits with code 0 (success), it is NOT restarted
- **Real-world use:** Batch jobs, data processing scripts, database migrations — things that should retry on failure but stop when done

**Scenario:** A database migration script runs, succeeds (exit 0), and the Pod moves to `Succeeded` state. No restart. If the script fails (exit 1), it retries.

### Never

```yaml
spec:
  restartPolicy: Never
```

- Kubelet **never** restarts the container regardless of exit code
- Pod moves to `Succeeded` (exit 0) or `Failed` (non-zero exit) and stays there permanently
- **Real-world use:** One-shot debugging pods, test runner pods, or any task where you want exactly one execution

**Scenario:** You apply a pod that runs `kubectl get pods` and writes the output to a file. You want it to run once. With `Never`, it completes and you can retrieve the output.

### Comparison Table

| Scenario | restartPolicy: Always | restartPolicy: OnFailure | restartPolicy: Never |
|----------|----------------------|--------------------------|---------------------|
| Container exits with code **0** | ♻️ Restart | ✅ No restart (Succeeded) | ✅ No restart (Succeeded) |
| Container exits with code **1** | ♻️ Restart | ♻️ Restart | ❌ No restart (Failed) |
| Container killed (OOMKill) | ♻️ Restart | ♻️ Restart | ❌ No restart (Failed) |
| Typical workload | Web servers, APIs | Batch jobs, cron | One-shot tasks, debug |
| Pod Controller | Deployment, DaemonSet | Job | (bare Pod or Job with parallelism) |
| Final Pod status if exit 0 | Running (restarted) | Succeeded | Succeeded |
| Final Pod status if exit 1 | CrashLoopBackOff | CrashLoopBackOff | Failed |

> **Note:** Kubernetes `Job` resources enforce `restartPolicy: OnFailure` or `Never`. `Deployments` enforce `restartPolicy: Always`. Bare Pods can use any policy.

---

## E. Field-by-Field YAML Guide

Here is a fully annotated Pod manifest. Every field is explained:

```yaml
# ─────────────────────────────────────────────────
# SECTION 1: API Identification
# ─────────────────────────────────────────────────
apiVersion: v1
# Why v1 and not apps/v1?
# Kubernetes organizes its API into groups:
#   - Core group (no group name): uses apiVersion: v1
#     Contains: Pod, Service, ConfigMap, Secret, Namespace, Node, PersistentVolume
#   - Named groups: apps/v1, batch/v1, networking.k8s.io/v1, etc.
#     Contains: Deployment, StatefulSet, DaemonSet, Job, Ingress
# Pod is in the CORE group → apiVersion: v1

kind: Pod
# The type of Kubernetes object being defined.
# Case-sensitive. Must match a known Kind in the API server.

# ─────────────────────────────────────────────────
# SECTION 2: Metadata
# ─────────────────────────────────────────────────
metadata:
  name: my-pod
  # Rules for Pod names:
  # - Must be a valid DNS label: lowercase alphanumeric + hyphens only
  # - Max 253 characters (63 per segment between dots)
  # - Must start and end with alphanumeric character
  # - Must be UNIQUE within the namespace
  # Valid:   my-pod, web-server-1, nginx-prod
  # Invalid: MyPod (uppercase), my_pod (underscore), -pod (starts with hyphen)

  namespace: default
  # The logical partition this Pod belongs to.
  # If OMITTED, defaults to the "default" namespace.
  # kubectl uses your current context's namespace if not specified.
  # Namespaces provide: resource isolation, RBAC boundaries, network policy scope.

  labels:
    app: web-server
    environment: production
    version: "1.0"
  # Labels are KEY=VALUE pairs attached to the object.
  # They are QUERYABLE — you can select objects by label.
  # Labels are how Services find their Pods, Deployments manage Pods,
  # and network policies target Pods.
  # Label keys: optional prefix/name format. prefix: DNS subdomain, max 253 chars.
  # Label values: max 63 chars, must start/end with alphanumeric.
  # Labels are INDEXED by the API server for fast lookups.

  annotations:
    description: "Main web server pod for the checkout service"
    contact: "team-platform@example.com"
    deployment-date: "2024-01-15"
  # Annotations are also KEY=VALUE but:
  # - NOT queryable (you cannot select by annotation)
  # - NOT indexed
  # - Can hold arbitrary data, including large strings or JSON
  # - Used for: documentation, tooling hints, deployment metadata,
  #   CI/CD pipeline info, Prometheus scraping config, etc.
  # Rule: if you need to SELECT objects by it → use a Label
  #       if you just need to STORE metadata → use an Annotation

# ─────────────────────────────────────────────────
# SECTION 3: Spec (Desired State)
# ─────────────────────────────────────────────────
spec:

  # ───── Container list ─────
  containers:
  # Why is this an ARRAY?
  # Because a Pod can have multiple containers (sidecar pattern).
  # Even single-container Pods use the array syntax with one item.

  - name: nginx
    # Must be unique within THIS Pod.
    # Used in: kubectl logs <pod> -c <name>
    #          kubectl exec -it <pod> -c <name> -- sh
    # DNS label rules apply here too.

    image: nginx:1.25
    # Format: [registry/][repository/]name[:tag][@digest]
    # Examples:
    #   nginx:1.25               → Docker Hub official image, tag 1.25
    #   nginx:latest             → (bad practice) always latest, may change
    #   myorg/myapp:v2.1.0      → Docker Hub org image
    #   gcr.io/google-samples/hello-app:1.0  → Google Container Registry
    # Always pin to a specific tag (not latest) in production!

    imagePullPolicy: IfNotPresent
    # Controls WHEN the kubelet pulls the image:
    #
    # Always:        ALWAYS contact the registry to check for a newer digest.
    #                Even if the image is cached locally, it checks.
    #                Use when: using :latest tag, or in CI environments.
    #
    # IfNotPresent:  Pull ONLY if the image is not in the local cache.
    #                Use when: using a pinned tag (e.g., :1.25) in production.
    #                Faster startup; reduces registry load.
    #
    # Never:         NEVER pull from registry. Fail if image not in cache.
    #                Use when: testing with locally built images in Minikube.
    #
    # DEFAULT BEHAVIOR (if field is omitted):
    #   - If tag is "latest" or tag is omitted → Always
    #   - Otherwise → IfNotPresent

    ports:
    - containerPort: 80
      name: http
    # containerPort is INFORMATIONAL ONLY.
    # It does NOT open firewall rules or publish ports.
    # Kubernetes does not enforce it — a container listening on :80
    # would be accessible whether or not containerPort: 80 is listed.
    # It is used as documentation and by tools that need to know
    # which port to route traffic to (e.g., some ingress controllers).
    #
    # hostPort (rarely used): binds the container port directly to the
    # node's IP:port. Avoid — it limits where the Pod can be scheduled.

    command: ["/bin/sh"]
    # Overrides the Docker image's ENTRYPOINT.
    # If you specify command, the image's ENTRYPOINT is IGNORED.
    # If omitted, the image's ENTRYPOINT is used.
    #
    # Docker ENTRYPOINT → Kubernetes command
    # Docker CMD        → Kubernetes args

    args: ["-c", "nginx -g 'daemon off;'"]
    # Overrides the Docker image's CMD.
    # If command is specified, args are passed to that command.
    # If only args is specified (no command), args replace the image CMD
    # but the image ENTRYPOINT is preserved.
    #
    # Summary table:
    # Image ENTRYPOINT | Image CMD | K8s command | K8s args | What runs
    # /ep              | [a, b]    | (none)      | (none)   | /ep a b
    # /ep              | [a, b]    | [/ep2]      | (none)   | /ep2
    # /ep              | [a, b]    | (none)      | [c, d]   | /ep c d
    # /ep              | [a, b]    | [/ep2]      | [c, d]   | /ep2 c d

    env:
    - name: APP_ENV
      value: "production"
    - name: DATABASE_URL
      value: "postgres://db:5432/mydb"
    # Simple literal environment variables.
    # More advanced sources (covered in later modules):
    #   valueFrom.configMapKeyRef  → pull from a ConfigMap
    #   valueFrom.secretKeyRef     → pull from a Secret
    #   valueFrom.fieldRef         → inject Pod metadata (e.g., Pod name, namespace)
    #   valueFrom.resourceFieldRef → inject resource limits/requests

    resources:
      requests:
        cpu: "100m"
        memory: "128Mi"
      # requests = what the SCHEDULER uses to find a node.
      # The scheduler looks for a node with AT LEAST this much FREE capacity.
      # "100m" CPU = 100 millicores = 0.1 of one CPU core.
      # "128Mi" = 128 mebibytes of RAM.
      # The container is GUARANTEED at least this much.
      # If node has 2 CPU, and 10 pods each request 100m, scheduler
      # calculates: 10 × 100m = 1000m = 1 CPU used, 1 CPU remaining.

      limits:
        cpu: "500m"
        memory: "256Mi"
      # limits = maximum the container can consume.
      #
      # CPU LIMIT behavior:
      #   The kernel CPU scheduler throttles (rate-limits) the container.
      #   The process keeps running but gets less CPU time.
      #   You will NOT see an OOM error or crash — just slower performance.
      #   Exceeding CPU limit = throttled (not killed).
      #
      # MEMORY LIMIT behavior:
      #   Linux OOM killer kills the container process.
      #   Container restarts (per restartPolicy).
      #   You WILL see: "OOMKilled" in kubectl describe pod.
      #   Exceeding memory limit = killed (OOMKilled).
      #
      # Best practice: always set both requests and limits.
      # Set limits close to requests for predictable behavior.

  # ───── Pod-level spec fields ─────

  restartPolicy: Always
  # Applies to ALL containers in this Pod.
  # Values: Always (default) | OnFailure | Never
  # See section D for full details.

  terminationGracePeriodSeconds: 30
  # When a Pod is deleted, Kubernetes sends SIGTERM to the container.
  # The container has this many seconds to shut down gracefully
  # (finish in-flight requests, flush buffers, close connections).
  # After the grace period, SIGKILL is sent — the process is force-killed.
  # Default: 30 seconds.
  # Set higher for slow-to-shutdown apps (databases, etc.).
  # Set lower for stateless apps that can terminate quickly.

  nodeName: minikube
  # Hard-code which node this Pod runs on.
  # Bypasses the scheduler entirely — the Pod goes directly to that node.
  # Almost never used in production (inflexible).
  # For learning/debugging only.

  nodeSelector:
    kubernetes.io/arch: amd64
  # Soft constraint: schedule this Pod only on nodes that have
  # these labels. More flexible than nodeName.
  # Covered in detail in later modules (node affinity is even more flexible).
```

---

## F. Multi-Container Pod Patterns

### Sidecar Pattern

The **sidecar** extends or enhances the main container without changing it.

**Use case:** A logging agent runs alongside the application, tailing log files from a shared volume and shipping them to a centralized logging service (e.g., Fluentd + Elasticsearch).

```mermaid
flowchart LR
    subgraph Pod["📦 Pod"]
        APP["🌐 Main App\n(nginx)\n:80\nwrites to\n/var/log/nginx/"]
        SIDECAR["📋 Log Sidecar\n(fluentd)\nreads from\n/var/log/nginx/"]
        VOL["💾 Shared Volume\n/var/log/nginx/"]
        APP -->|"access.log\nerror.log"| VOL
        VOL -->|"tail -f"| SIDECAR
    end
    SIDECAR -->|"ships logs"| ELASTIC["🗄️ Elasticsearch\n(external)"]
    CLIENT["👤 Client"] -->|":80"| APP
```

**Other sidecar examples:**
- Envoy proxy (service mesh) handling TLS, retries, circuit breaking
- A container that rotates secrets from Vault and writes them to a shared volume
- A hot-reload watcher that signals the main app when config changes

### Ambassador Pattern

The **ambassador** acts as a proxy between the main container and the outside world.

**Use case:** The main app connects to `localhost:5432` thinking it's a local database. The ambassador container is a proxy that routes connections to the real database in a different environment (dev/staging/prod). The app code never changes.

```mermaid
flowchart LR
    subgraph Pod["📦 Pod"]
        APP["🌐 Main App\nconnects to\nlocalhost:5432"]
        AMBASSADOR["🔀 Ambassador\n(twemproxy / envoy)\nlistens :5432\nproxies to real DB"]
        APP -->|"localhost:5432\n(same netns)"| AMBASSADOR
    end
    AMBASSADOR -->|"routes to"| DB_PROD["🗄️ Prod DB\n10.0.1.5:5432"]
    AMBASSADOR -->|"or routes to"| DB_TEST["🗄️ Test DB\n10.0.2.5:5432"]
```

**Other ambassador examples:**
- Rate limiting proxy
- An nginx proxy that handles SSL termination before passing to a plain HTTP app
- A service mesh proxy (Linkerd, Istio) auto-injected as an ambassador

### Adapter Pattern

The **adapter** standardizes the output from the main container.

**Use case:** A legacy app outputs logs in a custom format. A monitoring system expects Prometheus metrics. The adapter container reads the custom format and exposes it as `/metrics` in Prometheus format. No changes to the legacy app.

```mermaid
flowchart LR
    subgraph Pod["📦 Pod"]
        APP["🌐 Legacy App\noutputs custom\nstats on :8080/stats"]
        ADAPTER["🔄 Adapter\n(custom exporter)\nreads :8080/stats\nconverts to Prometheus"]
        APP -->|"localhost:8080/stats"| ADAPTER
    end
    ADAPTER -->|"Prometheus format\n:9090/metrics"| PROMETHEUS["📊 Prometheus\n(scrapes /metrics)"]
```

**Other adapter examples:**
- Normalizing log formats from different app versions
- Converting health check formats
- Translating between API versions

---

## G. Init Containers

### What Are Init Containers?

Init containers are **special containers that run before** the main application containers start. They must all complete successfully before any app container begins.

```yaml
spec:
  initContainers:            # ← run FIRST, in order, one at a time
  - name: wait-for-db
    image: busybox:1.36
    command: ['sh', '-c', 'until nc -z db-service 5432; do echo waiting; sleep 2; done']

  containers:                # ← run AFTER all initContainers succeed
  - name: app
    image: myapp:1.0
```

### Key Properties

| Property | Init Containers | Regular Containers |
|----------|----------------|-------------------|
| Run order | Sequential, one at a time | Parallel (all start together) |
| Must complete | Yes (exit 0) | No (they run continuously) |
| If one fails | Pod goes back to Pending, retries | Depends on restartPolicy |
| Share volumes? | Yes — can share with app containers | Yes |
| Share network? | Yes | Yes |
| Liveness probes? | No | Yes |

### Common Use Cases

1. **Wait for a dependency** — check that a database Service is resolvable before starting the app
2. **Pre-populate a volume** — clone a Git repo or download config files into a shared volume
3. **Register with a service registry** — perform a registration step before the app starts serving
4. **Database migrations** — run `alembic upgrade head` before the app server starts

### Mermaid: Init Container Sequence

```mermaid
sequenceDiagram
    participant K8s as Kubernetes
    participant Init1 as Init Container 1\n(wait-for-db)
    participant Init2 as Init Container 2\n(run-migrations)
    participant App as App Container\n(web-server)

    K8s->>Init1: Start init container 1
    Init1-->>K8s: Running... (checking db)
    Init1-->>K8s: Exit 0 ✅ (db is up)
    K8s->>Init2: Start init container 2
    Init2-->>K8s: Running migrations...
    Init2-->>K8s: Exit 0 ✅ (migrations done)
    K8s->>App: Start app container
    App-->>K8s: Running 🚀
```

---

## H. LLM Practice

### Practice Prompt

Copy this prompt into Gemini, ChatGPT, or Claude:

```
I am learning Kubernetes Pods. Please do the following:

1. Generate a complete Kubernetes Pod manifest for a FastAPI application container
   named "fastapi-app" using image "my-org/fastapi:1.0". Include:
   - Resource requests: CPU 200m, Memory 256Mi
   - Resource limits: CPU 1000m, Memory 512Mi
   - Three environment variables: APP_ENV=production, PORT=8000, LOG_LEVEL=info
   - imagePullPolicy: IfNotPresent
   - containerPort: 8000
   - terminationGracePeriodSeconds: 60

2. Explain EVERY field in the manifest you generated — what it does,
   why it matters, and what happens if it is omitted.

3. Tell me: what happens if this pod exceeds its memory limit?
   What happens if it exceeds its CPU limit? Why are they different?

4. How would I add a sidecar container to ship logs? Show the updated YAML
   with an emptyDir shared volume and a busybox sidecar that tails /var/log/app.log.

5. Critique this design: should this FastAPI app run as a bare Pod or inside a Deployment?
   What is the difference in behavior when the node crashes?
```

### Code Review Checklist for Pod YAMLs

Before applying any Pod manifest, check:

- [ ] `apiVersion: v1` (not `apps/v1`)
- [ ] `kind: Pod`
- [ ] `metadata.name` follows DNS label rules (lowercase, hyphens only)
- [ ] Image uses a pinned tag (not `:latest`)
- [ ] `resources.requests` and `resources.limits` are set
- [ ] Memory limit ≥ memory request; CPU limit ≥ CPU request
- [ ] `restartPolicy` matches the workload type (Always for services, OnFailure for jobs)
- [ ] `terminationGracePeriodSeconds` is appropriate for the app's shutdown time
- [ ] Multi-container pods: no port conflicts between containers
- [ ] Environment variables don't hardcode secrets (use Secrets resource instead)
- [ ] `imagePullPolicy: IfNotPresent` for pinned tags (avoid `Always` unless needed)

---

*Next: [Lab 02 — Hands-On Experiments](labs/lab-02-basic-pods.md)*
