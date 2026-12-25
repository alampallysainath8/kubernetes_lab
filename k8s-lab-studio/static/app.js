/* K8s Lab Studio — Frontend SPA (Zero Dependencies) */

const state = {
  curriculum: { modules: [], docs: [], rootFiles: [] },
  activeModule: null,
  activeDoc: null,
  activeTab: "lab",
  activeSubFile: null, // selected lab/yaml/expected/diagram path
  activeYamlContent: "",
  activeYamlPath: "",
  clusterStatus: null,
  namespace: "default",
  progress: { completedModules: [], completedSteps: {} },
  config: null,
  lastCommand: "",
  lastOutput: "",
  aiMessages: [],
  cmdHistory: [],
  cmdHistoryIdx: -1,
};

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripEmojiPrefix(title) {
  return String(title || "").replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/gu, "").trim();
}

async function apiGet(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function apiPost(url, data) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data || {}),
  });
  return res.json();
}

function copyText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    if (!btn) return;
    const old = btn.textContent;
    btn.textContent = "✓ Copied";
    setTimeout(() => (btn.textContent = old), 1200);
  });
}

// ---------------------------------------------------------------------------
// Lightweight Markdown Renderer with Runnable Code Blocks
// ---------------------------------------------------------------------------

const RUNNABLE_LANGS = new Set(["powershell", "ps1", "pwsh", "bash", "sh", "shell", "cmd"]);

function formatInline(text) {
  let s = escHtml(text);
  // Inline code
  s = s.replace(/`([^`]+)`/g, (_, c) => `<code class="inline-code">${c}</code>`);
  // Links
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    if (href.startsWith("http://") || href.startsWith("https://")) {
      return `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
    }
    return `<span class="md-link-text">${label}</span>`;
  });
  // Bold & italic
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return s;
}

function renderMarkdown(md, options = {}) {
  const enableRun = options.enableRun !== false;
  const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const codeBlocks = [];

  let i = 0;
  let inList = null; // "ul" | "ol"
  let inTable = false;

  const closeList = () => {
    if (inList) {
      out.push(`</${inList}>`);
      inList = null;
    }
  };
  const closeTable = () => {
    if (inTable) {
      out.push("</tbody></table>");
      inTable = false;
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks
    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      closeList();
      closeTable();
      const lang = (fenceMatch[1] || "").toLowerCase();
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        buf.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      const codeText = buf.join("\n");
      const blockId = `cb_${Date.now()}_${codeBlocks.length}_${Math.random().toString(36).slice(2, 6)}`;
      codeBlocks.push({ id: blockId, code: codeText, lang });

      const isRunnable = enableRun && RUNNABLE_LANGS.has(lang);
      const isMermaid = lang === "mermaid";
      if (isMermaid) {
        out.push(`<div class="code-card mermaid-card" data-mermaid-id="${blockId}">
          <div class="code-card-head">
            <span class="mermaid-note">🗺 Mermaid Diagram</span>
            <div class="code-actions">
              <button type="button" class="btn btn-xs btn-ghost" data-mermaid-toggle="${blockId}">Source</button>
              <button type="button" class="btn btn-xs btn-ghost" data-copy-id="${blockId}">Copy</button>
            </div>
          </div>
          <div class="mermaid-render" id="mrender_${blockId}">Rendering diagram…</div>
          <pre class="hidden" id="msrc_${blockId}"><code>${escHtml(codeText)}</code></pre>
        </div>`);
      } else {
        const headerLabel = `<span class="code-lang">${escHtml(lang || "output")}</span>`;
        out.push(`<div class="code-card">
          <div class="code-card-head">
            ${headerLabel}
            <div class="code-actions">
              ${isRunnable ? `<button type="button" class="btn btn-xs btn-success" data-run-id="${blockId}">▶ Run</button>` : ""}
              <button type="button" class="btn btn-xs btn-ghost" data-copy-id="${blockId}">Copy</button>
            </div>
          </div>
          <pre><code>${escHtml(codeText)}</code></pre>
        </div>`);
      }
      continue;
    }

    // Blank line
    if (!line.trim()) {
      closeList();
      closeTable();
      i++;
      continue;
    }

    // Horizontal rule
    if (/^-{3,}\s*$/.test(line.trim())) {
      closeList();
      closeTable();
      out.push("<hr />");
      i++;
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (hMatch) {
      closeList();
      closeTable();
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${formatInline(hMatch[2])}</h${lvl}>`);
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      closeList();
      closeTable();
      const bq = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        bq.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${bq.map(formatInline).join("<br />")}</blockquote>`);
      continue;
    }

    // Tables
    if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]+\s*$/.test(lines[i + 1])) {
      closeList();
      closeTable();
      const parseRow = (r) =>
        r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const headers = parseRow(line);
      i += 2; // skip header & separator
      out.push("<table><thead><tr>" + headers.map((h) => `<th>${formatInline(h)}</th>`).join("") + "</tr></thead><tbody>");
      inTable = true;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        const cols = parseRow(lines[i]);
        out.push("<tr>" + cols.map((c) => `<td>${formatInline(c)}</td>`).join("") + "</tr>");
        i++;
      }
      closeTable();
      continue;
    }

    // Unordered list
    const ulMatch = line.match(/^\s*[-*]\s+(.*)$/);
    if (ulMatch) {
      closeTable();
      if (inList !== "ul") {
        closeList();
        out.push("<ul>");
        inList = "ul";
      }
      out.push(`<li>${formatInline(ulMatch[1])}</li>`);
      i++;
      continue;
    }

    // Ordered list
    const olMatch = line.match(/^\s*\d+\.\s+(.*)$/);
    if (olMatch) {
      closeTable();
      if (inList !== "ol") {
        closeList();
        out.push("<ol>");
        inList = "ol";
      }
      out.push(`<li>${formatInline(olMatch[1])}</li>`);
      i++;
      continue;
    }

    // Paragraph
    closeList();
    closeTable();
    out.push(`<p>${formatInline(line)}</p>`);
    i++;
  }

  closeList();
  closeTable();

  return { html: `<div class="md-body">${out.join("\n")}</div>`, codeBlocks };
}

let mermaidInitialized = false;

