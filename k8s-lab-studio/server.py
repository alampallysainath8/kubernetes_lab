#!/usr/bin/env python3
"""
K8s Lab Studio — Local Backend Server (Zero Dependencies)
Runs a clean local web UI for practicing Kubernetes labs against Minikube/Docker Desktop
with integrated PowerShell command execution, YAML runner, live cluster view, and AI tutor.
"""

from __future__ import annotations

import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

# ---------------------------------------------------------------------------
# Paths & Configuration
# ---------------------------------------------------------------------------

APP_DIR = Path(__file__).resolve().parent
STATIC_DIR = APP_DIR / "static"
REPO_ROOT = APP_DIR.parent
LEARNING_DIR = REPO_ROOT / "kubernetes-learning"
CONFIG_FILE = APP_DIR / "config.json"
PROGRESS_FILE = APP_DIR / "progress.json"

DEFAULT_PORT = int(os.environ.get("K8S_LAB_PORT", "8765"))
DEFAULT_HOST = "127.0.0.1"

DEFAULT_CONFIG: dict[str, Any] = {
    "aiProvider": "offline",  # "offline" | "gemini" | "openai"
    "geminiApiKey": "",
    "geminiModel": "gemini-2.5-flash",
    "openaiBaseUrl": "http://localhost:11434/v1",
    "openaiApiKey": "",
    "openaiModel": "llama3.2",
    "defaultDriver": "docker",
    "defaultCpus": 2,
    "defaultMemory": 4096,
    "defaultProfile": "minikube",
}


def load_json_file(path: Path, default: dict[str, Any]) -> dict[str, Any]:
    if not path.exists():
        return dict(default)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            merged = dict(default)
            merged.update(data)
            return merged
    except Exception:
        pass
    return dict(default)


