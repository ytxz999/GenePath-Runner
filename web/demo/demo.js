/* GenePath Runner — static demo shim.
 *
 * GitHub Pages cannot run the Go backend, so this file swaps the API client for
 * a read-only reader of the fixtures captured by `democtl capture`. Every
 * number on screen therefore comes from a payload a live instance returned;
 * nothing is regenerated in the browser except the gene-input preview, whose
 * hashing rule is a byte-for-byte copy of internal/gene.Hash.
 *
 * Honest limits, all surfaced in the UI: submitting a new analysis and
 * re-running an existing one are disabled.
 */
(function () {
  "use strict";

  var script = document.currentScript;
  var api = window.GP && window.GP.api;
  if (!script || !api) {
    return;
  }

  var fixtures = new URL("../../fixtures/", script.src);
  var REPO_URL = "https://github.com/ytxz999/GenePath-Runner";

  function url(path) {
    return new URL(path, fixtures).toString();
  }

  function fail(message, code, status) {
    var Ctor = api.ApiError || Error;
    return new Ctor(message, code, status);
  }

  function getJSON(path) {
    return fetch(url(path), { cache: "no-store" }).then(function (res) {
      if (!res.ok) {
        throw fail("这份快照里没有 " + path + "（HTTP " + res.status + "）。", "demo_missing", res.status);
      }
      return res.json();
    });
  }

  // ---------------------------------------------------------------- routes ---

  function listRuns(params) {
    params = params || {};
    return getJSON("runs.json").then(function (page) {
      var items = page.items.slice();
      if (params.status) {
        items = items.filter(function (item) {
          return item.status === params.status;
        });
      }
      if (params.organism) {
        items = items.filter(function (item) {
          return item.organism === params.organism;
        });
      }
      if (params.q) {
        var needle = String(params.q).toLowerCase();
        items = items.filter(function (item) {
          return (
            String(item.label || "").toLowerCase().indexOf(needle) >= 0 ||
            String(item.id || "").toLowerCase().indexOf(needle) >= 0 ||
            String(item.inputHash || "").toLowerCase().indexOf(needle) >= 0
          );
        });
      }
      var offset = Number(params.offset || 0);
      var limit = Number(params.limit || 12);
      return {
        items: items.slice(offset, offset + limit),
        total: items.length,
        limit: limit,
        offset: offset,
      };
    });
  }

  function artifactFile(kind) {
    return (
      {
        manifest: "manifest.json",
        report_html: "report.html",
        report_md: "report.md",
        request_json: "request.json",
        response_json: "response.json",
      }[kind] || kind
    );
  }

  function artifactUrl(id, kind) {
    return url("artifacts/" + encodeURIComponent(id) + "/" + artifactFile(kind));
  }

  // ------------------------------------------------------------ validation ---
  // Mirrors web/static/assets/js/new.js plus internal/gene.Hash, so the live
  // counter and the hash behave exactly like the real server.

  var SYMBOL = /^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u;

  function parseGenes(text) {
    return String(text || "")
      .split(/[\s,;]+/)
      .map(function (token) {
        return token.trim();
      })
      .filter(function (token) {
        return token.length > 0 && token.charAt(0) !== "#";
      });
  }

  function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.resolve("");
    }
    return window.crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(text))
      .then(function (buffer) {
        return Array.prototype.map
          .call(new Uint8Array(buffer), function (byte) {
            return byte.toString(16).padStart(2, "0");
          })
          .join("");
      });
  }

  function validateRun(body) {
    var tokens = parseGenes(body && body.genes);
    var seen = Object.create(null);
    var normalized = [];
    tokens.forEach(function (token) {
      var key = token.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      normalized.push(token);
    });

    var accepted = [];
    var rejected = [];
    normalized.forEach(function (token) {
      if (token.length <= 32 && SYMBOL.test(token)) accepted.push(token);
      else rejected.push(token);
    });

    var organism = (body && body.organism) || "hsapiens";
    var canonical =
      organism +
      "\u0000" +
      accepted
        .map(function (symbol) {
          return symbol.toUpperCase();
        })
        .sort()
        .join("\n");

    return sha256Hex(accepted.length ? canonical : "").then(function (hash) {
      var duplicateOf = "";
      if (!hash) {
        return {
          accepted: accepted,
          rejected: rejected,
          rejectedCount: rejected.length,
          duplicates: tokens.length - normalized.length,
          inputHash: "",
          duplicateOf: "",
        };
      }
      return getJSON("runs.json")
        .then(function (page) {
          var hit = page.items.filter(function (item) {
            return item.inputHash === hash && item.organism === organism;
          })[0];
          duplicateOf = hit ? hit.id : "";
        })
        .catch(function () {
          /* A missing snapshot must not block the counter. */
        })
        .then(function () {
          return {
            accepted: accepted,
            rejected: rejected,
            rejectedCount: rejected.length,
            duplicates: tokens.length - normalized.length,
            inputHash: hash,
            duplicateOf: duplicateOf,
          };
        });
    });
  }

  function readOnly(what) {
    return Promise.reject(
      fail(
        "这是只读的静态演示，" + what + "不会被执行。克隆仓库后在本地启动即可完整使用。",
        "demo_readonly",
        403
      )
    );
  }

  // ---------------------------------------------------------------- install ---

  api.meta = function () {
    return getJSON("meta.json");
  };
  api.dashboard = function () {
    return getJSON("dashboard.json");
  };
  api.listRuns = listRuns;
  api.getRun = function (id) {
    return getJSON("runs/" + encodeURIComponent(id) + ".json");
  };
  api.results = function (id) {
    return getJSON("runs/" + encodeURIComponent(id) + "-results.json");
  };
  api.artifacts = function (id) {
    return getJSON("runs/" + encodeURIComponent(id) + "-artifacts.json").then(function (payload) {
      (payload.items || []).forEach(function (item) {
        item.href = artifactUrl(id, item.kind);
      });
      return payload;
    });
  };
  api.validateRun = validateRun;
  api.createRun = function () {
    return readOnly("提交分析");
  };
  api.rerun = function () {
    return readOnly("重新运行");
  };
  api.clearDemo = function () {
    return Promise.resolve({ removed: 0 });
  };

  api.reportUrl = function (id) {
    return artifactUrl(id, "report_md");
  };
  api.reportHtmlUrl = function (id) {
    return artifactUrl(id, "report_html");
  };
  api.manifestUrl = function (id) {
    return artifactUrl(id, "manifest");
  };
  api.rawUrl = function (id) {
    return artifactUrl(id, "request_json");
  };
  api.artifactUrl = artifactUrl;

  // ------------------------------------------------------------------ chrome ---

  function banner(meta) {
    var el = document.createElement("div");
    el.className = "demo-bar";

    var dot = document.createElement("span");
    dot.className = "demo-bar__dot";
    dot.setAttribute("aria-hidden", "true");

    var text = document.createElement("span");
    text.className = "demo-bar__text";
    var when = meta && meta.capturedAt ? meta.capturedAt.slice(0, 10) : "";
    text.textContent =
      "只读演示 · 真实运行快照" +
      (when ? "（" + when + " 采集）" : "") +
      " · 数据来自 g:Profiler，不重新计算统计量";

    var link = document.createElement("a");
    link.className = "demo-bar__link";
    link.href = REPO_URL;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "源码";

    el.appendChild(dot);
    el.appendChild(text);
    el.appendChild(link);
    document.body.appendChild(el);
    document.documentElement.classList.add("has-demo-bar");
  }

  function newPageNotice() {
    if (!/new\.html$/.test(window.location.pathname)) {
      return;
    }
    var head = document.querySelector(".page-head");
    if (!head) {
      return;
    }
    var note = document.createElement("div");
    note.className = "demo-note";
    note.innerHTML =
      '<strong>静态演示</strong><span>输入框的计数、去重与哈希都在浏览器里按后端同一规则计算，' +
      "可以先体验校验行为；提交按钮不会写入任何数据，也不会调用上游。</span>";
    head.parentNode.insertBefore(note, head.nextSibling);
  }

  getJSON("index.json")
    .then(banner)
    .catch(function () {
      banner(null);
    });
  newPageNotice();
})();
