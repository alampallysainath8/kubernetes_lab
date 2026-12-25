# 📚 Kubernetes Glossary

> **40+ essential terms** — each with a simple definition, a technical definition, and a concrete example.

---

## How to Use This Glossary

Each entry has three parts:
- **Simple definition** — plain English, no jargon
- **Technical definition** — precise and complete
- **Example** — concrete illustration

Terms are grouped by category for easier learning.

---

## 🏗️ Cluster Fundamentals

### Cluster
**Simple:** A group of machines that Kubernetes manages together as one system.  
**Technical:** A set of machines (physical or virtual) consisting of at least one Control Plane node and one or more Worker Nodes, coordinated by the Kubernetes control plane to run containerized workloads.  
**Example:** Your Minikube setup creates a single-node cluster where one VM acts as both the control plane and the worker.

---

### Node
**Simple:** A single machine (VM or physical server) in a Kubernetes cluster.  
**Technical:** A Node is a worker machine in Kubernetes. Each Node runs Pods and contains the services necessary to run those Pods: the Kubelet, kube-proxy, and a container runtime. Nodes register themselves with the API Server.  
**Example:** `kubectl get nodes` shows all nodes. A Minikube cluster has one node named `minikube`.

---

### Namespace
**Simple:** A virtual partition inside a cluster — like a folder that keeps resources separated.  
**Technical:** A Namespace provides a mechanism for isolating groups of resources within a single cluster. Resource names must be unique within a Namespace but can repeat across Namespaces. Namespaces are a scope for resource quotas and RBAC policies.  
**Example:** You could have a `dev` namespace and a `prod` namespace on the same cluster, each with their own nginx Deployment.

---

### Pod
**Simple:** The smallest deployable unit in Kubernetes — it wraps one or more containers.  
**Technical:** A Pod is a group of one or more containers sharing the same network namespace (same IP, same ports), the same IPC namespace, and optionally the same PID namespace. Pods are ephemeral; they are created, run, and destroyed. They are not restarted in-place — a new Pod is created with a new IP.  
**Example:** An nginx Pod contains one container running the `nginx:1.25` image. A sidecar Pod contains two containers: the main app and a log-shipping container.

---

### Label
**Simple:** A key-value tag you attach to Kubernetes objects for identification and grouping.  
**Technical:** Labels are arbitrary key-value pairs (`app: nginx`, `env: prod`) attached to Kubernetes objects. They are used by selectors to identify groups of objects. Labels are not unique — many objects can share the same label.  
**Example:** `app: nginx` and `tier: frontend` are common labels on Pods. Services use `selector: { app: nginx }` to route traffic to all Pods with that label.

---

### Selector
**Simple:** A filter that uses labels to identify which objects to target.  
**Technical:** A label selector is a logical expression over label key-value pairs that identifies a set of objects. There are two types: equality-based (`app=nginx`) and set-based (`env in (dev, staging)`).  
**Example:** A Service with `selector: { app: web }` routes traffic to all running Pods that have the label `app: web`.

---

### Annotation
**Simple:** Metadata attached to objects that is not used for selection — it's for humans and tools.  
**Technical:** Annotations are arbitrary non-identifying key-value metadata attached to objects. Unlike labels, annotations are not used for selection. They can store larger values (URLs, build info, descriptions, tool-specific configuration).  
**Example:** `kubectl.kubernetes.io/last-applied-configuration` is an annotation `kubectl` adds automatically. You might add `annotation: "Owned by platform team; contact Slack #platform"`.

---

## 🚀 Workloads

### Deployment
**Simple:** A controller that manages a set of identical Pods and handles rolling updates and rollbacks.  
**Technical:** A Deployment is an API object that provides declarative updates for Pods and ReplicaSets. You describe the desired state; the Deployment Controller changes the actual state to match. It manages a ReplicaSet under the hood and can perform rolling updates, roll back to previous revisions, and scale.  
**Example:** `kubectl create deployment nginx --image=nginx:1.25 --replicas=3` creates a Deployment that keeps 3 nginx Pods running at all times.

---

### ReplicaSet
**Simple:** A controller that ensures a specific number of identical Pods are always running.  
**Technical:** A ReplicaSet maintains a stable set of replica Pods running at any given time. It is defined with a selector to identify which Pods it manages and a template to create new Pods when needed. Normally managed by a Deployment — you rarely create ReplicaSets directly.  
**Example:** A ReplicaSet with `replicas: 3` will create a third Pod if one crashes, and delete the extra if you accidentally have 4.

