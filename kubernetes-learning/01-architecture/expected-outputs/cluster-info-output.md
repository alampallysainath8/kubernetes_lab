# 📋 Expected Outputs: Lab 01 — Explore the Cluster

> Reference outputs for all 5 experiments. Your output will differ slightly (pod names, IPs, timestamps) but should match the structure shown here.

---

## Experiment 1 Outputs

### `minikube status`

```
minikube
type: Control Plane
host: Running
kubelet: Running
apiserver: Running
kubeconfig: Configured
```

**If you see `Stopped`:** Run `minikube start --driver=docker`  
**If you see `Nonexistent`:** Run `minikube start --driver=docker --cpus=2 --memory=4096`

---

### `kubectl cluster-info`

```
Kubernetes control plane is running at https://127.0.0.1:52847
CoreDNS is running at https://127.0.0.1:52847/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy

To further debug and diagnose cluster problems, use 'kubectl cluster-info dump'.
```

> **Note:** The port number (52847) will be different on your machine. It changes with each Minikube start.

---

### `kubectl get nodes`

```
NAME       STATUS   ROLES           AGE    VERSION
minikube   Ready    control-plane   12m    v1.28.3
```

---

### `kubectl get nodes -o wide`

```
NAME       STATUS   ROLES           AGE   VERSION   INTERNAL-IP    EXTERNAL-IP   OS-IMAGE             KERNEL-VERSION    CONTAINER-RUNTIME
minikube   Ready    control-plane   12m   v1.28.3   192.168.49.2   <none>        Ubuntu 22.04.3 LTS   5.15.49-linuxkit  docker://24.0.7
```

> **Note:** `INTERNAL-IP` is typically `192.168.49.2` for Minikube with Docker driver. This is the IP you use with `minikube ip`.

---

## Experiment 2 Outputs

### `kubectl get pods -n kube-system`

```
NAME                               READY   STATUS    RESTARTS       AGE
coredns-5dd5756b68-7nj4g           1/1     Running   0              15m
etcd-minikube                      1/1     Running   0              15m
kube-apiserver-minikube            1/1     Running   0              15m
kube-controller-manager-minikube   1/1     Running   0              15m
kube-proxy-xm2j4                   1/1     Running   0              15m
kube-scheduler-minikube            1/1     Running   0              15m
storage-provisioner                1/1     Running   1 (14m ago)    15m
```

**Troubleshooting table:**

| STATUS | Meaning | Fix |
|---|---|---|
| `Running` | ✅ Healthy | No action needed |
| `CrashLoopBackOff` | ❌ Container crashing on startup | `kubectl logs -n kube-system <pod-name>` |
| `ImagePullBackOff` | ❌ Cannot pull image | Check internet/proxy; `kubectl describe pod -n kube-system <pod-name>` |
| `Pending` | ⚠️ Not scheduled yet | May be a resource issue; `kubectl describe pod -n kube-system <pod-name>` |
| `Terminating` | 🔄 Being deleted | Normal during restart; wait |

---

### `kubectl describe pod coredns-... -n kube-system` (key sections)

```
Name:                 coredns-5dd5756b68-7nj4g
Namespace:            kube-system
Priority:             2000000000
Priority Class Name:  system-cluster-critical
Node:                 minikube/192.168.49.2
Start Time:           Mon, 10 Nov 2026 08:00:00 +0530
Labels:               k8s-app=kube-dns
                      pod-template-hash=5dd5756b68
Status:               Running
IP:                   10.244.0.3
Controlled By:        ReplicaSet/coredns-5dd5756b68

Containers:
  coredns:
    Image:          registry.k8s.io/coredns/coredns:v1.10.1
    Ports:          53/UDP, 53/TCP, 9153/TCP
    State:          Running
      Started:      Mon, 10 Nov 2026 08:00:05 +0530
    Ready:          True
    Restart Count:  0
    Limits:
      memory:  170Mi
    Requests:
      cpu:        100m
      memory:     70Mi
    Liveness:   http-get http://:8080/health delay=60s timeout=5s period=10s #success=1 #failure=5
    Readiness:  http-get http://:8181/ready delay=0s timeout=1s period=10s #success=1 #failure=3

Volumes:
  config-volume:
    Type:      ConfigMap (a volume populated from a ConfigMap)
    Name:      coredns
  kube-api-access-7rghf:
    Type:                     Projected (a volume that contains injected data from multiple sources)
    TokenExpirationSeconds:   3607

Events:
  Type    Reason     Age   From               Message
  ----    ------     ----  ----               -------
  Normal  Scheduled  15m   default-scheduler  Successfully assigned kube-system/coredns-5dd5756b68-7nj4g to minikube
  Normal  Pulled     15m   kubelet            Container image "registry.k8s.io/coredns/coredns:v1.10.1" already present
  Normal  Created    15m   kubelet            Created container coredns
  Normal  Started    15m   kubelet            Started container coredns
```

