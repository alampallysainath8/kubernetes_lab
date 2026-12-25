# Module 07: Kubernetes Services & DNS Discovery

Welcome to Phase 2 (Networking & Configuration)! In Module 07, you will solve one of the most fundamental challenges in distributed systems: **how ephemeral Pods with changing IP addresses reliably discover and communicate with each other and the outside world.**

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain why Pod IPs cannot be trusted directly and how **Services** provide a stable virtual IP (VIP) and DNS name.
2. Differentiate between **`port`**, **`targetPort`**, and **`nodePort`**.
3. Configure and inspect **`ClusterIP`**, **`NodePort`**, **`LoadBalancer`**, and **Headless (`clusterIP: None`)** Services.
4. Trace how **`Endpoints`** and **`EndpointSlices`** dynamically track healthy Pod IPs using label selectors.
5. Understand how **kube-proxy** (iptables/IPVS) routes cluster traffic across backend Pods.
6. Test internal **CoreDNS** service discovery (`<service-name>` and `<service>.<namespace>.svc.cluster.local`).
7. Expose Minikube NodePort and LoadBalancer services safely on Windows 11.
8. Diagnose "Service not reachable" errors caused by mismatched selectors or incorrect `targetPort` values.

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 07: Services & DNS](labs/lab-07-services-dns.md)** | | | |
| Experiment 1 | Deploy a multi-replica backend workload | `yaml/backend-deployment.yaml` | 10 mins |
| Experiment 2 | ClusterIP Service & Endpoints inspection | `yaml/service-clusterip.yaml` | 15 mins |
| Experiment 3 | Internal Service Discovery with CoreDNS | Same + temporary curl Pod | 15 mins |
| Experiment 4 | NodePort Service & Minikube access on Windows | `yaml/service-nodeport.yaml` | 15 mins |
| Experiment 5 | LoadBalancer Service & `minikube tunnel` | `yaml/service-loadbalancer.yaml` | 10 mins |
| Experiment 6 | Headless Service (`clusterIP: None`) DNS A-records | `yaml/service-headless.yaml` | 10 mins |
| Experiment 7 | Troubleshooting broken selectors & targetPorts | `yaml/service-broken-*.yaml` | 15 mins |
| **[Comparison Lab](labs/lab-07-comparison.md)** | ClusterIP vs NodePort vs LoadBalancer vs Headless | All YAMLs | 15 mins |

---

## 📂 Directory Structure

```text
07-services/
├── README.md                              # This file
├── concepts.md                            # Deep dive: VIP, kube-proxy, Endpoints, CoreDNS, port mapping
├── diagrams/
│   └── service-networking.md              # Mermaid diagrams: Service -> Endpoints -> Pod & traffic flows
├── yaml/
│   ├── backend-deployment.yaml            # 3-replica nginx deployment used by all Service labs
│   ├── service-clusterip.yaml             # Default internal-only virtual IP service
│   ├── service-nodeport.yaml              # Exposes port on every cluster node (30000–32767)
│   ├── service-loadbalancer.yaml          # Cloud/Minikube tunnel external load balancer
│   ├── service-headless.yaml              # clusterIP: None for direct Pod DNS discovery
│   ├── service-multiport.yaml             # Exposes HTTP (80) and metrics (9090) with named ports
│   ├── service-broken-selector.yaml       # INTENTIONALLY BROKEN: Selector typo -> 0 Endpoints
│   └── service-broken-targetport.yaml     # INTENTIONALLY BROKEN: Wrong targetPort -> Connection refused
├── labs/
│   ├── lab-07-services-dns.md             # 7 guided hands-on experiments
│   └── lab-07-comparison.md               # Service type & port comparison matrices
└── expected-outputs/
    └── service-outputs.md                 # Verified kubectl, nslookup, and curl outputs
```

---

## 🏆 Learning Levels for This Module

- **Level 1 (Understand)**: Explain the exact difference between `port`, `targetPort`, and `nodePort`, and describe how `kube-proxy` eliminates single points of failure.
- **Level 2 (Execute)**: Expose a Deployment internally via `ClusterIP`, resolve it via CoreDNS, and access it from Windows PowerShell via `minikube service` or `kubectl port-forward`.
- **Level 3 (Debug)**: Immediately pinpoint why a Service returns `Connection refused` vs `Timeout` by checking `kubectl get endpoints`.

---

## 🤖 LLM Practice Prompt

```text
"Generate a Kubernetes Deployment and Service pair for a Python FastAPI microservice named 'inference-api':
1. Deployment: 3 replicas, image 'myregistry/inference-api:v1.0', listening on containerPort 8000 (named 'http-api').
2. Service: Type ClusterIP exposing port 80 and routing to the named port 'http-api'.
3. Include standard Kubernetes labels so the Service selector matches the Deployment's Pod template.
4. Explain how another Pod in the same namespace reaches this API, and what happens if a Pod crashes and gets a new IP."
```

**Review Checklist for LLM-Generated Services:**
- [ ] Does `spec.selector` in the Service match `spec.template.metadata.labels` in the Deployment? (And does NOT accidentally copy `pod-template-hash`!)
- [ ] Does `spec.ports[].targetPort` match the actual port the application process listens on inside the container?
- [ ] If `type: NodePort`, is `nodePort` either omitted (auto-assigned) or within `30000–32767`?
- [ ] Are port names unique and <= 15 characters when defining multiple ports?

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and understand VIPs, kube-proxy, Endpoints, and CoreDNS.
- [ ] Review Mermaid diagrams in `diagrams/service-networking.md`.
- [ ] Execute all 7 experiments in `labs/lab-07-services-dns.md`.
- [ ] Verify outputs against `expected-outputs/service-outputs.md`.
- [ ] Complete `labs/lab-07-comparison.md`.
- [ ] Advance to **Module 08: Namespaces**!

