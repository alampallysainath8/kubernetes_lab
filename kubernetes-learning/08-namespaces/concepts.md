# Concepts: Kubernetes Namespaces & Resource Scoping

---

## 1. What is a Namespace?

A **Namespace** is a logical partition inside a single Kubernetes cluster. Think of a Kubernetes cluster as an apartment building, and Namespaces as individual apartments inside it:
- Residents inside Apartment A (`dev`) can create a kitchen named `api-svc`.
- Residents inside Apartment B (`prod`) can *also* create a kitchen named `api-svc` without conflicting!
- Everyone still shares the same physical building infrastructure (Worker Nodes, Control Plane, Network Fabric).

### Why Was It Introduced? What Problem Does It Solve?
1. **Preventing Naming Collisions**: Multiple teams or environments (`dev`, `staging`, `prod`) can deploy services with identical names (`redis`, `postgres`, `backend-api`) inside the same cluster.
2. **Access Control (RBAC)**: Administrators can grant developers full admin rights inside `dev` while giving them read-only access inside `prod`.
3. **Resource Governance**: Administrators can attach `ResourceQuota` and `LimitRange` objects per namespace so a runaway `dev` load test cannot starve `prod` of CPU/Memory.

### When to Use / Avoid Namespaces
- **Use Namespaces** to separate teams, projects, or application environments (`dev`, `staging`, `prod`) on shared clusters.
- **Avoid creating thousands of tiny namespaces** (one per pod), and **avoid assuming Namespaces provide strong security or network isolation by default**: by default, Pods in `dev` CAN talk to Pods in `prod` over the network unless you enforce **NetworkPolicies**! Also, for strict compliance or kernel-level blast-radius isolation, separate physical clusters are preferred for true Production vs Sandbox environments.

---

## 2. Default Built-In Namespaces

Every fresh Minikube or Kubernetes cluster comes with four built-in namespaces:

| Namespace | Purpose | Should You Deploy Apps Here? |
|---|---|---|
| **`default`** | The default workspace used when `-n` / `metadata.namespace` is omitted. | Only for quick learning/testing. Avoid in production. |
| **`kube-system`** | Hosts critical control plane & cluster add-on Pods (`coredns`, `kube-apiserver`, `etcd`, `kube-proxy`). | **NEVER** deploy user apps here! |
| **`kube-public`** | Readable by all users (even unauthenticated). Usually holds public cluster info ConfigMaps. | No. |
| **`kube-node-lease`** | Holds lightweight `Lease` heartbeat objects used by Kubelet to report node health. | No (system-managed). |

---

## 3. Namespaced vs. Cluster-Scoped Resources

Not every Kubernetes object belongs to a Namespace!

- **Namespaced Objects** live *inside* a Namespace (must be unique per namespace, deleted if namespace is deleted):
  - `Pod`, `ReplicaSet`, `Deployment`, `Service`, `ConfigMap`, `Secret`, `PersistentVolumeClaim` (`PVC`), `Role`, `Ingress`, `Job`.
- **Cluster-Scoped Objects** exist globally across the entire cluster (have NO namespace):
  - `Node`, `Namespace`, `PersistentVolume` (`PV`), `StorageClass`, `ClusterRole`, `ClusterRoleBinding`.

You can list them anytime in PowerShell:
```powershell
kubectl api-resources --namespaced=true
kubectl api-resources --namespaced=false
```

---

## 4. Cross-Namespace DNS Resolution

Services get a DNS record scoped to their namespace:
```text
<service-name>.<namespace-name>.svc.cluster.local
```

1. **Inside the SAME namespace (`dev` → `dev`)**:
   - Short name works: `http://api-svc`
   - Because `/etc/resolv.conf` inside `dev` Pods automatically includes `search dev.svc.cluster.local svc.cluster.local cluster.local`.
2. **Across DIFFERENT namespaces (`dev` → `prod`)**:
   - Short name `http://api-svc` resolves to **`dev`'s** own `api-svc` (or fails if none exists in `dev`).
   - To reach `prod`'s service from `dev`, you **must** specify the namespace:
     - `http://api-svc.prod` (short cross-ns)
     - `http://api-svc.prod.svc.cluster.local` (full FQDN)

---

## 5. Field-by-Field YAML Breakdown

### Defining a Namespace
```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: dev                 # Must be valid DNS label (lowercase alphanumeric & '-', <= 63 chars)
  labels:
    environment: development
    team: ai-platform
```

### Placing a Resource Inside a Namespace
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend-api
  namespace: dev            # Targets the 'dev' namespace explicitly!
```
> [!TIP]
> **CLI Flag Overrides YAML**: If your YAML omits `metadata.namespace`, `kubectl apply -f file.yaml -n dev` deploys it into `dev`. If your YAML specifies `namespace: prod` AND you pass `-n dev`, `kubectl` throws a namespace mismatch error to protect you from deploying into the wrong environment!

---

## 6. Danger Zone: Deleting a Namespace

> [!CAUTION]
> Running `kubectl delete namespace dev` **cascades and permanently destroys EVERY Pod, Deployment, Service, Secret, ConfigMap, and PVC inside `dev`**! Always inspect `kubectl get all -n <ns>` before deleting a namespace.

