# Expected Outputs: Ingress Labs

Representative terminal outputs for `lab-11-ingress.md`.

---

## Experiment 1: `kubectl get pods -n ingress-nginx`
```text
NAME                                        READY   STATUS      RESTARTS   AGE
ingress-nginx-admission-create-abcde        0/1     Completed   0          45s
ingress-nginx-admission-patch-fghij         0/1     Completed   0          45s
ingress-nginx-controller-7c6974c4d8-klmno   1/1     Running     0          45s
```

## Experiment 3: Path-Based Routing Output
```text
Response from APP-V1
Response from APP-V2
```

## Experiment 4: `curl.exe -H "Host: v1.local.test" http://127.0.0.1/`
```text
Response from APP-V1
```

## Experiment 5: Broken Backend (`503`)
```text
HTTP/1.1 503 Service Temporarily Unavailable
```
In `kubectl describe ingress ingress-broken-backend`:
```text
Rules:
  Host        Path  Backends
  ----        ----  --------
  *           /broken   nonexistent-backend-svc:80 (<error: services "nonexistent-backend-svc" not found>)
```