---

### StatefulSet
**Simple:** Like a Deployment, but for stateful applications that need stable, persistent identities.  
**Technical:** A StatefulSet manages a set of Pods with guaranteed ordering and unique, persistent identities (stable network hostnames and persistent storage). Pods are named `<name>-0`, `<name>-1`, etc. and are created/deleted in order.  
**Example:** A PostgreSQL StatefulSet with 3 replicas creates pods `postgres-0`, `postgres-1`, `postgres-2`, each with its own PersistentVolumeClaim.

---

### DaemonSet
**Simple:** Ensures one copy of a Pod runs on every Node (or a subset of nodes) in the cluster.  
**Technical:** A DaemonSet ensures that all (or some) Nodes run a copy of a Pod. As Nodes are added to the cluster, Pods are added to them. As Nodes are removed, those Pods are garbage collected. Used for node-level services like log collectors and monitoring agents.  
**Example:** Fluentd or Datadog agents typically run as DaemonSets so every node's logs are collected.

---

### Job
**Simple:** Runs a container to completion — perfect for batch tasks.  
**Technical:** A Job creates one or more Pods and ensures that a specified number of them successfully terminate. When the specified number of successful completions is reached, the Job is complete. Pods are not deleted automatically — they remain for log inspection.  
**Example:** A Job that runs `python db-migrate.py` once and exits with code 0 is marked `Completed`.

---

### CronJob
**Simple:** A Job that runs on a schedule, like a cron task in Linux.  
**Technical:** A CronJob creates Jobs on a repeating schedule defined using standard cron syntax. It manages the lifecycle of its Jobs, optionally limiting how many completed/failed Jobs to keep.  
**Example:** `schedule: "0 2 * * *"` runs a backup Job every night at 2 AM.

---

### Init Container
**Simple:** A container that runs and must complete successfully before the main containers start.  
**Technical:** Init containers are specialized containers that run before app containers in a Pod. They run to completion in sequence (each must succeed before the next starts). They can contain utilities or setup scripts not desired in the app image.  
**Example:** An init container that runs `until nc -z db-service 5432; do sleep 1; done` to wait for the database to be ready before the main app starts.

---

### Sidecar Container
**Simple:** A helper container that runs alongside the main container in the same Pod.  
**Technical:** A sidecar is a design pattern where a secondary container augments the main container. They share the same network namespace (can communicate via localhost) and can share volumes. Common uses: log shippers, proxies (Envoy in service meshes), secret injectors.  
**Example:** An nginx container + a Fluentd sidecar. Fluentd reads nginx's log files from a shared volume and ships them to Elasticsearch.

---

## 🌐 Networking

### Service
**Simple:** A stable network endpoint that routes traffic to a group of Pods — even as Pods come and go.  
**Technical:** A Service is an abstraction that defines a logical set of Pods (via label selector) and a policy to access them. It provides a stable ClusterIP and DNS name. kube-proxy implements Service routing using iptables or IPVS rules.  
**Example:** A Service named `web-service` with `selector: { app: web }` gets a stable IP. Even if the 3 backing Pods restart with new IPs, the Service IP stays the same.

---

### ClusterIP
**Simple:** The default Service type — only reachable from within the cluster.  
**Technical:** ClusterIP allocates a cluster-internal IP address for the Service. It is only accessible from within the cluster. DNS resolves `<service-name>.<namespace>.svc.cluster.local` to this IP.  
**Example:** A database Service should use ClusterIP — only your app Pods should reach it, not external users.

---

### NodePort
**Simple:** A Service type that opens a port on every Node, making the Service reachable from outside the cluster.  
**Technical:** NodePort exposes the Service on each Node's IP at a static port (default range: 30000–32767). External traffic reaching `<NodeIP>:<NodePort>` is forwarded to the Service.  
**Example:** `kubectl expose deployment nginx --type=NodePort --port=80` lets you access nginx at `http://<minikube-ip>:<node-port>`.

---

### LoadBalancer
**Simple:** A Service type that provisions a cloud load balancer (on cloud providers) to expose the Service externally.  
**Technical:** LoadBalancer extends NodePort and requests an external IP from the cloud provider's load balancer service (ELB on AWS, Cloud Load Balancer on GCP). On Minikube, use `minikube tunnel` to simulate this.  
**Example:** `kubectl expose deployment web --type=LoadBalancer --port=80` on GKE provisions a GCP load balancer with a public IP.

---

