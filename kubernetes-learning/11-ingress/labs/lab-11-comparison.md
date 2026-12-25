# Comparison Lab: NodePort vs LoadBalancer vs Ingress

| Dimension | `NodePort` | `LoadBalancer` | `Ingress` (L7) |
|---|---|---|---|
| **Layer** | L4 (TCP/UDP) | L4 (TCP/UDP) | **L7 (HTTP/HTTPS)** |
| **Ports** | High ports (`30000–32767`) | Any port (`80`, `443`) | Standard `80` / `443` |
| **Path/Host Routing?** | ❌ No | ❌ No | ✅ Yes (`/api`, `app.example.com`) |
| **TLS Termination?** | ❌ App must handle TLS | Optional (cloud-dependent) | ✅ Built-in via `kubernetes.io/tls` Secret |
| **Cost for 10 Microservices** | 10 open node ports | 10 cloud LoadBalancers ($$$) | **1 LoadBalancer** in front of Ingress Controller ($) |
| **Production Recommendation** | Rarely used directly | In front of Ingress or non-HTTP TCP | **Standard for HTTP/HTTPS APIs & web apps** |