---

### `kubectl get componentstatuses`

```
Warning: v1 ComponentStatus is deprecated in v1.19+
NAME                 STATUS    MESSAGE   ERROR
scheduler            Healthy   ok
controller-manager   Healthy   ok
etcd-0               Healthy   {"health":"true","reason":""}
```

---

## Experiment 3 Outputs

### `kubectl api-versions` (full list)

```
admissionregistration.k8s.io/v1
apiextensions.k8s.io/v1
apiregistration.k8s.io/v1
apps/v1
authentication.k8s.io/v1
authorization.k8s.io/v1
autoscaling/v1
autoscaling/v2
batch/v1
certificates.k8s.io/v1
coordination.k8s.io/v1
discovery.k8s.io/v1
events.k8s.io/v1
flowcontrol.apiserver.k8s.io/v1
flowcontrol.apiserver.k8s.io/v1beta3
networking.k8s.io/v1
node.k8s.io/v1
policy/v1
rbac.authorization.k8s.io/v1
scheduling.k8s.io/v1
storage.k8s.io/v1
v1
```

---

### `kubectl api-resources` (key resources)

```
NAME                              SHORTNAMES   APIVERSION                             NAMESPACED   KIND
configmaps                        cm           v1                                     true         ConfigMap
endpoints                         ep           v1                                     true         Endpoints
events                            ev           v1                                     true         Event
namespaces                        ns           v1                                     false        Namespace
nodes                             no           v1                                     false        Node
persistentvolumeclaims            pvc          v1                                     true         PersistentVolumeClaim
persistentvolumes                 pv           v1                                     false        PersistentVolume
pods                              po           v1                                     true         Pod
resourcequotas                    quota        v1                                     true         ResourceQuota
secrets                                        v1                                     true         Secret
serviceaccounts                   sa           v1                                     true         ServiceAccount
services                          svc          v1                                     true         Service
daemonsets                        ds           apps/v1                                true         DaemonSet
deployments                       deploy       apps/v1                                true         Deployment
replicasets                       rs           apps/v1                                true         ReplicaSet
statefulsets                      sts          apps/v1                                true         StatefulSet
cronjobs                          cj           batch/v1                               true         CronJob
jobs                                           batch/v1                               true         Job
ingresses                         ing          networking.k8s.io/v1                   true         Ingress
networkpolicies                   netpol       networking.k8s.io/v1                   true         NetworkPolicy
clusterrolebindings                            rbac.authorization.k8s.io/v1           false        ClusterRoleBinding
clusterroles                                   rbac.authorization.k8s.io/v1           false        ClusterRole
rolebindings                                   rbac.authorization.k8s.io/v1           true         RoleBinding
roles                                          rbac.authorization.k8s.io/v1           true         Role
storageclasses                    sc           storage.k8s.io/v1                      false        StorageClass
```

---

### `kubectl explain pod` (first section)

```
KIND:       Pod
VERSION:    v1

DESCRIPTION:
    Pod is a collection of containers that can run on a host. This resource is
    created by clients and scheduled onto hosts.

FIELDS:
  apiVersion    <string>
    APIVersion defines the versioned schema of this representation of an
    object. Servers should convert recognized schemas to the latest internal
    value, and may reject unrecognized values. More info:
    https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources

  kind    <string>
    Kind is a string value representing the REST resource this object
    represents. Servers may infer this from the endpoint the client submits
    requests to. Cannot be updated. In CamelCase. More info:
    https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds

  metadata    <ObjectMeta>
    Standard object's metadata. More info:
    https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#metadata

  spec    <PodSpec>
    Specification of the desired behavior of the pod. More info:
    https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#spec-and-status

  status    <PodStatus>
    Most recently observed status of the pod. This data may not be up to date.
    Populated by the system. Read-only. More info:
    https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#spec-and-status
```

---

## Experiment 4 Outputs

### `kubectl apply -f single-pod.yaml`

```
pod/standalone-nginx created
```

### `kubectl get pods -w` (while Pod starts)

```
NAME               READY   STATUS              RESTARTS   AGE
standalone-nginx   0/1     ContainerCreating   0          2s
standalone-nginx   0/1     ContainerCreating   0          4s
standalone-nginx   1/1     Running             0          8s
```

### `kubectl get pod standalone-nginx -o wide`

```
NAME               READY   STATUS    RESTARTS   AGE   IP           NODE       NOMINATED NODE   READINESS GATES
standalone-nginx   1/1     Running   0          30s   10.244.0.5   minikube   <none>           <none>
```

### After `kubectl delete pod standalone-nginx` — watch shows no replacement

```
NAME               READY   STATUS        RESTARTS   AGE
standalone-nginx   1/1     Running       0          2m
standalone-nginx   1/1     Terminating   0          2m
standalone-nginx   0/1     Terminating   0          2m10s
# (pod disappears — no new pod appears)
```

