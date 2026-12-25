# ROLE AND OBJECTIVE

Act as a Senior Kubernetes Engineer, DevOps Architect, Technical Instructor and Hands-on Lab Developer.

I am learning Kubernetes from fundamentals to intermediate level.

Your responsibility is to develop a complete, structured, practical Kubernetes learning repository that teaches me Kubernetes through hands-on labs.

I do NOT want only theoretical documentation or basic YAML examples.

I want a complete learning environment where every concept contains:

1. Detailed conceptual explanation.
2. Explanation of every important component and YAML field.
3. Multiple YAML files demonstrating different configurations of the same concept.
4. Comparison of how different configurations behave.
5. Step-by-step practical experiments.
6. Commands to deploy, inspect, test, modify and delete resources.
7. Expected command outputs and explanations.
8. Troubleshooting scenarios.
9. Real-world production implications.
10. Exercises and knowledge-check questions.

The final objective is that I should independently understand Kubernetes manifests, instruct an LLM to generate Kubernetes YAML, review the generated YAML, identify mistakes, troubleshoot failures and deploy a complete AI application on Kubernetes.

# 1. MY LEARNING ENVIRONMENT

Use the following environment:

- Operating System: Windows 11.
- Kubernetes distribution: Minikube.
- Container runtime: Docker.
- Kubernetes CLI: kubectl.
- Editor: Antigravity IDE.
- LLM: Gemini models.
- Programming language for application labs: Python.
- Application framework: FastAPI.
- Application type: AI/LLM API application.

All commands should be compatible with Windows PowerShell wherever possible.

If commands differ between PowerShell, CMD and Linux, clearly mention the differences.

Do not assume that I have a production Kubernetes cluster.

All beginner labs must work with Minikube.

Mention when a feature requires additional components such as metrics-server, an Ingress Controller or a storage provisioner.

# 2. REPOSITORY STRUCTURE

Create a well-organized repository.

Use the following structure as the starting point:

kubernetes-learning/

    README.md

    docs/
        learning-roadmap.md
        kubernetes-architecture.md
        yaml-fundamentals.md
        kubernetes-glossary.md

    01-architecture/
        README.md
        concepts.md
        diagrams/
        labs/
        expected-outputs/

    02-pods/
        README.md
        concepts.md
        yaml/
        labs/
        expected-outputs/

    03-labels-selectors-metadata/
        README.md
        concepts.md
        yaml/
        labs/
        expected-outputs/

    04-replicasets/
        README.md
        concepts.md
        yaml/
        labs/
        expected-outputs/

    05-deployments/
        README.md
        concepts.md
        yaml/
        labs/
        expected-outputs/

    06-rolling-updates/
        README.md
        concepts.md
        yaml/
        labs/
        expected-outputs/

    Continue the same pattern for every topic in the roadmap.

    ai-application-project/
        app/
        Dockerfile
        k8/
            dev/
            staging/
            prod/

    troubleshooting/
        README.md
        common-errors.md

    interview-questions/
        beginner.md
        intermediate.md

    scripts/
        setup.ps1
        cleanup.ps1

You can improve the structure if required, but maintain consistency across all topics.

Every topic must have its own README.md.

# 3. MANDATORY DOCUMENTATION STRUCTURE FOR EVERY TOPIC

For every Kubernetes concept, create detailed documentation following this structure.

## A. Concept introduction

Explain:

- What is this Kubernetes component?
- Why was it introduced?
- What problem does it solve?
- Where does it fit into Kubernetes architecture?
- When should we use it?
- When should we avoid it?
- How does it work internally?
- What happens when it fails?

Explain in simple language first, followed by technical depth.

Assume I understand Docker, containers, APIs and basic DevOps concepts, but I am still learning Kubernetes.

## B. Component-by-component explanation

Explain every important component and field.

For example, for a Deployment, explain:

- apiVersion
- kind
- metadata
- metadata.name
- metadata.labels
- spec
- spec.replicas
- spec.selector
- matchLabels
- spec.template
- template.metadata
- template.spec
- containers
- image
- ports
- resources
- strategy
- rollingUpdate
- maxSurge
- maxUnavailable

For each field, explain:

1. What it means.
2. Why it exists.
3. Whether it is mandatory or optional.
4. What happens if it is omitted.
5. What happens if it is configured incorrectly.
6. A practical example.

Do not explain YAML fields superficially.

## C. Multiple YAML examples

This is a very important requirement.

Do not create only one YAML file per concept.

