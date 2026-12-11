/* ==========================================================================
   GenePath Runner — v2 motion layer
   Small, dependency-free effects inspired by the interaction vocabulary of
   react-bits (spotlight cards, split-text reveals, count-ups, magnetic
   buttons). Everything here degrades gracefully: with JS disabled or
   prefers-reduced-motion: reduce the page is simply static.
   ========================================================================== */
(function (global) {
  "use strict";

  const reduceMotion = global.matchMedia
    ? global.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
  const finePointer = global.matchMedia
    ? global.matchMedia("(hover: hover) and (pointer: fine)").matches
    : false;

  const raf = global.requestAnimationFrame
    ? global.requestAnimationFrame.bind(global)
    : function (fn) {
        return setTimeout(fn, 16);
      };

  function each(selector, root, fn) {
    const scope = root || document;
    const nodes = scope.querySelectorAll(selector);
    for (let i = 0; i < nodes.length; i += 1) fn(nodes[i], i);
  }

  /* ---------------------------------------------------------------- reveal */

  let revealObserver = null;

  function ensureRevealObserver() {
    if (revealObserver || !("IntersectionObserver" in global)) return;
    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
  }

  function reveal(root) {
    ensureRevealObserver();
    each("[data-reveal]", root, function (el) {
      if (el.classList.contains("is-in")) return;
      if (!revealObserver) {
        el.classList.add("is-in");
        return;
      }
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------- spotlight */

  function spotlight(root) {
    if (!finePointer || reduceMotion) return;
    each("[data-spotlight]", root, function (card) {
      if (card.dataset.spotlightReady) return;
      card.dataset.spotlightReady = "1";
      let queued = false;
      let px = 0.5;
      let py = 0.3;

      function apply() {
        queued = false;
        card.style.setProperty("--mx", (px * 100).toFixed(2) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(2) + "%");
      }

      card.addEventListener("pointermove", function (event) {
        const box = card.getBoundingClientRect();
        px = (event.clientX - box.left) / Math.max(1, box.width);
        py = (event.clientY - box.top) / Math.max(1, box.height);
        if (!queued) {
          queued = true;
          raf(apply);
        }
      });
    });
  }

  /* -------------------------------------------------------------- magnetic */

  function magnetic(root) {
    if (!finePointer || reduceMotion) return;
    each("[data-magnetic]", root, function (el) {
      if (el.dataset.magneticReady) return;
      el.dataset.magneticReady = "1";
      const strength = Number(el.dataset.magnetic) || 6;

      el.addEventListener("pointermove", function (event) {
        const box = el.getBoundingClientRect();
        const dx = (event.clientX - box.left - box.width / 2) / (box.width / 2);
        const dy = (event.clientY - box.top - box.height / 2) / (box.height / 2);
        el.style.transform =
          "translate(" + (dx * strength).toFixed(2) + "px," + (dy * strength).toFixed(2) + "px)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------ split text */

  function splitText(root) {
    if (reduceMotion) return;
    each("[data-split]", root, function (el) {
      if (el.dataset.splitReady) return;
      // Page headlines are whole CJK sentences: split per character the
      // stagger alone runs past a second, and mid-flight every glyph sits at a
      // different opacity and offset, which reads as two overlapping titles.
      // They get one block fade-up from CSS instead (see .page-head h2).
      if (el.closest(".page-head")) return;
      el.dataset.splitReady = "1";
      const text = el.textContent || "";
      el.textContent = "";
      // NOTE: this used to add "split", which is ALSO the two-column layout
      // class from pages.css. A heading carrying both became a grid container
      // and collapsed to nothing. The effect class is namespaced to avoid it.
      el.classList.add("is-split");
      const frag = document.createDocumentFragment();
      let index = 0;
      const parts = text.split(/(\s+)/);
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(" "));
          return;
        }
        const word = document.createElement("span");
        word.className = "split__word";
        // Chinese headlines read better split by character, latin by word.
        if (/^[\u4e00-\u9fa5]+$/.test(part)) {
          for (let i = 0; i < part.length; i += 1) {
            const ch = document.createElement("span");
            ch.className = "split__char";
            ch.textContent = part.charAt(i);
            ch.style.setProperty("--i", index);
            index += 1;
            word.appendChild(ch);
          }
        } else {
          const ch = document.createElement("span");
          ch.className = "split__char";
          ch.textContent = part;
          ch.style.setProperty("--i", index);
          index += 1;
          word.appendChild(ch);
        }
        frag.appendChild(word);
      });
      el.appendChild(frag);
    });
  }

  /* -------------------------------------------------------------- count up */

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function countTo(el, target, options) {
    if (!el) return;
    const opts = options || {};
    const decimals = Math.max(0, Math.min(4, opts.decimals || 0));
    const suffix = opts.suffix || "";
    const duration = reduceMotion ? 0 : opts.duration || 900;
    const from = Number(el.dataset.countValue || 0);
    el.dataset.countValue = String(target);

    function format(value) {
      const fixed = value.toFixed(decimals);
      const parts = fixed.split(".");
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return parts.join(".") + suffix;
    }

    if (!isFinite(target)) {
      el.textContent = String(target);
      return;
    }
    if (duration === 0 || from === target) {
      el.textContent = format(target);
      return;
    }

    const start = global.performance ? global.performance.now() : Date.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = format(from + (target - from) * easeOutCubic(t));
      if (t < 1) raf(frame);
    }
    raf(frame);
  }

  /* ---------------------------------------------------- scroll progress bar */

  function scrollProgress() {
    const bar = document.querySelector("[data-scroll-progress]");
    if (!bar) return;
    let queued = false;
    function update() {
      queued = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const ratio = max > 0 ? Math.min(1, doc.scrollTop / max) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }
    global.addEventListener(
      "scroll",
      function () {
        if (!queued) {
          queued = true;
          raf(update);
        }
      },
      { passive: true }
    );
    update();
  }

  /* ---------------------------------------------------------------- marquee */

  function marquee(root) {
    each("[data-marquee]", root, function (track) {
      if (track.dataset.marqueeReady) return;
      track.dataset.marqueeReady = "1";
      const group = track.querySelector("[data-marquee-group]");
      if (!group) return;
      const clone = group.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  }

  /* ------------------------------------------------------------ click spark */

  function sparks(root) {
    if (reduceMotion) return;
    each("[data-spark]", root, function (el) {
      if (el.dataset.sparkReady) return;
      el.dataset.sparkReady = "1";
      el.addEventListener("pointerdown", function (event) {
        const box = el.getBoundingClientRect();
        const host = document.createElement("span");
        host.className = "spark";
        host.style.left = event.clientX - box.left + "px";
        host.style.top = event.clientY - box.top + "px";
        for (let i = 0; i < 6; i += 1) {
          const dot = document.createElement("i");
          dot.style.setProperty("--a", (i * 60 + Math.random() * 24).toFixed(0) + "deg");
          dot.style.setProperty("--d", (12 + Math.random() * 14).toFixed(0) + "px");
          host.appendChild(dot);
        }
        el.appendChild(host);
        setTimeout(function () {
          host.remove();
        }, 620);
      });
    });
  }

  /* ------------------------------------------------------------------ init */

  function init(root) {
    reveal(root);
    spotlight(root);
    magnetic(root);
    splitText(root);
    marquee(root);
    sparks(root);

    // Failsafe: if the observer never fires (very old browser, headless
    // screenshot frozen mid-transition, print preview), never leave content
    // invisible. Cheap insurance against a blank page.
    setTimeout(function () {
      each("[data-reveal]", document, function (el) {
        el.classList.add("is-in");
      });
    }, 1500);
  }

  global.GP = global.GP || {};
  global.GP.motion = {
    init: init,
    reveal: reveal,
    countTo: countTo,
    splitText: splitText,
    reduceMotion: reduceMotion,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      init();
      scrollProgress();
    });
  } else {
    init();
    scrollProgress();
  }
})(window);
