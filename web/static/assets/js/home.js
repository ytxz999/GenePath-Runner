/* GenePath Runner · 单页大首页交互
 * 负责：标签切换、概览数据、示例与表单、运行历史、结果详情、截图预览、菜单与进场动画。
 * 数据全部通过 window.GP.api 获取；静态站下 demo.js 会把 API 替换为 fixtures 只读 shim。
 */
(function () {
  "use strict";

  var api = window.GP && window.GP.api;
  var ui = window.GP && window.GP.ui;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function esc(s) {
    if (ui && ui.escapeHtml) return ui.escapeHtml(s);
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtNum(v) {
    if (v === undefined || v === null) return "—";
    if (ui && ui.fmtNumber) return ui.fmtNumber(v);
    return Number(v).toLocaleString("zh-CN");
  }
  function fmtDur(ms) {
    if (ms === undefined || ms === null) return "—";
    if (ui && ui.fmtDuration) return ui.fmtDuration(ms);
    if (ms < 1000) return ms + " ms";
    if (ms < 60000) return (ms / 1000).toFixed(1) + " s";
    return Math.round(ms / 60000) + " min";
  }
  function fmtTime(s) {
    if (!s) return "—";
    if (ui && ui.fmtRelative) return ui.fmtRelative(s);
    return String(s).slice(0, 16).replace("T", " ");
  }
  function statusLabel(s) {
    if (ui && ui.statusLabel) return ui.statusLabel(s);
    var map = { queued: "排队中", running: "运行中", succeeded: "已完成", failed: "失败", canceled: "已取消", interrupted: "已中断" };
    return map[s] || s || "—";
  }

  /* ---------- toast ---------- */
  function toast(msg, kind) {
    var stack = $("#homeToasts");
    if (!stack) return;
    var t = el("div", "home-toast" + (kind ? " home-toast--" + kind : ""), msg);
    stack.appendChild(t);
    setTimeout(function () {
      t.style.opacity = "0";
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
    }, 4200);
  }

  /* ---------- standalone page helpers: screenshot tabs / menu / reveal ---------- */
  function initScreenshotTabs() {
    var tabs = $$(".tabs .tab");
    var img = $("#shotImg");
    var cap = $("#shotCaption");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        if (img && tab.dataset.shot) {
          img.src = tab.dataset.shot;
          img.alt = tab.textContent.trim() + " 界面截图";
        }
        if (cap && tab.dataset.caption) cap.textContent = tab.dataset.caption;
      });
    });
  }

  function initMenu() {
    var btn = $("#menuBtn");
    var nav = $("#mobileNav");
    if (btn && nav) {
      btn.addEventListener("click", function () {
        var open = nav.style.display !== "none";
        nav.style.display = open ? "none" : "flex";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
      });
      $$("a", nav).forEach(function (a) {
        a.addEventListener("click", function () { nav.style.display = "none"; });
      });
    }
  }

  function initReveal() {
    var items = $$("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (n) { n.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (n) { io.observe(n); });
  }

  /* ---------- panel switching ---------- */
  var panelTabs = $$(".app-tab");
  function openPanel(name) {
    panelTabs.forEach(function (t) {
      var on = t.dataset.panel === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    $$(".app-panel").forEach(function (p) {
      p.classList.toggle("is-active", p.dataset.panel === name);
    });
    var anchor = $("#console");
    if (anchor && window.location.hash !== "#console") {
      if (history.replaceState) history.replaceState(null, "", "#console");
      else window.location.hash = "#console";
    }
    if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "start" });
    if (name === "history") loadRuns();
    if (name === "results" && !currentRunId && recentRunIds.length) loadResult(recentRunIds[0]);
  }
  panelTabs.forEach(function (t) {
    t.addEventListener("click", function () { openPanel(t.dataset.panel); });
  });
  $$("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () { openPanel(b.dataset.open); });
  });
  // Folder cards hand off to the matching panel.
  window.addEventListener("genepath:open-panel", function (e) {
    var name = e && e.detail && e.detail.panel;
    if (name) openPanel(name);
  });

  /* ---------- overview ---------- */
  function renderOverview(data) {
    if (!data) return;
    var stats = data.stats || {};
    var set = function (id, v) { var n = $("#" + id); if (n) n.textContent = v; };
    set("kpiTotal", fmtNum(stats.total));
    set("kpiTotalFoot", data.demoDataPresent ? "只读演示快照 · Demo snapshot" : "全部运行 · All runs");
    set("kpiSuccess", fmtNum(stats.succeeded));
    var rate = data.successRate !== undefined ? Number(data.successRate) : null;
    set("kpiSuccessFoot", "成功率 " + (rate !== null ? (rate * 100).toFixed(0) + "%" : "—"));

    // 环形成功率仪表 (borrowed from biomedical dashboard)
    var gaugeFill = $("#gaugeFill");
    if (gaugeFill) {
      var CIRC = 2 * Math.PI * 48;
      var r = rate === null ? 0 : Math.max(0, Math.min(1, rate));
      gaugeFill.style.strokeDashoffset = String(CIRC * (1 - r));
    }
    set("gaugeValue", rate !== null ? (rate * 100).toFixed(0) + "%" : "—");
    set("kpiFailed", fmtNum(stats.failed));
    set("kpiFailedFoot", "失败不会覆盖历史记录");
    set("kpiDuration", fmtDur(data.avgDurationMs));
    set("kpiDurationFoot", "平均每次运行耗时");

    var chart = $("#activityChart");
    if (chart && Array.isArray(data.activity) && data.activity.length) {
      var max = Math.max.apply(null, data.activity.map(function (a) { return a.count || 0; }));
      data.activity.slice(-28).forEach(function (a) {
        var bar = el("div", "spark__bar");
        bar.style.setProperty("--h", (max ? Math.max(4, Math.round((a.count / max) * 100)) : 4) + "%");
        bar.title = (a.day || "") + " · " + (a.count || 0) + " runs";
        chart.appendChild(bar);
      });
      var first = data.activity[0];
      var last = data.activity[data.activity.length - 1];
      set("activityStart", first && first.day ? first.day.slice(5) : "—");
      set("activityEnd", last && last.day ? last.day.slice(5) : "—");
      var peak = data.activity.reduce(function (m, a) { return (a.count || 0) > (m.count || 0) ? a : m; }, data.activity[0]);
      set("activityPeak", peak ? "峰值 " + (peak.count || 0) : "—");
    }

    var box = $("#recentRuns");
    if (box) {
      box.innerHTML = "";
      var runs = (data.recentRuns || []).slice(0, 4);
      if (!runs.length) {
        box.appendChild(el("div", "empty", "暂无运行记录"));
      } else {
        runs.forEach(function (run) {
          var status = run.status || "pending";
          var row = el("button", "mini-run mini-run--" + status);
          row.type = "button";
          row.appendChild(el("span", "mini-run__dot"));
          var main = el("span", "mini-run__main");
          main.appendChild(el("span", "mini-run__title", run.label || "未命名运行"));
          main.appendChild(el("span", "mini-run__meta",
            fmtNum(run.geneCount) + " genes · " + fmtNum(run.resultCount) + " terms · " + fmtTime(run.createdAt)));
          row.appendChild(main);
          row.appendChild(el("span", "mini-run__right pill pill--" + status, statusLabel(status)));
          row.addEventListener("click", function () { loadResult(run.id); openPanel("results"); });
          box.appendChild(row);
        });
        recentRunIds = runs.map(function (r) { return r.id; }).filter(Boolean);
      }
    }
    var count = $("#navRunCount");
    if (count) count.textContent = fmtNum(stats.total);
    if (data.demoDataPresent || document.querySelector(".demo-bar")) {
      var note = $("#gpDemoNote");
      if (note) note.style.display = "";
    }
  }

  function loadOverview() {
    if (!api || !api.dashboard) return;
    api.dashboard().then(renderOverview).catch(function (e) {
      var box = $("#recentRuns");
      if (box) box.innerHTML = '<div class="empty">概览暂不可用：' + esc(e && e.message ? e.message : e) + "</div>";
    });
    // demo.js 的 banner 是异步插入的：轮询等它出现后再显示静态演示提示。
    var tries = 0;
    var timer = setInterval(function () {
      if (document.querySelector(".demo-bar") || ++tries > 30) {
        clearInterval(timer);
        var note = $("#gpDemoNote");
        if (note && document.querySelector(".demo-bar")) note.style.display = "";
      }
    }, 200);
  }

  /* ---------- demo note ---------- */
  var recentRunIds = [];
  var currentRunId = null;

  /* ---------- gene parsing (mirror backend normalization) ---------- */
  var SYMBOL = /^[a-z0-9][a-z0-9._-]{0,39}$/;
  function parseGenes(text) {
    var seen = Object.create(null);
    var genes = [];
    String(text || "").split(/[\s,;]+/).forEach(function (part) {
      var token = part.trim();
      if (!token || token.charAt(0) === "#") return;
      var g = token.toLowerCase();
      if (!SYMBOL.test(g) || seen[g]) return;
      seen[g] = true;
      genes.push(g);
    });
    return genes;
  }

  var SAMPLES = {
    "cell-cycle": ["CDK1", "CCNB1", "CCNA2", "CDC20", "MKI67", "PCNA", "MCM2", "MCM5", "E2F1", "RB1",
      "TP53", "CDKN1A", "CDKN1B", "CDK2", "CDK4", "CDK6", "CCND1", "CCNE1", "CDC25A", "CDC25B",
      "PLK1", "AURKA", "BUB1", "MAD2L1"],
    apoptosis: ["TP53", "BAX", "BAK1", "BCL2", "BCL2L1", "CASP3", "CASP8", "CASP9", "FAS", "FASLG",
      "TNF", "TNFSF10", "BIRC5", "MCL1", "PMAIP1", "BBC3", "CDKN1A", "PARP1"],
    immune: ["CD3D", "CD3E", "CD3G", "CD4", "CD8A", "CD8B", "CD28", "CD40LG", "IL2", "IL2RA",
      "IFNG", "TNF", "IL7R", "CCR7", "SELL", "TCF7", "LEF1", "FOXP3", "CTLA4", "PDCD1",
      "LAG3", "HAVCR2", "GZMB", "PRF1", "NKG7", "KLRD1"]
  };

  function updateSummary() {
    var genes = parseGenes($("#gpGenes") ? $("#gpGenes").value : "");
    var org = $("#gpOrganism");
    var name = org ? org.options[org.selectedIndex].text.split(" · ")[0] : "人";
    var n = $("#gpSumGenes");
    var o = $("#gpSumOrganism");
    var hint = $("#gpHint");
    if (n) n.textContent = fmtNum(genes.length);
    if (o) o.textContent = name;
    if (hint) {
      if (!genes.length) hint.textContent = "填好基因后即可提交。";
      else if (genes.length > 2000) hint.textContent = "基因数超过 2000，请精简后提交。";
      else hint.textContent = "将提交 " + genes.length + " 个基因到 " + name + "。";
    }
    return genes;
  }

  function initNewPanel() {
    var genesBox = $("#gpGenes");
    var org = $("#gpOrganism");
    if (genesBox) genesBox.addEventListener("input", updateSummary);
    if (org) org.addEventListener("change", updateSummary);
    updateSummary();

    $$("[data-sample]").forEach(function (b) {
      b.addEventListener("click", function () {
        var list = SAMPLES[b.dataset.sample];
        if (!list || !genesBox) return;
        genesBox.value = list.join("\n");
        updateSummary();
        toast("已填入示例：" + (b.textContent.match(/示例 · (.+?)一键/) || [, "示例"])[1], "success");
      });
    });

    var clear = $("#gpClear");
    if (clear && genesBox) {
      clear.addEventListener("click", function () {
        genesBox.value = "";
        updateSummary();
        genesBox.focus();
      });
    }

    var submit = $("#gpSubmit");
    if (submit) {
      submit.addEventListener("click", function () {
        var genes = updateSummary();
        if (!genes.length) { toast("请先填入至少一个基因。", "error"); return; }
        if (genes.length > 2000) { toast("基因数超过上限 2000。", "error"); return; }
        submit.disabled = true;
        submit.textContent = "提交中…";
        api.createRun({ genes: genes, organism: org ? org.value : "hsapiens" })
          .then(function (run) {
            toast("分析已提交：" + (run.id || ""), "success");
            var id = run && run.id;
            if (id) loadResult(id);
            openPanel("results");
          })
          .catch(function (e) {
            var msg = e && e.message ? e.message : "提交失败";
            var note = $("#gpDemoNote");
            if (note) note.style.display = "";
            toast(msg.indexOf("只读") >= 0 || (e && e.code === "demo_readonly")
              ? "静态演示为只读快照，提交未写入数据；输入校验与摘要可正常使用。"
              : "提交失败：" + msg, "error");
          })
          .then(function () {
            submit.disabled = false;
            submit.textContent = "开始分析 →";
          });
      });
    }
  }

  /* ---------- history ---------- */
  function statusClass(s) { return "pill pill--" + (s || "pending"); }

  function runRow(run) {
    var row = el("div", "run-row");
    var main = el("div");
    main.appendChild(el("div", "run-row__title", run.label || "未命名运行"));
    main.appendChild(el("div", "run-row__id", run.id || ""));
    var meta = el("div", "run-row__muted",
      statusLabel(run.status) + " · " + fmtNum(run.geneCount) + " genes · " +
      fmtNum(run.resultCount) + " terms · " + fmtTime(run.createdAt));
    var right = el("div");
    right.appendChild(el("span", statusClass(run.status), statusLabel(run.status)));
    var btn = el("button", "btn btn--ghost btn--sm", "查看 →");
    btn.type = "button";
    btn.addEventListener("click", function () { loadResult(run.id); openPanel("results"); });
    right.appendChild(btn);
    row.appendChild(main);
    row.appendChild(meta);
    row.appendChild(right);
    return row;
  }

  function loadRuns() {
    var box = $("#gpRuns");
    if (!box || !api || !api.listRuns) return;
    var q = $("#gpSearch") ? $("#gpSearch").value.trim() : "";
    var status = $("#gpStatus") ? $("#gpStatus").value : "";
    box.innerHTML = '<div class="empty">正在载入运行记录…</div>';
    var params = { limit: 50 };
    if (q) params.q = q;
    if (status) params.status = status;
    api.listRuns(params).then(function (data) {
      var items = (data && (data.items || data.runs)) || [];
      box.innerHTML = "";
      if (!items.length) {
        box.appendChild(el("div", "empty", "没有符合条件的运行记录。"));
        return;
      }
      var head = el("div", "run-row run-row--head");
      head.appendChild(el("div", "", "运行 Run"));
      head.appendChild(el("div", "", "状态与时间"));
      head.appendChild(el("div", "", "操作"));
      box.appendChild(head);
      items.forEach(function (run) { box.appendChild(runRow(run)); });
    }).catch(function (e) {
      box.innerHTML = '<div class="empty">无法载入运行记录：' + esc(e && e.message ? e.message : e) + "</div>";
    });
  }

  function initHistoryPanel() {
    var search = $("#gpSearch");
    var status = $("#gpStatus");
    var refresh = $("#gpRefresh");
    var timer = null;
    if (search) search.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(loadRuns, 260);
    });
    if (status) status.addEventListener("change", loadRuns);
    if (refresh) refresh.addEventListener("click", loadRuns);
  }

  /* ---------- results ---------- */
  function metaCell(label, value) {
    var c = el("div", "meta-cell");
    c.appendChild(el("small", "", label));
    c.appendChild(el("b", "", value === undefined || value === null ? "—" : String(value)));
    return c;
  }

  function renderResult(data) {
    var run = data && data.run;
    var terms = (data && data.terms) || [];
    var genes = (data && data.genes) || [];
    var empty = $("#gpResultEmpty");
    var body = $("#gpResultBody");
    if (!run) {
      if (empty) empty.style.display = "";
      if (body) body.style.display = "none";
      return;
    }
    currentRunId = run.id || null;
    var idInput = $("#gpResultId");
    if (idInput) idInput.value = currentRunId || "";
    if (empty) empty.style.display = "none";
    if (body) body.style.display = "";

    // 结果状态横幅 (borrowed: verdict banner)
    var verdict = $("#gpVerdict");
    if (verdict) {
      var st = run.status || "pending";
      verdict.className = "verdict" + (st === "succeeded" ? "" : " verdict--" + (st === "failed" ? "failed" : "pending"));
      verdict.style.display = "";
      var vtext = $("#gpVerdictText");
      var vsub = $("#gpVerdictSub");
      if (vtext) vtext.textContent = statusLabel(st) + " · " + fmtNum(terms.length) + " 条富集条目";
      if (vsub) vsub.textContent = (run.label || "未命名运行") + " · " + fmtTime(run.finishedAt || run.createdAt) + " · 数据源 " + (run.dataVersion || "—");
    }

    var meta = $("#gpResultMeta");
    if (meta) {
      meta.innerHTML = "";
      meta.appendChild(metaCell("运行 ID", run.id));
      meta.appendChild(metaCell("名称", run.label || "—"));
      meta.appendChild(metaCell("状态", statusLabel(run.status)));
      meta.appendChild(metaCell("物种", run.organism === "hsapiens" ? "人" : run.organism === "mmusculus" ? "小鼠" : run.organism || "—"));
      meta.appendChild(metaCell("输入基因", fmtNum(run.geneCount)));
      meta.appendChild(metaCell("富集条目", fmtNum(terms.length)));
      meta.appendChild(metaCell("数据源版本", run.dataVersion || "—"));
      meta.appendChild(metaCell("输入哈希", run.inputHash || "—"));
      meta.appendChild(metaCell("耗时", fmtDur(run.durationMs)));
      meta.appendChild(metaCell("完成时间", fmtTime(run.finishedAt || run.createdAt)));
    }
    var chips = $("#gpGeneChips");
    if (chips) {
      chips.innerHTML = "";
      genes.forEach(function (g) {
        chips.appendChild(el("span", "gene-chip", typeof g === "string" ? g : (g.symbol || g.gene || g)));
      });
      if (!genes.length) chips.appendChild(el("span", "dash-card__sub", "—"));
    }
    var cnt = $("#gpTermCount");
    if (cnt) cnt.textContent = "共 " + terms.length + " 条";
    var termBox = $("#gpTerms");
    if (termBox) {
      termBox.innerHTML = "";
      var head = el("div", "term term--head");
      ["来源", "通路 / 术语", "p 值", "命中 / 背景", "命中基因"].forEach(function (h) {
        head.appendChild(el("span", "", h));
      });
      termBox.appendChild(head);
      var maxP = terms.reduce(function (m, t) { return Math.max(m, Number(t.pValue) || 0); }, 0) || 1;
      terms.slice(0, 40).forEach(function (t) {
        var row = el("div", "term");
        row.appendChild(el("span", "term__src", t.source || "—"));
        var name = el("span", "term__name", t.name || t.termId || "—");
        if (t.description && t.description !== t.name) name.title = t.description;
        row.appendChild(name);
        var p = el("span", "term__p", t.pValue !== undefined ? Number(t.pValue).toExponential(1) : "—");
        row.appendChild(p);
        row.appendChild(el("span", "", (t.intersection || (t.genes && t.genes.length) || "—") + " / " + (t.effectiveDomain || t.sourceSize || "—")));
        var gl = el("span", "dash-card__sub", (t.genes || []).slice(0, 8).join(", ") || "—");
        row.appendChild(gl);
        var bar = el("div", "term__bar");
        bar.style.setProperty("--w", Math.max(4, Math.round((1 - (Number(t.pValue) || 0) / maxP) * 100)) + "%");
        row.appendChild(bar);
        termBox.appendChild(row);
      });
      if (terms.length > 40) termBox.appendChild(el("div", "empty", "仅展示前 40 条，完整列表请查看归档报告。"));
      if (!terms.length) termBox.appendChild(el("div", "empty", "该运行没有富集条目。"));
    }
    var art = $("#gpArtifacts");
    if (art) {
      art.innerHTML = "";
      var kinds = [
        ["manifest.json", "产物清单", api.manifestUrl ? api.manifestUrl(run.id) : null],
        ["report.html", "HTML 报告", api.reportHtmlUrl ? api.reportHtmlUrl(run.id) : null],
        ["report.md", "Markdown 报告", api.artifactUrl ? api.artifactUrl(run.id, "report_md") : null],
        ["request.json", "原始请求", api.rawUrl ? api.rawUrl(run.id) : (api.artifactUrl ? api.artifactUrl(run.id, "request_json") : null)],
        ["response.json", "原始响应", api.artifactUrl ? api.artifactUrl(run.id, "response_json") : null]
      ];
      kinds.forEach(function (k) {
        if (!k[2]) return;
        var a = el("a", "btn btn--ghost btn--sm", k[0] + " · " + k[1]);
        a.href = k[2];
        a.target = "_blank";
        a.rel = "noreferrer";
        art.appendChild(a);
      });
    }
  }

  function loadResult(id) {
    if (!id || !api || !api.results) return;
    var empty = $("#gpResultEmpty");
    if (empty) empty.textContent = "正在载入 " + id + " 的结果…";
    api.results(id).then(function (data) {
      renderResult(data);
      if (recentRunIds.indexOf(id) < 0) recentRunIds.unshift(id);
    }).catch(function (e) {
      if (empty) {
        empty.style.display = "";
        empty.textContent = "无法载入结果：" + (e && e.message ? e.message : e);
      }
    });
  }

  function initResultsPanel() {
    var load = $("#gpLoadRun");
    var input = $("#gpResultId");
    if (load && input) {
      load.addEventListener("click", function () {
        var id = input.value.trim();
        if (!id) { toast("请输入运行 ID。", "error"); return; }
        loadResult(id);
      });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") load.click();
      });
    }
    var rerun = $("#gpRerun");
    if (rerun) {
      rerun.addEventListener("click", function () {
        var run = null;
        if (api && api.getRun && currentRunId) {
          api.getRun(currentRunId).then(function (r) { run = r; });
        }
        api.rerun(currentRunId).then(function (r) {
          toast("已创建新的运行：" + (r && r.id ? r.id : ""), "success");
          if (r && r.id) loadResult(r.id);
        }).catch(function (e) {
          var msg = e && e.message ? e.message : "重新运行失败";
          toast(msg.indexOf("只读") >= 0 || (e && e.code === "demo_readonly")
            ? "静态演示为只读快照，不会创建新运行；请从结果页下载归档。"
            : "重新运行失败：" + msg, "error");
        });
      });
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    initScreenshotTabs();
    initMenu();
    initReveal();
    initNewPanel();
    initHistoryPanel();
    initResultsPanel();
    loadOverview();
    loadRuns();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
