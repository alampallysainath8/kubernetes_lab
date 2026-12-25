# Expected Outputs: Secrets Labs

Representative terminal outputs for `lab-10-secrets.md`.

---

## Experiment 1: `kubectl describe secret app-secret-base64`
```text
Name:         app-secret-base64
Namespace:    default
Labels:       app=secret-demo
Annotations:  <none>

Type:  Opaque

Data
====
DB_PASSWORD:     12 bytes
GEMINI_API_KEY:  21 bytes
```

## Experiment 2: PowerShell Base64 Decode
```text
demo-gemini-key-12345
```

## Experiment 3: `kubectl logs pod-secret-env`
```text
GEMINI_API_KEY length is 21
```

## Experiment 4: `kubectl logs pod-secret-volume`
```text
Filesystem                Size      Used Available Use% Mounted on
tmpfs                     1.9G      8.0K      1.9G   0% /etc/secrets
```

## Experiment 6: Missing Secret Error
```text
NAME                        READY   STATUS                       RESTARTS   AGE
pod-broken-missing-secret   0/1     CreateContainerConfigError   0          10s
```

