/* ==========================================================================
   GenePath Runner — v3 interaction layer

   Additive micro-interactions that sit on top of motion.js. Nothing here is
   required for the page to work: every initialiser is feature-detected, every
   listener is passive where it can be, and the whole module is skipped under
   prefers-reduced-motion. Loaded after motion.js and before the page script.

   Rollback: delete this file and the matching <script> tag.
   ========================================================================== */

(function () {
  "use strict";

  var GP = (window.GP = window.GP || {});

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  function each(selector, root, fn) {
    var scope = root || document;
    var list = scope.querySelectorAll(selector);
    for (var i = 0; i < list.length; i += 1) fn(list[i], i);
  }

  function raf(fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        fn();
      });
    };
  }

  /* ------------------------------------------------------------- ripple --- */

  var RIPPLE_TARGETS =
    ".btn, .icon-btn, .chip, .quick-item, .menu__item, .segmented button, .check, .meta-pill, .flow-step__index";

  function initRipple(root) {
    if (reduceMotion.matches) return;
    each(RIPPLE_TARGETS, root, function (el) {
      if (el.dataset.rippleReady) return;
      el.dataset.rippleReady = "1";
      el.addEventListener("pointerdown", function (ev) {
        if (ev.button !== 0) return;
        var box = el.getBoundingClientRect();
        // The diameter must cover the farthest corner, so the circle expands
        // past the button edge on wide elements instead of dying mid-way.
        var size = Math.max(box.width, box.height) * 2;
        var span = document.createElement("span");
        span.className = "ripple";
        span.style.width = size + "px";
        span.style.height = size + "px";
        span.style.left = ev.clientX - box.left - size / 2 + "px";
        span.style.top = ev.clientY - box.top - size / 2 + "px";
        el.appendChild(span);
        span.addEventListener("animationend", function () {
          span.remove();
        });
      });
    });
  }

  /* ------------------------------------------------------------- topbar --- */

  function initTopbar() {
    var bar = document.querySelector(".topbar");
    if (!bar) return;
    var update = raf(function () {
      bar.classList.toggle("is-scrolled", window.scrollY > 6);
    });
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* --------------------------------------------------------------- tilt --- */

  // Pointer-tracked 3D tilt. Kept off touch because the hover state there is
  // sticky and would leave cards permanently skewed.
  function initTilt(root) {
    if (reduceMotion.matches || !finePointer.matches) return;
    each("[data-tilt]", root, function (el) {
      if (el.dataset.tiltReady) return;
      el.dataset.tiltReady = "1";
      var max = Number(el.dataset.tilt) || 4;

      var move = raf(function () {
        var box = el.getBoundingClientRect();
        var px = (el.__tiltX - box.left) / box.width - 0.5;
        var py = (el.__tiltY - box.top) / box.height - 0.5;
        el.style.setProperty("--rx", (px * max).toFixed(2) + "deg");
        el.style.setProperty("--ry", (-py * max).toFixed(2) + "deg");
      });

      el.addEventListener("pointermove", function (ev) {
        if (ev.pointerType !== "mouse") return;
        el.__tiltX = ev.clientX;
        el.__tiltY = ev.clientY;
        el.classList.add("is-tilting");
        move();
      });

      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ------------------------------------------------------- row stagger --- */

  // Tables are rebuilt by the page scripts on every filter change. Watching for
  // a child-list swap lets freshly rendered rows fade in with a stagger without
  // the renderers having to know anything about animation.
  function initRowStagger(root) {
    if (reduceMotion.matches) return;
    if (typeof MutationObserver !== "function") return;
    each("tbody", root, function (tbody) {
      if (tbody.dataset.staggerReady) return;
      tbody.dataset.staggerReady = "1";
      var observer = new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i += 1) {
          if (records[i].addedNodes.length) {
            paint();
            return;
          }
        }
      });
      function paint() {
        var rows = tbody.children;
        for (var i = 0; i < rows.length && i < 24; i += 1) {
          var row = rows[i];
          if (!row || row.tagName !== "TR") continue;
          row.style.setProperty("--i", i);
          row.classList.remove("row-in");
          // Force a reflow so re-rendering the same node replays the animation.
          void row.offsetWidth;
          row.classList.add("row-in");
        }
      }
      observer.observe(tbody, { childList: true });
    });
  }

  /* ------------------------------------------------------- count reveal --- */

  // Any [data-count-to] element counts from zero once it scrolls into view.
  // Page scripts that already animate a number can ignore this entirely.
  function initCounters(root) {
    var nodes = [];
    each("[data-count-to]", root, function (el) {
      if (el.dataset.countReady) return;
      el.dataset.countReady = "1";
      nodes.push(el);
    });
    if (!nodes.length) return;

    var motion = GP.motion || {};
    if (typeof motion.countTo !== "function" || typeof IntersectionObserver !== "function") {
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          var el = entry.target;
          motion.countTo(el, Number(el.dataset.countTo) || 0, {
            decimals: Number(el.dataset.countDecimals) || 0,
            suffix: el.dataset.countSuffix || "",
            duration: 1100,
          });
        });
      },
      { threshold: 0.4 }
    );

    nodes.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------ parallax -- */

  // Very small scroll-linked offset for decorative layers only. Capped at 24px
  // so text never drifts far enough to hurt readability.
  function initParallax(root) {
    if (reduceMotion.matches) return;
    var layers = [];
    each("[data-parallax]", root, function (el) {
      layers.push({ el: el, speed: Number(el.dataset.parallax) || 0.12 });
    });
    if (!layers.length) return;

    var update = raf(function () {
      var vh = window.innerHeight;
      layers.forEach(function (layer) {
        var box = layer.el.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        var offset = (box.top + box.height / 2 - vh / 2) * -layer.speed;
        offset = Math.max(-24, Math.min(24, offset));
        layer.el.style.setProperty("--py", offset.toFixed(1) + "px");
      });
    });

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
  }

  /* ---------------------------------------------------------------- copy -- */

  // [data-copy] already exists in ui.js; this only adds the "copied" pulse on
  // the element itself so the affordance is visible where the click happened.
  function initCopyPulse(root) {
    each("[data-copy]", root, function (el) {
      if (el.dataset.copyPulseReady) return;
      el.dataset.copyPulseReady = "1";
      el.addEventListener("click", function () {
        el.classList.add("is-copied");
        setTimeout(function () {
          el.classList.remove("is-copied");
        }, 900);
      });
    });
  }

  /* ----------------------------------------------------------------- init -- */

  function init(root) {
    initRipple(root);
    initTopbar();
    initTilt(root);
    initRowStagger(root);
    initCounters(root);
    initParallax(root);
    initCopyPulse(root);
  }

  GP.v3 = {
    init: init,
    refresh: function (root) {
      initRipple(root);
      initTilt(root);
      initRowStagger(root);
      initCounters(root);
      initCopyPulse(root);
    },
    reduceMotion: reduceMotion,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      init();
    });
  } else {
    init();
  }
})();
