# Module 02: Pods — The Atomic Unit of Kubernetes

> **Prerequisites:** Complete [01-Architecture](../01-architecture/README.md) before starting this module.

---

## 🎯 Learning Objectives

By the end of this module you will be able to:

1. **Explain what a Pod is** — including the pause container, shared network namespace, and why Kubernetes uses Pods instead of bare containers
2. **Write Pod manifests from scratch** — understanding every field in `apiVersion`, `kind`, `metadata`, and `spec`
3. **Configure multi-container Pods** — using the sidecar, ambassador, and adapter patterns with shared volumes
4. **Control Pod lifecycle** — understand Pending → Running → Succeeded/Failed phases and all container states
5. **Choose the right restart policy** — `Always`, `OnFailure`, `Never` — for different workload types
6. **Use init containers** — to enforce startup ordering and dependency checks
7. **Troubleshoot Pod failures** — diagnose and fix `ImagePullBackOff`, `CrashLoopBackOff`, and `OOMKilled`

---

## 📚 Topics Covered

| Topic | File | Description |
|-------|------|-------------|
| All concepts | [concepts.md](concepts.md) | Deep theory: Pod internals, lifecycle, restart policies, field-by-field YAML guide |
| Basic Pod | [yaml/pod-basic.yaml](yaml/pod-basic.yaml) | Minimum required fields |
| Labels & Annotations | [yaml/pod-with-labels.yaml](yaml/pod-with-labels.yaml) | Rich metadata on a Pod |
| Resource limits | [yaml/pod-with-resources.yaml](yaml/pod-with-resources.yaml) | CPU/memory requests and limits |
| Environment vars | [yaml/pod-with-env.yaml](yaml/pod-with-env.yaml) | Passing config into containers |
| Multi-container | [yaml/pod-multi-container.yaml](yaml/pod-multi-container.yaml) | Sidecar pattern with shared volume |
| Init containers | [yaml/pod-init-container.yaml](yaml/pod-init-container.yaml) | Startup ordering |
| restartPolicy: Always | [yaml/pod-restart-always.yaml](yaml/pod-restart-always.yaml) | Infinite restart loop demo |
| restartPolicy: OnFailure | [yaml/pod-restart-onfailure.yaml](yaml/pod-restart-onfailure.yaml) | Restart only on non-zero exit |
| restartPolicy: Never | [yaml/pod-restart-never.yaml](yaml/pod-restart-never.yaml) | Run-once; reaches Completed |
| command vs args | [yaml/pod-command-args.yaml](yaml/pod-command-args.yaml) | Overriding ENTRYPOINT and CMD |
| ⚠️ Broken: image | [yaml/pod-broken-image.yaml](yaml/pod-broken-image.yaml) | Triggers ImagePullBackOff |
| ⚠️ Broken: command | [yaml/pod-broken-command.yaml](yaml/pod-broken-command.yaml) | Triggers CrashLoopBackOff |

---

## 🧪 Lab Navigation

| Experiment | Lab File | Description | Est. Duration |
|-----------|----------|-------------|---------------|
| 1 — Basic Pod lifecycle | [labs/lab-02-basic-pods.md](labs/lab-02-basic-pods.md#experiment-1) | Create, inspect, port-forward, delete | 15 min |
| 2 — Resource inspection | [labs/lab-02-basic-pods.md](labs/lab-02-basic-pods.md#experiment-2) | Requests, limits, describe deep-dive | 10 min |
| 3 — Environment variables | [labs/lab-02-basic-pods.md](labs/lab-02-basic-pods.md#experiment-3) | Inject config, exec into Pod | 10 min |
| 4 — Multi-container Pod | [labs/lab-02-basic-pods.md](labs/lab-02-basic-pods.md#experiment-4) | Sidecar logs, shared volume, shared network | 15 min |
| 5 — Init container | [labs/lab-02-basic-pods.md](labs/lab-02-basic-pods.md#experiment-5) | Watch phase transitions in real time | 10 min |
| 6 — Restart policies | [labs/lab-02-basic-pods.md](labs/lab-02-basic-pods.md#experiment-6) | Compare Always/OnFailure/Never | 15 min |
| 7 — Troubleshooting | [labs/lab-02-basic-pods.md](labs/lab-02-basic-pods.md#experiment-7) | Fix ImagePullBackOff & CrashLoopBackOff | 15 min |
| A — Comparison table | [labs/lab-02-comparison.md](labs/lab-02-comparison.md) | Side-by-side: limits, policies, commands | 10 min |

**Total estimated time:** ~100 minutes (split across multiple sessions)

---

## 🏆 Difficulty Levels

### Level 1 — Foundations (do these first)
- [ ] Run Experiment 1 (basic pod, describe, logs)
- [ ] Run Experiment 3 (env vars, exec into pod)
- [ ] Read [concepts.md](concepts.md) sections A, B, E

### Level 2 — Intermediate
- [ ] Run Experiment 4 (multi-container, shared volume)
- [ ] Run Experiment 5 (init containers)
- [ ] Run Experiment 6 (restart policies)
- [ ] Read [concepts.md](concepts.md) sections C, D, F

### Level 3 — Advanced
- [ ] Run Experiment 2 (resource limits, CPU throttle vs OOM)
- [ ] Run Experiment 7 (break and fix Pods)
- [ ] Complete [lab-02-comparison.md](labs/lab-02-comparison.md)
- [ ] Write your own Pod YAML from scratch without looking at examples

---

## 🤖 LLM Practice Prompt

Use this prompt with any LLM (Gemini, ChatGPT, Claude) to deepen your learning:

```
I am learning Kubernetes Pods. Please do the following:

1. Generate a complete Kubernetes Pod manifest for a FastAPI application container
   named "fastapi-app" using image "my-org/fastapi:1.0". Include:
   - Resource requests: CPU 200m, Memory 256Mi
   - Resource limits: CPU 1000m, Memory 512Mi
   - Three environment variables: APP_ENV=production, PORT=8000, LOG_LEVEL=info
   - imagePullPolicy: IfNotPresent
   - containerPort: 8000

2. Explain EVERY field in the manifest you generated — what it does,
   why it matters, and what happens if it is omitted.

3. Tell me: what happens if this pod exceeds its memory limit?
   What happens if it exceeds its CPU limit?

4. How would I add a sidecar container to this pod that ships logs to stdout
   from a shared volume?
```

---

## ✅ Completion Checklist

Before moving to the next module, verify you can answer these questions **without** looking at notes:

- [ ] What is the pause container and why does Kubernetes create it?
- [ ] Why do all containers in a Pod share the same IP address?
- [ ] What is the difference between `resources.requests` and `resources.limits`?
- [ ] What is the difference between `command` and `args` in a Pod spec vs Dockerfile?
- [ ] When would you choose `restartPolicy: OnFailure` over `Always`?
- [ ] What is an init container and how does it differ from a regular container?
- [ ] How do you view logs from a specific container in a multi-container Pod?
- [ ] What does `ImagePullBackOff` mean and how do you diagnose it?
- [ ] What does `CrashLoopBackOff` mean and how do you get logs from a crashed container?
- [ ] Why does deleting a bare Pod not bring it back automatically?

---

## ➡️ Next Module

[03 — Labels, Selectors & Metadata](../03-labels-selectors-metadata/README.md)

Learn how labels power service discovery, deployments, and all controller-to-pod relationships.

---

*Module 02 of the Kubernetes Learning Repository*
