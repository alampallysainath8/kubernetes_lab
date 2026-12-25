# 📄 YAML Fundamentals for Kubernetes

> YAML is the language of Kubernetes configuration. This guide covers everything you need to write correct, maintainable Kubernetes manifests.

---

## Table of Contents
1. [What is YAML?](#what-is-yaml)
2. [YAML Data Types](#yaml-data-types)
3. [YAML vs JSON Comparison](#yaml-vs-json-comparison)
4. [Indentation Rules](#indentation-rules)
5. [Common YAML Mistakes](#common-yaml-mistakes)
6. [Kubernetes YAML Structure](#kubernetes-yaml-structure)
7. [Annotated Kubernetes Examples](#annotated-kubernetes-examples)
8. [How to Validate YAML](#how-to-validate-yaml)
9. [YAML Anchors and Aliases](#yaml-anchors-and-aliases)
10. [PowerShell Tips for YAML](#powershell-tips-for-yaml)

---

## What is YAML?

**YAML Ain't Markup Language** (recursive acronym). It is a human-readable data serialization format. Kubernetes uses YAML to define the **desired state** of resources.

Key characteristics:
- Whitespace/indentation is **structurally significant** (like Python)
- Comments start with `#`
- Strings usually don't need quotes (but can be quoted)
- Multiple documents can exist in one file, separated by `---`

---

## YAML Data Types

### Scalars (single values)

```yaml
# String (no quotes needed unless it contains special chars)
name: my-nginx-pod

# String with special characters — use quotes
message: "Hello: World"
path: "C:\\Users\\sainath"

# Integer
replicas: 3
port: 8080

# Float
cpu: 0.5

# Boolean
enabled: true
disabled: false
readOnly: True   # also valid

# Null
value: null
empty:           # also null

# Multi-line string — newlines preserved (literal block scalar)
script: |
  #!/bin/bash
  echo "Starting app"
  ./run.sh

# Multi-line string — newlines folded into spaces (folded block scalar)
description: >
  This is a very long description
  that spans multiple lines but
  becomes a single line.
```

### Maps (key-value pairs)

```yaml
# Inline map
metadata: {name: my-pod, namespace: default}

# Block map (preferred for readability)
metadata:
  name: my-pod
  namespace: default
  labels:
    app: nginx
    env: production
```

### Sequences (lists)

```yaml
# Inline list
ports: [80, 443, 8080]

# Block list (preferred)
ports:
  - 80
  - 443
  - 8080

# List of maps
containers:
  - name: nginx
    image: nginx:1.25
  - name: sidecar
    image: fluent/fluent-bit:2.2
```

### Multiline Strings (Critical for Kubernetes)

```yaml
# Literal block: | preserves newlines exactly
# Used for scripts, certificates, multi-line configs
config.properties: |
  server.port=8080
  spring.datasource.url=jdbc:postgresql://db:5432/mydb
  spring.datasource.username=admin

# Folded block: > converts newlines to spaces (good for long single-line values)
description: >
  This nginx deployment serves
  the main web application.
  It runs 3 replicas.
# Result: "This nginx deployment serves the main web application. It runs 3 replicas."
```

---

## YAML vs JSON Comparison

Both YAML and JSON represent the same data. Kubernetes API accepts both; YAML is the preferred format for manifest files.

| Feature | YAML | JSON |
|---------|------|------|
| Readability | ✅ Human-friendly | ❌ Verbose with braces/brackets |
| Comments | ✅ `# comment` | ❌ Not supported |
| Multiline strings | ✅ `|` and `>` block scalars | ❌ Must escape `\n` |
| File extension | `.yaml` or `.yml` | `.json` |
| Superset | YAML is a superset of JSON | — |
| Strictness | ⚠️ Indentation-sensitive | ✅ Braces define structure |
| Tooling | `kubectl apply -f file.yaml` | `kubectl apply -f file.json` |

**Same resource in both formats:**

YAML:
```yaml
apiVersion: v1
kind: Pod
metadata:
  name: my-pod
  labels:
    app: nginx
spec:
  containers:
    - name: nginx
      image: nginx:1.25
      ports:
        - containerPort: 80
```

JSON:
```json
{
  "apiVersion": "v1",
  "kind": "Pod",
  "metadata": {
    "name": "my-pod",
    "labels": {
      "app": "nginx"
    }
  },
  "spec": {
    "containers": [
      {
        "name": "nginx",
        "image": "nginx:1.25",
        "ports": [
          {
            "containerPort": 80
          }
        ]
      }
    ]
  }
}
```

---

## Indentation Rules

> ⚠️ **This is the #1 source of Kubernetes YAML errors. Read carefully.**

**Rules:**
1. Use **spaces only** — NEVER tabs
2. Indent consistently — typically **2 spaces** per level (Kubernetes convention)
3. All items at the same level must have the **same indentation**
4. List items (`-`) are part of their parent's indentation level

```yaml
# ✅ CORRECT — consistent 2-space indentation
spec:
  containers:         # 2 spaces — child of spec
    - name: nginx     # 4 spaces — list item, child of containers
      image: nginx    # 6 spaces — child of list item
      ports:          # 6 spaces — same level as image
        - containerPort: 80  # 8 spaces — list item, child of ports

# ❌ WRONG — tabs used
spec:
	containers:        # TAB — will cause parse error

# ❌ WRONG — inconsistent indentation
spec:
  containers:
   - name: nginx      # 3 spaces — inconsistent
     image: nginx     # 5 spaces — inconsistent

# ❌ WRONG — list item at wrong level
spec:
  containers:
  - name: nginx       # 2 spaces — same as containers, wrong!
    image: nginx
```

**How to check for tabs in PowerShell:**
```powershell
# Show tab characters (they appear as whitespace but aren't spaces)
Get-Content pod.yaml | Select-String "`t"

# Replace all tabs with 2 spaces
(Get-Content pod.yaml) -replace "`t", "  " | Set-Content pod.yaml
```

---

## Common YAML Mistakes

### 1. Using Tabs Instead of Spaces

```yaml
# ❌ Error: mapping values are not allowed here
spec:
	containers:
```
**Fix:** Configure your editor to insert spaces when Tab is pressed. In VS Code: `Settings → Editor: Insert Spaces = true`

### 2. Wrong Indentation for List Items

```yaml
# ❌ The hyphen is at the wrong level
containers:
- name: nginx        # Should be indented under containers
  image: nginx:1.25

# ✅ Correct
containers:
  - name: nginx
    image: nginx:1.25
```

### 3. Missing Quotes Around Special Characters

```yaml
# ❌ The colon causes YAML to interpret this as a map
command: /bin/sh -c echo hello: world

# ✅ Use quotes
command: "/bin/sh -c echo hello: world"

# Common values that need quoting:
# - Values containing : or # or { } [ ]
# - Values that look like numbers but should be strings
version: "1.10"    # Without quotes, 1.10 is a float → "1.1"
port: "8080"       # Usually fine either way for K8s
```

### 4. Boolean vs String Confusion

```yaml
# ❌ These are booleans, not strings: true, false, yes, no, on, off
readOnly: yes     # Parsed as boolean true — might be fine
value: "yes"      # This is explicitly the string "yes"

# In K8s, most boolean fields accept both
readOnly: true    # ✅ Correct boolean usage
```

### 5. Incorrect apiVersion

```yaml
# ❌ Old/removed API versions
apiVersion: extensions/v1beta1    # Removed in K8s 1.22
apiVersion: apps/v1beta1          # Removed in K8s 1.16

# ✅ Current stable APIs
apiVersion: apps/v1               # Deployments, ReplicaSets, StatefulSets
apiVersion: v1                    # Pods, Services, ConfigMaps, Secrets
apiVersion: batch/v1              # Jobs, CronJobs
apiVersion: networking.k8s.io/v1  # Ingress, NetworkPolicy
```

### 6. Forgetting Required Fields

```yaml
# ❌ Missing required metadata.name
apiVersion: v1
kind: Pod
spec:
  containers:
    - name: nginx
      image: nginx

# ✅ Always include apiVersion, kind, metadata.name, spec
apiVersion: v1
kind: Pod
metadata:
  name: my-pod        # Required!
spec:
  containers:
    - name: nginx
      image: nginx:1.25
```

---

## Kubernetes YAML Structure

Every Kubernetes manifest has the same top-level structure:

```yaml
# ─── REQUIRED FIELDS ───────────────────────────────────────────────────────

apiVersion: apps/v1
# Which API group and version manages this resource.
# Format: <group>/<version> or just <version> for core group
# Use: kubectl api-versions to list available versions
# Use: kubectl explain <kind> to see the right apiVersion

kind: Deployment
# The type of Kubernetes resource.
# Use: kubectl api-resources to list all resource types

metadata:
  name: my-nginx-deploy
  # Unique name within the namespace. Required.

  namespace: default
  # Which namespace this resource lives in.
  # Optional: defaults to "default" namespace

  labels:
    app: nginx
    env: production
    version: "1.25"
  # Key-value pairs for organizing and selecting resources.
  # Used by Services to find Pods, by controllers to find their resources.

  annotations:
    description: "Main nginx deployment for the web app"
    contact: "platform-team@company.com"
  # Non-identifying metadata. Not used for selection.
  # Good for documentation, build info, tool metadata.

# ─── SPEC (desired state) ──────────────────────────────────────────────────

spec:
  # The desired state. Fields vary by resource type.
  # Use: kubectl explain <kind>.spec for available fields
  replicas: 3
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
        - name: nginx
          image: nginx:1.25

# ─── STATUS (current state — set by Kubernetes, do not write this) ─────────

# status:                        # Kubernetes writes this, not you
#   replicas: 3
#   readyReplicas: 3
#   conditions: [...]
```

---

## Annotated Kubernetes Examples

### Complete Pod Manifest

```yaml
apiVersion: v1               # Core API group
kind: Pod                    # Resource type
metadata:
  name: web-pod              # DNS-safe name: lowercase, alphanumeric, hyphens
  namespace: default         # Namespace (optional, defaults to "default")
  labels:
    app: web                 # Used by Services to target this Pod
    tier: frontend           # Custom label for your use
  annotations:
    description: "Nginx web server pod for demo"
spec:
  containers:                # List of containers (most Pods have one)
    - name: nginx            # Container name (unique within Pod)
      image: nginx:1.25      # Always pin to a specific version in production!
      ports:
        - containerPort: 80  # Informational only — doesn't actually open the port
          protocol: TCP
      env:                   # Environment variables
        - name: ENVIRONMENT
          value: "development"
      resources:             # Always set in production!
        requests:            # Minimum guaranteed resources
          cpu: "100m"        # 100 millicores = 0.1 CPU core
          memory: "128Mi"    # 128 mebibytes
        limits:              # Maximum allowed
          cpu: "500m"
          memory: "256Mi"
      livenessProbe:         # Restart container if this fails
        httpGet:
          path: /            # HTTP GET to / on port 80
          port: 80
        initialDelaySeconds: 10   # Wait 10s before first check
        periodSeconds: 10          # Check every 10s
      readinessProbe:        # Remove from Service endpoints if this fails
        httpGet:
          path: /
          port: 80
        initialDelaySeconds: 5
        periodSeconds: 5
  restartPolicy: Always      # Always | OnFailure | Never
```

### Complete Service Manifest

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-service
  namespace: default
  labels:
    app: web
spec:
  type: ClusterIP            # ClusterIP | NodePort | LoadBalancer
  selector:
    app: web                 # Routes traffic to Pods with label app=web
  ports:
    - name: http             # Port name (useful when multiple ports)
      port: 80               # Port the Service listens on
      targetPort: 80         # Port the Pod container listens on
      protocol: TCP
```

---

## How to Validate YAML

### Method 1: `kubectl apply --dry-run`

```powershell
# Client-side validation (no cluster needed)
kubectl apply -f pod.yaml --dry-run=client

# Server-side validation (requires cluster, more thorough)
kubectl apply -f pod.yaml --dry-run=server

# Validate multiple files
kubectl apply -f . --dry-run=client  # All YAML files in current directory
```

### Method 2: `kubectl explain`

```powershell
# See all top-level fields for a resource
kubectl explain pod

# Drill down into specific fields
kubectl explain pod.spec
kubectl explain pod.spec.containers
kubectl explain pod.spec.containers.resources

# See the apiVersion for a resource type
kubectl explain deployment | Select-String "VERSION"
```

### Method 3: Check YAML syntax only (without K8s validation)

```powershell
# Using Python (usually available)
python -c "import yaml; yaml.safe_load(open('pod.yaml'))" && Write-Host "Valid YAML"

# Or install yamllint via pip
pip install yamllint
yamllint pod.yaml
```

---

## YAML Anchors and Aliases

Anchors let you define a value once and reuse it elsewhere, reducing repetition.

```yaml
# Define an anchor with &anchor-name
x-common-labels: &common-labels
  app: my-app
  team: platform
  env: production

# Reference it with *anchor-name
metadata:
  name: pod-a
  labels:
    <<: *common-labels   # Merge the anchor's map into this map
    extra-label: "value" # Can add extra keys

---
metadata:
  name: pod-b
  labels:
    <<: *common-labels   # Reuse the same labels
```

> ⚠️ **Note:** Kubernetes itself does not support YAML anchors — the YAML parser processes them before sending to the API server. Tools like Helm, Kustomize, or plain `kubectl apply` all handle anchors fine. But if you're building a tool that reads K8s YAML, process YAML anchors first.

---

## PowerShell Tips for YAML

```powershell
# Apply a manifest
kubectl apply -f pod.yaml

# Apply all YAML files in a directory
kubectl apply -f .\manifests\

# View a resource as YAML (what K8s has stored)
kubectl get pod my-pod -o yaml

# View a resource as YAML and save to file
kubectl get pod my-pod -o yaml | Out-File -Encoding utf8 my-pod-export.yaml

# Generate a base YAML template (dry-run without applying)
kubectl run nginx --image=nginx:1.25 --dry-run=client -o yaml

# Generate a Deployment template
kubectl create deployment nginx --image=nginx:1.25 --replicas=3 --dry-run=client -o yaml

# Generate a Service template
kubectl expose deployment nginx --port=80 --dry-run=client -o yaml

# Redirect template to file for editing
kubectl create deployment nginx --image=nginx:1.25 --dry-run=client -o yaml | Out-File -Encoding utf8 nginx-deploy.yaml

# Diff current cluster state vs your local YAML
kubectl diff -f pod.yaml

# Edit a resource live (opens in Notepad on Windows)
kubectl edit pod my-pod

# Get resource and output specific field using jsonpath
kubectl get pod my-pod -o jsonpath="{.status.podIP}"

# Check YAML indentation issues — look for tab characters
Select-String -Path pod.yaml -Pattern "`t" -CaseSensitive
```

**VS Code settings for YAML editing (`settings.json`):**
```json
{
  "editor.insertSpaces": true,
  "editor.tabSize": 2,
  "[yaml]": {
    "editor.tabSize": 2,
    "editor.insertSpaces": true
  },
  "yaml.schemas": {
    "kubernetes": "*.yaml"
  }
}
```

Install the **YAML** extension by Red Hat and **Kubernetes** extension by Microsoft in VS Code for inline validation and autocomplete.
