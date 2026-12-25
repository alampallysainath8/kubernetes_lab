# Diagrams: Kubernetes Service Networking & Traffic Flows

Visual explanations of how Services route traffic from internal Pods and external users to dynamic backend Pods.

---

## 1. Service → Endpoints → Pod Relationship

```mermaid
flowchart LR
    Client["Client Pod<br/>curl http://web-svc"] -->|"1. DNS Lookup"| DNS["CoreDNS<br/>web-svc -> 10.96.10.25"]
    Client -->|"2. Connect 10.96.10.25:80"| KP["kube-proxy (iptables/IPVS)<br/>Watches Endpoints"]

    subgraph Control Plane Tracking
        SVC["Service: web-svc<br/>ClusterIP: 10.96.10.25<br/>Selector: app=web, tier=backend"]
        EP["Endpoints / EndpointSlice<br/>10.244.0.15:8080<br/>10.244.0.16:8080"]
        SVC -.->|"Populated by Controller"| EP
    end

    KP -.->|"Reads NAT targets"| EP
    KP -->|"3a. DNAT to Pod 1"| P1["Pod 1 (Ready)<br/>10.244.0.15:8080<br/>Labels: app=web, tier=backend"]
    KP -->|"3b. DNAT to Pod 2"| P2["Pod 2 (Ready)<br/>10.244.0.16:8080<br/>Labels: app=web, tier=backend"]
    P3["Pod 3 (Not Ready)<br/>10.244.0.17:8080<br/>Excluded from Endpoints!"]
```

---

## 2. CoreDNS Service Discovery Sequence

```mermaid
sequenceDiagram
    autonumber
    participant Client as Frontend Pod
    participant DNS as CoreDNS (kube-system)
    participant KP as Worker Node kube-proxy
    participant Backend as Backend Pod (10.244.0.21:80)

    Client->>DNS: Query A record: "backend-svc.default.svc.cluster.local"
    DNS-->>Client: Return Service Virtual IP: 10.96.88.14
    Client->>KP: TCP SYN to 10.96.88.14:80
    Note over KP: iptables randomly selects<br/>an active Endpoint IP (DNAT)
    KP->>Backend: Forward packet to 10.244.0.21:80
    Backend-->>KP: HTTP 200 OK
    KP-->>Client: Reverse NAT -> response appears from 10.96.88.14
```

---

## 3. ClusterIP vs NodePort vs LoadBalancer

```mermaid
flowchart TD
    ExtUser["External User (Windows Browser / PowerShell)"]
    CloudLB["LoadBalancer IP<br/>(or minikube tunnel)"]
    Node["Worker Node IP:30080<br/>(NodePort)"]
    VIP["Service ClusterIP:80<br/>(Internal VIP)"]
    Pods["Backend Pods<br/>targetPort: 80"]

    ExtUser -->|"LoadBalancer Service"| CloudLB
    CloudLB --> Node
    ExtUser -->|"NodePort Service"| Node
    Node --> VIP
    IntPod["Internal Pod"] -->|"ClusterIP Service"| VIP
    VIP --> Pods
```

