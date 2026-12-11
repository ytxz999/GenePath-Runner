/* ============================================================
   pipeline.js — 「一次运行，能被看见」分镜动画
   四幕：01 输入基因 → 02 调度 worker → 03 上游调用 → 04 注释条目
   数据全部取自 run_5028502f1ddc 的真实事件记录。
   ============================================================ */
(function () {
  "use strict";

  var root = document.querySelector(".reel");
  if (!root) return;

  var ns = "http://www.w3.org/2000/svg";
  var stage = root.querySelector(".reel__stage");
  var svg = root.querySelector(".reel__wires");
  var grad = document.getElementById("reelGrad");
  var meterFill = root.querySelector(".reel__meter i");
  var badge = root.querySelector(".reel__badge");
  var replay = root.querySelector(".reel__replay");
  var ticker = root.querySelector(".reel__ticker");
  var stations = [].slice.call(root.querySelectorAll(".reel__station"));
  var anchors = stations.map(function (s) {
    return s.querySelector(".reel__chips") ||
           s.querySelector(".reel__kernel") ||
           s.querySelector(".reel__server") ||
           s.querySelector(".reel__terms") ||
           s.querySelector(".reel__body") || s;
  });
  var chips = [].slice.call(root.querySelectorAll(".reel__chip"));
  var terms = [].slice.call(root.querySelectorAll(".reel__term"));
  var bars = [].slice.call(root.querySelectorAll(".reel__term-bar i"));
  var kernel = root.querySelector(".reel__kernel");
  var coreNum = root.querySelector(".reel__core b");
  var server = root.querySelector(".reel__server");
  var srvBar = root.querySelector(".reel__srv-bar");
  var nums = [].slice.call(root.querySelectorAll(".reel__num"));

  if (!stage || !svg || !stations.length) return;

  /* ---------- 真实记录（run_5028502f1ddc） ---------- */
  var PROVIDER_MS = 2730;
  var BAR_W = [100, 91, 85, 78, 64];   /* 由 -log10(p) 归一化得到 */

  var BEATS = [
    { ts: "21:15:11.563", name: "submitted",     msg: "接收 6 个基因，物种 Homo sapiens" },
    { ts: "21:15:11.564", name: "queued",        msg: "进入执行队列，等待 worker" },
    { ts: "21:15:11.571", name: "started",       msg: "worker 已接管，准备调用 g:Profiler" },
    { ts: "21:15:14.309", name: "provider_call", msg: "POST gost/profile → HTTP 200 · 83.9 KB", live: true },
    { ts: "21:15:14.310", name: "mapping",       msg: "映射 6/6 个基因到注释库" },
    { ts: "21:15:14.318", name: "completed",     msg: "返回 111 条注释，全部达到显著性阈值" }
  ];

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var epoch = 0;
  var timers = [];
  var liveEl = null;
  var finished = false;
  var wireEls = [];

  /* ---------- 时间线工具 ---------- */
  function at(ms, fn) {
    timers.push(setTimeout(fn, ms));
  }

  function easeOut(p) {
    return 1 - Math.pow(1 - p, 3);
  }

  function tween(dur, onStep, onEnd) {
    var e = epoch, start = null;
    function step(t) {
      if (e !== epoch) return;
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      onStep(easeOut(p), p);
      if (p < 1) requestAnimationFrame(step);
      else if (onEnd) onEnd();
    }
    requestAnimationFrame(step);
  }

  function countTo(el, to, dur, fmt, onEnd) {
    if (!el) {
      if (onEnd) onEnd();
      return;
    }
    tween(dur, function (p) {
      el.textContent = fmt(to * p);
    }, function () {
      el.textContent = fmt(to);
      el.classList.add("is-lit");
      if (onEnd) onEnd();
    });
  }

  function int(v) {
    return String(Math.round(v));
  }

  /* ---------- 连线 ---------- */
  function rectOf(el, sr) {
    var b = el.getBoundingClientRect();
    return {
      l: b.left - sr.left, r: b.right - sr.left,
      t: b.top - sr.top, b: b.bottom - sr.top,
      cx: b.left - sr.left + b.width / 2,
      cy: b.top - sr.top + b.height / 2
    };
  }

  function buildWires(retry) {
    [].slice.call(svg.querySelectorAll("path")).forEach(function (p) {
      p.parentNode.removeChild(p);
    });
    wireEls = [];

    var sr = stage.getBoundingClientRect();
    /* 样式表未就绪 / 字体未回流时尺寸可能还是 0：等下一帧再来一次 */
    if (!sr.width || !sr.height) {
      if (retry !== false) {
        setTimeout(function () { buildWires(false); }, 120);
      }
      return;
    }

    /* 竖排布局下连线几何不好看，交给「逐幕点亮」表达顺序 */
    if (sr.width < 720) {
      svg.style.display = "none";
      return;
    }
    svg.style.display = "";

    svg.setAttribute("width", sr.width);
    svg.setAttribute("height", sr.height);
    svg.setAttribute("viewBox", "0 0 " + sr.width + " " + sr.height);
    if (grad) {
      grad.setAttribute("x1", "0");
      grad.setAttribute("y1", "0");
      grad.setAttribute("x2", String(sr.width));
      grad.setAttribute("y2", "0");
    }

    for (var i = 0; i < anchors.length - 1; i++) {
      var a = rectOf(anchors[i], sr);
      var b = rectOf(anchors[i + 1], sr);
      var d;

      if (b.cx > a.cx + 10) {
        var x1 = a.r - 2, y1 = a.cy, x2 = b.l + 2, y2 = b.cy;
        var dx = Math.max(22, (x2 - x1) * 0.52);
        d = "M" + x1 + " " + y1 +
            " C" + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
      } else {
        var vx = a.cx;
        var vy1 = a.b - 2, vy2 = b.t + 2;
        var dy = Math.max(20, (vy2 - vy1) * 0.5);
        d = "M" + vx + " " + vy1 +
            " C" + vx + " " + (vy1 + dy) + ", " + vx + " " + (vy2 - dy) + ", " + vx + " " + vy2;
      }

      var base = document.createElementNS(ns, "path");
      base.setAttribute("d", d);
      base.setAttribute("class", "reel__wire");

      var live = document.createElementNS(ns, "path");
      live.setAttribute("d", d);
      live.setAttribute("class", "reel__wire reel__wire--live");

      svg.appendChild(base);
      svg.appendChild(live);

      var len = live.getTotalLength();
      live.style.strokeDasharray = len;
      live.style.strokeDashoffset = len;

      wireEls.push({ live: live, len: len });
    }

    if (finished) {
      wireEls.forEach(function (w) {
        w.live.classList.add("is-on");
        w.live.style.transition = "none";
        w.live.style.strokeDashoffset = 0;
      });
    }
  }

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildWires, 180);
  });

  /* ---------- 数据包飞行 ---------- */
  function fly(pathEl, dur, teal, onEnd) {
    var p = document.createElement("div");
    p.className = "reel__packet" + (teal ? " reel__packet--teal" : "");
    stage.appendChild(p);

    var len = pathEl.getTotalLength();
    var e = epoch;
    var start = null;

    function step(t) {
      if (e !== epoch) {
        if (p.parentNode) p.remove();
        return;
      }
      if (start === null) start = t;
      var q = Math.min(1, (t - start) / dur);
      var eased = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      var pt = pathEl.getPointAtLength(len * eased);
      p.style.transform = "translate3d(" + pt.x + "px," + pt.y + "px,0)";
      if (q < 1) {
        requestAnimationFrame(step);
      } else {
        p.classList.add("is-out");
        setTimeout(function () {
          if (p.parentNode) p.remove();
        }, 340);
        if (onEnd) onEnd();
      }
    }
    requestAnimationFrame(step);
  }

  function hop(i, dur, onEnd) {
    var w = wireEls[i];
    if (!w) {
      if (onEnd) onEnd();
      return;
    }
    w.live.classList.add("is-on");
    w.live.style.transition = "none";
    w.live.style.strokeDasharray = w.len;
    w.live.style.strokeDashoffset = w.len;
    void w.live.getBoundingClientRect();
    w.live.style.transition = "opacity .2s, stroke-dashoffset " + dur + "ms cubic-bezier(.4,0,.35,1)";
    w.live.style.strokeDashoffset = 0;
    fly(w.live, dur, false, onEnd);
  }

  /* ---------- 状态切换 ---------- */
  function setBadge(kind, text) {
    badge.className = "reel__badge" + (kind ? " is-" + kind : "");
    badge.textContent = text;
  }

  function light(i) {
    if (stations[i]) stations[i].classList.add("is-on");
  }

  /* 当前表演的一幕：其余幕退到背景 */
  function spot(i) {
    stations.forEach(function (s, k) {
      s.classList.toggle("is-live", k === i);
    });
  }
  function showBeat(i) {
    var b = BEATS[i];
    if (!b) return;
    ticker.classList.remove("is-swap");
    void ticker.offsetWidth;
    ticker.innerHTML = "";

    var ts = document.createElement("b");
    ts.textContent = b.ts;
    var em = document.createElement("em");
    em.textContent = b.name;
    var sp = document.createElement("span");
    sp.textContent = b.msg;

    ticker.appendChild(ts);
    ticker.appendChild(em);
    ticker.appendChild(sp);

    liveEl = null;
    if (b.live) {
      liveEl = document.createElement("span");
      liveEl.className = "live";
      ticker.appendChild(liveEl);
    }
    ticker.classList.add("is-swap");
  }

  /* ---------- 重置 / 终态 ---------- */
  function reset() {
    epoch++;
    timers.forEach(clearTimeout);
    timers = [];

    [].slice.call(stage.querySelectorAll(".reel__packet")).forEach(function (p) {
      p.remove();
    });

    stations.forEach(function (s) { s.classList.remove("is-on", "is-live"); });
    chips.forEach(function (c) { c.classList.remove("is-in", "is-flying"); });
    terms.forEach(function (t) { t.classList.remove("is-in"); });
    bars.forEach(function (b) { b.style.width = "0"; });
    nums.forEach(function (n) {
      n.textContent = "0";
      n.classList.remove("is-lit");
    });
    if (kernel) kernel.classList.remove("is-full", "is-hit");
    if (coreNum) coreNum.textContent = "0";
    if (server) server.classList.remove("is-live", "is-done");
    if (srvBar) srvBar.style.width = "0";
    meterFill.style.width = "0";
    setBadge("", "待运行");
    replay.classList.remove("is-shown");
    ticker.innerHTML = "";
    ticker.classList.remove("is-swap");
    liveEl = null;
    finished = false;

    wireEls.forEach(function (w) {
      w.live.classList.remove("is-on");
      w.live.style.transition = "none";
      w.live.style.strokeDashoffset = w.len;
    });
  }

  function settle() {
    finished = true;
    chips.forEach(function (c) { c.classList.add("is-in"); });
    terms.forEach(function (t) { t.classList.add("is-in"); });
    bars.forEach(function (b, i) { b.style.width = BAR_W[i] + "%"; });
    stations.forEach(function (s) { s.classList.add("is-on"); s.classList.remove("is-live"); });
    nums[0].textContent = "6";
    nums[1].textContent = "8";
    nums[2].textContent = "2.73";
    nums[3].textContent = "111";
    nums.forEach(function (n) { n.classList.add("is-lit"); });
    if (coreNum) coreNum.textContent = "6";
    if (kernel) kernel.classList.add("is-full");
    if (server) { server.classList.remove("is-live"); server.classList.add("is-done"); }
    if (srvBar) srvBar.style.width = "100%";
    meterFill.style.width = "100%";
    setBadge("done", "已完成 · 2.75 s");
    replay.classList.add("is-shown");
    wireEls.forEach(function (w) {
      w.live.classList.add("is-on");
      w.live.style.transition = "none";
      w.live.style.strokeDashoffset = 0;
    });
    showBeat(5);
  }

  /* ---------- 播放 ---------- */
  function play() {
    reset();
    if (reduce) {
      settle();
      return;
    }

    var E = epoch;
    setBadge("live", "运行中 · 准备请求");
    /* 进度尺只走到 96%，最后 4% 由收尾那一帧补满，避免「满了还没结束」 */
    tween(6200, function (p) {
      if (finished) return;
      meterFill.style.width = (p * 96).toFixed(2) + "%";
    });

    /* 第一幕：基因逐个落位 */
    at(120, function () { light(0); spot(0); });
    chips.forEach(function (c, i) {
      at(240 + i * 92, function () { c.classList.add("is-in"); });
    });
    at(280, function () { countTo(nums[0], 6, 540, int); });
    at(80, function () { showBeat(0); });

    /* 数据包：基因 → worker */
    at(680, function () {
      spot(1);
      hop(0, 640, function () {
        light(1); spot(1);
        if (kernel) {
          kernel.classList.add("is-full");
          setTimeout(function () { kernel.classList.add("is-hit"); }, 240);
        }
        countTo(coreNum, 6, 440, int);
        countTo(nums[1], 8, 420, int);
      });
    });
    at(620, function () { showBeat(1); });

    /* 数据包：worker → 上游 */
    at(1440, function () { spot(2); });
    at(1700, function () {
      hop(1, 620, function () {
        light(2);
        beginCall();
      });
    });
    at(1330, function () { showBeat(2); });

    /* 第三幕：上游调用，实时计时 */
    function beginCall() {
      if (server) server.classList.add("is-live");
      showBeat(3);
      tween(1560, function (p) {
        if (srvBar) srvBar.style.width = (p * 100).toFixed(2) + "%";
        var ms = PROVIDER_MS * p;
        badge.textContent = "g:Profiler · " + (ms / 1000).toFixed(2) + " s / 2.73 s";
        nums[2].textContent = (ms / 1000).toFixed(2);
        if (liveEl) liveEl.textContent = "· " + (ms / 1000).toFixed(2) + " s / 2.73 s";
      }, function () {
        if (server) { server.classList.remove("is-live"); server.classList.add("is-done"); }
        nums[2].textContent = "2.73";
        nums[2].classList.add("is-lit");
        setBadge("live", "运行中 · 写入归档");
      });
    }

    /* 数据包：上游 → 条目 */
    at(3900, function () {
      showBeat(4);
      /* 先让目的地亮起来，数据包才有「飞向目标」的方向感 */
      spot(3);
      var w = wireEls[2];
      if (!w) {
        light(3); spot(3);
        terms.forEach(function (t, i) {
          at(60 + i * 120, function () { t.classList.add("is-in"); });
        });
        bars.forEach(function (b, i) {
          at(120 + i * 120, function () { b.style.width = BAR_W[i] + "%"; });
        });
        countTo(nums[3], 111, 700, int, finishNow);
        return;
      }
      w.live.classList.add("is-on");
      w.live.style.transition = "none";
      w.live.style.strokeDasharray = w.len;
      w.live.style.strokeDashoffset = w.len;
      void w.live.getBoundingClientRect();
      w.live.style.transition = "opacity .2s, stroke-dashoffset 620ms cubic-bezier(.4,0,.35,1)";
      w.live.style.strokeDashoffset = 0;
      fly(w.live, 620, true, function () {
        light(3); spot(3);
        terms.forEach(function (t, i) {
          at(60 + i * 120, function () { t.classList.add("is-in"); });
        });
        bars.forEach(function (b, i) {
          at(120 + i * 120, function () { b.style.width = BAR_W[i] + "%"; });
        });
        countTo(nums[3], 111, 700, int, finishNow);
      });
    });

    at(4520, function () { showBeat(5); });

    /* 收尾：最后一个数字落定的同一帧才宣布完成，避免徽标抢先 */
    function finishNow() {
      if (E !== epoch || finished) return;
      finished = true;
      setBadge("done", "已完成 · 2.75 s");
      replay.classList.add("is-shown");
      meterFill.style.width = "100%";
      stations.forEach(function (s) { s.classList.remove("is-live"); });
    }
    /* 保险：任何回调意外丢失时也不至于永远停在「运行中」 */
    at(7200, finishNow);
  }

  /* ---------- 启动 ---------- */
  replay.addEventListener("click", function () {
    play();
  });
  buildWires();

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    buildWires();
    play();
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          io.disconnect();
          boot();
        }
      });
    }, { threshold: 0.28 });
    io.observe(root);
  }

  /* 兜底：某些环境下 IO 不触发（禁用 / 无滚动事件），用轮询补一次 */
  var guard = setInterval(function () {
    if (booted) {
      clearInterval(guard);
      return;
    }
    var r = root.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (r.top < vh - 80 && r.bottom > 80) {
      clearInterval(guard);
      boot();
    }
  }, 400);
  setTimeout(function () { clearInterval(guard); }, 30000);
})();
