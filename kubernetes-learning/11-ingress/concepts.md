# Concepts: Ingress & Ingress Controllers

---

## 1. Concept Introduction

### What is an Ingress?
In simple terms, an **Ingress** is a smart HTTP/HTTPS traffic router (Layer 7) sitting at the front edge of your cluster. Instead of buying 10 separate cloud LoadBalancers for 10 microservices, you put **one** Ingress Controller at the front door and write routing rules:
- `https://app.company.com/api` → `api-svc:80`
- `https://app.company.com/chat` → `ai-chat-svc:80`
- `https://admin.company.com/` → `admin-svc:80`

### Ingress Resource vs. Ingress Controller (Critical Distinction!)
Beginners often apply an `Ingress` YAML and wonder why nothing happens. Two separate pieces are required:
1. **Ingress Resource (`kind: Ingress`)**: Just a YAML list of routing rules stored in `etcd`. By itself, it does **nothing**.
2. **Ingress Controller** (e.g., `ingress-nginx`, Traefik, HAProxy, Kong, Envoy): An actual Pod running a reverse proxy that watches `Ingress` objects in the API server and dynamically reconfigures itself to route traffic.

In Minikube, you install the NGINX Ingress Controller with:
```powershell
minikube addons enable ingress
```

---

## 2. Component-by-Component YAML Explanation (`networking.k8s.io/v1`)

```yaml
apiVersion: networking.k8s.io/v1   # 1. Stable API group (NOT extensions/v1beta1!)
kind: Ingress                      # 2. Resource kind
metadata:
  name: app-ingress                # 3. Ingress name
  annotations:                     # 4. Controller-specific features (rewrites, CORS, rate limits)
    nginx.ingress.kubernetes.io/rewrite-target: /$2
spec:
  ingressClassName: nginx          # 5. Tells which Ingress Controller handles these rules
  rules:                           # 6. List of host/path routing rules
  - host: api.local.test           # 7. Optional hostname (omit to match any host)
    http:
      paths:
      - path: /v1(/|$)(.*)         # 8. URL path pattern
        pathType: ImplementationSpecific  # 9. Prefix | Exact | ImplementationSpecific
        backend:                   # 10. Target ClusterIP Service
          service:
            name: app-v1-svc       # 11. Must exist in the SAME namespace!
            port:
              number: 80           # 12. Must match the Service's `port` (NOT targetPort!)
```

### `pathType` Options Explained

| `pathType` | Example Rule | Matches `/api`? | Matches `/api/`? | Matches `/api/chat`? | Matches `/apiv2`? |
|---|---|---|---|---|---|
| **`Exact`** | `/api` | ✅ Yes | ❌ No | ❌ No | ❌ No |
| **`Prefix`** | `/api` | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No (path-element match!) |
| **`ImplementationSpecific`** | `/api(/\|$)(.*)` | Depends on controller regex | Depends on controller | Depends on controller | Depends on controller |

---

## 3. Common Ingress HTTP Errors & Root Causes

| HTTP Status | Meaning | Most Likely Fix |
|---|---|---|
| **`404 Not Found`** (from nginx) | Ingress Controller received request, but no `host`/`path` rule matched | Check `Host` header, `path`, and `ingressClassName: nginx`. |
| **`502 Bad Gateway`** | Ingress reached Pod, but app crashed or returned invalid response | Check Pod logs and verify container health. |
| **`503 Service Temporarily Unavailable`** | Rule matched, but backend Service either **does not exist** or has **0 Ready Endpoints** | Run `kubectl get svc,endpoints <name>` and check Service selector + Pods. |
| **Connection timed out** (Windows) | Trying to hit `minikube ip` directly on Docker driver | Run `minikube tunnel` in an elevated PowerShell window and target `127.0.0.1`. |