def save_json_file(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def mask_secret(val: str) -> str:
    if not val:
        return ""
    if len(val) <= 8:
        return "*" * len(val)
    return val[:4] + "*" * (len(val) - 8) + val[-4:]


def safe_resolve_learning_path(rel_path: str) -> Path:
    """Resolve a relative path safely inside kubernetes-learning/."""
    clean = rel_path.replace("\\", "/").lstrip("/")
    target = (LEARNING_DIR / clean).resolve()
    learning_resolved = LEARNING_DIR.resolve()
    if target != learning_resolved and learning_resolved not in target.parents:
        raise ValueError("Path escapes kubernetes-learning directory")
    return target


# ---------------------------------------------------------------------------
# Shell / Tool Helpers
# ---------------------------------------------------------------------------

def run_cmd(
    args: list[str] | str,
    cwd: Path | None = None,
    timeout: int = 30,
    shell: bool = False,
    input_text: str | None = None,
) -> dict[str, Any]:
    start = time.time()
    try:
        proc = subprocess.run(
            args,
            cwd=str(cwd) if cwd else str(LEARNING_DIR),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            shell=shell,
            input=input_text,
        )
        duration_ms = int((time.time() - start) * 1000)
        return {
            "ok": proc.returncode == 0,
            "code": proc.returncode,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
            "durationMs": duration_ms,
        }
    except subprocess.TimeoutExpired as exc:
        duration_ms = int((time.time() - start) * 1000)
        return {
            "ok": False,
            "code": -1,
            "stdout": (exc.stdout or "") if isinstance(exc.stdout, str) else "",
            "stderr": f"Command timed out after {timeout}s.",
            "durationMs": duration_ms,
        }
    except FileNotFoundError as exc:
        duration_ms = int((time.time() - start) * 1000)
        return {
            "ok": False,
            "code": -1,
            "stdout": "",
            "stderr": f"Command not found: {exc}",
            "durationMs": duration_ms,
        }
    except Exception as exc:
        duration_ms = int((time.time() - start) * 1000)
        return {
            "ok": False,
            "code": -1,
            "stdout": "",
            "stderr": str(exc),
            "durationMs": duration_ms,
        }


def run_powershell(command: str, cwd: Path | None = None, timeout: int = 60) -> dict[str, Any]:
    ps_bin = shutil.which("pwsh") or shutil.which("powershell") or "powershell"
    return run_cmd(
        [ps_bin, "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", command],
        cwd=cwd,
        timeout=timeout,
    )


def command_exists(name: str) -> bool:
    return shutil.which(name) is not None


# ---------------------------------------------------------------------------
# Cluster Status & Connection
# ---------------------------------------------------------------------------

def get_cluster_status(profile: str = "minikube") -> dict[str, Any]:
    profile = re.sub(r"[^a-zA-Z0-9_-]", "", profile or "minikube") or "minikube"

    status: dict[str, Any] = {
        "profile": profile,
        "dockerInstalled": command_exists("docker"),
        "dockerRunning": False,
        "dockerVersion": "",
        "minikubeInstalled": command_exists("minikube"),
        "minikubeVersion": "",
        "minikubeStatus": "unknown",
        "minikubeDetails": {},
        "kubectlInstalled": command_exists("kubectl"),
        "kubectlVersion": "",
        "currentContext": "",
        "contexts": [],
        "clusterConnected": False,
        "clusterInfo": "",
        "nodes": [],
        "namespaces": ["default"],
        "addons": [],
        "errors": [],
    }

    # 1. Docker
    if status["dockerInstalled"]:
        res = run_cmd(["docker", "version", "--format", "{{.Server.Version}}"], timeout=10)
        if res["ok"] and res["stdout"].strip():
            status["dockerRunning"] = True
            status["dockerVersion"] = res["stdout"].strip()
        else:
            status["errors"].append("Docker Desktop does not appear to be running.")
    else:
        status["errors"].append("Docker CLI not found in PATH.")

    # 2. Minikube
    if status["minikubeInstalled"]:
        ver = run_cmd(["minikube", "version", "--short"], timeout=10)
        if ver["ok"]:
            status["minikubeVersion"] = ver["stdout"].strip()
        ms = run_cmd(["minikube", "status", "-p", profile, "-o", "json"], timeout=15)
        raw = ms["stdout"].strip()
        if raw:
            try:
                parsed = json.loads(raw)
                status["minikubeDetails"] = parsed
                host_state = parsed.get("Host", "")
                kube_state = parsed.get("Kubelet", "")
                api_state = parsed.get("APIServer", "")
                if host_state == "Running" and kube_state == "Running" and api_state == "Running":
                    status["minikubeStatus"] = "Running"
                elif host_state == "Stopped":
                    status["minikubeStatus"] = "Stopped"
                else:
                    status["minikubeStatus"] = host_state or "Partial"
            except Exception:
                status["minikubeStatus"] = "Running" if ms["ok"] else "Stopped"
        else:
            err_txt = (ms["stderr"] or "").lower()
            if "not found" in err_txt or "does not exist" in err_txt:
                status["minikubeStatus"] = "NotCreated"
            else:
                status["minikubeStatus"] = "Stopped"
    else:
        status["errors"].append("Minikube CLI not found in PATH.")

    # 3. kubectl
    if status["kubectlInstalled"]:
        kv = run_cmd(["kubectl", "version", "--client", "-o", "json"], timeout=10)
        if kv["ok"]:
            try:
                kv_json = json.loads(kv["stdout"])
                status["kubectlVersion"] = kv_json.get("clientVersion", {}).get("gitVersion", "")
            except Exception:
                status["kubectlVersion"] = kv["stdout"].strip()[:40]

        ctx = run_cmd(["kubectl", "config", "current-context"], timeout=10)
        if ctx["ok"]:
            status["currentContext"] = ctx["stdout"].strip()

        ctxs = run_cmd(["kubectl", "config", "get-contexts", "-o", "name"], timeout=10)
        if ctxs["ok"]:
            status["contexts"] = [c.strip() for c in ctxs["stdout"].splitlines() if c.strip()]

        # Test API connectivity
        ci = run_cmd(["kubectl", "cluster-info", "--request-timeout=5s"], timeout=10)
        if ci["ok"]:
            status["clusterConnected"] = True
            # Strip ANSI escape codes
            status["clusterInfo"] = re.sub(r"\x1b\[[0-9;]*m", "", ci["stdout"]).strip()

            nodes_res = run_cmd(["kubectl", "get", "nodes", "-o", "json"], timeout=10)
            if nodes_res["ok"]:
                try:
                    n_data = json.loads(nodes_res["stdout"])
                    for item in n_data.get("items", []):
                        conds = item.get("status", {}).get("conditions", [])
                        ready = next((c.get("status") for c in conds if c.get("type") == "Ready"), "Unknown")
                        info = item.get("status", {}).get("nodeInfo", {})
                        status["nodes"].append({
                            "name": item.get("metadata", {}).get("name", ""),
                            "status": "Ready" if ready == "True" else "NotReady",
                            "version": info.get("kubeletVersion", ""),
                            "os": info.get("osImage", ""),
                        })
                except Exception:
                    pass

            ns_res = run_cmd(["kubectl", "get", "namespaces", "-o", "jsonpath={.items[*].metadata.name}"], timeout=10)
            if ns_res["ok"] and ns_res["stdout"].strip():
                status["namespaces"] = ns_res["stdout"].strip().split()
        else:
            if status["minikubeStatus"] == "Running":
                status["errors"].append("Minikube is running, but kubectl cannot reach the API server. Try switching context.")
    else:
        status["errors"].append("kubectl CLI not found in PATH.")

    return status


def connect_minikube(payload: dict[str, Any]) -> dict[str, Any]:
    driver = re.sub(r"[^a-zA-Z0-9_-]", "", str(payload.get("driver", "docker"))) or "docker"
    profile = re.sub(r"[^a-zA-Z0-9_-]", "", str(payload.get("profile", "minikube"))) or "minikube"
    k8s_version = str(payload.get("kubernetesVersion", "")).strip()
    addons = payload.get("addons", [])
    use_existing = bool(payload.get("useExistingContext", False))
    context_name = str(payload.get("context", "")).strip()

    try:
        cpus = int(payload.get("cpus", 2))
        cpus = max(1, min(cpus, 16))
    except Exception:
        cpus = 2
    try:
        memory = int(payload.get("memory", 4096))
        memory = max(1024, min(memory, 32768))
    except Exception:
        memory = 4096

    steps: list[dict[str, Any]] = []

    if use_existing and context_name:
        res = run_cmd(["kubectl", "config", "use-context", context_name], timeout=15)
        steps.append({"step": f"Switch kubectl context to {context_name}", **res})
        st = get_cluster_status(profile)
        return {"ok": st["clusterConnected"], "steps": steps, "status": st}

    # Check Docker first when driver is docker
    if driver == "docker":
        dk = run_cmd(["docker", "version", "--format", "{{.Server.Version}}"], timeout=10)
        steps.append({"step": "Verify Docker Desktop daemon", **dk})
        if not dk["ok"]:
            return {
                "ok": False,
                "error": "Docker Desktop is not running. Please open Docker Desktop, wait until it shows 'Engine running', and retry.",
                "steps": steps,
                "status": get_cluster_status(profile),
            }

    # Build minikube start command
    cmd = [
        "minikube", "start",
        "-p", profile,
        f"--driver={driver}",
        f"--cpus={cpus}",
        f"--memory={memory}",
    ]
    if k8s_version:
        cmd.append(f"--kubernetes-version={k8s_version}")

    mk_res = run_cmd(cmd, timeout=300)
    steps.append({"step": " ".join(cmd), **mk_res})

    if not mk_res["ok"]:
        return {
            "ok": False,
            "error": "minikube start failed. Check the step output below.",
            "steps": steps,
            "status": get_cluster_status(profile),
        }

    # Ensure kubectl context points to the profile
    ctx_res = run_cmd(["kubectl", "config", "use-context", profile], timeout=15)
    steps.append({"step": f"kubectl config use-context {profile}", **ctx_res})

    # Enable requested addons
    if isinstance(addons, list):
        for addon in addons:
            safe_addon = re.sub(r"[^a-zA-Z0-9_-]", "", str(addon))
            if not safe_addon:
                continue
            ar = run_cmd(["minikube", "addons", "enable", safe_addon, "-p", profile], timeout=120)
            steps.append({"step": f"Enable addon: {safe_addon}", **ar})

    st = get_cluster_status(profile)
    return {"ok": st["clusterConnected"], "steps": steps, "status": st}


def get_cluster_resources(namespace: str = "default") -> dict[str, Any]:
    ns_flag = ["--all-namespaces"] if namespace in ("all", "__all__", "*") else ["-n", namespace or "default"]

    def fetch_json(kind: str) -> list[dict[str, Any]]:
        res = run_cmd(["kubectl", "get", kind, *ns_flag, "-o", "json"], timeout=15)
        if not res["ok"]:
            return []
        try:
            data = json.loads(res["stdout"])
            return data.get("items", [])
        except Exception:
            return []

    pods = []
    for p in fetch_json("pods"):
        meta = p.get("metadata", {})
        st = p.get("status", {})
        cs = st.get("containerStatuses", [])
        total = len(p.get("spec", {}).get("containers", []))
        ready = sum(1 for c in cs if c.get("ready"))
        restarts = sum(c.get("restartCount", 0) for c in cs)
        reason = st.get("phase", "Unknown")
        for c in cs:
            waiting = c.get("state", {}).get("waiting", {})
            if waiting.get("reason"):
                reason = waiting["reason"]
                break
        pods.append({
            "name": meta.get("name", ""),
            "namespace": meta.get("namespace", ""),
            "ready": f"{ready}/{total}",
            "status": reason,
            "restarts": restarts,
            "ip": st.get("podIP", ""),
            "node": p.get("spec", {}).get("nodeName", ""),
            "created": meta.get("creationTimestamp", ""),
        })

    deployments = []
    for d in fetch_json("deployments"):
        meta = d.get("metadata", {})
        spec = d.get("spec", {})
        st = d.get("status", {})
        deployments.append({
            "name": meta.get("name", ""),
            "namespace": meta.get("namespace", ""),
            "ready": f"{st.get('readyReplicas', 0)}/{spec.get('replicas', 0)}",
            "upToDate": st.get("updatedReplicas", 0),
            "available": st.get("availableReplicas", 0),
            "created": meta.get("creationTimestamp", ""),
        })

    services = []
    for s in fetch_json("services"):
        meta = s.get("metadata", {})
        spec = s.get("spec", {})
        ports = ", ".join(
            f"{pt.get('port')}:{pt.get('nodePort')}/{pt.get('protocol', 'TCP')}"
            if pt.get("nodePort")
            else f"{pt.get('port')}/{pt.get('protocol', 'TCP')}"
            for pt in spec.get("ports", [])
        )
        services.append({
            "name": meta.get("name", ""),
            "namespace": meta.get("namespace", ""),
            "type": spec.get("type", ""),
            "clusterIP": spec.get("clusterIP", ""),
            "ports": ports,
        })

    configmaps = [
        {
            "name": cm.get("metadata", {}).get("name", ""),
            "namespace": cm.get("metadata", {}).get("namespace", ""),
            "keys": len(cm.get("data", {}) or {}),
        }
        for cm in fetch_json("configmaps")
    ]

    secrets = [
        {
            "name": sc.get("metadata", {}).get("name", ""),
            "namespace": sc.get("metadata", {}).get("namespace", ""),
            "type": sc.get("type", ""),
            "keys": len(sc.get("data", {}) or {}),
        }
        for sc in fetch_json("secrets")
    ]

    ingresses = [
        {
            "name": ing.get("metadata", {}).get("name", ""),
            "namespace": ing.get("metadata", {}).get("namespace", ""),
            "class": ing.get("spec", {}).get("ingressClassName", ""),
            "hosts": ", ".join(r.get("host", "*") for r in ing.get("spec", {}).get("rules", [])),
        }
        for ing in fetch_json("ingresses")
    ]

    events = []
    for ev in fetch_json("events")[-30:]:
        meta = ev.get("metadata", {})
        obj = ev.get("involvedObject", {})
        events.append({
            "type": ev.get("type", "Normal"),
            "reason": ev.get("reason", ""),
            "object": f"{obj.get('kind', '')}/{obj.get('name', '')}",
            "message": ev.get("message", ""),
            "namespace": meta.get("namespace", ""),
            "lastSeen": ev.get("lastTimestamp") or meta.get("creationTimestamp", ""),
        })

    return {
        "namespace": namespace,
        "pods": pods,
        "deployments": deployments,
        "services": services,
        "configmaps": configmaps,
        "secrets": secrets,
        "ingresses": ingresses,
        "events": list(reversed(events)),
    }


# ---------------------------------------------------------------------------
# Curriculum Scanner
# ---------------------------------------------------------------------------

def extract_md_title(path: Path) -> str:
    try:
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines()[:10]:
            s = line.strip()
            if s.startswith("# "):
                return s[2:].strip()
    except Exception:
        pass
    return path.stem.replace("-", " ").title()


def parse_yaml_metadata(path: Path) -> dict[str, Any]:
    """Extract rich educational metadata from a Kubernetes YAML manifest & its header comments."""
    text = path.read_text(encoding="utf-8", errors="replace")
    lines = text.splitlines()

    purpose = ""
    goals: list[str] = []
    suggested_cmds: list[dict[str, str]] = []
    in_goals = False
    for line in lines:
        s = line.strip()
        if not s.startswith("#"):
            if s and not s.startswith("---"):
                break
            continue
        body = s.lstrip("#").strip()
        if body.upper().startswith("PURPOSE:"):
            purpose = body.split(":", 1)[1].strip()
            in_goals = False
            continue
        if body.lower().startswith("learning goals:"):
            in_goals = True
            continue
        if in_goals:
            if body.startswith("- "):
                goals.append(body[2:].strip())
                continue
            elif body == "" or "─" in body:
                in_goals = False
            else:
                continue
        cmd_m = re.match(r"^(Apply|Verify|Watch|Logs|Describe|Diagnose|Access|Delete)\s*:\s*(kubectl\s+.+)$", body, re.IGNORECASE)
        if cmd_m:
            suggested_cmds.append({"label": cmd_m.group(1).title(), "command": cmd_m.group(2).strip()})

    # Parse key YAML fields (handles multi-doc cleanly by picking first resource for summary)
    kinds = [m.group(1).strip() for m in re.finditer(r"^\s*kind:\s*([^\s#]+)", text, re.MULTILINE)]
    apis = [m.group(1).strip() for m in re.finditer(r"^\s*apiVersion:\s*([^\s#]+)", text, re.MULTILINE)]
    names = []
    # Find metadata.name values
    in_meta = False
    meta_indent = 0
    for line in lines:
        if re.match(r"^(\s*)metadata:\s*$", line):
            in_meta = True
            meta_indent = len(re.match(r"^(\s*)", line).group(1))
            continue
        if in_meta:
            if not line.strip() or line.strip().startswith("#"):
                continue
            cur_indent = len(re.match(r"^(\s*)", line).group(1))
            if cur_indent <= meta_indent:
                in_meta = False
                continue
            nm = re.match(r"^\s*name:\s*([^\s#]+)", line)
            if nm:
                names.append(nm.group(1).strip())
                in_meta = False

    ns_m = re.search(r"^\s*namespace:\s*([^\s#]+)", text, re.MULTILINE)
    replicas_m = re.search(r"^\s*replicas:\s*(\d+)", text, re.MULTILINE)
    restart_m = re.search(r"^\s*restartPolicy:\s*([^\s#]+)", text, re.MULTILINE)
    images = list(dict.fromkeys(m.group(1).strip() for m in re.finditer(r"^\s*image:\s*([^\s#]+)", text, re.MULTILINE)))
    ports = list(dict.fromkeys(m.group(1).strip() for m in re.finditer(r"containerPort:\s*(\d+)", text)))

    fname_low = path.name.lower()
    is_broken = any(k in fname_low for k in ("broken", "invalid", "fail", "error")) or "intentionally broken" in text.lower()

    primary_kind = kinds[0] if kinds else "Resource"
    primary_name = names[0] if names else path.stem
    primary_ns = ns_m.group(1).strip() if ns_m else "default"

    return {
        "name": path.name,
        "path": path.relative_to(LEARNING_DIR).as_posix(),
        "kind": primary_kind,
        "kinds": list(dict.fromkeys(kinds)),
        "docCount": max(1, len(kinds)),
        "apiVersion": apis[0] if apis else "v1",
        "resourceName": primary_name,
        "namespace": primary_ns,
        "replicas": int(replicas_m.group(1)) if replicas_m else None,
        "restartPolicy": restart_m.group(1).strip() if restart_m else None,
        "images": images,
        "ports": ports,
        "isBroken": is_broken,
        "purpose": purpose,
        "goals": goals,
        "suggestedCommands": suggested_cmds,
    }


def scan_module_yamls(module_id: str) -> list[dict[str, Any]]:
    try:
        mod_dir = safe_resolve_learning_path(module_id)
    except Exception:
        return []
    yaml_dir = mod_dir / "yaml"
    if not yaml_dir.exists() or not yaml_dir.is_dir():
        return []
    items = []
    for f in sorted(yaml_dir.iterdir(), key=lambda p: p.name.lower()):
        if f.is_file() and f.suffix.lower() in (".yaml", ".yml"):
            items.append(parse_yaml_metadata(f))
    return items


def scan_curriculum() -> dict[str, Any]:
    modules: list[dict[str, Any]] = []
    docs: list[dict[str, Any]] = []
    root_files: list[dict[str, Any]] = []

    if not LEARNING_DIR.exists():
        return {"modules": modules, "docs": docs, "rootFiles": root_files}

    for entry in sorted(LEARNING_DIR.iterdir(), key=lambda p: p.name.lower()):
        if entry.is_file() and entry.suffix.lower() == ".md":
            root_files.append({
                "name": entry.name,
                "title": extract_md_title(entry),
                "path": entry.name,
            })
        elif entry.is_dir() and entry.name == "docs":
            for f in sorted(entry.glob("*.md")):
                docs.append({
                    "name": f.name,
                    "title": extract_md_title(f),
                    "path": f.relative_to(LEARNING_DIR).as_posix(),
                })
        elif entry.is_dir() and re.match(r"^\d{2}-", entry.name):
            mod_num = entry.name[:2]
            mod_slug = entry.name[3:].replace("-", " ").title()
            readme = entry / "README.md"
            concepts = entry / "concepts.md"

            def list_files(subdir: str, exts: tuple[str, ...]) -> list[dict[str, str]]:
                d = entry / subdir
                if not d.exists():
                    return []
                out = []
                for f in sorted(d.iterdir(), key=lambda p: p.name.lower()):
                    if f.is_file() and f.suffix.lower() in exts:
                        out.append({
                            "name": f.name,
                            "title": extract_md_title(f) if f.suffix.lower() == ".md" else f.name,
                            "path": f.relative_to(LEARNING_DIR).as_posix(),
                        })
                return out

            title = extract_md_title(readme) if readme.exists() else f"Module {mod_num}: {mod_slug}"
            # Strip leading emoji for crisp badge display while keeping readable title
            modules.append({
                "id": entry.name,
                "number": mod_num,
                "slug": mod_slug,
                "title": title,
                "readme": readme.relative_to(LEARNING_DIR).as_posix() if readme.exists() else None,
                "concepts": concepts.relative_to(LEARNING_DIR).as_posix() if concepts.exists() else None,
                "labs": list_files("labs", (".md",)),
                "yamls": list_files("yaml", (".yaml", ".yml")),
                "expectedOutputs": list_files("expected-outputs", (".md",)),
                "diagrams": list_files("diagrams", (".md",)),
            })

    return {"modules": modules, "docs": docs, "rootFiles": root_files}


# ---------------------------------------------------------------------------
# AI Tutor (Gemini / OpenAI-Compatible / Built-in Smart Offline Tutor)
# ---------------------------------------------------------------------------

def offline_ai_tutor(question: str, context: dict[str, Any]) -> str:
    q = (question or "").lower()
    last_out = str(context.get("lastOutput", "") or "")
    last_cmd = str(context.get("lastCommand", "") or "")
    yaml_text = str(context.get("activeYaml", "") or "")
    mod_title = str(context.get("moduleTitle", "") or "this Kubernetes module")

    combined = f"{q}\n{last_out}".lower()

    # Common Kubernetes Error Diagnostics
    if "imagepullbackoff" in combined or "errimagepull" in combined:
        return (
            "### Diagnosis: `ImagePullBackOff` / `ErrImagePull`\n"
            "Kubernetes could not download the container image specified in your Pod/Deployment.\n\n"
            "**Most common causes:**\n"
            "1. **Typo in image name or tag** (e.g. `nginx:does-not-exist`).\n"
            "2. **Private registry credentials missing** (`imagePullSecrets`).\n"
            "3. **Local image not loaded into Minikube** — run `minikube image load <image>`.\n\n"
            "**Next commands to run:**\n"
            "```powershell\nkubectl describe pod <pod-name>\nkubectl get events --sort-by=.lastTimestamp\n```"
        )
    if "crashloopbackoff" in combined:
        return (
            "### Diagnosis: `CrashLoopBackOff`\n"
            "Your container started, exited with a non-zero code (or completed when `restartPolicy: Always`), and kubelet is retrying with exponential backoff.\n\n"
            "**Most common causes:**\n"
            "1. Invalid `command` or `args` in the YAML spec.\n"
            "2. Missing required environment variable, ConfigMap, or Secret.\n"
            "3. Application crashed on startup.\n\n"
            "**Next commands to run:**\n"
            "```powershell\nkubectl logs <pod-name> --previous\nkubectl describe pod <pod-name>\n```"
        )
    if "createcontainerconfigerror" in combined:
        return (
            "### Diagnosis: `CreateContainerConfigError`\n"
            "The Pod is waiting for configuration data that doesn't exist yet (usually a **ConfigMap** or **Secret** referenced by `envFrom`, `valueFrom`, or a volume).\n\n"
            "**Fix checklist:**\n"
            "1. Check `kubectl describe pod <pod-name>` — the `Events` section names the missing ConfigMap/Secret.\n"
            "2. Verify the ConfigMap/Secret exists in the **same namespace**:\n"
            "```powershell\nkubectl get configmaps\nkubectl get secrets\n```"
        )
    if "oomkilled" in combined:
        return (
            "### Diagnosis: `OOMKilled` (Exit Code 137)\n"
            "The container exceeded its memory `limits` and was terminated by the Linux kernel's Out-Of-Memory killer.\n\n"
            "**Fix:** Increase `resources.limits.memory` in the container spec, or investigate memory leaks inside the app."
        )
    if "pending" in combined and ("pod" in combined or "status" in combined or "describe" in combined):
        return (
            "### Diagnosis: Pod stuck in `Pending`\n"
            "The **kube-scheduler** hasn't placed this Pod on a node yet.\n\n"
            "**Common causes:**\n"
            "- Insufficient CPU/memory requested (`resources.requests`).\n"
            "- Node taints without matching tolerations.\n"
            "- Unbound `PersistentVolumeClaim`.\n\n"
            "**Check why:**\n"
            "```powershell\nkubectl describe pod <pod-name>\nkubectl describe nodes\n```"
        )
    if "connection refused" in combined or "0 endpoints" in combined or "endpoints" in combined and "mismatch" in combined:
        return (
            "### Diagnosis: Service / Endpoint Connectivity Issue\n"
            "1. Check `kubectl get endpoints <service-name>`.\n"
            "   - If **empty (`<none>`)**, the Service's `spec.selector` does not match the Pods' `metadata.labels`.\n"
            "2. If Endpoints have Pod IPs, check that `spec.ports[].targetPort` matches the port the container is actually listening on."
        )
    if "immutable" in combined or "field is immutable" in combined:
        return (
            "### Diagnosis: Immutable Field Error\n"
            "Kubernetes forbids editing certain fields on existing objects (like a Deployment's `spec.selector` or a Pod's image/spec fields).\n\n"
            "**Fix:** Delete and recreate the resource (`kubectl delete -f <file>` then `kubectl apply -f <file>`)."
        )

    # YAML Breakdown
    if yaml_text and ("yaml" in q or "break down" in q or "explain" in q or "manifest" in q):
        kind_m = re.search(r"^\s*kind:\s*(.+)$", yaml_text, re.MULTILINE)
        api_m = re.search(r"^\s*apiVersion:\s*(.+)$", yaml_text, re.MULTILINE)
        name_m = re.search(r"^\s*name:\s*(.+)$", yaml_text, re.MULTILINE)
        ns_m = re.search(r"^\s*namespace:\s*(.+)$", yaml_text, re.MULTILINE)
        kind = kind_m.group(1).strip() if kind_m else "Unknown"
        api = api_m.group(1).strip() if api_m else "v1"
        name = name_m.group(1).strip() if name_m else "(unnamed)"
        ns = ns_m.group(1).strip() if ns_m else "default"
        images = re.findall(r"image:\s*([^\s#]+)", yaml_text)
        replicas = re.search(r"^\s*replicas:\s*(\d+)", yaml_text, re.MULTILINE)
        lines = [
            f"### YAML Breakdown: `{kind}` (`{name}`)",
            f"- **API Version:** `{api}`",
            f"- **Namespace:** `{ns}`",
        ]
        if replicas:
            lines.append(f"- **Replicas:** `{replicas.group(1)}` desired Pod instances")
        if images:
            lines.append(f"- **Container Image(s):** {', '.join(f'`{img}`' for img in images)}")
        lines.append("\n**Quick actions to try:**")
        lines.append("1. Click **Dry Run** to validate schema without modifying the cluster.")
        lines.append("2. Click **Apply** to create/update the resource in Minikube.")
        lines.append(f"3. Inspect live state with `kubectl get {kind.lower()} {name} -n {ns}` or `kubectl describe {kind.lower()} {name} -n {ns}`.")
        lines.append("\n> *Tip: Add a Gemini API key or connect local Ollama in **Settings** for deep line-by-line AI tutoring.*")
        return "\n".join(lines)

    # Last command output explanation
    if last_cmd and ("output" in q or "last" in q or "result" in q):
        summary = f"### Explaining: `{last_cmd}`\n"
        if last_out.strip():
            preview = last_out.strip().splitlines()[:6]
            summary += "```\n" + "\n".join(preview) + "\n```\n\n"
        summary += (
            "Key things to verify:\n"
            "- **Status / Ready**: For Pods, look for `1/1 Running` (or `Completed` for one-shot Jobs/Pods).\n"
            "- **Restarts**: Unexpectedly climbing restarts indicate crashes (`kubectl logs <pod> --previous`).\n"
            "- **Compare** with the **Expected Output** tab in this module to spot any differences.\n\n"
            "> *Enable Gemini or Ollama in **Settings** (gear icon) for full natural-language AI explanations.*"
        )
        return summary

    # Quiz
    if "quiz" in q:
        return (
            f"### Quick Self-Check — {mod_title}\n"
            "1. What happens inside Kubernetes control plane when you run `kubectl apply -f ...`?\n"
            "2. Which command gives you the **Events** timeline for troubleshooting a stuck Pod?\n"
            "3. What is the difference between declarative (`kubectl apply`) and imperative (`kubectl run`) workflows?\n\n"
            "> *Connect Gemini API or Ollama in **Settings** to have the AI grade your answers interactively!*"
        )

    return (
        f"### Offline K8s Tutor — {mod_title}\n"
        "I'm currently running in **Built-in Offline Mode** (no API key configured). I can immediately help with:\n"
        "- Diagnosing errors: `ImagePullBackOff`, `CrashLoopBackOff`, `CreateContainerConfigError`, `OOMKilled`, `Pending`, `Service/Endpoints mismatch`, `immutable field`\n"
        "- Breaking down the active YAML manifest\n"
        "- Explaining your last `kubectl` command output\n\n"
        "For open-ended tutoring, Q&A, and interactive quizzes, click **Settings** (top-right gear icon) and add a **Gemini API Key** or point to a local **Ollama** server."
    )


def build_system_prompt(context: dict[str, Any]) -> str:
    parts = [
        "You are an expert, friendly Kubernetes tutor embedded inside 'K8s Lab Studio' on Windows 11 with Minikube (Docker driver) and PowerShell.",
        "Explain concepts clearly, concisely, and practically. Use PowerShell-compatible commands (never bash-only syntax).",
        "When explaining errors, give: (1) Root cause, (2) Why it happened, (3) Exact kubectl commands to verify/fix.",
        "Format responses cleanly in Markdown.",
    ]
    if context.get("moduleTitle"):
        parts.append(f"\nCurrent module: {context['moduleTitle']}")
    if context.get("activeFile"):
        parts.append(f"Active file: {context['activeFile']}")
    if context.get("lastCommand"):
        parts.append(f"Last executed command: {context['lastCommand']}")
    if context.get("lastOutput"):
        parts.append(f"Last command output (truncated):\n```\n{str(context['lastOutput'])[:3000]}\n```")
    if context.get("activeYaml"):
        parts.append(f"Active YAML manifest:\n```yaml\n{str(context['activeYaml'])[:3000]}\n```")
    return "\n".join(parts)


def call_gemini_api(config: dict[str, Any], system_prompt: str, messages: list[dict[str, str]]) -> str:
    api_key = config.get("geminiApiKey") or os.environ.get("GEMINI_API_KEY", "")
    if not api_key:
        raise ValueError("Gemini API key is not configured. Open Settings to add one.")
    model = config.get("geminiModel") or "gemini-2.5-flash"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(api_key)}"

    contents = []
    for m in messages[-10:]:
        role = "model" if m.get("role") == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": str(m.get("content", ""))}]})

    body = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.4},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        cands = data.get("candidates", [])
        if cands:
            parts = cands[0].get("content", {}).get("parts", [])
            if parts:
                return parts[0].get("text", "")
        return "No response text returned from Gemini."