### After `kubectl create deployment nginx-deploy --image=nginx:1.25 --replicas=2`

```
NAME                            READY   STATUS              RESTARTS   AGE
nginx-deploy-7d9d8b9f74-k2plt   0/1     ContainerCreating   0          2s
nginx-deploy-7d9d8b9f74-p8jvt   0/1     ContainerCreating   0          2s
nginx-deploy-7d9d8b9f74-k2plt   1/1     Running             0          8s
nginx-deploy-7d9d8b9f74-p8jvt   1/1     Running             0          9s
```

### After deleting one Deployment Pod — watch shows immediate replacement

```
nginx-deploy-7d9d8b9f74-k2plt   1/1     Terminating         0          1m
nginx-deploy-7d9d8b9f74-k2plt   0/1     Terminating         0          1m
nginx-deploy-7d9d8b9f74-xn7rs   0/1     Pending             0          0s
nginx-deploy-7d9d8b9f74-xn7rs   0/1     ContainerCreating   0          0s
nginx-deploy-7d9d8b9f74-xn7rs   1/1     Running             0          6s
```

---

## Experiment 5 Outputs

### `kubectl get events --sort-by=.metadata.creationTimestamp`

```
LAST SEEN   TYPE      REASON              OBJECT                              MESSAGE
15m         Normal    NodeReady           node/minikube                       Node minikube status is now: NodeReady
15m         Normal    Starting            node/minikube                       Starting kube-proxy.
14m         Normal    Scheduled           pod/standalone-nginx                Successfully assigned default/standalone-nginx to minikube
14m         Normal    Pulling             pod/standalone-nginx                Pulling image "nginx:1.25"
14m         Normal    Pulled              pod/standalone-nginx                Successfully pulled image "nginx:1.25" in 11.432s (11.432s including waiting)
14m         Normal    Created             pod/standalone-nginx                Created container nginx
14m         Normal    Started             pod/standalone-nginx                Started container nginx
5m          Normal    Killing             pod/standalone-nginx                Stopping container nginx
5m          Normal    SuccessfulCreate    replicaset/nginx-deploy-7d9d8b9f74  Created pod: nginx-deploy-7d9d8b9f74-k2plt
5m          Normal    SuccessfulCreate    replicaset/nginx-deploy-7d9d8b9f74  Created pod: nginx-deploy-7d9d8b9f74-p8jvt
5m          Normal    ScalingReplicaSet   deployment/nginx-deploy             Scaled up replica set nginx-deploy-7d9d8b9f74 to 2
1m          Normal    Killing             pod/nginx-deploy-7d9d8b9f74-k2plt   Stopping container nginx
1m          Normal    SuccessfulCreate    replicaset/nginx-deploy-7d9d8b9f74  Created pod: nginx-deploy-7d9d8b9f74-xn7rs
```

### Warning events (bad image example)

```
LAST SEEN   TYPE      REASON    OBJECT        MESSAGE
30s         Warning   Failed    pod/bad-pod   Failed to pull image "nginx:this-tag-does-not-exist": rpc error: code = Unknown desc = Error response from daemon: manifest for nginx:this-tag-does-not-exist not found: manifest unknown: manifest unknown
30s         Warning   Failed    pod/bad-pod   Error: ErrImagePull
20s         Normal    BackOff   pod/bad-pod   Back-off pulling image "nginx:this-tag-does-not-exist"
20s         Warning   Failed    pod/bad-pod   Error: ImagePullBackOff
```

---

## Quick Reference: Common kubectl Output Patterns

### Pod Status Values

| Status | Meaning | Action |
|---|---|---|
| `Pending` | Pod accepted, waiting for scheduling or image pull | `kubectl describe pod <name>` → check Events |
| `ContainerCreating` | Container being created on the node | Normal transient state; wait |
| `Running` | All containers are running | ✅ Healthy |
| `Completed` | Container exited with code 0 (for Jobs) | ✅ Normal for Jobs |
| `CrashLoopBackOff` | Container keeps crashing | `kubectl logs <pod-name>` → check app logs |
| `ImagePullBackOff` | Cannot pull container image | Check image name/tag; check registry access |
| `ErrImagePull` | First image pull failure (before backoff) | Same as above |
| `OOMKilled` | Container killed by out-of-memory | Increase memory limits |
| `Terminating` | Pod is being gracefully deleted | Normal during deletion |
| `Error` | Container exited with non-zero code | `kubectl logs <pod-name>` |
| `Unknown` | Node unreachable, cannot get Pod status | Check node health |

### Restart Count Indicators

| Restarts | Concern Level | Action |
|---|---|---|
| 0 | ✅ None | No action |
| 1–3 | ⚠️ Low | Monitor; check logs |
| 4–10 | ⚠️ Medium | Investigate; `kubectl logs --previous <pod-name>` |
| 10+ | ❌ High | Active issue; check logs, events, resource limits |