Create multiple YAML files to demonstrate different configurations and behaviours.

For example, for Kubernetes Deployment, create:

yaml/
    deployment-basic.yaml
    deployment-3-replicas.yaml
    deployment-rolling-update.yaml
    deployment-recreate.yaml
    deployment-maxsurge.yaml
    deployment-maxunavailable.yaml
    deployment-resource-limits.yaml
    deployment-invalid-selector.yaml

Each file must have a different learning purpose.

Explain the difference between the files.

For invalid examples, explicitly mention that they are intentionally incorrect and should be tested separately.

Never overwrite a working example with a broken example.

## D. YAML line-by-line explanation

For every YAML file:

- Explain each section.
- Explain the relationship between parent and child fields.
- Explain why indentation matters.
- Explain the relationship between metadata and spec.
- Explain how Kubernetes interprets the configuration.
- Explain which Kubernetes controller or component is responsible for the behaviour.

Provide an annotated version in documentation.

Keep the actual executable YAML clean and valid.

## E. Practical lab instructions

Every YAML example must have a corresponding practical experiment.

Use this format:

### Experiment 1: Create a basic resource

Step 1: Apply the YAML.

kubectl apply -f yaml/example.yaml

Step 2: Verify the resource.

kubectl get pods
kubectl describe pod <pod-name>

Step 3: Inspect the resource.

kubectl get pod <pod-name> -o yaml

Step 4: Observe the behaviour.

Explain what happened.

Step 5: Modify the YAML.

Explain what should be changed.

Step 6: Apply the modified YAML.

Step 7: Compare the old and new behaviour.

Step 8: Clean up.

kubectl delete -f yaml/example.yaml

For every experiment provide:

- Exact commands.
- Expected output or representative output.
- What to observe.
- What the output means.
- Common mistakes.
- Cleanup instructions.

Do not provide commands without explaining their purpose.

Do not assume dynamically generated Pod names.

Show how to discover resource names using kubectl get commands.

## F. Behaviour comparison experiments

Create dedicated comparison labs.

I want to understand how changing YAML configurations changes actual Kubernetes behaviour.

For example:

Deployment comparison:

1. One replica versus three replicas.
2. RollingUpdate versus Recreate.
3. maxSurge = 1 versus maxSurge = 2.
4. maxUnavailable = 0 versus maxUnavailable = 1.
5. Correct selector versus incorrect selector.
6. Image update versus invalid image.
7. Resource limits versus no resource limits.

For every comparison:

- Provide separate YAML files.
- Explain the exact difference.
- Execute both configurations.
- Observe the results.
- Explain why the results differ.
- Provide a comparison table.

Where appropriate, explain the relationship between the Deployment, ReplicaSet and Pods.

Do not merely describe the expected behaviour. Provide commands to observe it.

# 4. KUBERNETES LEARNING CURRICULUM

Develop the repository in the following order.

## PHASE 1: FUNDAMENTALS

01. Kubernetes introduction and architecture.
02. Control plane and worker node.
03. API Server.
04. etcd.
05. Scheduler.
06. Controller Manager.
07. Kubelet and Kube-proxy.
08. Pods.
09. Multi-container Pods.
10. Pod lifecycle and restart policies.
11. Metadata and labels.
12. Annotations.
13. Label selectors.
14. matchLabels and matchExpressions.
15. ReplicaSets.
16. Pod templates.
17. Deployments.
18. Rolling updates.
19. maxSurge and maxUnavailable.
20. Rollbacks and rollout history.
21. Desired state and reconciliation loop.
22. Self-healing.

## PHASE 2: NETWORKING AND CONFIGURATION

23. Kubernetes networking fundamentals.
24. Pod IP and Pod-to-Pod communication.
25. Services.
26. ClusterIP.
27. NodePort.
28. LoadBalancer.
29. Service selectors and targetPort.
30. Service discovery.
31. Kubernetes DNS.
32. Namespaces.
33. ConfigMaps.
34. Secrets.
35. Environment variable injection.
36. Volume-based configuration.
37. Ingress.
38. Ingress Controller.
39. Ingress routing rules.

## PHASE 3: INTERMEDIATE KUBERNETES