### Ingress
**Simple:** An API object that manages HTTP/HTTPS routing into the cluster — like a smart reverse proxy.  
**Technical:** Ingress exposes HTTP and HTTPS routes from outside the cluster to Services within the cluster. Traffic routing is controlled by rules defined on the Ingress resource. Requires an Ingress Controller (e.g., NGINX Ingress Controller) to actually implement the rules.  
**Example:** An Ingress with two rules: `host: api.example.com → api-service:80` and `host: app.example.com → web-service:80`.

---

### NetworkPolicy
**Simple:** Firewall rules for Pods — controls which Pods can talk to which Pods.  
**Technical:** A NetworkPolicy is a specification of how groups of Pods are allowed to communicate with each other and other network endpoints. NetworkPolicies are implemented by the network plugin (CNI). By default, all Pod-to-Pod traffic is allowed.  
**Example:** A NetworkPolicy that only allows the `web` Pods to reach the `db` Pods on port 5432, blocking all other traffic to the database.

---

## ⚙️ Configuration

### ConfigMap
**Simple:** A key-value store for non-sensitive configuration data that Pods can consume.  
**Technical:** A ConfigMap stores configuration data as key-value pairs. Pods can consume ConfigMaps as environment variables, command-line arguments, or as configuration files in a volume. ConfigMaps are not encrypted — do not use them for sensitive data.  
**Example:** `DATABASE_HOST: db-service`, `LOG_LEVEL: debug`, or an entire `nginx.conf` file stored as a ConfigMap.

---

### Secret
**Simple:** Like a ConfigMap but for sensitive data — stored encoded (base64) in etcd.  
**Technical:** A Secret stores sensitive data such as passwords, OAuth tokens, and SSH keys. Secrets are stored in etcd as base64-encoded data (not encrypted by default; use etcd encryption at rest for production). Pods consume Secrets as env vars or volume-mounted files.  
**Example:** `DB_PASSWORD: c2VjcmV0cGFzc3dvcmQ=` (base64 for "secretpassword"). The Pod sees the decoded value.

---

