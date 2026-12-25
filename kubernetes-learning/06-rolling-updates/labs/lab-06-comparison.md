# Comparison Lab: Surge Strategies and Rollout Trade-offs

Detailed matrix comparing different `maxSurge` and `maxUnavailable` combinations.

---

## 1. RollingUpdate Parameter Trade-Off Matrix

Assuming a baseline deployment of **4 replicas**:

| `maxSurge` | `maxUnavailable` | Min Pods Available | Max Total Pods | Rollout Speed | Resource Cost | Best Used For |
|---|---|---|---|---|---|---|
| `1` | `1` (Default-like) | 3 (75%) | 5 (+25%) | Moderate | Low | Standard internal microservices |
| `0` | `1` | 3 (75%) | 4 (+0%) | Slower | **Zero extra CPU/RAM** | Tight resource constraints (bare metal, edge, fixed quota) |
| `1` | `0` | **4 (100%)** | 5 (+25%) | Moderate | Low | **Mission-critical customer-facing APIs** |
| `2` | `0` | **4 (100%)** | 6 (+50%) | **Fast** | Moderate | Fast releases with guaranteed full throughput |
| `50%` | `50%` | 2 (50%) | 6 (+50%) | **Very Fast** | High | Development / staging non-critical test environments |
| `0` | `0` | **INVALID** | **INVALID** | N/A | N/A | **Forbidden by Kubernetes API** (Deadlock) |

---

## 2. Decision Tree: Choosing Your Rollout Configuration

```mermaid
flowchart TD
    Q1{"Can user traffic tolerate ANY capacity reduction during updates?"}
    Q1 -- "NO (100% capacity required)" --> Q2{"Does the cluster have free CPU/RAM overhead?"}
    Q2 -- Yes --> Opt1["Set maxUnavailable: 0<br/>Set maxSurge: 1 or 2<br/>(Best production practice)"]
    Q2 -- No --> Warning["Increase cluster node capacity or reduce baseline replicas first!"]

    Q1 -- "YES (e.g. 75% traffic is acceptable briefly)" --> Q3{"Is cluster capacity strictly limited?"}
    Q3 -- Yes --> Opt2["Set maxSurge: 0<br/>Set maxUnavailable: 1<br/>(Never exceeds budget)"]
    Q3 -- No --> Opt3["Use standard defaults<br/>maxSurge: 25%<br/>maxUnavailable: 25%"]
```