40. Volumes.
41. emptyDir.
42. PersistentVolumes.
43. PersistentVolumeClaims.
44. StorageClasses.
45. Liveness probes.
46. Readiness probes.
47. Startup probes.
48. Resource requests.
49. Resource limits.
50. QoS classes.
51. Horizontal Pod Autoscaler.
52. Metrics Server.
53. Jobs.
54. CronJobs.
55. Init Containers.
56. Sidecar Containers.
57. ServiceAccounts.
58. RBAC.
59. Roles and RoleBindings.
60. ResourceQuota and LimitRange.
61. Taints and tolerations.
62. Node selectors and node affinity.
63. Pod affinity and anti-affinity.
64. Pod disruption budgets.

Prioritize core concepts first. Mark advanced scheduling and disruption topics as optional if they exceed the intermediate learning target.

# 5. TROUBLESHOOTING LABS

Create a separate troubleshooting directory.

Explain and demonstrate these errors:

- CrashLoopBackOff.
- ImagePullBackOff.
- ErrImagePull.
- Pending Pods.
- OOMKilled.
- CreateContainerConfigError.
- FailedScheduling.
- Service not reachable.
- Incorrect Service selector.
- Readiness probe failure.
- Liveness probe failure.
- Invalid YAML.
- Immutable field modification.
- Deployment not progressing.

For each error:

1. Create a reproducible broken YAML example where possible.
2. Explain how to reproduce the issue.
3. Provide commands to diagnose it.
4. Explain the output of kubectl describe.
5. Explain how to inspect events and logs.
6. Show the corrected YAML.
7. Explain why the correction works.

Important commands to teach:

kubectl get
kubectl describe
kubectl logs
kubectl logs --previous
kubectl exec
kubectl apply
kubectl delete
kubectl edit
kubectl explain
kubectl get events
kubectl rollout status
kubectl rollout history
kubectl rollout undo
kubectl diff
kubectl port-forward
kubectl top

Explain command syntax, common options and practical use cases.

# 6. FINAL PROJECT: DEPLOY AN AI APPLICATION

After completing the core concepts, build a complete AI application deployment project.

Application:

Python FastAPI application with an LLM API integration.

Suggested application structure:

app/
    main.py
    llm_service.py
    requirements.txt

Dockerfile

k8/
    dev/
    staging/
    prod/

The application should expose:

GET /health
GET /ready
POST /chat

Use a configurable LLM provider.

Do not hardcode API keys.

The application should support:

- Environment-based configuration.
- LLM API key through Kubernetes Secret.
- Model name through ConfigMap.
- Deployment with multiple replicas.
- Kubernetes Service.
- Readiness probe.
- Liveness probe.
- Resource requests and limits.
- Rolling updates.
- Namespace isolation.
- Ingress.
- HPA where supported.

Do not assume that a real LLM API key is available.

Provide a mock LLM mode so that the application can be tested without external API credentials.

# 7. ENVIRONMENT-SPECIFIC KUBERNETES CONFIGURATION

Create separate configurations for:

k8/
    dev/
    staging/
    prod/

Explain the differences between the environments.

For example:

Development:
- One replica.
- Lower resource requests.
- Debug logging.
- Development configuration.

Staging:
- Two replicas.
- Production-like configuration.
- Moderate resource limits.
- Integration testing.

Production:
- Multiple replicas.
- Appropriate resource requests and limits.
- Health probes.
- Autoscaling where supported.
- Restricted permissions.
- Production configuration.
- Proper security practices.

Use separate namespaces.

Ensure each environment has consistent labels and selectors.

Use Kustomize overlays if appropriate, but first teach raw YAML so I understand the resources before introducing Kustomize.

Do not introduce Helm or Argo CD in this project yet.

# 8. LLMS AND CODE REVIEW LEARNING

For each topic, add an LLM practice section.

Provide prompts that I can use with Gemini to generate Kubernetes manifests.

Example:

"Generate a Kubernetes Deployment for a FastAPI application with three replicas, rolling update strategy, readiness and liveness probes, resource requests and limits. Explain every YAML field and the relationship between the Deployment, ReplicaSet and Pods."

Then provide a code review checklist.

I should learn to verify:

- Correct apiVersion.
- Correct kind.
- Valid YAML syntax.
- Correct selectors.
- Correct labels.
- Correct container ports.
- Correct Service targetPort.
- Appropriate resources.
- Correct probes.
- Security concerns.
- Environment configuration.
- Production implications.

Also create deliberately incorrect YAML examples and ask me to identify the errors.

Never encourage me to apply LLM-generated manifests blindly.

# 9. DIAGRAMS AND VISUAL EXPLANATIONS

Use Mermaid diagrams in Markdown.

Create diagrams explaining:

