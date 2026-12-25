# Expected Outputs: ConfigMap Labs

Representative terminal outputs for `lab-09-configmaps.md`.

---

## Experiment 1: `kubectl get cm`
```text
NAME               DATA   AGE
app-config-basic   5      12s
app-config-files   2      10s
cli-demo-cm        2      5s
```

## Experiment 2: `kubectl logs pod-cm-single-env`
```text
APP_MODE=development MODEL=gemini-2.5-flash
```

## Experiment 4: `kubectl exec pod-cm-volume -- ls -la /etc/app-config`
```text
total 0
drwxrwxrwx    3 root     root           180 Dec 20 03:15 .
drwxr-xr-x    1 root     root          4096 Dec 20 03:15 ..
drwxr-xr-x    2 root     root           140 Dec 20 03:15 ..2026_12_20_03_15_02.123456789
lrwxrwxrwx    1 root     root            31 Dec 20 03:15 ..data -> ..2026_12_20_03_15_02.123456789
lrwxrwxrwx    1 root     root            14 Dec 20 03:15 APP_ENV -> ..data/APP_ENV
lrwxrwxrwx    1 root     root            22 Dec 20 03:15 ENABLE_MOCK_LLM -> ..data/ENABLE_MOCK_LLM
lrwxrwxrwx    1 root     root            16 Dec 20 03:15 LOG_LEVEL -> ..data/LOG_LEVEL
lrwxrwxrwx    1 root     root            17 Dec 20 03:15 MAX_TOKENS -> ..data/MAX_TOKENS
lrwxrwxrwx    1 root     root            17 Dec 20 03:15 MODEL_NAME -> ..data/MODEL_NAME
```

## Experiment 7A: Immutable ConfigMap Patch Rejection
```text
The ConfigMap "app-config-v1-immutable" is invalid: data: Forbidden: field is immutable when `immutable` is set
```

## Experiment 7B: Missing ConfigMap Error
```text
NAME                    READY   STATUS                       RESTARTS   AGE
pod-broken-missing-cm   0/1     CreateContainerConfigError   0          15s
```
Events snippet:
```text
Warning  Failed  12s (x2 over 14s)  kubelet  Error: configmap "nonexistent-configmap" not found
```

