/* GenePath Runner — new analysis page.
   The form is intentionally simple: genes + organism. Everything else uses the
   backend defaults (GO:BP / 0.05 / g:SCS / annotated), which are applied by the
   server when the fields are omitted. The live counter mirrors internal/gene so
   it reacts instantly; the server still re-validates everything. */
(function () {
  "use strict";

  const ui = window.GP.ui;
  const api = window.GP.api;
  const $ = (id) => document.getElementById(id);

  const SAMPLES = {
    "cell-cycle": [
      "CDK1", "CDK2", "CCNB1", "CCNB2", "CCNE1", "CCNA2", "MCM2", "MCM3",
      "MCM4", "MCM7", "PCNA", "RFC2", "AURKA", "AURKB", "PLK1", "BUB1",
      "BUB1B", "MAD2L1", "TOP2A", "CENPE", "KIF11", "TP53", "CDKN1A", "E2F1",
    ],
    apoptosis: [
      "TP53", "BAX", "BAK1", "BCL2", "BCL2L1", "CASP3", "CASP8", "CASP9",
      "APAF1", "CYCS", "DIABLO", "XIAP", "FAS", "FADD", "BID", "PMAIP1",
      "BBC3", "CDKN1A",
    ],
    immune: [
      "CD3D", "CD3E", "CD28", "ICOS", "IL2", "IL2RA", "IL2RB", "IL7R",
      "JAK1", "JAK3", "STAT5A", "STAT5B", "LCK", "ZAP70", "LAT", "PLCG1",
      "PRKCQ", "CARD11", "NFKB1", "RELA", "NFATC1", "NFATC2", "CCR7", "SELL",
      "LTB", "TNFRSF4",
    ],
  };

  const EXAMPLES = {
    "cell-cycle": "示例 · 细胞周期调控（24 个基因）",
    apoptosis: "示例 · 细胞凋亡（18 个基因）",
    immune: "示例 · T 细胞活化（26 个基因）",
  };

  let maxGenes = 2000;
  let validateTimer = null;
  let validateSeq = 0;

  const SYMBOL = /^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u;

  function parseRaw(text) {
    return text
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.charAt(0) !== "#");
  }

  function normalize(tokens) {
    const seen = new Set();
    const out = [];
    tokens.forEach(function (t) {
      const key = t.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push(t);
    });
    return out;
  }

  function isSymbol(token) {
    return token.length <= 32 && SYMBOL.test(token);
  }

  function fieldOf(el) {
    return el.closest(".field");
  }

  function setError(el, message) {
    const field = fieldOf(el);
    if (!field) return;
    field.classList.toggle("has-error", Boolean(message));
    const box = field.querySelector(".field__error");
    if (box) box.textContent = message || "";
  }

  function clearErrors() {
    document.querySelectorAll(".field.has-error").forEach(function (f) {
      f.classList.remove("has-error");
    });
  }

  function updateSummary(state) {
    $("sumGenes").textContent = ui.fmtNumber(state.accepted.length);
    $("sumOrganism").textContent = ui.organismLabel($("organism").value);
    $("geneValid").textContent = state.accepted.length;
  }

  function localState() {
    const raw = parseRaw($("genes").value);
    const normalized = normalize(raw);
    const accepted = [];
    const rejected = [];
    normalized.forEach(function (t) {
      if (isSymbol(t)) accepted.push(t);
      else rejected.push(t);
    });
    return {
      accepted: accepted,
      rejected: rejected,
      rejectedCount: rejected.length,
      duplicates: raw.length - normalized.length,
    };
  }

  function refresh() {
    updateSummary(localState());
  }

  function applyValidation(details) {
    clearErrors();
    if (!details) return;
    if (details.genes) setError($("genes"), details.genes);
    if (details.organism) setError($("organism"), details.organism);
  }

  async function loadMeta() {
    try {
      const meta = await api.meta();
      maxGenes = meta.maxGenes;
      const organisms = $("organism");
      const wanted = ["hsapiens", "mmusculus", "rnorvegicus"];
      Array.prototype.slice.call(organisms.options).forEach(function (opt) {
        if (wanted.indexOf(opt.value) === -1) opt.remove();
      });
      organisms.value = meta.defaults.organism;
      refresh();
    } catch (err) {
      /* Static demo has no meta API; the HTML defaults are already correct. */
    }
  }

  function fillSample(key) {
    $("genes").value = SAMPLES[key].join("\n");
    setError($("genes"), "");
    refresh();
  }

  async function runExample(key, button) {
    if (!SAMPLES[key]) return;
    const label = EXAMPLES[key];

    fillSample(key);
    const original = button.innerHTML;
    button.classList.add("btn--loading");
    button.disabled = true;
    ui.toast("info", "正在提交示例分析", SAMPLES[key].length + " 个基因");

    try {
      const detail = await api.createRun({
        label: label,
        genes: SAMPLES[key].join("\n"),
        organism: "hsapiens",
      });
      ui.toast("success", "任务已入队", "worker 正在调用 g:Profiler：" + detail.id);
      window.setTimeout(function () {
        window.location.href = "/runs/" + encodeURIComponent(detail.id);
      }, 300);
    } catch (err) {
      button.classList.remove("btn--loading");
      button.disabled = false;
      button.innerHTML = original;
      if (err.code === "executor_not_ready") {
        ui.toast("error", "分析执行器未就绪", err.message);
      } else if (err.code === "queue_full") {
        ui.toast("error", "执行队列已满", err.message);
      } else if (err.code === "network_error") {
        ui.toast("error", "无法连接服务器", "请确认服务仍在运行（go run ./cmd/server）");
      } else if (err.code === "validation_failed") {
        applyValidation(err.details);
        ui.toast("error", "示例提交未通过校验", err.message);
      } else {
        ui.toast("error", "示例提交失败", err.message);
      }
    }
  }

  function bindEvents() {
    $("genes").addEventListener("input", function () {
      setError($("genes"), "");
      refresh();
    });
    $("organism").addEventListener("change", refresh);

    Array.prototype.slice
      .call(document.querySelectorAll("[data-sample]"))
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          const key = btn.getAttribute("data-sample");
          fillSample(key);
          ui.toast("info", "已填入示例基因集", SAMPLES[key].length + " 个符号");
        });
      });

    Array.prototype.slice
      .call(document.querySelectorAll("[data-example]"))
      .forEach(function (btn) {
        btn.addEventListener("click", function () {
          runExample(btn.getAttribute("data-example"), btn);
        });
      });

    $("clearGenes").addEventListener("click", function () {
      $("genes").value = "";
      refresh();
      $("genes").focus();
    });

    $("pasteFocus").addEventListener("click", function () {
      $("genes").focus();
      $("genes").select();
    });

    $("resetBtn").addEventListener("click", function () {
      $("analysisForm").reset();
      clearErrors();
      refresh();
    });

    $("analysisForm").addEventListener("submit", submit);
  }

  async function submit(event) {
    event.preventDefault();
    clearErrors();

    const button = $("submitBtn");
    const state = localState();

    if (state.accepted.length === 0) {
      setError($("genes"), "请至少输入 1 个有效的基因符号");
      $("genes").focus();
      return;
    }
    if (state.accepted.length > maxGenes) {
      setError($("genes"), "一次最多 " + maxGenes + " 个基因");
      return;
    }
    if (state.rejectedCount > 0) {
      setError(
        $("genes"),
        "有 " + state.rejectedCount + " 个符号包含不支持的字符，请先修正"
      );
      return;
    }

    button.classList.add("btn--loading");
    button.disabled = true;
    $("submitHint").textContent = "正在提交…";

    try {
      const detail = await api.createRun({
        genes: $("genes").value,
        organism: $("organism").value,
      });
      $("submitHint").textContent = "已入队，正在打开结果页…";
      ui.toast("success", "任务已入队", "worker 正在调用 g:Profiler：" + detail.id);
      window.setTimeout(function () {
        window.location.href = "/runs/" + encodeURIComponent(detail.id);
      }, 300);
    } catch (err) {
      button.classList.remove("btn--loading");
      button.disabled = false;
      $("submitHint").textContent = "分析完成后会自动打开结果页";
      if (err.code === "validation_failed") {
        applyValidation(err.details);
        ui.toast("error", "提交未通过校验", err.message);
      } else if (err.code === "executor_not_ready") {
        ui.toast("error", "分析执行器未就绪", err.message);
      } else if (err.code === "queue_full") {
        ui.toast("error", "执行队列已满", err.message);
      } else if (err.code === "network_error") {
        ui.toast("error", "无法连接服务器", "请确认服务仍在运行（go run ./cmd/server）");
      } else {
        ui.toast("error", "提交失败", err.message);
      }
    }
  }

  function prefillFromQuery() {
    // Shareable link support: /new?genes=TP53,BAX&organism=mmusculus
    const params = new URLSearchParams(window.location.search);
    const genes = params.get("genes");
    if (genes) $("genes").value = genes.replace(/,/g, "\n");
    const organism = params.get("organism");
    if (organism && $("organism").querySelector('option[value="' + organism + '"]')) {
      $("organism").value = organism;
    }
  }

  bindEvents();
  prefillFromQuery();
  loadMeta();
})();
