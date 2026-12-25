# Comparison Lab: Labels, Selectors, and Metadata

This document provides comparative analyses of selector styles, metadata types, and their behavioral impacts.

---

## 1. Equality-Based vs Set-Based Selectors

| Capability | Equality-Based Selectors | Set-Based Selectors |
|---|---|---|
| **Operators** | `=`, `==`, `!=` | `in`, `notin`, `exists`, `!` (does not exist) |
| **CLI Syntax** | `-l tier=frontend,env=prod` | `-l 'tier in (frontend,api),env notin (dev)'` |
| **YAML Spec Key** | `matchLabels` | `matchExpressions` |
| **Support in Services** | Supported (standard `spec.selector`) | Limited (standard Services only support equality mapping) |
| **Support in Deployments / ReplicaSets** | Supported via `matchLabels` | Supported via `matchExpressions` |
| **Support in Job / NetworkPolicy / HPA** | Supported | Supported |
| **Expressiveness** | Simple, 1-to-1 exact key-value match | High: allows union, exclusion, presence checks |

---

## 2. Labels vs Annotations: Decision Matrix

When should you use which?

```mermaid
flowchart TD
    Q1{"Does a Kubernetes controller or CLI filter need to query this?"}
    Q1 -- Yes --> UseLabel["Use a LABEL (metadata.labels)<br/>Limit: 63 chars, strict alphanumeric"]
    Q1 -- No --> Q2{"Is it an audit log, build timestamp, or large config blob?"}
    Q2 -- Yes --> UseAnnot["Use an ANNOTATION (metadata.annotations)<br/>Limit: 256 KB total object size"]
    Q2 -- No --> Q3{"Is it used by third-party tools like Prometheus or Ingress controllers?"}
    Q3 -- Yes --> UseAnnot
    Q3 -- No --> UseAnnot
```

---

## 3. Label Selector Matching Scenarios

Evaluate how different queries match against a fleet of Pods:

### Fleet Composition:
- **Pod A**: `app: web`, `tier: frontend`, `env: prod`, `canary: true`
- **Pod B**: `app: web`, `tier: frontend`, `env: dev`
- **Pod C**: `app: web`, `tier: backend`, `env: prod`
- **Pod D**: `app: auth`, `tier: backend`, `env: prod`

### Query Matrix:

| Query Expression | Matching Pods | Reason |
|---|---|---|
| `app=web` | Pod A, Pod B, Pod C | All three possess `app: web`. |
| `app=web,env=prod` | Pod A, Pod C | AND logic requires both keys to match. |
| `tier in (frontend, backend)` | Pod A, Pod B, Pod C, Pod D | Matches any pod whose `tier` is either frontend or backend. |
| `canary` | Pod A | Only Pod A has the key `canary` present. |
| `!canary` | Pod B, Pod C, Pod D | Pods lacking the `canary` label key entirely. |
| `tier=frontend,env!=prod` | Pod B | Frontend tier, but environment is not prod. |
| `app=shop` | *None* | No pod has `app: shop`. Returns empty. |

