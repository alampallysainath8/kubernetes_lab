# Comparison Lab: Service Types, DNS Behavior, and Failure Modes

Comprehensive comparison guide for selecting the right Kubernetes Service type and diagnosing connectivity failures.

---

## 1. Service Type Feature Matrix

| Feature | `ClusterIP` | `NodePort` | `LoadBalancer` | Headless (`clusterIP: None`) |
|---|---|---|---|---|
| **Virtual IP Assigned?** | ✅ Yes | ✅ Yes (also gets ClusterIP) | ✅ Yes (also gets NodePort + ClusterIP) | ❌ **No** |
| **External Access?** | ❌ Internal only | ✅ Via `<NodeIP>:<30000-32767>` | ✅ Via Cloud External IP / LB | ❌ Internal only |
| **CoreDNS A-Record Returns** | 1 Virtual IP | 1 Virtual IP | 1 Virtual IP | **All Pod IPs** directly |
| **Load Balancing by kube-proxy?** | ✅ Random / Round-robin | ✅ Random / Round-robin | ✅ External LB → Node → kube-proxy | ❌ None (Client chooses IP) |
| **Production Best Practice** | Internal microservices, DBs | Avoid directly in prod (use Ingress instead) | Ingress Controllers, TCP/UDP external APIs | StatefulSets (Kafka, Postgres, Redis Cluster) |
| **Minikube Access on Windows** | `kubectl port-forward` | `minikube service <name> --url` | `minikube tunnel` | `kubectl port-forward` |

---

## 2. Diagnostic Comparison: Why Is My Service Unreachable?

| Symptom Observed by Client | `kubectl get endpoints <svc>` | Most Likely Root Cause | Fix |
|---|---|---|---|
| **Timeout / Connection hangs** | **`<none>`** (Empty) | Service `spec.selector` does not match Pod labels, OR Pods are failing Readiness Probes | Inspect `kubectl describe svc` vs `kubectl get pods --show-labels`. Fix selector typo or probe. |
| **`Connection refused` immediately** | Lists valid Pod IPs (e.g. `10.244.0.15:9999`) | **`targetPort` mismatch** (container is listening on a different port, e.g. `80` or `8000`) | Match `targetPort` to container's actual listening `containerPort`. |
| **DNS `could not resolve host`** | Lists valid Pod IPs | Wrong Service name, missing `<namespace>` suffix for cross-namespace call, or CoreDNS crash | Verify `kubectl get svc -A` and check CoreDNS pods in `kube-system`. |
| **External browser fails on Windows** | Lists valid Pod IPs | Trying to reach Docker-isolated Minikube Node IP directly (`192.168.49.2`) | Use `minikube service <svc> --url` or `minikube tunnel`. |

