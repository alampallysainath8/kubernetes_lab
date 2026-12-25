# Concepts: Kubernetes Services, Discovery, and DNS

---

## 1. Concept Introduction

### What is a Kubernetes Service?
In simple terms, a **Service** is a permanent, stable network front door (both an IP address and a DNS name) placed in front of a shifting group of Pods.

Technically, a Kubernetes `Service` (`apiVersion: v1`) is an API abstraction that defines a logical set of Pods (matched via label selectors) and a policy by which to access them. When created, Kubernetes assigns the Service a **ClusterIP** (Virtual IP) and registers a DNS record in **CoreDNS**.

### Why Was It Introduced? What Problem Does It Solve?
Pods are mortal and ephemeral:
1. When a Deployment scales up from 1 to 3 replicas, 2 new Pods appear with brand new IP addresses (`10.244.0.18`, `10.244.0.19`).
2. When a Pod crashes or gets replaced during a rolling update, the new Pod receives a completely different IP address.
3. A frontend microservice cannot hardcode backend Pod IPs because they become stale within minutes.

**Services solve this** by decoupling the client from individual Pod IPs. Clients talk to `http://backend-svc` (or its stable Virtual IP), and Kubernetes dynamically load-balances requests across whichever healthy Pods currently match the Service's selector.

### Where Does It Fit in Kubernetes Architecture?
Three components collaborate to make a Service work:
1. **API Server & EndpointSlice Controller** (inside `kube-controller-manager`): Continuously watches Pods matching `spec.selector`. Only **Ready** Pods (passing readiness probes) are added to the Service's `Endpoints` / `EndpointSlice` objects.
2. **kube-proxy** (running on **every** Worker Node): Watches Service and EndpointSlice changes and programs Linux kernel networking rules (`iptables` or `IPVS` NAT rules) on every node so traffic sent to the Virtual IP is rewritten and forwarded to a healthy backend Pod IP.
3. **CoreDNS** (running in `kube-system`): Watches Services and creates internal DNS `A` records (`<service-name>.<namespace>.svc.cluster.local` → Virtual IP).

### When Should We Use It / Avoid It?
- **Use Services** whenever Pods need to accept incoming network traffic—either from other Pods inside the cluster (`ClusterIP`), from external clients (`NodePort`, `LoadBalancer`, or via `Ingress`), or when Stateful workloads need direct Pod-to-Pod addressing (Headless Service).
- **Avoid exposing Services externally** (`NodePort`/`LoadBalancer`) for internal microservices like databases, Redis caches, or internal worker APIs; keep those as `ClusterIP`.

### What Happens When It Fails?
- If **kube-proxy** crashes on a node, existing connections might survive briefly, but new Services or updated Pod IPs won't be routed on that node.
- If **CoreDNS** goes down, Pods can still reach Services by raw Virtual IP, but all DNS lookups (`http://backend-svc`) will fail.
- If a **Pod fails its Readiness Probe**, the EndpointSlice controller immediately removes its IP from the Service's endpoints—stopping traffic before users see errors.

---

## 2. Service Types Explained

| Type | Accessibility | How It Works | Typical Use Case |
|---|---|---|---|
| **`ClusterIP`** (Default) | Internal cluster only | Assigns a stable internal Virtual IP (e.g., `10.96.45.12`). Only reachable from inside the cluster. | Microservice-to-microservice communication (APIs, databases, caches). |
| **`NodePort`** | External + Internal | Builds on `ClusterIP`, plus opens a static port (`30000–32767`) on **every node's IP**. | Local dev/testing (Minikube), bare-metal clusters, or foundation for LoadBalancer. |
| **`LoadBalancer`** | External + Internal | Builds on `NodePort`, plus asks the cloud provider (AWS/GCP/Azure) or `minikube tunnel` to provision an external load balancer with a public IP. | Production external entrypoints (or sitting in front of an Ingress Controller). |
| **`ExternalName`** | Internal alias | Maps a Service to an external DNS name via a `CNAME` record (no selector, no ClusterIP). | Pointing internal workloads to an external managed RDS database cleanly. |
| **Headless (`clusterIP: None`)** | Internal cluster | Disables the Virtual IP. CoreDNS returns the **actual Pod IPs** directly in DNS `A` records. | StatefulSets (PostgreSQL clusters, Kafka, Elasticsearch) or client-side load balancing. |

---

## 3. Port Mapping Demystified (`port` vs `targetPort` vs `nodePort`)

Beginners frequently confuse the three port fields. Here is the exact traffic flow:

```text
External User  ──(nodePort: 30080)──▶  Worker Node IP
                                            │
Internal Pod   ──(port: 80)─────────▶  Service Virtual IP (ClusterIP)
                                            │
                                            ▼ (NAT rewrite by kube-proxy)
                                    (targetPort: 8080)
                                            │
                                            ▼
                                    Container Process (e.g. FastAPI / Nginx)
```

