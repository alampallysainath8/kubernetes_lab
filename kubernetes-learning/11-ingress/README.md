# Module 11: Ingress & Ingress Controllers (HTTP/HTTPS Routing)

Welcome to Module 11! This module completes **Phase 2: Networking & Configuration**. You will learn how to expose multiple internal `ClusterIP` Services through **one single HTTP/HTTPS entrypoint** using **Ingress** (`networking.k8s.io/v1`) and the **NGINX Ingress Controller** on Minikube.

---

## 🎯 Learning Objectives

By the end of this module, you will be able to:
1. Explain the difference between an **Ingress Resource** (routing rules YAML) and an **Ingress Controller** (the actual reverse proxy Pod, e.g., `ingress-nginx`).
2. Enable and verify the **NGINX Ingress addon** in Minikube.
3. Configure **path-based routing** (`/app1`, `/app2`) with rewrite-target annotations.
4. Configure **host-based routing** (`api.local.test`, `web.local.test`).
5. Understand `pathType` options: **`Prefix`**, **`Exact`**, and **`ImplementationSpecific`**.
6. Explain how **TLS termination** works on an Ingress using a `kubernetes.io/tls` Secret.
7. Access Minikube Ingress routes on **Windows 11 + Docker Driver** using `minikube tunnel`.
8. Diagnose common Ingress errors (`404 Not Found`, `502 Bad Gateway`, `503 Service Temporarily Unavailable`, missing `ingressClassName`).

---

## ⚠️ Prerequisites

- Minikube running with the Ingress addon enabled:
  ```powershell
  minikube addons enable ingress
  kubectl get pods -n ingress-nginx
  ```
- Wait until `ingress-nginx-controller-...` is `1/1 Running`.

---

## 🧭 Module Roadmap & Labs

| Experiment | Focus Area | Manifests Used | Estimated Time |
|---|---|---|---|
| **[Lab 11: Ingress](labs/lab-11-ingress.md)** | | | |
| Experiment 1 | Enable NGINX Ingress Controller & verify | — | 10 mins |
| Experiment 2 | Deploy two backend `ClusterIP` apps (`app-v1`, `app-v2`) | `yaml/demo-apps.yaml` | 10 mins |
| Experiment 3 | Path-based routing (`/v1`, `/v2`) with rewrite | `yaml/ingress-path-based.yaml` | 15 mins |
| Experiment 4 | Host-based routing (`v1.local.test`, `v2.local.test`) | `yaml/ingress-host-based.yaml` | 15 mins |
| Experiment 5 | Troubleshoot missing backend Service (`503`) | `yaml/ingress-broken-backend.yaml` | 10 mins |
| **[Comparison Lab](labs/lab-11-comparison.md)** | NodePort vs LoadBalancer vs Ingress & `pathType` | All YAMLs | 10 mins |

---

## 📂 Directory Structure

```text
11-ingress/
├── README.md                              # This file
├── concepts.md                            # Deep dive: Ingress vs Controller, pathType, annotations, TLS
├── diagrams/
│   └── ingress-traffic-flow.md            # Mermaid diagrams: Ingress -> Service -> Pod routing
├── yaml/
│   ├── demo-apps.yaml                     # Two ClusterIP apps (app-v1 & app-v2)
│   ├── ingress-path-based.yaml            # Path routing: /v1 -> app-v1, /v2 -> app-v2
│   ├── ingress-host-based.yaml            # Host routing: v1.local.test & v2.local.test
│   ├── ingress-tls-example.yaml           # Reference HTTPS TLS termination Ingress (requires TLS secret)
│   └── ingress-broken-backend.yaml        # INTENTIONALLY BROKEN: Points to nonexistent Service (503)
├── labs/
│   ├── lab-11-ingress.md                  # 5 guided hands-on experiments (Windows/Minikube)
│   └── lab-11-comparison.md               # Service exposure & pathType matrices
└── expected-outputs/
    └── ingress-outputs.md                 # Representative curl & kubectl outputs
```

---

## 🤖 LLM Practice Prompt

```text
"Generate a Kubernetes Ingress (networking.k8s.io/v1) for an AI platform:
1. ingressClassName: nginx.
2. Host 'ai.example.com' with TLS termination using secret 'ai-tls-secret'.
3. Path '/chat' (Prefix) routes to ClusterIP Service 'chat-api-svc' on port 80.
4. Path '/health' (Exact) routes to Service 'chat-api-svc' on port 80.
5. Explain what happens if the Ingress Controller is not installed in the cluster."
```

**Review Checklist for LLM-Generated Ingress:**
- [ ] Uses **`networking.k8s.io/v1`** (NOT deprecated `extensions/v1beta1` or `networking.k8s.io/v1beta1`)?
- [ ] Specifies **`spec.ingressClassName: nginx`** (or the cluster's actual class)?
- [ ] Every backend Service exists in the **same namespace** as the Ingress?
- [ ] Backend `port.number` matches the Service's **`port`** (NOT the container's `targetPort`)?
- [ ] Every rule has a valid `pathType` (`Prefix`, `Exact`, or `ImplementationSpecific`)?

---

## ✅ Completion Checklist

- [ ] Read `concepts.md` and understand Ingress vs Ingress Controller.
- [ ] Review Mermaid diagrams in `diagrams/ingress-traffic-flow.md`.
- [ ] Execute all 5 experiments in `labs/lab-11-ingress.md`.
- [ ] Verify outputs against `expected-outputs/ingress-outputs.md`.
- [ ] Complete `labs/lab-11-comparison.md`.
- [ ] Phase 2 complete! Ready for **Phase 3: Intermediate Kubernetes (`12-volumes/`)**.

