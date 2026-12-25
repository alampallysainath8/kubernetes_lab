# Expected Outputs: Services and DNS Discovery

Representative terminal outputs for all experiments in `lab-07-services-dns.md`.

---

## Experiment 2: ClusterIP and Endpoints

### Command: `kubectl get svc web-clusterip-svc`
```text
NAME                TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)    AGE
web-clusterip-svc   ClusterIP   10.96.142.88   <none>        8080/TCP   15s
```

### Command: `kubectl get endpoints web-clusterip-svc`
```text
NAME                ENDPOINTS                                      AGE
web-clusterip-svc   10.244.0.15:80,10.244.0.16:80,10.244.0.17:80   22s
```

---

## Experiment 3: CoreDNS Resolution

### Command: `nslookup web-clusterip-svc` (inside busybox pod)
```text
Server:    10.96.0.10
Address 1: 10.96.0.10 kube-dns.kube-system.svc.cluster.local

Name:      web-clusterip-svc
Address 1: 10.96.142.88 web-clusterip-svc.default.svc.cluster.local
```

---

## Experiment 4 & 5: NodePort and LoadBalancer

### Command: `kubectl get svc web-nodeport-svc`
```text
NAME               TYPE       CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
web-nodeport-svc   NodePort   10.96.211.45   <none>        80:30080/TCP   10s
```

### Command: `kubectl get svc web-lb-svc` (while `minikube tunnel` is active)
```text
NAME         TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
web-lb-svc   LoadBalancer   10.96.199.12   127.0.0.1     80:31924/TCP   45s
```

---

## Experiment 6: Headless Service DNS Resolution

### Command: `kubectl run dns-check --image=busybox:1.36 --rm -it --restart=Never -- nslookup web-headless-svc`
```text
Server:    10.96.0.10
Address 1: 10.96.0.10 kube-dns.kube-system.svc.cluster.local

Name:      web-headless-svc
Address 1: 10.244.0.15 10-244-0-15.web-headless-svc.default.svc.cluster.local
Address 2: 10.244.0.16 10-244-0-16.web-headless-svc.default.svc.cluster.local
Address 3: 10.244.0.17 10-244-0-17.web-headless-svc.default.svc.cluster.local
```
*(Notice 3 Pod A-records are returned instead of 1 Virtual IP).*

---

## Experiment 7: Broken Selector vs Broken `targetPort`

### Broken Selector (`kubectl get endpoints web-broken-selector-svc`)
```text
NAME                      ENDPOINTS   AGE
web-broken-selector-svc   <none>      12s
```

### Broken TargetPort (`kubectl get endpoints web-broken-port-svc`)
```text
NAME                  ENDPOINTS                                            AGE
web-broken-port-svc   10.244.0.15:9999,10.244.0.16:9999,10.244.0.17:9999   15s
```
*(Endpoints exist, but port 9999 is closed on the container -> `Connection refused`).*