async function renderMermaidBlocks(container, codeBlocks) {
  const mBlocks = codeBlocks.filter((b) => b.lang === "mermaid");
  if (!mBlocks.length) return;

  // Bind Diagram / Source toggle buttons
  container.querySelectorAll("[data-mermaid-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-mermaid-toggle");
      const renderEl = container.querySelector(`#mrender_${id}`);
      const srcEl = container.querySelector(`#msrc_${id}`);
      if (!renderEl || !srcEl) return;
      const showingSource = !srcEl.classList.contains("hidden");
      srcEl.classList.toggle("hidden", showingSource);
      renderEl.classList.toggle("hidden", !showingSource);
      btn.textContent = showingSource ? "Source" : "Diagram";
    });
  });

  // Ensure Mermaid library loaded (wait briefly if script is deferred)
  let lib = window.mermaid;
  if (!lib) {
    await new Promise((r) => setTimeout(r, 350));
    lib = window.mermaid;
  }

  if (!lib) {
    mBlocks.forEach((b) => {
      const renderEl = container.querySelector(`#mrender_${b.id}`);
      const srcEl = container.querySelector(`#msrc_${b.id}`);
      if (renderEl) {
        renderEl.className = "mermaid-fallback";
        renderEl.textContent = "Mermaid CDN unavailable (offline) — showing diagram source below.";
      }
      if (srcEl) srcEl.classList.remove("hidden");
    });
    return;
  }

  if (!mermaidInitialized) {
    try {
      lib.initialize({
        startOnLoad: false,
        theme: "dark",
        securityLevel: "loose",
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      });
      mermaidInitialized = true;
    } catch (_) {}
  }

  for (const b of mBlocks) {
    const renderEl = container.querySelector(`#mrender_${b.id}`);
    const srcEl = container.querySelector(`#msrc_${b.id}`);
    if (!renderEl) continue;
    try {
      const svgId = `msvg_${b.id.replace(/[^a-zA-Z0-9_]/g, "")}`;
      const { svg } = await lib.render(svgId, b.code);
      renderEl.innerHTML = svg;
    } catch (err) {
      renderEl.className = "mermaid-fallback";
      renderEl.textContent = `Could not render diagram (${err?.message || "syntax error"}) — showing source below.`;
      if (srcEl) srcEl.classList.remove("hidden");
    }
  }
}

function bindCodeBlockActions(container, codeBlocks) {
  const map = new Map(codeBlocks.map((b) => [b.id, b]));
  container.querySelectorAll("[data-copy-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const b = map.get(btn.getAttribute("data-copy-id"));
      if (b) copyText(b.code, btn);
    });
  });
  container.querySelectorAll("[data-run-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const b = map.get(btn.getAttribute("data-run-id"));
      if (!b) return;
      // Strip pure comment lines if user clicks Run on a block that has comments + commands
      const cleanCmd = b.code
        .split("\n")
        .map((l) => l.trimEnd())
        .filter((l) => l.trim() && !l.trim().startsWith("#"))
        .join("\n");
      if (!cleanCmd) return;
      btn.disabled = true;
      const old = btn.textContent;
      btn.textContent = "Running…";
      await executeCommand(cleanCmd);
      btn.textContent = old;
      btn.disabled = false;
    });
  });
  renderMermaidBlocks(container, codeBlocks);
}

// ---------------------------------------------------------------------------
// Terminal Execution
// ---------------------------------------------------------------------------

function expandTerminal() {
  $("terminal-panel").classList.remove("collapsed");
  $("btn-term-toggle").textContent = "⌄";
}

function appendTerminalEntry({ command, stdout, stderr, code, ok, durationMs, cwd }) {
  expandTerminal();
  const out = $("terminal-output");
  const welcome = out.querySelector(".term-welcome");
  if (welcome) welcome.remove();

  const entry = document.createElement("div");
  entry.className = "term-entry";
  const exitCls = ok ? "term-exit-ok" : "term-exit-err";
  const exitLabel = ok ? `exit 0` : `exit ${code}`;
  const combinedText = [stdout, stderr].filter(Boolean).join("\n").trim();

  entry.innerHTML = `
    <div class="term-entry-head">
      <span class="term-cmd">PS&gt; ${escHtml(command)}</span>
      <div class="term-meta">
        <span class="${exitCls}">${exitLabel}</span>
        <span style="color: var(--text-dim)">${durationMs || 0}ms</span>
        <button type="button" class="btn btn-xs btn-ai btn-explain-entry">✨ Explain</button>
      </div>
    </div>
    ${stdout ? `<pre class="term-stdout">${escHtml(stdout)}</pre>` : ""}
    ${stderr ? `<pre class="term-stderr">${escHtml(stderr)}</pre>` : ""}
    ${!stdout && !stderr ? `<pre class="term-stdout" style="color: var(--text-dim)">(no output)</pre>` : ""}
  `;

  entry.querySelector(".btn-explain-entry").addEventListener("click", () => {
    state.lastCommand = command;
    state.lastOutput = combinedText;
    openAiSidebar();
    sendAiPrompt(
      ok
        ? `Explain the output of this command in simple terms:\n\`\`\`\n${command}\n\`\`\``
        : `This command failed. Help me understand why and how to fix it:\n\`\`\`\n${command}\n\`\`\``
    );
  });

  out.appendChild(entry);
  out.scrollTop = out.scrollHeight;
}

async function executeCommand(command) {
  const modId = state.activeModule ? state.activeModule.id : "";
  state.lastCommand = command;
  expandTerminal();

  const res = await apiPost("/api/exec", { command, moduleId: modId });
  state.lastOutput = [res.stdout, res.stderr].filter(Boolean).join("\n").trim();
  appendTerminalEntry(res);

  // Refresh namespaces or cluster view if command mutates resources
  if (/kubectl\s+(apply|create|delete|scale|set|rollout)/i.test(command)) {
    if (state.activeTab === "cluster") {
      loadLiveCluster();
    }
  }
  return res;
}

// ---------------------------------------------------------------------------
// Cluster Status & Connection Modal
// ---------------------------------------------------------------------------

