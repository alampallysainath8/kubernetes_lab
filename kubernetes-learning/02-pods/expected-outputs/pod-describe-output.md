# Expected Output: `kubectl describe pod pod-basic`

This document provides a realistic, fully annotated output from running `kubectl describe pod pod-basic` on a Minikube cluster (Kubernetes v1.28+ on Docker driver).

---

## 1. Complete Command Output

```text
Name:             pod-basic
Namespace:        default
Priority:         0
Service Account:  default
Node:             minikube/192.168.49.2
Start Time:       Sun, 10 Nov 2024 14:10:05 +0530
Labels:           <none>
Annotations:      <none>
Status:           Running
IP:               10.244.0.15
IPs:
  IP:  10.244.0.15
Containers:
  nginx:
    Container ID:   docker://7e3b8a1c92df8450123456789abcdef0123456789abcdef0123456789abcdef0
    Image:          nginx:1.25
    Image ID:       docker-pullable://nginx@sha256:4c2a2e6e3c0e39527f54c9d9ffbc5239e3557e0cc16dbfa43e80f4f9f4d7b73c
    Port:           80/TCP
    Host Port:      0/TCP
    State:          Running
      Started:      Sun, 10 Nov 2024 14:10:09 +0530
    Ready:          True
    Restart Count:  0
    Environment:    <none>
    Mounts:
      /var/run/secrets/kubernetes.io/serviceaccount from kube-api-access-abc12 (ro)
Conditions:
  Type                        Status
  PodReadyToStartContainers   True 
  Initialized                 True 
  Ready                       True 
  ContainersReady             True 
  PodScheduled                True 
Volumes:
  kube-api-access-abc12:
    Type:                    Projected (a volume that contains injected data)
    TokenExpirationSeconds:  3607
    ConfigMapName:           kube-root-ca.crt
    ConfigMapOptional:       <nil>
    DownwardAPI:             true
QoS Class:                   BestEffort
Node-Selectors:              <none>
Tolerations:                 node.kubernetes.io/not-ready:NoExecute op=Exists for 300s
                             node.kubernetes.io/unreachable:NoExecute op=Exists for 300s
Events:
  Type    Reason     Age   From               Message
  ----    ------     ----  ----               -------
  Normal  Scheduled  45s   default-scheduler  Successfully assigned default/pod-basic to minikube
  Normal  Pulling    44s   kubelet            Pulling image "nginx:1.25"
  Normal  Pulled     41s   kubelet            Successfully pulled image "nginx:1.25" in 3.123s (3.123s including waiting)
  Normal  Created    41s   kubelet            Created container nginx
  Normal  Started    40s   kubelet            Started container nginx
```

---

## 2. Section-by-Section Deep Dive

### A. General Metadata & Scheduling
| Field | Value in Output | Meaning |
|---|---|---|
| `Name` | `pod-basic` | The unique identifier in the namespace (`metadata.name`). |
| `Namespace` | `default` | Namespace where the Pod lives (`metadata.namespace`). |
| `Priority` | `0` | Default scheduling priority. Higher priorities preempt lower priority pods. |
| `Service Account` | `default` | Identity used when container processes talk to the K8s API server. |
| `Node` | `minikube/192.168.49.2` | The worker node name and node IP hosting this Pod. |
| `Start Time` | Timestamp | When the Pod was accepted by the node Kubelet. |
| `Labels` / `Annotations` | `<none>` | Key-value tags for grouping or non-identifying metadata. |
| `Status` | `Running` | Current Pod phase (`Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`). |
| `IP` | `10.244.0.15` | Pod IP allocated by the CNI plugin from the pod CIDR range. |

---

### B. Containers Section
For every container defined under `spec.containers[]`:
- **`Container ID`**: Runtime reference (e.g. `docker://...` or `containerd://...`).
- **`Image` & `Image ID`**: Specified image vs resolved cryptographic digest (`sha256:...`).
- **`Port` vs `Host Port`**: `80/TCP` is the exposed port inside container namespace. `Host Port: 0/TCP` means no direct host port binding was requested.
- **`State`**: Can be `Waiting`, `Running`, or `Terminated`.
- **`Ready`**: `True` indicates container passed readiness checks (or defaulted to true without probe).
- **`Restart Count`**: Number of times this container crashed or was killed.
- **`Mounts`**: Notice the auto-injected `kube-api-access-*` volume used for ServiceAccount tokens and root certificates.

---

### C. Conditions Table
Pod conditions represent the lifecycle milestones:
1. `PodScheduled`: The control plane `kube-scheduler` selected a suitable node.
2. `Initialized`: All `initContainers` (if any) finished successfully.
3. `ContainersReady`: All containers inside the Pod are in Ready state.
4. `Ready`: The Pod is capable of serving traffic (eligible for Service endpoints).
5. `PodReadyToStartContainers`: Network sandbox and storage were set up.

---

### D. Quality of Service (QoS) Class
- **`BestEffort`**: Pod requested 0 CPU and 0 Memory. This is the first class evicted when the node runs low on memory!
- *(Burstable)*: Requests are set, or limits > requests.
- *(Guaranteed)*: Requests == Limits for all containers.

---

### E. Events Section (Chronological Debugging Log)
The `Events` section at the bottom is your primary debugging window:
1. **`Scheduled`**: `default-scheduler` assigned Pod to node `minikube`.
2. **`Pulling`**: Node `kubelet` tells container runtime to pull image `nginx:1.25`.
3. **`Pulled`**: Image download finished and duration recorded.
4. **`Created`**: Container was created by runtime using Pod configuration.
5. **`Started`**: Container main process (PID 1) was initiated.

> [!TIP]
> If a Pod fails to start, **always look at the Events section first**. Events indicate whether the failure happened during scheduling (`FailedScheduling`), image download (`ErrImagePull`, `ImagePullBackOff`), volume mounting (`FailedMount`), or container execution (`CrashLoopBackOff`).

