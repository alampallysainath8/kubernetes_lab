# Comparison Lab: Deployment Architectures and Strategies

Detailed comparative analysis of deployment objects and deployment update strategies.

---

## 1. Workload Controller Comparison

| Dimension | Standalone Pod | ReplicaSet | Deployment | StatefulSet (Preview) | DaemonSet (Preview) |
|---|---|---|---|---|---|
| **API Group** | `v1` | `apps/v1` | `apps/v1` | `apps/v1` | `apps/v1` |
| **Self-Healing** | ❌ None | ✅ Recreates pods | ✅ Recreates pods | ✅ Recreates pods | ✅ Recreates pods |
| **Scaling** | ❌ Manual | ✅ Declarative | ✅ Declarative | ✅ Declarative | ❌ 1 per node |
| **Rolling Updates** | ❌ None | ❌ None | ✅ Automated | ✅ Ordered (N to 0) | ✅ Node-by-node |
| **Rollback Support** | ❌ None | ❌ None | ✅ Integrated | ✅ Integrated | ✅ Integrated |
| **Primary Use Case** | Diagnostics | Rare direct use | **Stateless apps** | Databases, Kafka | Logging, Monitoring agents |

---

## 2. Deployment Strategies: RollingUpdate vs Recreate

```mermaid
flowchart TD
    subgraph RollingUpdate Strategy
        R1["Time 0: 3 old pods active"] --> R2["Time 1: Start 1 new pod, terminate 1 old pod (2 old, 1 new)"]
        R2 --> R3["Time 2: Start 2nd new pod, terminate 2nd old pod (1 old, 2 new)"]
        R3 --> R4["Time 3: Start 3rd new pod, terminate last old pod (3 new active)"]
        R4 --> RSuccess["Result: Zero Downtime!"]
    end

    subgraph Recreate Strategy
        RC1["Time 0: 2 old pods active"] --> RC2["Time 1: Terminate ALL old pods simultaneously (0 pods running)"]
        RC2 --> RCDown["DOWNTIME WINDOW: App is offline"]
        RCDown --> RC3["Time 2: Start ALL new pods from scratch"]
        RC3 --> RCSuccess["Result: New pods active"]
    end
```

### Strategy Comparison Matrix:

| Metric | `RollingUpdate` | `Recreate` |
|---|---|---|
| **Downtime** | **Zero downtime** | **Guaranteed downtime** during swap |
| **Resource Overhead** | Requires temporary extra cluster capacity (for new pods before old terminate) | Zero extra capacity needed (old pods freed first) |
| **Simultaneous Versions** | Dual versions run concurrently for a short window | Only one version ever runs at any point in time |
| **Database Schema Migrations** | Requires backward-compatible schema (v1 and v2 both work) | Can handle breaking schema migrations |
| **Default in Kubernetes?** | **Yes** | No |

