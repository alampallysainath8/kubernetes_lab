# Comparison Lab: Scoping, Isolation, and Multi-Namespace Design

Comparing resource scoping models and deciding when to use multiple namespaces vs multiple clusters.

---

## 1. Namespaced vs Cluster-Scoped Objects

| Category | Namespaced Resources (`--namespaced=true`) | Cluster-Scoped Resources (`--namespaced=false`) |
|---|---|---|
| **Workloads** | `Pod`, `ReplicaSet`, `Deployment`, `StatefulSet`, `DaemonSet`, `Job`, `CronJob` | *(None — all workloads belong to a namespace)* |
| **Networking** | `Service`, `Endpoints`, `EndpointSlice`, `Ingress`, `NetworkPolicy` | `IngressClass` |
| **Config & Storage** | `ConfigMap`, `Secret`, `PersistentVolumeClaim` (`PVC`) | `PersistentVolume` (`PV`), `StorageClass` |
| **Security & Governance** | `ServiceAccount`, `Role`, `RoleBinding`, `ResourceQuota`, `LimitRange` | `Namespace`, `ClusterRole`, `ClusterRoleBinding`, `Node` |
| **Deletion Cascade** | Deleted automatically when parent Namespace is deleted | Persist independently even if namespaces are deleted |

---

## 2. Multi-Namespace vs Multi-Cluster Isolation

| Dimension | Multiple Namespaces (Single Cluster) | Multiple Separate Clusters |
|---|---|---|
| **Cost & Resource Overhead** | **Low** (shares Control Plane & Worker Nodes) | **High** (dedicated Control Plane & Nodes per cluster) |
| **API / Control Plane Blast Radius** | **Shared** (if Control Plane upgrades break APIs, all namespaces affected) | **Isolated** (can test K8s upgrade in `dev` cluster safely first) |
| **Default Network Isolation** | ❌ **Open** (requires `NetworkPolicy` to block cross-ns traffic) | ✅ **Physically isolated** |
| **DNS Pattern** | `<svc>.<ns>.svc.cluster.local` | External DNS / LoadBalancers / Service Mesh Federation |
| **Recommended Use** | Dev vs Staging, Microservice teams (Payments vs Orders) | **Strict Production vs Non-Prod**, PCI/HIPAA compliance boundaries |