### Taint
**Simple:** A marker on a Node that repels certain Pods from being scheduled there.  
**Technical:** A Taint is a property of a Node that prevents Pods from being scheduled on it unless the Pod has a matching Toleration. Taints have three effects: `NoSchedule` (don't schedule here), `PreferNoSchedule` (avoid if possible), `NoExecute` (evict already-running Pods).  
**Example:** Control plane nodes have `node-role.kubernetes.io/control-plane:NoSchedule` to prevent user workloads from running there.

---

### Toleration
**Simple:** A Pod's declaration that it can tolerate (ignore) a Node's taint.  
**Technical:** A Toleration allows a Pod to be scheduled on a Node with a matching Taint. Tolerations are defined in the Pod spec and match Taints by key, operator, value, and effect.  
**Example:** A system monitoring Pod with `toleration: { key: "node-role.kubernetes.io/control-plane", effect: "NoSchedule" }` can run on the control plane node.

---

### Affinity
**Simple:** Rules that influence which Nodes a Pod prefers or requires.  
**Technical:** Affinity/anti-affinity expands label selectors with richer matching. `nodeAffinity` controls Node selection. `podAffinity` and `podAntiAffinity` control co-location or distribution of Pods relative to other Pods. Rules can be `required` (hard) or `preferred` (soft).  
**Example:** `podAntiAffinity: required: { app: web }` ensures web Pods are spread across different Nodes (no two on the same Node).

---

## 💾 Storage

### PersistentVolume (PV)
**Simple:** A piece of storage in the cluster, pre-provisioned by an admin or dynamically by a StorageClass.  
**Technical:** A PersistentVolume is a cluster-level resource representing a piece of physical or cloud storage (NFS, iSCSI, AWS EBS, GCP PD, etc.). PVs have a lifecycle independent of any individual Pod. They are created by admins (static provisioning) or dynamically by StorageClasses.  
**Example:** A 10Gi PersistentVolume backed by a GCP Persistent Disk that can be claimed by any Pod needing persistent storage.

---

### PersistentVolumeClaim (PVC)
**Simple:** A Pod's request for storage — Kubernetes finds a matching PV and binds them.  
**Technical:** A PVC is a request for storage by a user. It specifies size, access modes, and optionally a StorageClass. Kubernetes binds a PVC to a PV that satisfies its requirements. The PVC is then mounted into a Pod as a volume.  
**Example:** A Pod with a PVC requesting `10Gi` with `ReadWriteOnce` access mode gets bound to a matching PV.

---

### StorageClass
**Simple:** A template for dynamically creating PersistentVolumes on demand.  
**Technical:** A StorageClass provides a way to describe different "classes" of storage (fast SSD, slow HDD, replicated). When a PVC references a StorageClass, the cluster's volume provisioner dynamically creates a PV matching the request. Each cloud provider has its own provisioner.  
**Example:** `storageClassName: standard` on Minikube uses the hostpath provisioner to create a PV from the host filesystem.

---

## 🔐 Security & Identity

### ServiceAccount
**Simple:** A Kubernetes identity for Pods — controls what the Pod can do via the API.  
**Technical:** A ServiceAccount provides an identity for processes running in a Pod. The ServiceAccount's credentials (a JWT token) are automatically mounted into the Pod at `/var/run/secrets/kubernetes.io/serviceaccount/token`. Combined with RBAC, ServiceAccounts control what API operations the Pod can perform.  
**Example:** A CI/CD pipeline Pod with a ServiceAccount that has RBAC permissions to create Deployments but not delete Namespaces.

---

### RBAC (Role-Based Access Control)
**Simple:** A system to define who can do what to which resources in Kubernetes.  
**Technical:** RBAC is an authorization mechanism in Kubernetes that regulates access to API resources based on the roles of individual users or service accounts. It uses four API objects: Role, ClusterRole, RoleBinding, ClusterRoleBinding.  
**Example:** A developer ServiceAccount with a Role allowing `get`, `list`, `watch` on Pods but not `delete` or `create`.

---

### Role
**Simple:** A set of permissions (verbs on resources) scoped to a single Namespace.  
**Technical:** A Role defines a set of permissions within a particular Namespace. It specifies which API groups, resources, and verbs (get, list, watch, create, update, patch, delete) are allowed. Roles are namespace-scoped.  
**Example:** `Role: pod-reader` allows `get`, `list`, `watch` on Pods in the `production` namespace.

---

### RoleBinding
**Simple:** Grants the permissions defined in a Role to a user, group, or ServiceAccount.  
**Technical:** A RoleBinding grants the permissions defined in a Role to a user, group, or set of ServiceAccounts. It binds the subject (who) to the role (what permissions) within the same Namespace as the RoleBinding.  
**Example:** A RoleBinding that grants `pod-reader` Role to `developer-serviceaccount` in the `production` namespace.

---

## 📊 Scaling & Performance

### HPA (HorizontalPodAutoscaler)
**Simple:** Automatically scales the number of Pod replicas based on CPU usage, memory, or custom metrics.  
**Technical:** The HPA automatically scales the number of Pods in a Deployment, ReplicaSet, or StatefulSet based on observed CPU utilization or custom metrics. It polls the Metrics Server every 15 seconds and adjusts replica count within configured min/max bounds.  
**Example:** HPA targeting 50% CPU: if 3 Pods average 80% CPU, HPA scales up to 5 Pods. If they drop to 20%, HPA scales down to 2.

---

### VPA (VerticalPodAutoscaler)
**Simple:** Automatically adjusts CPU and memory requests/limits for Pods based on actual usage.  
**Technical:** VPA adjusts the resource requests (and optionally limits) of containers based on historical usage data. VPA can operate in recommendation-only mode (you apply changes manually) or auto mode (restarts Pods with new resource settings).  
**Example:** A container originally set to `request: 100m CPU` but always using 300m gets VPA recommendation to request `350m CPU`.

---

## 🏥 Health & Reliability

### Probe (Liveness, Readiness, Startup)
**Simple:** A health check that Kubernetes runs against your container to know if it's alive and ready.  
**Technical:** Probes are periodic diagnostic checks performed by the Kubelet:
- **Liveness probe**: Is the container alive? If this fails, the container is restarted.
- **Readiness probe**: Is the container ready to serve traffic? If this fails, the Pod is removed from Service endpoints.
- **Startup probe**: Has the container started? Used for slow-starting apps; delays liveness checks until startup succeeds.
Probes support: HTTP GET, TCP socket, and exec (run a command).  
**Example:** A liveness probe that does `GET /healthz` every 10 seconds. If it fails 3 times, the container is restarted.

---

### QoS (Quality of Service) Classes
**Simple:** A priority class Kubernetes assigns to Pods based on their resource configuration.  
**Technical:** Kubernetes assigns QoS classes to Pods to decide eviction priority under resource pressure:
- **Guaranteed**: Every container has equal `request` and `limit` for CPU and memory — highest priority, last to be evicted.
- **Burstable**: At least one container has resource requests but limits differ — medium priority.
- **BestEffort**: No resource requests or limits set — lowest priority, evicted first.  
**Example:** A Pod with `request: 500m cpu, limit: 500m cpu` (same) gets `Guaranteed` QoS.

---

### LimitRange
**Simple:** Sets default and maximum resource limits for containers in a Namespace.  
**Technical:** A LimitRange object in a Namespace enforces minimum, maximum, and default resource constraints for containers. If a container is created without resource requests/limits, the LimitRange's defaults apply automatically.  
**Example:** A LimitRange in `dev` namespace: containers get default `0.1 CPU / 128Mi` requests and max `1 CPU / 512Mi` limits.

---

### ResourceQuota
**Simple:** A total budget for resources allowed in a Namespace.  
**Technical:** ResourceQuota sets aggregate resource limits for a Namespace: total CPU and memory across all Pods, number of Pods, Services, ConfigMaps, PVCs, etc. Requests that would exceed the quota are rejected.  
**Example:** A `production` namespace quota: max 50 Pods, 100 CPU cores total, 200Gi memory total.

---

## 🔧 Control Plane Details

### Kubelet
**Simple:** The agent running on every Node that makes sure containers are running as specified.  
**Technical:** The Kubelet is a node-level agent that watches the API Server for PodSpecs assigned to its Node. It instructs the container runtime to start/stop containers, runs health probes, mounts volumes, and reports status back to the API Server.  
**Example:** When you `kubectl apply` a Pod assigned to `worker-node-1`, the Kubelet on that node reads the PodSpec and tells containerd to pull the image and start the container.

---

### kube-proxy
**Simple:** Maintains network rules on each Node so that Service traffic is correctly routed to Pods.  
**Technical:** kube-proxy is a network proxy that runs on each Node. It watches the API Server for Service and Endpoints changes and programs iptables (or IPVS) rules to redirect traffic sent to Service IPs to the correct Pod IPs.  
**Example:** When a request hits `ClusterIP:80`, kube-proxy's iptables rule load-balances it to one of the backing Pod IPs on port 8080.

---

### etcd
**Simple:** The database where all Kubernetes cluster state is stored.  
**Technical:** etcd is a distributed, strongly consistent key-value store using the Raft consensus algorithm. It stores all Kubernetes API objects. Only the API Server communicates with etcd directly. For high availability, etcd runs as a cluster of 3 or 5 nodes.  
**Example:** Every `kubectl apply` ultimately results in a write to etcd. Every `kubectl get` ultimately reads from etcd (via API Server cache).

---

### API Server
**Simple:** The front door to Kubernetes — all operations go through it.  
**Technical:** `kube-apiserver` is the central API management component. It validates and configures data for API objects, serves the REST API over HTTPS, enforces admission control, and is the only component that reads/writes to etcd. It is stateless and horizontally scalable.  
**Example:** `kubectl get pods` sends a GET request to the API Server, which queries etcd and returns the result.

---

### Scheduler
**Simple:** Decides which Node each new Pod should run on.  
**Technical:** The `kube-scheduler` watches for unscheduled Pods (those without a `nodeName`) and selects the optimal Node using a two-phase process: filtering (removes unsuitable nodes) and scoring (ranks remaining nodes). It then writes the chosen nodeName to the Pod spec.  
**Example:** A new Pod requiring 2Gi memory — the Scheduler skips nodes with <2Gi available, then scores the rest by available capacity, spreading, and locality.

---

### Controller Manager
**Simple:** Runs all the built-in controllers that keep the cluster in its desired state.  
**Technical:** `kube-controller-manager` is a single binary running multiple controllers as goroutines. Each controller watches specific resources via the API Server and reconciles current state to match desired state. Includes: Node Controller, ReplicaSet Controller, Deployment Controller, Job Controller, Namespace Controller, and many more.  
**Example:** When a Pod with `restartPolicy: Always` exits, the ReplicaSet Controller detects the shortage and creates a replacement Pod.

---

### CRD (CustomResourceDefinition)
**Simple:** A way to extend the Kubernetes API with your own custom resource types.  
**Technical:** A CRD allows you to define custom Kubernetes resources (e.g., `kind: MySQLCluster`) that behave like built-in resources. You write a schema, register it as a CRD, and then manage your custom resources with standard `kubectl` commands. Custom controllers (Operators) watch and reconcile these custom resources.  
**Example:** The Prometheus Operator defines CRDs like `kind: PrometheusRule` and `kind: ServiceMonitor` that configure Prometheus declaratively.