function updateConnectionPill(status) {
  const pill = $("btn-connection-pill");
  const text = $("conn-pill-text");
  pill.classList.remove("conn-checking", "conn-connected", "conn-disconnected");

  if (status && status.clusterConnected) {
    pill.classList.add("conn-connected");
    text.textContent = `Connected: ${status.currentContext || status.profile}`;
  } else if (status && status.dockerRunning) {
    pill.classList.add("conn-disconnected");
    text.textContent = `Minikube ${status.minikubeStatus || "Stopped"} — Connect`;
  } else {
    pill.classList.add("conn-disconnected");
    text.textContent = "Docker / Cluster Offline";
  }

  // Update namespace dropdown
  if (status && Array.isArray(status.namespaces) && status.namespaces.length) {
    const sel = $("namespace-select");
    const prev = state.namespace;
    sel.innerHTML = "";
    status.namespaces.forEach((ns) => {
      const opt = document.createElement("option");
      opt.value = ns;
      opt.textContent = ns;
      sel.appendChild(opt);
    });
    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = "all";
    sel.appendChild(allOpt);
    sel.value = [...sel.options].some((o) => o.value === prev) ? prev : "default";
    state.namespace = sel.value;
  }
}

function renderDiagnostics(status) {
  const grid = $("diag-grid");
  const mkClass = status.minikubeStatus === "Running" ? "ok" : status.minikubeStatus === "Stopped" ? "warn" : "err";
  grid.innerHTML = `
    <div class="diag-card">
      <div class="diag-label">Docker Desktop</div>
      <div class="diag-value ${status.dockerRunning ? "ok" : "err"}">${status.dockerRunning ? `Running (${escHtml(status.dockerVersion)})` : status.dockerInstalled ? "Not Running" : "Not Installed"}</div>
    </div>
    <div class="diag-card">
      <div class="diag-label">Minikube</div>
      <div class="diag-value ${mkClass}">${escHtml(status.minikubeStatus)}${status.minikubeVersion ? ` (${escHtml(status.minikubeVersion)})` : ""}</div>
    </div>
    <div class="diag-card">
      <div class="diag-label">kubectl Client</div>
      <div class="diag-value ${status.kubectlInstalled ? "ok" : "err"}">${status.kubectlInstalled ? escHtml(status.kubectlVersion || "Installed") : "Missing"}</div>
    </div>
    <div class="diag-card">
      <div class="diag-label">Cluster API</div>
      <div class="diag-value ${status.clusterConnected ? "ok" : "err"}">${status.clusterConnected ? "Connected" : "Disconnected"}</div>
    </div>
  `;

  const ctxSel = $("cfg-context");
  ctxSel.innerHTML = "";
  const ctxs = status.contexts || [];
  if (ctxs.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "(no contexts found)";
    ctxSel.appendChild(opt);
  } else {
    ctxs.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c === status.currentContext ? `${c} (active)` : c;
      if (c === status.currentContext) opt.selected = true;
      ctxSel.appendChild(opt);
    });
  }
}

async function checkClusterStatus(showLog = false) {
  const profile = $("cfg-profile")?.value || "minikube";
  try {
    const status = await apiGet(`/api/cluster/status?profile=${encodeURIComponent(profile)}`);
    state.clusterStatus = status;
    updateConnectionPill(status);
    renderDiagnostics(status);
    if (showLog && status.errors?.length) {
      const log = $("connect-log");
      log.classList.remove("hidden");
      log.textContent = status.errors.join("\n");
    }
    return status;
  } catch (err) {
    updateConnectionPill(null);
    return null;
  }
}

function openConnectModal() {
  $("modal-connect").classList.remove("hidden");
  checkClusterStatus(false);
}

