# Diagrams: Ingress Traffic Flow

Visual guide showing how external HTTP/HTTPS requests travel through an Ingress Controller to internal `ClusterIP` Services and Pods.

---

## 1. Ingress → Service → Pod Routing Flow

```mermaid
flowchart LR
    User["External Client<br/>(Browser / PowerShell)"]
    LB["LoadBalancer / minikube tunnel<br/>(127.0.0.1:80 / 443)"]
    IC["NGINX Ingress Controller Pod<br/>(Reads Ingress rules & TLS Secret)"]

    subgraph Internal ClusterIP Services
        S1["Service: app-v1-svc:80<br/>(ClusterIP)"]
        S2["Service: app-v2-svc:80<br/>(ClusterIP)"]
    end

    subgraph Backend Pods
        P1["Pod: app-v1"]
        P2["Pod: app-v2"]
    end

    User --> LB --> IC
    IC -->|"Path /v1 or Host v1.local.test"| S1 --> P1
    IC -->|"Path /v2 or Host v2.local.test"| S2 --> P2
```