def call_openai_compatible_api(config: dict[str, Any], system_prompt: str, messages: list[dict[str, str]]) -> str:
    base_url = (config.get("openaiBaseUrl") or "http://localhost:11434/v1").rstrip("/")
    api_key = config.get("openaiApiKey") or os.environ.get("OPENAI_API_KEY", "")
    model = config.get("openaiModel") or "llama3.2"
    url = f"{base_url}/chat/completions"

    chat_msgs = [{"role": "system", "content": system_prompt}]
    for m in messages[-10:]:
        chat_msgs.append({"role": m.get("role", "user"), "content": str(m.get("content", ""))})

    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    body = {"model": model, "messages": chat_msgs, "temperature": 0.4}
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        choices = data.get("choices", [])
        if choices:
            return choices[0].get("message", {}).get("content", "")
        return "No response text returned from AI endpoint."


def ask_ai(payload: dict[str, Any]) -> dict[str, Any]:
    config = load_json_file(CONFIG_FILE, DEFAULT_CONFIG)
    provider = config.get("aiProvider", "offline")
    messages = payload.get("messages", [])
    context = payload.get("context", {}) or {}
    last_user = next((m.get("content", "") for m in reversed(messages) if m.get("role") == "user"), "")

    # Auto-detect env key if user left offline? Keep explicit so offline is predictable.
    system_prompt = build_system_prompt(context)

    if provider == "gemini":
        try:
            answer = call_gemini_api(config, system_prompt, messages)
            return {"ok": True, "provider": "gemini", "model": config.get("geminiModel"), "answer": answer}
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:400]
            return {"ok": False, "provider": "gemini", "error": f"Gemini API error ({exc.code}): {detail}"}
        except Exception as exc:
            return {"ok": False, "provider": "gemini", "error": str(exc)}

    if provider == "openai":
        try:
            answer = call_openai_compatible_api(config, system_prompt, messages)
            return {"ok": True, "provider": "openai", "model": config.get("openaiModel"), "answer": answer}
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:400]
            return {"ok": False, "provider": "openai", "error": f"AI endpoint error ({exc.code}): {detail}"}
        except Exception as exc:
            return {"ok": False, "provider": "openai", "error": str(exc)}

    answer = offline_ai_tutor(last_user, context)
    return {"ok": True, "provider": "offline", "model": "Built-in K8s Tutor", "answer": answer}


