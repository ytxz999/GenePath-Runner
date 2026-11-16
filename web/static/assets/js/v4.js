/* GenePath Runner — v4 interaction runtime.

   ROLLBACK CONTRACT: delete this file and its <script> tag to fall back to the
   v3 behaviour. Nothing else reads window.GP.v4.

   Everything here is progressive enhancement: no markup is required, every
   hook self-guards, and the whole module is a no-op for users whose
   `prefers-reduced-motion` is `reduce` (or whose browser lacks the APIs). */

(function (global) {
  "use strict";

  const reduceQuery = global.matchMedia
    ? global.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  const finePointerQuery = global.matchMedia
    ? global.matchMedia("(hover: hover) and (pointer: fine)")
    : { matches: false };

  const each = function (selector, root, fn) {
    const scope = root || document;
    Array.prototype.forEach.call(scope.querySelectorAll(selector), fn);
  };

  // Coalesce repeated scroll/resize work into one animation frame.
  function raf(fn) {
    let queued = false;
    let lastArgs = null;
    return function () {
      lastArgs = arguments;
      if (queued) return;
      queued = true;
      global.requestAnimationFrame(function () {
        queued = false;
        fn.apply(null, lastArgs);
      });
    };
  }

  const prefersReduced = function () {
    return reduceQuery.matches;
  };

  const hasFinePointer = function () {
    return finePointerQuery.matches;
  };

  /* ------------------------------------------------- section emphasis --- */

  // Marks the `.section-head` whose following block is closest to the reading
  // line. Purely a class toggle, so the CSS owns the visual delta.
  function initSectionFocus() {
    const heads = document.querySelectorAll(".section-head");
    if (!heads.length || prefersReduced()) return;

    const readingLine = function () {
      return global.innerHeight * 0.34;
    };

    const paint = raf(function () {
      const target = readingLine();
      let best = null;
      let bestDistance = Infinity;

      Array.prototype.forEach.call(heads, function (head) {
        const box = head.getBoundingClientRect();
        // Only headings still on screen can be "current".
        if (box.bottom < 0 || box.top > global.innerHeight) {
          head.classList.remove("is-current");
          return;
        }
        const distance = Math.abs(box.top - target);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = head;
        }
      });

      Array.prototype.forEach.call(heads, function (head) {
        head.classList.toggle("is-current", head === best);
      });
    });

    global.addEventListener("scroll", paint, { passive: true });
    global.addEventListener("resize", paint, { passive: true });
    paint();
  }

  /* ------------------------------------------------------- list stagger --- */

  // Adds --i to direct children of [data-stagger] so the shared v4-pop-in
  // recipe can cascade. Re-runs when the list is re-rendered.
  function initStagger(root) {
    each("[data-stagger]", root, function (list) {
      const paint = function () {
        Array.prototype.forEach.call(list.children, function (child, index) {
          if (index > 15) {
            child.style.removeProperty("--i");
            return;
          }
          child.style.setProperty("--i", String(index));
        });
      };

      paint();

      if (typeof MutationObserver === "function" && !list.dataset.staggerBound) {
        list.dataset.staggerBound = "1";
        new MutationObserver(paint).observe(list, { childList: true });
      }
    });
  }

  /* --------------------------------------------------- content settle --- */

  // Skeleton placeholders are replaced by real content the moment the API
  // answers. Fading the container in on that swap hides the jump.
  function initContentSettle(root) {
    const containers = [];
    each(".card__body", root, function (body) {
      if (body.querySelector(".skeleton")) containers.push(body);
    });
    if (!containers.length) return;

    const mark = function (body) {
      // Re-check on the next frame: the renderer may swap contents twice.
      global.requestAnimationFrame(function () {
        if (body.querySelector(".skeleton")) return;
        body.classList.add("content-in");
      });
    };

    containers.forEach(function (body) {
      mark(body);
      if (typeof MutationObserver !== "function") return;
      const observer = new MutationObserver(function () {
        if (body.querySelector(".skeleton")) return;
        observer.disconnect();
        mark(body);
      });
      observer.observe(body, { childList: true, subtree: true });
    });
  }

  /* --------------------------------------------------------- row flash --- */

  // Deep-linking to a run highlights its row so the reader lands with context.
  function initRowFlash() {
    if (!global.location.hash) return;
    let id = "";
    try {
      id = decodeURIComponent(global.location.hash.replace(/^#/, ""));
    } catch (err) {
      return;
    }
    if (!id) return;

    const row = document.querySelector('[data-row-id="' + CSS.escape(id) + '"]');
    if (!row) return;
    row.classList.add("is-flash");
    row.scrollIntoView({ block: "center" });
    global.setTimeout(function () {
      row.classList.remove("is-flash");
    }, 1600);
  }

  /* --------------------------------------------------------- live region --- */

  // Announce long-running status changes once, rather than on every poll tick.
  function initStatusAnnounce() {
    const region = document.getElementById("statusLive");
    if (!region || typeof MutationObserver !== "function") return;

    const targets = document.querySelectorAll("#runStatus, #donutTotal, .stat-strip .v");
    if (!targets.length) return;

    let last = region.textContent;
    const observer = new MutationObserver(function () {
      const text = Array.prototype.map
        .call(targets, function (node) {
          return (node.textContent || "").trim();
        })
        .filter(Boolean)
        .join(" · ");
      if (!text || text === last) return;
      last = text;
      region.textContent = text;
    });

    Array.prototype.forEach.call(targets, function (node) {
      observer.observe(node, { childList: true, characterData: true, subtree: true });
    });
  }

  function init(root) {
    initSectionFocus();
    initStagger(root);
    initContentSettle(root);
    initRowFlash();
    initStatusAnnounce();
  }

  global.GP = global.GP || {};
  global.GP.v4 = {
    init: init,
    refresh: function (root) {
      initStagger(root);
    },
    reduceMotion: reduceQuery,
    hasFinePointer: hasFinePointer,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      init(document);
    });
  } else {
    init(document);
  }
})(window);