async function startAndConnectMinikube() {
  const btn = $("btn-start-connect");
  const log = $("connect-log");
  log.classList.remove("hidden");
  log.textContent = "Starting & connecting to Minikube… This may take 30–90 seconds on first boot.\n";
  btn.disabled = true;
  btn.textContent = "Connecting…";

  const addons = [...document.querySelectorAll('input[name="addon"]:checked')].map((el) => el.value);
  const payload = {
    driver: $("cfg-driver").value,
    profile: $("cfg-profile").value.trim() || "minikube",
    cpus: Number($("cfg-cpus").value) || 2,
    memory: Number($("cfg-memory").value) || 4096,
    kubernetesVersion: $("cfg-k8s-version").value.trim(),
    addons,
  };

  try {
    const res = await apiPost("/api/cluster/connect", payload);
    const lines = [];
    for (const s of res.steps || []) {
      lines.push(`[${s.ok ? "OK" : "FAIL"}] ${s.step}`);
      if (s.stdout?.trim()) lines.push(s.stdout.trim());
      if (s.stderr?.trim()) lines.push(s.stderr.trim());
      lines.push("");
    }
    if (res.error) lines.push(`ERROR: ${res.error}`);
    log.textContent = lines.join("\n") || "Done.";
    if (res.status) {
      state.clusterStatus = res.status;
      updateConnectionPill(res.status);
      renderDiagnostics(res.status);
    }
    if (res.ok) {
      log.textContent += "\n✅ Connected successfully! You can close this window and run labs.";
    }
  } catch (err) {
    log.textContent += `\nFailed: ${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = "▶ Start & Connect Minikube";
  }
}

// ---------------------------------------------------------------------------
// Curriculum Rendering & Navigation
// ---------------------------------------------------------------------------

function updateProgressUI() {
  const total = state.curriculum.modules.length;
  const done = state.progress.completedModules.filter((id) =>
    state.curriculum.modules.some((m) => m.id === id)
  ).length;
  $("progress-label").textContent = `${done} / ${total} completed`;
  $("progress-fill").style.width = total ? `${Math.round((done / total) * 100)}%` : "0%";
}

function renderSidebar() {
  const q = ($("module-search").value || "").toLowerCase().trim();
  const modList = $("module-list");
  modList.innerHTML = "";

  state.curriculum.modules
    .filter((m) => !q || m.title.toLowerCase().includes(q) || m.id.toLowerCase().includes(q))
    .forEach((m) => {
      const done = state.progress.completedModules.includes(m.id);
      const active = state.activeModule?.id === m.id && !state.activeDoc;
      const btn = document.createElement("button");
      btn.className = `nav-item${active ? " active" : ""}${done ? " done" : ""}`;
      btn.innerHTML = `
        <span class="mod-badge">${escHtml(m.number)}</span>
        <span class="nav-item-text">${escHtml(m.slug)}</span>
        ${done ? `<span class="nav-check">✓</span>` : ""}
      `;
      btn.addEventListener("click", () => selectModule(m));
      modList.appendChild(btn);
    });

  const docsList = $("docs-list");
  docsList.innerHTML = "";
  state.curriculum.docs
    .filter((d) => !q || d.title.toLowerCase().includes(q) || d.name.toLowerCase().includes(q))
    .forEach((d) => {
      const active = state.activeDoc?.path === d.path;
      const btn = document.createElement("button");
      btn.className = `nav-item${active ? " active" : ""}`;
      btn.innerHTML = `<span>📄</span><span class="nav-item-text">${escHtml(stripEmojiPrefix(d.title))}</span>`;
      btn.addEventListener("click", () => selectDoc(d));
      docsList.appendChild(btn);
    });
}

function renderWelcome() {
  $("active-breadcrumb").textContent = "K8s Lab Studio";
  $("active-title").textContent = "Learn, Execute & Debug Kubernetes in One Place";
  $("btn-mark-complete").classList.add("hidden");
  $("content-tabs").classList.add("hidden");
  $("content-view").innerHTML = `
    <div class="hero-card">
      <h2>Welcome to your interactive Kubernetes Lab Studio ☸</h2>
      <p>Connect to Minikube running on Docker Desktop, pick any module on the left, run lab commands directly inside the app, and ask the AI Tutor to explain outputs or debug errors.</p>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-primary" id="hero-connect">🔌 Connect Minikube</button>
        <button class="btn btn-ghost" id="hero-start-mod">🚀 Start Module 01</button>
      </div>
    </div>
    <div class="hero-grid">
      <div class="feature-card">
        <h3>1. One-Click Connection</h3>
        <p>Check Docker Desktop, configure CPUs/memory/driver, start Minikube, and enable metrics-server & ingress addons right from the UI.</p>
      </div>
      <div class="feature-card">
        <h3>2. Runnable Lab Guides</h3>
        <p>Every PowerShell code block in your 11+ modules has a <strong>▶ Run</strong> button that executes in the right module directory.</p>
      </div>
      <div class="feature-card">
        <h3>3. Editable YAML Explorer</h3>
        <p>Inspect, tweak, dry-run, apply, and delete manifests without switching between VS Code and terminals.</p>
      </div>
      <div class="feature-card">
        <h3>4. Built-in & Live AI Tutor</h3>
        <p>Use the built-in offline K8s diagnostic tutor immediately, or plug in a Gemini API key / local Ollama model in Settings.</p>
      </div>
    </div>
  `;
  $("hero-connect")?.addEventListener("click", openConnectModal);
  $("hero-start-mod")?.addEventListener("click", () => {
    if (state.curriculum.modules[0]) selectModule(state.curriculum.modules[0]);
  });
}

function selectModule(mod, tab = "lab") {
  state.activeModule = mod;
  state.activeDoc = null;
  state.activeTab = tab;
  state.activeSubFile = null;
  $("terminal-cwd").textContent = `kubernetes-learning/${mod.id}`;
  $("active-breadcrumb").textContent = `Module ${mod.number} · kubernetes-learning/${mod.id}`;
  $("active-title").textContent = stripEmojiPrefix(mod.title);
  $("content-tabs").classList.remove("hidden");
  updateCompleteButton();
  renderSidebar();
  setActiveTab(tab);
}

async function selectDoc(doc) {
  state.activeDoc = doc;
  state.activeModule = null;
  state.activeSubFile = doc.path;
  $("terminal-cwd").textContent = "kubernetes-learning";
  $("active-breadcrumb").textContent = `Reference Doc · ${doc.path}`;
  $("active-title").textContent = stripEmojiPrefix(doc.title);
  $("btn-mark-complete").classList.add("hidden");
  $("content-tabs").classList.add("hidden");
  renderSidebar();

  const view = $("content-view");
  view.innerHTML = `<div class="empty-state">Loading ${escHtml(doc.name)}…</div>`;
  const data = await apiGet(`/api/file?path=${encodeURIComponent(doc.path)}`);
  const { html, codeBlocks } = renderMarkdown(data.content);
  view.innerHTML = html;
  bindCodeBlockActions(view, codeBlocks);
}

function updateCompleteButton() {
  const btn = $("btn-mark-complete");
  if (!state.activeModule) {
    btn.classList.add("hidden");
    return;
  }
  btn.classList.remove("hidden");
  const done = state.progress.completedModules.includes(state.activeModule.id);
  btn.textContent = done ? "☑ Completed" : "☐ Mark Done";
  btn.className = `btn ${done ? "btn-success" : "btn-ghost"}`;
}

function setActiveTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll("#content-tabs .tab").forEach((t) => {
    t.classList.toggle("active", t.getAttribute("data-tab") === tab);
  });
  if (tab === "cluster") {
    loadLiveCluster();
    return;
  }
  if (!state.activeModule) {
    renderWelcome();
    return;
  }
  renderModuleTab();
}

async function renderMarkdownFilesTab(files, emptyText) {
  const view = $("content-view");
  if (!files || files.length === 0) {
    view.innerHTML = `<div class="empty-state"><p>${emptyText}</p></div>`;
    return;
  }
  const active = files.find((f) => f.path === state.activeSubFile) || files[0];
  state.activeSubFile = active.path;

  const pillsHtml =
    files.length > 1
      ? `<div class="file-pill-bar">${files
          .map(
            (f) =>
              `<button class="file-pill${f.path === active.path ? " active" : ""}" data-path="${escHtml(f.path)}">${escHtml(f.name)}</button>`
          )
          .join("")}</div>`
      : "";

  view.innerHTML = `${pillsHtml}<div id="md-slot" class="empty-state">Loading ${escHtml(active.name)}…</div>`;
  view.querySelectorAll(".file-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeSubFile = btn.getAttribute("data-path");
      renderMarkdownFilesTab(files, emptyText);
    });
  });

  const data = await apiGet(`/api/file?path=${encodeURIComponent(active.path)}`);
  const slot = $("md-slot");
  if (!slot) return;
  const { html, codeBlocks } = renderMarkdown(data.content);
  slot.className = "";
  slot.innerHTML = html;
  bindCodeBlockActions(slot, codeBlocks);
}

async function renderYamlExplorer(mod) {
  const view = $("content-view");
  const baseFiles = mod.yamls || [];
  if (!baseFiles.length) {
    view.innerHTML = `<div class="empty-state"><p>No YAML manifests in this module.</p></div>`;
    return;
  }

  let items = baseFiles;
  try {
    const meta = await apiGet(`/api/module/yamls?moduleId=${encodeURIComponent(mod.id)}`);
    if (Array.isArray(meta.yamls) && meta.yamls.length) items = meta.yamls;
  } catch (_) {}

  const active = items.find((f) => f.path === state.activeSubFile) || items[0];
  state.activeSubFile = active.path;
  state.activeYamlPath = active.path;

  const cardsHtml = items
    .map((f) => {
      const isAct = f.path === active.path;
      const badgeText = f.isBroken ? `⚠️ ${f.kind || "Broken"}` : f.kind || "YAML";
      const desc = f.purpose || (f.images?.length ? `Image: ${f.images.join(", ")}` : f.resourceName || "");
      return `<button type="button" class="yaml-card${isAct ? " active" : ""}${f.isBroken ? " broken" : ""}" data-path="${escHtml(f.path)}">
        <div class="yaml-card-top">
          <span class="yaml-card-name" title="${escHtml(f.name)}">${escHtml(f.name)}</span>
          <span class="yaml-kind-badge${f.isBroken ? " broken" : ""}">${escHtml(badgeText)}</span>
        </div>
        ${desc ? `<div class="yaml-card-desc">${escHtml(desc)}</div>` : ""}
      </button>`;
    })
    .join("");

  const chips = [];
  if (active.apiVersion) chips.push(`<span class="meta-chip">api: <strong>${escHtml(active.apiVersion)}</strong></span>`);
  if (active.kind) chips.push(`<span class="meta-chip">kind: <strong>${escHtml(active.kinds?.join(", ") || active.kind)}</strong></span>`);
  if (active.resourceName) chips.push(`<span class="meta-chip">name: <strong>${escHtml(active.resourceName)}</strong></span>`);
  if (active.namespace) chips.push(`<span class="meta-chip">ns: <strong>${escHtml(active.namespace)}</strong></span>`);
  if (active.replicas != null) chips.push(`<span class="meta-chip">replicas: <strong>${active.replicas}</strong></span>`);
  if (active.restartPolicy) chips.push(`<span class="meta-chip">restart: <strong>${escHtml(active.restartPolicy)}</strong></span>`);
  if (active.images?.length) chips.push(`<span class="meta-chip">image: <strong>${escHtml(active.images.join(", "))}</strong></span>`);
  if (active.ports?.length) chips.push(`<span class="meta-chip">ports: <strong>${escHtml(active.ports.join(", "))}</strong></span>`);

  const goalsHtml = active.goals?.length
    ? `<ul class="yaml-goals-list">${active.goals.map((g) => `<li>${escHtml(g)}</li>`).join("")}</ul>`
    : "";

  const cmdBtnsHtml = (active.suggestedCommands || [])
    .map(
      (c) =>
        `<button type="button" class="btn btn-xs btn-ghost" data-yaml-cmd="${escHtml(c.command)}" title="${escHtml(c.command)}">▶ ${escHtml(c.label)}</button>`
    )
    .join("");

  const nsFlag = active.namespace && active.namespace !== "default" ? `-n ${active.namespace}` : "";
  const defaultInspectCmd = active.kind && active.resourceName
    ? `kubectl get ${active.kind.toLowerCase()} ${active.resourceName} ${nsFlag} -o wide; kubectl describe ${active.kind.toLowerCase()} ${active.resourceName} ${nsFlag}`.replace(/\s+/g, " ").trim()
    : `kubectl get all`;

  view.innerHTML = `
    <div class="yaml-explorer-layout">
      <div class="yaml-list-pane">
        <div class="yaml-list-head">
          <span>${items.length} Examples</span>
          <button type="button" class="btn btn-xs btn-danger" id="btn-yaml-cleanup-all" title="Delete all resources created from this module's yaml/ folder">🧹 Cleanup All</button>
        </div>
        ${cardsHtml}
      </div>

      <div class="yaml-main-pane">
        <div class="yaml-info-card">
          <div class="yaml-info-title">
            <span class="yaml-filename">${escHtml(active.name)}${active.isBroken ? ' <span class="status-badge status-warn">Intentional Error Demo</span>' : ""}</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-xs btn-primary" id="btn-yaml-apply-inspect" title="Apply YAML, wait 2s, and inspect the live resource">▶ Apply & Inspect</button>
              <button class="btn btn-xs btn-ghost" id="btn-yaml-inspect" title="Inspect current live status">Inspect</button>
              ${active.kind?.toLowerCase() === "pod" ? `<button class="btn btn-xs btn-ghost" id="btn-yaml-logs">Logs</button>` : ""}
            </div>
          </div>
          ${active.purpose ? `<p class="yaml-info-purpose">${escHtml(active.purpose)}</p>` : ""}
          ${chips.length ? `<div class="yaml-meta-chips">${chips.join("")}</div>` : ""}
          ${goalsHtml}
          ${cmdBtnsHtml ? `<div class="yaml-suggested-cmds">${cmdBtnsHtml}</div>` : ""}
        </div>

        <div>
          <div class="yaml-toolbar">
            <span class="yaml-filename">${escHtml(active.path)}</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn btn-xs btn-ghost" id="btn-yaml-dry">Dry Run</button>
              <button class="btn btn-xs btn-success" id="btn-yaml-apply">▶ Apply</button>
              <button class="btn btn-xs btn-danger" id="btn-yaml-delete">Delete</button>
              <button class="btn btn-xs btn-ghost" id="btn-yaml-save">Save</button>
              <button class="btn btn-xs btn-ai" id="btn-yaml-explain">✨ Explain</button>
            </div>
          </div>
          <textarea id="yaml-editor" class="yaml-editor" spellcheck="false">Loading…</textarea>
        </div>
      </div>
    </div>
  `;

  view.querySelectorAll(".yaml-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeSubFile = btn.getAttribute("data-path");
      renderYamlExplorer(mod);
    });
  });

  view.querySelectorAll("[data-yaml-cmd]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await executeCommand(btn.getAttribute("data-yaml-cmd"));
    });
  });

  $("btn-yaml-cleanup-all").addEventListener("click", async () => {
    await executeCommand(`kubectl delete -f yaml/ --ignore-not-found=true`);
  });

  const data = await apiGet(`/api/file?path=${encodeURIComponent(active.path)}`);
  const editor = $("yaml-editor");
  if (!editor) return;
  editor.value = data.content;
  state.activeYamlContent = data.content;
  editor.addEventListener("input", () => {
    state.activeYamlContent = editor.value;
  });

  const applyYaml = async (dryRun) => {
    const targetNs = state.namespace === "all" ? "" : state.namespace;
    const res = await apiPost("/api/apply-yaml", {
      content: editor.value,
      dryRun,
      namespace: active.namespace && active.namespace !== "default" ? active.namespace : targetNs,
    });
    state.lastCommand = res.command;
    state.lastOutput = [res.stdout, res.stderr].filter(Boolean).join("\n").trim();
    appendTerminalEntry(res);
    return res;
  };

  $("btn-yaml-dry").addEventListener("click", () => applyYaml(true));
  $("btn-yaml-apply").addEventListener("click", () => applyYaml(false));
  $("btn-yaml-apply-inspect").addEventListener("click", async () => {
    const res = await applyYaml(false);
    if (res.ok) {
      await new Promise((r) => setTimeout(r, 2000));
      await executeCommand(defaultInspectCmd);
    }
  });
  $("btn-yaml-inspect").addEventListener("click", () => executeCommand(defaultInspectCmd));
  $("btn-yaml-logs")?.addEventListener("click", () => {
    const logCmd = `kubectl logs ${active.resourceName} ${nsFlag} --tail=60`.replace(/\s+/g, " ").trim();
    executeCommand(logCmd);
  });
  $("btn-yaml-delete").addEventListener("click", async () => {
    const targetNs = state.namespace === "all" ? "" : state.namespace;
    const res = await apiPost("/api/delete-yaml", {
      content: editor.value,
      namespace: active.namespace && active.namespace !== "default" ? active.namespace : targetNs,
    });
    state.lastCommand = res.command;
    state.lastOutput = [res.stdout, res.stderr].filter(Boolean).join("\n").trim();
    appendTerminalEntry(res);
  });
  $("btn-yaml-save").addEventListener("click", async () => {
    const res = await apiPost("/api/save-yaml", { path: active.path, content: editor.value });
    if (res.ok) {
      appendTerminalEntry({
        command: `save ${active.path}`,
        stdout: `Saved changes to ${active.path}`,
        stderr: "",
        code: 0,
        ok: true,
        durationMs: 1,
      });
    }
  });
  $("btn-yaml-explain").addEventListener("click", () => {
    openAiSidebar();
    sendAiPrompt(`Break down this Kubernetes YAML manifest (${active.name}) field by field and explain what it creates.`);
  });
}

async function renderModuleTab() {
  const mod = state.activeModule;
  if (!mod) return;
  switch (state.activeTab) {
    case "lab":
      await renderMarkdownFilesTab(mod.labs, "No lab guide files found in this module.");
      break;
    case "concepts":
      await renderMarkdownFilesTab(
        mod.concepts ? [{ name: "concepts.md", path: mod.concepts }] : [],
        "No concepts.md found in this module."
      );
      break;
    case "yaml":
      await renderYamlExplorer(mod);
      break;
    case "expected":
      await renderMarkdownFilesTab(mod.expectedOutputs, "No expected-outputs files found in this module.");
      break;
    case "diagrams":
      await renderMarkdownFilesTab(mod.diagrams, "No diagrams found in this module.");
      break;
    case "overview":
      await renderMarkdownFilesTab(
        mod.readme ? [{ name: "README.md", path: mod.readme }] : [],
        "No README.md found in this module."
      );
      break;
  }
}

// ---------------------------------------------------------------------------
// Live Cluster View
// ---------------------------------------------------------------------------

function statusClass(val) {
  const s = String(val || "").toLowerCase();
  if (s === "running" || s === "ready" || s === "normal" || s === "succeeded") return "status-ok";
  if (s.includes("pending") || s.includes("creating") || s.includes("warning")) return "status-warn";
  return "status-err";
}

async function loadLiveCluster() {
  $("content-tabs").classList.remove("hidden");
  const view = $("content-view");
  view.innerHTML = `<div class="empty-state">Fetching live cluster resources (namespace: <strong>${escHtml(state.namespace)}</strong>)…</div>`;

  if (!state.clusterStatus?.clusterConnected) {
    await checkClusterStatus(false);
    if (!state.clusterStatus?.clusterConnected) {
      view.innerHTML = `
        <div class="empty-state">
          <p><strong>Cluster is not connected.</strong></p>
          <p>Start Docker Desktop and connect Minikube to inspect live Pods, Deployments, Services, and Events.</p>
          <button class="btn btn-primary" id="btn-empty-connect" style="margin-top:10px;">🔌 Connect Minikube</button>
        </div>
      `;
      $("btn-empty-connect")?.addEventListener("click", openConnectModal);
      return;
    }
  }

  const data = await apiGet(`/api/cluster/resources?namespace=${encodeURIComponent(state.namespace)}`);

  const podsRows = data.pods
    .map(
      (p) => `<tr>
        <td><code>${escHtml(p.name)}</code></td>
        <td>${escHtml(p.namespace)}</td>
        <td>${escHtml(p.ready)}</td>
        <td><span class="status-badge ${statusClass(p.status)}">${escHtml(p.status)}</span></td>
        <td>${p.restarts}</td>
        <td>${escHtml(p.ip || "-")}</td>
        <td>
          <button class="btn btn-xs btn-ghost" data-kcmd="kubectl describe pod ${escHtml(p.name)} -n ${escHtml(p.namespace)}">Describe</button>
          <button class="btn btn-xs btn-ghost" data-kcmd="kubectl logs ${escHtml(p.name)} -n ${escHtml(p.namespace)} --tail=60">Logs</button>
          <button class="btn btn-xs btn-danger" data-kcmd="kubectl delete pod ${escHtml(p.name)} -n ${escHtml(p.namespace)}">Del</button>
        </td>
      </tr>`
    )
    .join("");

  const deployRows = data.deployments
    .map(
      (d) => `<tr>
        <td><code>${escHtml(d.name)}</code></td>
        <td>${escHtml(d.namespace)}</td>
        <td>${escHtml(d.ready)}</td>
        <td>${d.upToDate}</td>
        <td>${d.available}</td>
        <td><button class="btn btn-xs btn-ghost" data-kcmd="kubectl describe deployment ${escHtml(d.name)} -n ${escHtml(d.namespace)}">Describe</button></td>
      </tr>`
    )
    .join("");

  const svcRows = data.services
    .map(
      (s) => `<tr>
        <td><code>${escHtml(s.name)}</code></td>
        <td>${escHtml(s.namespace)}</td>
        <td>${escHtml(s.type)}</td>
        <td>${escHtml(s.clusterIP)}</td>
        <td><code>${escHtml(s.ports)}</code></td>
      </tr>`
    )
    .join("");

  const evRows = data.events
    .slice(0, 15)
    .map(
      (e) => `<tr>
        <td><span class="status-badge ${statusClass(e.type)}">${escHtml(e.type)}</span></td>
        <td>${escHtml(e.reason)}</td>
        <td><code>${escHtml(e.object)}</code></td>
        <td>${escHtml(e.message)}</td>
      </tr>`
    )
    .join("");

  view.innerHTML = `
    <div class="cluster-toolbar">
      <div><strong>Namespace:</strong> <code>${escHtml(state.namespace)}</code> · <strong>Context:</strong> <code>${escHtml(state.clusterStatus?.currentContext || "-")}</code></div>
      <button class="btn btn-ghost btn-xs" id="btn-refresh-cluster">↻ Refresh</button>
    </div>

    <div class="resource-section">
      <h3>Pods (${data.pods.length})</h3>
      ${data.pods.length ? `<table class="data-table"><thead><tr><th>Name</th><th>NS</th><th>Ready</th><th>Status</th><th>Restarts</th><th>IP</th><th>Actions</th></tr></thead><tbody>${podsRows}</tbody></table>` : `<div class="info-box">No pods in namespace <code>${escHtml(state.namespace)}</code>.</div>`}
    </div>

    <div class="resource-section">
      <h3>Deployments (${data.deployments.length})</h3>
      ${data.deployments.length ? `<table class="data-table"><thead><tr><th>Name</th><th>NS</th><th>Ready</th><th>Up-to-date</th><th>Available</th><th>Actions</th></tr></thead><tbody>${deployRows}</tbody></table>` : `<div class="info-box">No deployments found.</div>`}
    </div>

    <div class="resource-section">
      <h3>Services (${data.services.length})</h3>
      ${data.services.length ? `<table class="data-table"><thead><tr><th>Name</th><th>NS</th><th>Type</th><th>Cluster IP</th><th>Ports</th></tr></thead><tbody>${svcRows}</tbody></table>` : `<div class="info-box">No services found.</div>`}
    </div>

    <div class="resource-section">
      <h3>Recent Events (${data.events.length})</h3>
      ${data.events.length ? `<table class="data-table"><thead><tr><th>Type</th><th>Reason</th><th>Object</th><th>Message</th></tr></thead><tbody>${evRows}</tbody></table>` : `<div class="info-box">No recent events.</div>`}
    </div>
  `;

  $("btn-refresh-cluster").addEventListener("click", loadLiveCluster);
  view.querySelectorAll("[data-kcmd]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await executeCommand(btn.getAttribute("data-kcmd"));
    });
  });
}

// ---------------------------------------------------------------------------
// AI Tutor Sidebar
// ---------------------------------------------------------------------------

function openAiSidebar() {
  $("ai-sidebar").classList.remove("collapsed");
}

function renderAiMessages() {
  const box = $("ai-messages");
  if (!state.aiMessages.length) {
    box.innerHTML = `<div class="empty-state" style="padding:20px 8px;">
      <p><strong>Ask anything about Kubernetes!</strong></p>
      <p style="font-size:12px;">I can explain labs, break down your active YAML, interpret kubectl outputs, and diagnose errors.</p>
    </div>`;
    return;
  }
  box.innerHTML = "";
  const allBlocks = [];
  state.aiMessages.forEach((m) => {
    const el = document.createElement("div");
    el.className = `ai-msg ${m.role}`;
    if (m.role === "assistant") {
      const { html, codeBlocks } = renderMarkdown(m.content);
      el.innerHTML = html;
      allBlocks.push(...codeBlocks);
    } else {
      el.textContent = m.content;
    }
    box.appendChild(el);
  });
  bindCodeBlockActions(box, allBlocks);
  box.scrollTop = box.scrollHeight;
}

async function sendAiPrompt(promptText) {
  const text = (promptText || "").trim();
  if (!text) return;

  state.aiMessages.push({ role: "user", content: text });
  renderAiMessages();
  $("ai-input").value = "";
  $("btn-ai-send").disabled = true;

  const context = {
    moduleTitle: state.activeModule?.title || state.activeDoc?.title || "",
    activeFile: state.activeSubFile || "",
    lastCommand: $("ctx-include-output").checked ? state.lastCommand : "",
    lastOutput: $("ctx-include-output").checked ? state.lastOutput : "",
    activeYaml: $("ctx-include-yaml").checked ? state.activeYamlContent : "",
  };

  try {
    const res = await apiPost("/api/ai/ask", {
      messages: state.aiMessages,
      context,
    });
    if (res.ok) {
      state.aiMessages.push({ role: "assistant", content: res.answer });
    } else {
      state.aiMessages.push({ role: "assistant", content: `⚠️ **AI Error:** ${res.error || "Unknown error"}` });
    }
  } catch (err) {
    state.aiMessages.push({ role: "assistant", content: `⚠️ **Network Error:** ${err.message}` });
  } finally {
    $("btn-ai-send").disabled = false;
    renderAiMessages();
  }
}

// ---------------------------------------------------------------------------
// Settings Modal
// ---------------------------------------------------------------------------

function updateProviderBadge(cfg) {
  const badge = $("ai-provider-badge");
  if (!cfg) return;
  if (cfg.aiProvider === "gemini") {
    badge.textContent = `Gemini · ${cfg.geminiModel || "gemini-2.5-flash"}`;
  } else if (cfg.aiProvider === "openai") {
    badge.textContent = `Custom AI · ${cfg.openaiModel || "model"}`;
  } else {
    badge.textContent = "Built-in Offline Tutor";
  }
}

function syncSettingsVisibility() {
  const p = $("set-ai-provider").value;
  $("settings-gemini").classList.toggle("hidden", p !== "gemini");
  $("settings-openai").classList.toggle("hidden", p !== "openai");
}

async function openSettingsModal() {
  const cfg = await apiGet("/api/config");
  state.config = cfg;
  $("set-ai-provider").value = cfg.aiProvider || "offline";
  $("set-gemini-key").value = "";
  $("set-gemini-status").textContent = cfg.hasGeminiKey ? "A key is currently saved." : "No key saved yet.";
  $("set-gemini-model").value = cfg.geminiModel || "gemini-2.5-flash";
  $("set-openai-url").value = cfg.openaiBaseUrl || "http://localhost:11434/v1";
  $("set-openai-key").value = "";
  $("set-openai-status").textContent = cfg.hasOpenaiKey ? "A key is currently saved." : "Optional for local Ollama.";
  $("set-openai-model").value = cfg.openaiModel || "llama3.2";
  syncSettingsVisibility();
  $("modal-settings").classList.remove("hidden");
}

async function saveSettings() {
  const payload = {
    aiProvider: $("set-ai-provider").value,
    geminiModel: $("set-gemini-model").value.trim() || "gemini-2.5-flash",
    openaiBaseUrl: $("set-openai-url").value.trim() || "http://localhost:11434/v1",
    openaiModel: $("set-openai-model").value.trim() || "llama3.2",
  };
  const gKey = $("set-gemini-key").value.trim();
  const oKey = $("set-openai-key").value.trim();
  if (gKey) payload.geminiApiKey = gKey;
  if (oKey) payload.openaiApiKey = oKey;

  await apiPost("/api/config", payload);
  const cfg = await apiGet("/api/config");
  state.config = cfg;
  updateProviderBadge(cfg);
  $("modal-settings").classList.add("hidden");
}

// ---------------------------------------------------------------------------
// Initialization & Event Binding
// ---------------------------------------------------------------------------

async function init() {
  // Load curriculum, progress, config
  const [curriculum, progress, config] = await Promise.all([
    apiGet("/api/modules"),
    apiGet("/api/progress"),
    apiGet("/api/config"),
  ]);
  state.curriculum = curriculum;
  state.progress = progress || { completedModules: [], completedSteps: {} };
  if (!Array.isArray(state.progress.completedModules)) state.progress.completedModules = [];
  state.config = config;

  updateProviderBadge(config);
  updateProgressUI();
  renderSidebar();
  renderAiMessages();
  renderWelcome();

  // Check cluster status in background
  checkClusterStatus(false);

  // Wire events
  $("module-search").addEventListener("input", renderSidebar);
  $("btn-connection-pill").addEventListener("click", openConnectModal);
  $("btn-nav-connect").addEventListener("click", openConnectModal);
  $("btn-check-status").addEventListener("click", () => checkClusterStatus(true));
  $("btn-start-connect").addEventListener("click", startAndConnectMinikube);
  $("btn-stop-minikube").addEventListener("click", async () => {
    const profile = $("cfg-profile").value.trim() || "minikube";
    const log = $("connect-log");
    log.classList.remove("hidden");
    log.textContent = `Stopping Minikube profile '${profile}'…`;
    const res = await apiPost("/api/cluster/stop", { profile });
    log.textContent = res.ok ? `✅ Minikube '${profile}' stopped.` : res.result?.stderr || "Stop failed.";
    if (res.status) {
      state.clusterStatus = res.status;
      updateConnectionPill(res.status);
      renderDiagnostics(res.status);
    }
  });
  $("btn-switch-context").addEventListener("click", async () => {
    const ctx = $("cfg-context").value;
    if (!ctx) return;
    const res = await apiPost("/api/cluster/switch-context", { context: ctx });
    const log = $("connect-log");
    log.classList.remove("hidden");
    log.textContent = res.ok ? `✅ Switched context to '${ctx}'.` : res.result?.stderr || "Switch failed.";
    if (res.status) {
      state.clusterStatus = res.status;
      updateConnectionPill(res.status);
      renderDiagnostics(res.status);
    }
  });

  $("namespace-select").addEventListener("change", (e) => {
    state.namespace = e.target.value;
    if (state.activeTab === "cluster") loadLiveCluster();
  });

  $("btn-toggle-cluster").addEventListener("click", () => setActiveTab("cluster"));
  $("btn-toggle-ai").addEventListener("click", () => $("ai-sidebar").classList.toggle("collapsed"));
  $("btn-ai-close").addEventListener("click", () => $("ai-sidebar").classList.add("collapsed"));
  $("btn-ai-clear").addEventListener("click", () => {
    state.aiMessages = [];
    renderAiMessages();
  });

  $("btn-open-settings").addEventListener("click", openSettingsModal);
  $("set-ai-provider").addEventListener("change", syncSettingsVisibility);
  $("btn-save-settings").addEventListener("click", saveSettings);

  document.querySelectorAll(".modal-close").forEach((btn) => {
    btn.addEventListener("click", () => {
      $(btn.getAttribute("data-close")).classList.add("hidden");
    });
  });

  document.querySelectorAll("#content-tabs .tab").forEach((t) => {
    t.addEventListener("click", () => setActiveTab(t.getAttribute("data-tab")));
  });

  $("btn-mark-complete").addEventListener("click", async () => {
    if (!state.activeModule) return;
    const id = state.activeModule.id;
    const idx = state.progress.completedModules.indexOf(id);
    if (idx >= 0) state.progress.completedModules.splice(idx, 1);
    else state.progress.completedModules.push(id);
    await apiPost("/api/progress", state.progress);
    updateCompleteButton();
    updateProgressUI();
    renderSidebar();
  });

  // Terminal form & history
  $("terminal-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("terminal-input");
    const cmd = input.value.trim();
    if (!cmd) return;
    state.cmdHistory.push(cmd);
    state.cmdHistoryIdx = state.cmdHistory.length;
    input.value = "";
    await executeCommand(cmd);
  });
  $("terminal-input").addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && state.cmdHistory.length) {
      e.preventDefault();
      state.cmdHistoryIdx = Math.max(0, state.cmdHistoryIdx - 1);
      e.target.value = state.cmdHistory[state.cmdHistoryIdx] || "";
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      state.cmdHistoryIdx = Math.min(state.cmdHistory.length, state.cmdHistoryIdx + 1);
      e.target.value = state.cmdHistory[state.cmdHistoryIdx] || "";
    }
  });
  $("btn-term-clear").addEventListener("click", () => {
    $("terminal-output").innerHTML = `<div class="term-welcome">Terminal cleared.</div>`;
  });
  $("btn-term-toggle").addEventListener("click", () => {
    const p = $("terminal-panel");
    p.classList.toggle("collapsed");
    $("btn-term-toggle").textContent = p.classList.contains("collapsed") ? "⌃" : "⌄";
  });

  // AI form & quick chips
  $("ai-form").addEventListener("submit", (e) => {
    e.preventDefault();
    sendAiPrompt($("ai-input").value);
  });
  $("ai-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendAiPrompt($("ai-input").value);
    }
  });
  document.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      openAiSidebar();
      sendAiPrompt(btn.getAttribute("data-prompt"));
    });
  });
}

init();

