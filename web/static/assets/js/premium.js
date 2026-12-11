/* GenePath Runner — Premium 微交互增强层
 * 只做视觉动效：导航收缩、KPI 数字滚动、3D 悬停倾斜、光泽扫过。
 * 不触碰任何 DOM id、不改写 GP.api / home.js 的业务逻辑。
 */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 粘性导航：滚动后切换浅色玻璃 ---------- */
  function initStickyNav() {
    var bar = document.querySelector(".topbar");
    if (!bar) return;
    function onScroll() {
      if (window.scrollY > 40) bar.classList.add("is-scrolled");
      else bar.classList.remove("is-scrolled");
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- KPI 数字滚动：从 0 到目标值 ---------- */
  function initCounters() {
    var ids = ["kpiTotal", "kpiSuccess", "kpiFailed"];
    var done = false;
    function tryRun() {
      if (done) return;
      var target = null;
      for (var i = 0; i < ids.length; i++) {
        var node = document.getElementById(ids[i]);
        if (node && /^\d+$/.test(node.textContent.trim())) { target = node; break; }
      }
      if (!target) { setTimeout(tryRun, 220); return; }
      done = true;
      var nodes = [];
      for (var j = 0; j < ids.length; j++) {
        var n = document.getElementById(ids[j]);
        if (n) nodes.push({ el: n, to: parseInt(n.textContent.trim(), 10) });
      }
      if (reduce) return;
      var start = performance.now();
      var dur = 1000;
      function tick(now) {
        var p = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        for (var k = 0; k < nodes.length; k++) {
          nodes[k].el.textContent = Math.round(nodes[k].to * eased);
        }
        if (p < 1) requestAnimationFrame(tick);
        else {
          for (var m = 0; m < nodes.length; m++) nodes[m].el.textContent = nodes[m].to;
        }
      }
      requestAnimationFrame(tick);
    }
    setTimeout(tryRun, 400);
  }

  /* ---------- 卡片 3D 悬停倾斜 + 光泽扫过 ---------- */
  function initTilt() {
    if (reduce) return;
    var cards = document.querySelectorAll(".quick, .card, .kpi, .dash-card");
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        var sheen = document.createElement("span");
        sheen.className = "pm-sheen";
        card.appendChild(sheen);

        card.addEventListener("pointermove", function (e) {
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          var rx = (0.5 - py) * 7;
          var ry = (px - 0.5) * 9;
          card.style.transform = "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) translateY(-6px)";
          sheen.style.setProperty("--sx", (px * 100).toFixed(1) + "%");
          sheen.style.setProperty("--sy", (py * 100).toFixed(1) + "%");
          sheen.style.opacity = "1";
        });
        card.addEventListener("pointerleave", function () {
          card.style.transform = "";
          sheen.style.opacity = "0";
        });
      })(cards[i]);
    }
  }

  /* ---------- 区块内元素依次浮现（已有 reveal 的补充错峰） ---------- */
  function initStagger() {
    if (reduce) return;
    var groups = document.querySelectorAll(".quick-grid, .grid-3, .kpi-grid, .flow, .provenance");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var kids = entry.target.querySelectorAll("[data-reveal]");
        for (var i = 0; i < kids.length; i++) {
          (function (el, idx) {
            setTimeout(function () { el.classList.add("in"); }, idx * 90);
          })(kids[i], i);
        }
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    for (var g = 0; g < groups.length; g++) io.observe(groups[g]);
  }

  function boot() {
    initStickyNav();
    initCounters();
    initTilt();
    initStagger();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