1. **`port`** *(Required)*: The port exposed on the **Service itself** (the Virtual IP). Other Pods call `http://my-svc:<port>`.
2. **`targetPort`** *(Optional, defaults to `port`)*: The port the application inside the **Container** is actually listening on (`containerPort`). Can be an integer (`8080`) or a **named port** (`http-web`).
3. **`nodePort`** *(Only for `NodePort` or `LoadBalancer`)*: The port opened on the **Worker Node host interface** (`30000–32767`). If omitted, Kubernetes auto-assigns a free port in that range.

---

## 4. Component-by-Component YAML Explanation

```yaml
apiVersion: v1                  # 1. Core API group
kind: Service                   # 2. Resource type
metadata:
  name: backend-svc             # 3. Becomes the DNS hostname!
  labels:
    app: shop
spec:
  type: ClusterIP               # 4. Exposure type (ClusterIP, NodePort, LoadBalancer)
  selector:                     # 5. Selects matching Pods (Equality-only map)
    app: shop
    tier: backend
  ports:                        # 6. List of port mappings
  - name: http                  # 7. Port name (required if >1 port defined)
    protocol: TCP               # 8. TCP (default), UDP, or SCTP
    port: 80                    # 9. Service Virtual IP port
    targetPort: 8080            # 10. Container listening port
  sessionAffinity: None         # 11. None (random) or ClientIP (sticky sessions)
```

### Field-by-Field Deep Dive

1. **`apiVersion: v1`**
   - *Meaning & Why*: Services belong to Kubernetes core (`v1`), one of the oldest and most stable APIs.
   - *Mandatory?* Yes.
2. **`metadata.name`**
   - *Meaning & Why*: Defines both the resource identifier and the **DNS name** registered in CoreDNS. Must be a valid DNS label (lowercase alphanumeric and `-`, max 63 chars).
   - *If configured wrong*: Capital letters or underscores are rejected by the API server.
3. **`spec.type`**
   - *Meaning & Why*: Controls where the Service is reachable.
   - *Mandatory?* Optional — defaults to `ClusterIP` if omitted.
4. **`spec.selector`**
   - *Meaning & Why*: Key-value map matching `metadata.labels` on target Pods. Notice Services use a flat key-value map (NOT `matchLabels` / `matchExpressions`).
   - *Mandatory?* Optional (omitting creates a selector-less Service where you manage `Endpoints` manually, or an `ExternalName` service).
   - *If configured incorrectly*: Even a 1-character typo results in **0 Endpoints**, causing connection timeouts!
5. **`spec.ports[].name`**
   - *Mandatory?* Optional if only 1 port is listed; **Mandatory** if `ports` has 2 or more entries.
6. **`spec.ports[].targetPort`**
   - *Meaning & Why*: Decouples the external API port (`80`) from the internal unprivileged container port (`8000` or `8080`).
   - *If omitted*: Defaults to the same value as `port`.
   - *If configured incorrectly*: Traffic reaches the Pod's IP, hits a closed port, and immediately returns **`Connection refused`**.
7. **`spec.clusterIP`**
   - *Meaning & Why*: Normally auto-assigned by the API server from the Service CIDR (e.g., `10.96.0.0/12`). Setting `clusterIP: None` creates a **Headless Service**.

---

## 5. How Service Discovery & CoreDNS Work

Kubernetes provides two mechanisms for Pods to find Services:

### A. CoreDNS (Recommended & Standard)
Every Service automatically receives a Fully Qualified Domain Name (FQDN):
```text
<service-name>.<namespace>.svc.cluster.local
```
- **Same namespace:** Pods can simply call `http://backend-svc` (CoreDNS search path in `/etc/resolv.conf` auto-appends `<namespace>.svc.cluster.local`).
- **Different namespace:** Pods must include at least `<service-name>.<namespace>` (e.g., `http://backend-svc.payments`).

### B. Environment Variables (Legacy)
When a Pod starts, Kubelet injects environment variables for every Service *already existing* in the same namespace (e.g., `BACKEND_SVC_SERVICE_HOST`, `BACKEND_SVC_SERVICE_PORT`).
- **Caveat:** If Service B is created *after* Pod A started, Pod A will NOT have those environment variables. **Always rely on CoreDNS instead.**

---

## 6. Real-World Production Implications

1. **Always Use Readiness Probes with Services**: Without a Readiness Probe, Kubernetes adds a Pod to Service Endpoints the instant its container starts—even if FastAPI/Java takes 10 seconds to initialize, causing `502 Bad Gateway` errors during rollouts or scaling.
2. **Avoid Hardcoding `nodePort` Numbers**: Letting Kubernetes auto-assign `nodePort` prevents port collisions across different teams deploying to the same shared cluster.
3. **Never Copy `pod-template-hash` into a Service Selector**: If you copy labels from a live Pod into a Service YAML and leave `pod-template-hash: 67d7554b5b` in `spec.selector`, your Service will break completely on the very next Deployment rolling update!
4. **Endpoints vs EndpointSlices**: Modern Kubernetes (`v1.21+`) uses `EndpointSlices` (splitting large services into chunks of 100 endpoints) rather than one giant `Endpoints` object to prevent massive etcd/network spikes when a Pod restarts in clusters with 5,000+ endpoints.

