# Diagrams: Rolling Updates and Rollback State Machines

Visual flows illustrating zero-downtime rollouts, surge parameter bounds, and recovery sequences.

---

## 1. Zero-Downtime Rolling Update Progression (3 Replicas)

How Pods are gradually swapped without dropping client traffic:

```mermaid
stateDiagram-v2
    state "Initial State (v1)" as S0 {
        [*] --> Pod1_v1: Ready
        [*] --> Pod2_v1: Ready
        [*] --> Pod3_v1: Ready
    }

    state "Step 1: Surge New Pod" as S1 {
        Pod1_v1 --> Pod1_v1: Running
        Pod2_v1 --> Pod2_v1: Running
        Pod3_v1 --> Pod3_v1: Running
        [*] --> Pod4_v2: Creating & Starting
    }

    state "Step 2: Terminate First Old Pod" as S2 {
        Pod4_v2 --> Pod4_v2: Ready!
        Pod1_v1 --> Terminating: SIGTERM sent
        Pod2_v1 --> Pod2_v1: Running
        Pod3_v1 --> Pod3_v1: Running
    }

    state "Step 3: Repeat Until Complete" as S3 {
        Pod4_v2 --> Pod4_v2: Ready
        [*] --> Pod5_v2: Ready
        [*] --> Pod6_v2: Ready
        Pod2_v1 --> Terminated
        Pod3_v1 --> Terminated
    }

    S0 --> S1: Trigger image update
    S1 --> S2: Pod4 passes readiness probe
    S2 --> S3: Swap remaining replicas
```

---

## 2. Surge Boundary Decision Tree

```mermaid
graph TD
    Start["Deployment has Replicas = N"] --> Params["maxSurge = S, maxUnavailable = U"]
    Params --> UpperBound["Max Running Pods at any instant = N + S"]
    Params --> LowerBound["Min Available Pods at any instant = N - U"]
    UpperBound --> Example["Example: Replicas=4, maxSurge=1, maxUnavailable=0<br/>Max Pods = 5, Min Pods = 4 (100% Availability)"]
```

---

## 3. Rollback State Recovery

```mermaid
flowchart LR
    subgraph Stalled Release
        BrokenRS["RS-v2 (image: nginx:broken)<br/>1 pod in CrashLoopBackOff<br/>Rollout Stalled"]
    end

    subgraph Rollback Command
        Cmd["kubectl rollout undo deploy/app"]
    end

    subgraph Restored State
        HealthyRS["RS-v1 (image: nginx:1.25)<br/>Scaled back to 3 replicas<br/>100% Healthy"]
    end

    BrokenRS --> Cmd
    Cmd --> HealthyRS
```