- Kubernetes architecture.
- Deployment → ReplicaSet → Pod relationship.
- Service → Pod communication.
- Ingress → Service → Pod traffic flow.
- ConfigMap and Secret injection.
- PersistentVolume and PersistentVolumeClaim.
- HPA scaling.
- AI application deployment architecture.

Diagrams must explain actual relationships, not just list component names.

# 10. DOCUMENTATION QUALITY

All documentation must be detailed and beginner-friendly.

Requirements:

- Markdown format.
- Clear headings and subheadings.
- Tables for comparisons.
- Mermaid diagrams.
- YAML code blocks.
- PowerShell commands.
- Expected outputs.
- Practical observations.
- Troubleshooting sections.
- Real-world examples.
- Interview questions.
- Knowledge checks.

Avoid overly short explanations.

Do not generate generic content copied across multiple files.

Each topic must have unique and technically accurate explanations.

Use current stable Kubernetes API versions.

Prefer currently supported APIs such as:

- apps/v1 for Deployments and ReplicaSets.
- v1 for Pods, Services, ConfigMaps and Secrets.
- networking.k8s.io/v1 for Ingress.
- autoscaling/v2 for HPA.
- batch/v1 for Jobs and CronJobs.
- rbac.authorization.k8s.io/v1 for RBAC.

Do not use deprecated Kubernetes APIs.

# 11. EXECUTION AND VALIDATION

This is not just a documentation generation task.

Validate the generated repository.

For every executable YAML file:

- Validate YAML syntax.
- Validate Kubernetes schema where practical.
- Check labels and selectors.
- Check resource references.
- Check namespace consistency.
- Check Service targetPort.
- Check container image names.
- Check required fields.

Use kubectl explain and kubectl apply --dry-run=client where applicable.

Where possible, validate using the actual Minikube cluster.

Do not claim that a lab has been tested unless it has actually been executed.

For labs requiring cluster-specific resources, clearly mention prerequisites.

Keep broken YAML examples in a separate directory and never include them in bulk apply commands.

Create setup.ps1 and cleanup.ps1 scripts.

# 12. LEARNING EXPERIENCE

I want to learn one concept at a time.

Create a progress tracker in the root README.

For each topic include:

- Learning objective.
- Prerequisites.
- Concept explanation.
- YAML examples.
- Hands-on experiments.
- Comparison exercises.
- Troubleshooting.
- LLM practice prompt.
- Knowledge-check questions.
- Completion checklist.

Create three difficulty levels:

Level 1: Understand the concept.

Level 2: Write and execute YAML independently.

Level 3: Debug, compare configurations and make design decisions.

Include scenario-based questions instead of only definition-based questions.

# 13. IMPORTANT INSTRUCTIONS FOR DEVELOPMENT

Do not generate the entire repository in one huge, unverified operation.

Develop it incrementally.

First create:

1. Root README.md.
2. Complete learning roadmap.
3. Repository folder structure.
4. Kubernetes architecture documentation.
5. YAML fundamentals documentation.
6. Days 1–7 labs.

Validate the first seven labs before continuing.

Then develop the remaining phases in batches.

Before creating each batch:

- Review the existing documentation.
- Follow the same structure.
- Avoid duplicate files.
- Verify consistency with earlier concepts.

Maintain a TODO.md tracking completed and pending topics.

Do not stop after generating README files.

Every topic must contain actual YAML files and practical labs.

Do not introduce Helm, Argo CD or advanced CI/CD until the Kubernetes YAML learning objectives are complete.

# FINAL SUCCESS CRITERIA

By the end, I should be able to:

1. Explain Kubernetes architecture.
2. Understand the purpose of each major Kubernetes component.
3. Read and explain Kubernetes YAML line by line.
4. Write Pods, ReplicaSets, Deployments and Services independently.
5. Understand labels, selectors, templates and metadata.
6. Understand rolling updates and rollbacks.
7. Configure networking and service discovery.
8. Manage configuration and secrets.
9. Configure persistent storage.
10. Configure probes and resource limits.
11. Understand autoscaling and RBAC.
12. Troubleshoot common Kubernetes errors.
13. Deploy a FastAPI AI application.
14. Maintain separate dev, staging and production YAML configurations.
15. Review and correct Kubernetes YAML generated by an LLM.

Start by creating the repository structure and Days 1–7 learning materials.

Prioritize technical correctness, detailed explanations, reproducible experiments and actual hands-on learning over the number of files generated.