# ---------------------------------------------------------------------------
# HTTP Request Handler
# ---------------------------------------------------------------------------

class LabRequestHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        # Clean concise console logging
        sys.stdout.write(f"[{self.log_date_time_string()}] {format % args}\n")

    def _send_json(self, data: Any, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        return json.loads(raw) if raw.strip() else {}

    def _serve_static(self, req_path: str) -> None:
        if req_path == "/" or req_path == "":
            rel = "index.html"
        else:
            rel = req_path.lstrip("/")

        target = (STATIC_DIR / rel).resolve()
        static_resolved = STATIC_DIR.resolve()
        if target != static_resolved and static_resolved not in target.parents:
            self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            return
        if not target.exists() or not target.is_file():
            self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)
            return

        mime, _ = mimetypes.guess_type(str(target))
        if target.suffix == ".js":
            mime = "application/javascript; charset=utf-8"
        elif target.suffix == ".css":
            mime = "text/css; charset=utf-8"
        elif target.suffix == ".html":
            mime = "text/html; charset=utf-8"
        content = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        if path == "/api/health":
            self._send_json({"ok": True, "learningDir": str(LEARNING_DIR)})
            return

        if path == "/api/modules":
            self._send_json(scan_curriculum())
            return

        if path == "/api/module/yamls":
            mod_id = qs.get("moduleId", [""])[0]
            self._send_json({"moduleId": mod_id, "yamls": scan_module_yamls(mod_id)})
            return

        if path == "/api/file":
            rel = qs.get("path", [""])[0]
            try:
                target = safe_resolve_learning_path(rel)
                if not target.exists() or not target.is_file():
                    self._send_json({"error": "File not found"}, HTTPStatus.NOT_FOUND)
                    return
                content = target.read_text(encoding="utf-8", errors="replace")
                self._send_json({"path": rel, "content": content, "name": target.name})
            except Exception as exc:
                self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
            return

        if path == "/api/cluster/status":
            profile = qs.get("profile", ["minikube"])[0]
            self._send_json(get_cluster_status(profile))
            return

        if path == "/api/cluster/resources":
            ns = qs.get("namespace", ["default"])[0]
            self._send_json(get_cluster_resources(ns))
            return

        if path == "/api/progress":
            self._send_json(load_json_file(PROGRESS_FILE, {"completedModules": [], "completedSteps": {}}))
            return

        if path == "/api/config":
            cfg = load_json_file(CONFIG_FILE, DEFAULT_CONFIG)
            safe_cfg = dict(cfg)
            safe_cfg["hasGeminiKey"] = bool(cfg.get("geminiApiKey") or os.environ.get("GEMINI_API_KEY"))
            safe_cfg["geminiApiKey"] = mask_secret(cfg.get("geminiApiKey", ""))
            safe_cfg["hasOpenaiKey"] = bool(cfg.get("openaiApiKey") or os.environ.get("OPENAI_API_KEY"))
            safe_cfg["openaiApiKey"] = mask_secret(cfg.get("openaiApiKey", ""))
            self._send_json(safe_cfg)
            return

        self._serve_static(path)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        try:
            payload = self._read_json()
        except Exception as exc:
            self._send_json({"error": f"Invalid JSON: {exc}"}, HTTPStatus.BAD_REQUEST)
            return

        if path == "/api/cluster/connect":
            self._send_json(connect_minikube(payload))
            return

        if path == "/api/cluster/stop":
            profile = re.sub(r"[^a-zA-Z0-9_-]", "", str(payload.get("profile", "minikube"))) or "minikube"
            res = run_cmd(["minikube", "stop", "-p", profile], timeout=90)
            st = get_cluster_status(profile)
            self._send_json({"ok": res["ok"], "result": res, "status": st})
            return

        if path == "/api/cluster/switch-context":
            ctx = str(payload.get("context", "")).strip()
            if not ctx:
                self._send_json({"error": "Context name required"}, HTTPStatus.BAD_REQUEST)
                return
            res = run_cmd(["kubectl", "config", "use-context", ctx], timeout=15)
            self._send_json({"ok": res["ok"], "result": res, "status": get_cluster_status()})
            return

        if path == "/api/exec":
            command = str(payload.get("command", "")).strip()
            if not command:
                self._send_json({"error": "Command is required"}, HTTPStatus.BAD_REQUEST)
                return
            module_id = str(payload.get("moduleId", "")).strip()
            timeout = min(max(int(payload.get("timeout", 60)), 5), 180)
            cwd = LEARNING_DIR
            if module_id:
                try:
                    candidate = safe_resolve_learning_path(module_id)
                    if candidate.exists() and candidate.is_dir():
                        cwd = candidate
                except Exception:
                    pass
            res = run_powershell(command, cwd=cwd, timeout=timeout)
            self._send_json({"command": command, "cwd": str(cwd), **res})
            return

        if path == "/api/apply-yaml":
            yaml_content = str(payload.get("content", ""))
            dry_run = bool(payload.get("dryRun", False))
            namespace = str(payload.get("namespace", "")).strip()
            args = ["kubectl", "apply", "-f", "-"]
            if namespace and namespace not in ("all", "__all__", "*"):
                args.extend(["-n", namespace])
            if dry_run:
                args.append("--dry-run=client")
            res = run_cmd(args, timeout=30, input_text=yaml_content)
            self._send_json({"command": " ".join(args), **res})
            return

        if path == "/api/delete-yaml":
            yaml_content = str(payload.get("content", ""))
            namespace = str(payload.get("namespace", "")).strip()
            args = ["kubectl", "delete", "-f", "-", "--ignore-not-found=true"]
            if namespace and namespace not in ("all", "__all__", "*"):
                args.extend(["-n", namespace])
            res = run_cmd(args, timeout=30, input_text=yaml_content)
            self._send_json({"command": " ".join(args), **res})
            return

        if path == "/api/ai/ask":
            self._send_json(ask_ai(payload))
            return

        if path == "/api/progress":
            save_json_file(PROGRESS_FILE, payload)
            self._send_json({"ok": True})
            return

        if path == "/api/config":
            existing = load_json_file(CONFIG_FILE, DEFAULT_CONFIG)
            for key in ("aiProvider", "geminiModel", "openaiBaseUrl", "openaiModel", "defaultDriver", "defaultCpus", "defaultMemory", "defaultProfile"):
                if key in payload:
                    existing[key] = payload[key]
            # Only overwrite API keys if the user typed a new non-masked value
            for key in ("geminiApiKey", "openaiApiKey"):
                if key in payload:
                    val = str(payload[key]).strip()
                    if val and "*" not in val:
                        existing[key] = val
                    elif payload.get(f"clear_{key}"):
                        existing[key] = ""
            save_json_file(CONFIG_FILE, existing)
            self._send_json({"ok": True})
            return

        if path == "/api/save-yaml":
            rel = str(payload.get("path", ""))
            content = str(payload.get("content", ""))
            try:
                target = safe_resolve_learning_path(rel)
                if target.suffix.lower() not in (".yaml", ".yml"):
                    self._send_json({"error": "Only YAML files can be saved here."}, HTTPStatus.BAD_REQUEST)
                    return
                target.write_text(content, encoding="utf-8")
                self._send_json({"ok": True, "path": rel})
            except Exception as exc:
                self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
            return

        self._send_json({"error": "Endpoint not found"}, HTTPStatus.NOT_FOUND)


def main() -> None:
    port = DEFAULT_PORT
    host = DEFAULT_HOST
    server = ThreadingHTTPServer((host, port), LabRequestHandler)
    print("=" * 60)
    print("  K8s Lab Studio — Interactive Kubernetes Learning Platform")
    print("=" * 60)
    print(f"  URL         : http://{host}:{port}")
    print(f"  Labs Folder : {LEARNING_DIR}")
    print("  Press Ctrl+C to stop the server.")
    print("=" * 60)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down K8s Lab Studio...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

