/* Folder — vanilla JS port of React Bits <Folder /> (JavaScript + CSS variant).
 * 3D spring-animated folder with flap/book modes, solid/glass/matte variants,
 * peek-on-hover, draggable documents and click-to-zoom. No React required.
 * Exposes window.createFolder(container, options) and auto-mounts [data-folder].
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var STEP = 1 / 240;
  var MAX_ITEMS = 6;
  var DEFAULT_ITEMS = [{ title: 'Brand guidelines' }, { title: 'Launch plan' }, { title: 'Moodboard' }];

  var PILE_TURN = [0.5, -1.1, 1.5, -0.7, 1.2, -1.6];
  var BOOK_REST = [
    { x: 0.14, y: -0.004, r: 1.4 },
    { x: 0.115, y: 0.008, r: -1.1 },
    { x: 0.09, y: 0, r: 0.6 }
  ];
  var BOOK_PEEK = [
    { x: 0.27, y: -0.016, r: 4.5 },
    { x: 0.2, y: 0.014, r: 1.2 },
    { x: 0.14, y: 0, r: -1.2 }
  ];
  var FLAP_REST = [
    { x: 0.16, rise: 0, r: 3 },
    { x: -0.17, rise: 0.15, r: -3.5 },
    { x: 0, rise: 0.3, r: 0.5 },
    { x: 0.25, rise: 0.08, r: 5 },
    { x: -0.25, rise: 0.09, r: -5.5 },
    { x: 0.08, rise: 0.12, r: 1.5 }
  ];
  var SPREAD_TURN = [4, -5, 3, -6, 5, -3];
  var SPREAD_DROP = [0.03, -0.04, 0.05, -0.02, 0.04, -0.05];
  var DROP_TURN = [-6, 4, -3, 7, -5, 3];
  var BOOK_ANGLES = { open: -180, receive: -24, peek: -13, rest: 0 };
  var FLAP_ANGLES = { open: -64, receive: -30, peek: -15, rest: 0 };
  var LAYERS = { out: 50, drag: 80, focus: 90 };

  var reduceMotion = false;
  try { reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  // Numeric data attribute with a safe default. parseFloat(null) is NaN, so a
  // plain `== null` test would let NaN through for missing attributes.
  function num(el, name, fallback) {
    var raw = el.getAttribute(name);
    if (raw == null || raw === '') return fallback;
    var value = parseFloat(raw);
    return isFinite(value) ? value : fallback;
  }

  var parseColor = (function () {
    var context = null;
    var cache = {};
    return function (value) {
      var key = String(value);
      if (Object.prototype.hasOwnProperty.call(cache, key)) return cache[key];
      var rgb = [61, 139, 255];
      if (typeof document !== 'undefined') {
        if (!context) {
          var c = document.createElement('canvas');
          context = c.getContext && c.getContext('2d', { willReadFrequently: true });
        }
        if (context) {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = '#3d8bff';
          context.fillStyle = key;
          context.fillRect(0, 0, 1, 1);
          try { rgb = Array.prototype.slice.call(context.getImageData(0, 0, 1, 1).data, 0, 3); } catch (e) {}
        }
      }
      cache[key] = rgb;
      return rgb;
    };
  })();

  function mixRgb(rgb, target, amount) {
    return rgb.map(function (c, i) { return Math.round(c + (target[i] - c) * amount); });
  }
  function rgbString(rgb) { return 'rgb(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ')'; }
  function luma(rgb) { return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255; }

  function multiply(a, b) {
    var out = new Array(16);
    for (var col = 0; col < 4; col++) {
      for (var row = 0; row < 4; row++) {
        out[col * 4 + row] = a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] +
          a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
      }
    }
    return out;
  }
  function chain() {
    var list = Array.prototype.slice.call(arguments);
    return list.reduce(multiply);
  }
  function move(x, y, z) { z = z || 0; return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function stretch(x, y) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function turnX(deg) {
    var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  }
  function turnY(deg) {
    var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  }
  function turnZ(deg) {
    var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }
  function toCss(m) {
    return 'matrix3d(' + m.map(function (v) { return Math.abs(v) < 1e-7 ? 0 : Number(v.toFixed(6)); }).join(', ') + ')';
  }

  function measureFolder(book, scale, labelWidth, hasLabel, tabPosition) {
    var w = (book ? 180 : 224) * scale;
    var h = (book ? 232 : 176) * scale;
    var tabH = 20 * scale;
    var r = 12 * scale;
    var shoulder = tabH * 0.75;
    var frontTop = book ? tabH : tabH + h * 0.3;
    var corners = book ? [0, r, r, 0] : [r, r, r, r];
    var maxTab = w - corners[0] - corners[1] - shoulder * 2 - 10 * scale;
    var tabW = clamp(hasLabel ? labelWidth + 14 * scale + shoulder : w * 0.34, Math.min(w * 0.3, maxTab), maxTab);
    var tabX = tabPosition === 'left' ? corners[0] + 5 * scale + shoulder
      : tabPosition === 'center' ? (w - tabW) / 2
      : w - corners[1] - 5 * scale - shoulder - tabW;
    var docW = book ? w * 0.8 : w * 0.54;
    return {
      book: book, scale: scale, w: w, h: h, tabH: tabH, r: r, shoulder: shoulder,
      corners: corners, tabW: tabW, tabX: tabX, frontTop: frontTop,
      frontH: tabH + h - frontTop, docW: docW, docH: docW * (book ? 1.28 : 1.22)
    };
  }

  function backPath(g) {
    var w = g.w, h = g.h, tabX = g.tabX, tabW = g.tabW, tabH = g.tabH, shoulder = g.shoulder;
    var c = g.corners, tl = c[0], tr = c[1], br = c[2], bl = c[3];
    var top = tabH, bottom = tabH + h;
    return [
      'M 0 ' + (top + tl), 'Q 0 ' + top + ' ' + tl + ' ' + top,
      'L ' + (tabX - shoulder) + ' ' + top,
      'C ' + tabX + ' ' + top + ' ' + tabX + ' 0 ' + (tabX + shoulder) + ' 0',
      'L ' + (tabX + tabW - shoulder) + ' 0',
      'C ' + (tabX + tabW) + ' 0 ' + (tabX + tabW) + ' ' + top + ' ' + (tabX + tabW + shoulder) + ' ' + top,
      'L ' + (w - tr) + ' ' + top, 'Q ' + w + ' ' + top + ' ' + w + ' ' + (top + tr),
      'L ' + w + ' ' + (bottom - br), 'Q ' + w + ' ' + bottom + ' ' + (w - br) + ' ' + bottom,
      'L ' + bl + ' ' + bottom, 'Q 0 ' + bottom + ' 0 ' + (bottom - bl), 'Z'
    ].join(' ');
  }

  function placeBook(rank, count, phase, layout, g) {
    var pileX = g.w / 2, pileY = g.frontTop + g.frontH / 2;
    if (phase === 'open') {
      if (layout === 'row') {
        var gap = 10 * g.scale;
        var fit = Math.min(0.8, (g.w * 1.86 - gap * (count - 1)) / (count * g.docW));
        var step = g.docW * fit + gap;
        return { x: g.w / 2 + (rank - (count - 1) / 2) * step, y: pileY, z: 0, r: 0, ry: 0, s: fit };
      }
      if (layout === 'stack') {
        var fit2 = 0.74;
        var strip = Math.min(26 * g.scale, (g.h * 0.36) / Math.max(1, count - 1));
        var top = g.frontTop + 14 * g.scale + (count - 1) * strip;
        return { x: g.w, y: top + (g.docH * fit2) / 2 - rank * strip, z: 0, r: 0, ry: 0, s: fit2 };
      }
      var fit3 = count > 4 ? 0.58 : count > 3 ? 0.64 : 0.72;
      var span = count === 2 ? g.w : Math.min(g.w * 1.3, g.w * 0.6 * (count - 1));
      var x = count > 1 ? span / 2 - (rank * span) / (count - 1) : g.w * 0.5;
      return { x: g.w / 2 + x, y: pileY + SPREAD_DROP[rank] * g.h, z: 0, r: SPREAD_TURN[rank], ry: 0, s: fit3 };
    }
    var offsets = phase === 'rest' ? BOOK_REST : BOOK_PEEK;
    var o = offsets[rank] || { x: 0.06, y: 0, r: PILE_TURN[rank] || 0 };
    return { x: pileX + o.x * g.w, y: pileY + o.y * g.h + rank * 0.8 * g.scale, z: 0, r: o.r, ry: 0, s: 1 };
  }

  function placeFlap(rank, count, phase, layout, g, pointer) {
    var rest = FLAP_REST[rank] || FLAP_REST[FLAP_REST.length - 1];
    var floor = g.tabH + g.h - 5 * g.scale - g.docH / 2;
    var mid = (count - 1) / 2;
    if (phase === 'open') {
      var lift = g.tabH + g.h * 0.02;
      if (layout === 'stack') {
        var strip = Math.min(30 * g.scale, (g.h * 0.62) / Math.max(1, count - 1));
        var fit = 1.04 - rank * 0.05;
        return {
          x: g.w / 2,
          y: g.tabH + g.h * 0.1 - rank * strip - (g.docH * (1.04 - fit)) / 2,
          z: -rank * 18 * g.scale, r: 0, ry: 0, s: fit
        };
      }
      var gap = 12 * g.scale;
      // Fan the cards out with a real gap so no card covers its neighbour's
      // text. Spreading wider than the folder itself is fine — that is what a
      // paper folder actually does — as long as the host panel does not clip.
      var fit2 = Math.min(0.8, (g.w * 1.7) / (count * g.docW));
      var step = g.docW * fit2 + gap;
      var tidy = layout === 'row';
      return {
        x: g.w / 2 + (rank - mid) * step,
        y: lift + (tidy ? 0 : SPREAD_DROP[rank] * g.h * 0.7),
        z: 0, r: tidy ? 0 : SPREAD_TURN[rank] * 0.55, ry: 0, s: fit2
      };
    }
    var part = phase === 'receive' ? 1.7 : phase === 'peek' ? 1.3 : 1;
    var x = g.w / 2 + rest.x * g.w * part;
    if (phase === 'rest') return { x: x, y: floor - rest.rise * g.h, z: 0, r: rest.r, ry: 0, s: 1 };
    var near = phase === 'peek' && pointer != null ? Math.max(0, 1 - Math.abs(pointer - x) / (g.w * 0.32)) : 0;
    var rise = rest.rise + (phase === 'receive' ? 0.03 : 0.1);
    return { x: x, y: floor - rise * g.h - near * near * g.h * 0.09, z: 0, r: rest.r * 1.6, ry: 0, s: 1 };
  }

  function spring(v) { return { v: v || 0, vel: 0 }; }
  function integrate(s, target, omega, zeta, dt) {
    var k = omega * omega, d = 2 * zeta * omega;
    var steps = Math.max(1, Math.ceil(dt / STEP)), step = dt / steps;
    for (var i = 0; i < steps; i++) {
      s.vel += (k * (target - s.v) - d * s.vel) * step;
      s.v += s.vel * step;
    }
    return Math.abs(target - s.v) > 0.01 || Math.abs(s.vel) > 0.01;
  }
  function snap(s, v) { s.v = v; s.vel = 0; }

  function normalizeItem(item) {
    if (item && item.nodeType) return { element: item };
    if (typeof item === 'string' || typeof item === 'number') return { title: String(item) };
    if (item && typeof item === 'object') return item;
    return {};
  }

  // Small line icons for documents. Each entry is the inner markup of a 24x24
  // SVG drawn with currentColor, so CSS decides the tint.
  var DOC_ICONS = {
    new:
      '<circle cx="12" cy="12" r="8.4"/>' +
      '<path d="M12 8.6v6.8M8.6 12h6.8"/>',
    history:
      '<path d="M3.6 12a8.4 8.4 0 1 0 2.7-6.1"/>' +
      '<path d="M3.4 4.7v4.2h4.2"/>' +
      '<path d="M12 7.6V12l3.1 1.9"/>',
    results:
      '<path d="M4.2 19.4h15.6"/>' +
      '<rect x="6.2" y="12.4" width="3.2" height="5.2" rx="1.1"/>' +
      '<rect x="11.4" y="7.8" width="3.2" height="9.8" rx="1.1"/>' +
      '<rect x="16.6" y="10.4" width="3.2" height="7.2" rx="1.1"/>'
  };

  function buildIcon(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'folder-doc-icon');
    svg.innerHTML = DOC_ICONS[name] || '';
    return svg;
  }

  function buildDoc(item) {
    var doc = document.createElement('div');
    doc.className = 'folder-doc';
    if (item.image) {
      doc.className = 'folder-photo';
      var img = document.createElement('img');
      img.src = item.image;
      img.alt = item.alt || item.title || '';
      img.draggable = false;
      doc.appendChild(img);
      return doc;
    }
    if (item.element) {
      doc.appendChild(item.element);
      return doc;
    }
    if (item.content && item.content.nodeType) {
      doc.appendChild(item.content);
      return doc;
    }
    var iconName = item.icon || item.action;
    var hasIcon = Boolean(iconName && DOC_ICONS[iconName]);
    var head = null;
    if (hasIcon) {
      head = document.createElement('span');
      head.className = 'folder-doc-head';
      head.appendChild(buildIcon(iconName));
    }
    if (item.title) {
      var t = document.createElement('span');
      t.className = 'folder-doc-title';
      t.textContent = item.title;
      if (head) head.appendChild(t);
      else doc.appendChild(t);
    } else {
      var ph = document.createElement('span');
      ph.className = 'folder-doc-heading';
      doc.appendChild(ph);
    }
    if (head) doc.appendChild(head);
    if (item.description) {
      var d = document.createElement('span');
      d.className = 'folder-doc-text';
      d.textContent = item.description;
      doc.appendChild(d);
    }
    ['92%', '84%', '88%'].forEach(function (w) {
      var line = document.createElement('span');
      line.className = 'folder-doc-line';
      line.style.width = w;
      doc.appendChild(line);
    });
    var block = document.createElement('span');
    block.className = 'folder-doc-block';
    doc.appendChild(block);
    ['80%', '62%'].forEach(function (w) {
      var line = document.createElement('span');
      line.className = 'folder-doc-line';
      line.style.width = w;
      doc.appendChild(line);
    });
    return doc;
  }

  function createFolder(root, options) {
    if (!root) return null;
    var opts = options || {};
    var book = opts.mode === 'book';
    var glass = opts.variant === 'glass';
    var label = opts.label != null ? String(opts.label) : '';
    var scale = Math.max(0.3, Number(opts.size) || 1);
    var speed = clamp(Number(opts.speed) || 1, 0.2, 3);
    var bounce = clamp(opts.bounce == null ? 0.4 : Number(opts.bounce), 0, 1);
    var tilt = clamp(opts.tilt == null ? 0.5 : Number(opts.tilt), 0, 1.5);
    var frost = clamp(opts.frost == null ? 0.25 : Number(opts.frost), 0, 1);
    var layout = opts.layout || 'spread';
    var openOn = opts.openOn || 'click';
    var peek = opts.peek !== false;
    var intro = opts.intro !== false && !reduceMotion;
    var draggable = opts.draggable !== false;
    var zoomOnClick = opts.zoomOnClick !== false;
    var closeOnOutside = opts.closeOnOutsideClick !== false;
    var tabPosition = opts.tabPosition || 'right';
    var theme = opts.theme === 'light' ? 'light' : 'dark';
    var srcItems = (opts.items && opts.items.length ? opts.items : DEFAULT_ITEMS).slice(0, MAX_ITEMS);
    var entries = srcItems.map(normalizeItem);
    var count = entries.length;

    var color = opts.color || '#3d8bff';
    var paperColor = opts.paperColor || '#ffffff';
    var rgb = parseColor(color);
    var paper = parseColor(paperColor);
    var backTone = mixRgb(rgb, [0, 0, 0], 0.16);
    var insideTop = rgbString(mixRgb(rgb, [0, 0, 0], 0.08));
    var insideBottom = rgbString(backTone);

    var labelWidth = 0;
    var geom = measureFolder(book, scale, labelWidth, Boolean(label), tabPosition);
    var view = book
      ? { x: -0.75 * geom.w, y: -0.25 * (geom.tabH + geom.h), width: 2.5 * geom.w, height: 1.5 * (geom.tabH + geom.h) }
      : { x: -0.25 * geom.w, y: -0.1 * (geom.tabH + geom.h), width: 1.5 * geom.w, height: 1.3 * (geom.tabH + geom.h) };

    root.className = 'folder-root' + (opts.className ? ' ' + opts.className : '');
    root.setAttribute('data-mode', book ? 'book' : 'flap');
    root.setAttribute('data-variant', opts.variant || 'solid');
    root.setAttribute('data-theme', theme);
    if (draggable) root.setAttribute('data-draggable', '');

    var vars = {
      '--folder-rgb': rgb.join(', '),
      '--folder-base': rgbString(rgb),
      '--folder-front-top': rgbString(mixRgb(rgb, [255, 255, 255], 0.12)),
      '--folder-front-bottom': rgbString(mixRgb(rgb, [0, 0, 0], 0.06)),
      '--folder-inside-top': insideTop,
      '--folder-inside-bottom': insideBottom,
      '--folder-tab-ink': luma(backTone) > 0.6 ? 'rgba(0,0,0,.72)' : 'rgba(255,255,255,.92)',
      '--folder-paper': rgbString(paper),
      '--folder-paper-ink': rgbString(mixRgb(paper, [0, 0, 0], 0.16)),
      '--folder-paper-ink-strong': rgbString(mixRgb(paper, [0, 0, 0], 0.42)),
      '--folder-paper-text': rgbString(mixRgb(paper, [0, 0, 0], 0.82)),
      '--folder-w': geom.w + 'px',
      '--folder-h': geom.h + 'px',
      '--folder-tab-h': geom.tabH + 'px',
      '--folder-front-y': geom.frontTop + 'px',
      '--folder-front-h': geom.frontH + 'px',
      '--folder-r': geom.r + 'px',
      '--folder-front-radius': book ? '0 ' + geom.r + 'px ' + geom.r + 'px 0' : geom.r + 'px',
      '--folder-doc-w': geom.docW + 'px',
      '--folder-doc-h': geom.docH + 'px',
      '--folder-frost': ((1.5 + frost * 10) * scale) + 'px',
      '--folder-depth': Math.round(Math.max(geom.w, geom.h) * 5) + 'px',
      '--folder-scale': scale
    };
    Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });

    var total = geom.tabH + geom.h;
    root.style.width = geom.w + 'px';
    root.style.height = total + 'px';

    var stage = document.createElement('div');
    stage.className = 'folder-stage';
    stage.setAttribute('role', 'button');
    stage.setAttribute('tabindex', '0');
    stage.setAttribute('aria-expanded', 'false');
    stage.setAttribute('aria-label', label ? label + ' folder' : 'Folder');

    var ground = document.createElement('span');
    ground.className = 'folder-layer folder-ground';
    ground.setAttribute('aria-hidden', 'true');
    stage.appendChild(ground);
    var cast = null;
    if (book) {
      cast = document.createElement('span');
      cast.className = 'folder-layer folder-cast';
      cast.setAttribute('aria-hidden', 'true');
      stage.appendChild(cast);
    }

    var back = document.createElement('div');
    back.className = 'folder-layer folder-back';
    back.setAttribute('aria-hidden', 'true');
    var backFill = document.createElement('div');
    backFill.className = 'folder-back-fill';
    var shape = backPath(geom);
    backFill.style.clipPath = "path('" + shape + "')";
    if (book) {
      var gutter = document.createElement('span');
      gutter.className = 'folder-gutter';
      backFill.appendChild(gutter);
    }
    back.appendChild(backFill);
    var rim = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    rim.setAttribute('class', 'folder-back-rim');
    rim.setAttribute('width', geom.w);
    rim.setAttribute('height', total);
    rim.setAttribute('viewBox', '0 0 ' + geom.w + ' ' + total);
    var rimPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    rimPath.setAttribute('class', 'folder-focus');
    rimPath.setAttribute('d', shape);
    rim.appendChild(rimPath);
    back.appendChild(rim);
    var tabText = null;
    if (label) {
      tabText = document.createElement('span');
      tabText.className = 'folder-tab-text';
      tabText.textContent = label;
      back.appendChild(tabText);
    }
    stage.appendChild(back);

    var measure = null;
    if (label) {
      measure = document.createElement('span');
      measure.className = 'folder-tab-text folder-measure';
      measure.textContent = label;
      measure.setAttribute('aria-hidden', 'true');
      root.appendChild(measure);
    }

    var itemNodes = [];
    entries.forEach(function (item, index) {
      var node = document.createElement('div');
      node.className = 'folder-layer folder-item';
      node.setAttribute('data-folder-item', index);
      node.appendChild(buildDoc(item));
      stage.appendChild(node);
      itemNodes.push(node);
    });

    var shade = null;
    if (book) {
      shade = document.createElement('span');
      shade.className = 'folder-layer folder-shade';
      shade.setAttribute('aria-hidden', 'true');
      stage.appendChild(shade);
    }

    var front = document.createElement('div');
    front.className = 'folder-layer folder-front';
    front.setAttribute('data-face', 'outer');
    front.setAttribute('aria-hidden', 'true');
    var outer = document.createElement('div');
    outer.className = 'folder-face folder-face-outer';
    front.appendChild(outer);
    if (book) {
      var inner = document.createElement('div');
      inner.className = 'folder-face folder-face-inner';
      var ig = document.createElement('span');
      ig.className = 'folder-inner-gutter';
      inner.appendChild(ig);
      front.appendChild(inner);
    }
    stage.appendChild(front);
    root.appendChild(stage);

    var isOpen = Boolean(opts.defaultOpen || opts.open);
    var controlled = typeof opts.open === 'boolean';
    var zeta = reduceMotion ? 1 : 1 - 0.72 * bounce;
    var frontOmega = TAU * (book ? 1.55 : 2) * speed;
    var itemOmega = TAU * 2.1 * speed;
    var soft = TAU * 1.6 * speed;
    var angles = book ? BOOK_ANGLES : FLAP_ANGLES;
    var focusScale = clamp(((geom.tabH + geom.h) * 1.18) / geom.docH, 1.2, 2.2);
    var focusY = book ? geom.tabH + geom.h / 2 : geom.tabH + geom.h * 0.36;

    var st = {
      raf: 0, last: 0, ready: false, hovered: false, pressed: false,
      pointerX: 0, pointerY: 0, hoveredItem: -1,
      phase: isOpen ? 'open' : 'rest', prev: 'rest', changedAt: 0,
      front: spring(isOpen ? 0 : 0), rx: spring(0), ry: spring(0),
      lift: spring(0), squash: spring(1), anchor: spring(0), appear: 1,
      focus: -1, drag: null, receiving: false, receiveUntil: 0,
      suppressClick: false, dropCount: 0,
      items: []
    };
    for (var i = 0; i < count; i++) {
      st.items.push({
        x: spring(0), y: spring(0), z: spring(0), r: spring(0), ry: spring(0),
        s: spring(1), hover: spring(0), mx: spring(0), my: spring(0), alpha: spring(1),
        place: 'inside', rank: i, layer: 'inside', elevated: false,
        outX: 0, outY: 0, outR: 0, outS: 1, outOrder: 0,
        localX: 0, localY: 0, fresh: true
      });
    }

    function phaseOf(time) {
      if (isOpen) return 'open';
      if (st.receiving || time < st.receiveUntil) return 'receive';
      if (peek && st.hovered && !st.drag) return 'peek';
      return 'rest';
    }
    function shiftOf() {
      return book ? (geom.w / 2) * clamp(-st.front.v / 180, 0, 1) : 0;
    }
    function toDesk(cx, cy) {
      var box = root.getBoundingClientRect();
      var kx = root.offsetWidth / (box.width || 1);
      var ky = root.offsetHeight / (box.height || 1);
      return [(cx - box.left) * kx, (cy - box.top) * ky];
    }
    function clipBounds() {
      var box = root.getBoundingClientRect();
      var left = 0, top = 0, right = window.innerWidth, bottom = window.innerHeight;
      for (var node = root.parentElement; node && node !== document.body; node = node.parentElement) {
        var cs = window.getComputedStyle(node);
        if (/(hidden|clip|auto|scroll)/.test((cs.overflowX || '') + ' ' + (cs.overflowY || ''))) {
          var rect = node.getBoundingClientRect();
          left = Math.max(left, rect.left); top = Math.max(top, rect.top);
          right = Math.min(right, rect.right); bottom = Math.min(bottom, rect.bottom);
          break;
        }
      }
      return {
        left: (left - box.left) * (root.offsetWidth / (box.width || 1)),
        top: (top - box.top) * (root.offsetHeight / (box.height || 1)),
        right: (right - box.left) * (root.offsetWidth / (box.width || 1)),
        bottom: (bottom - box.top) * (root.offsetHeight / (box.height || 1))
      };
    }
    function overFolder(x, y) {
      var shift = shiftOf();
      if (book) {
        var left = st.front.v < -90 ? shift - geom.w : shift;
        return x >= left && x <= shift + geom.w && y >= geom.tabH * 0.5 && y <= geom.tabH + geom.h;
      }
      return x >= 0 && x <= geom.w && y >= 0 && y <= geom.tabH + geom.h;
    }
    function inPocket(item) {
      var halfW = (geom.docW * item.s.v) / 2, halfH = (geom.docH * item.s.v) / 2;
      if (book) {
        if (st.front.v < -60) return false;
        var shift = shiftOf();
        return item.x.v - halfW < shift + geom.w && item.x.v + halfW > shift &&
          item.y.v + halfH > geom.tabH && item.y.v - halfH < geom.tabH + geom.h;
      }
      if (st.front.v < -45) return false;
      return item.y.v + halfH > geom.frontTop + 4 * geom.scale && item.x.v + halfW > 0 && item.x.v - halfW < geom.w;
    }
    function velocityOf(samples) {
      if (samples.length < 2) return [0, 0];
      var a = samples[0], b = samples[samples.length - 1];
      var span = Math.max(0.016, (b[0] - a[0]) / 1000);
      return [(b[1] - a[1]) / span, (b[2] - a[2]) / span];
    }
    function place(rank, insideCount, phase) {
      var pointer = st.hovered ? ((st.pointerX + 1) / 2) * geom.w : null;
      return book ? placeBook(rank, insideCount, phase, layout, geom)
        : placeFlap(rank, insideCount, phase, layout, geom, pointer);
    }

    function write() {
      var w = geom.w, h = geom.h, tabH = geom.tabH, frontTop = geom.frontTop;
      var frontH = geom.frontH, docW = geom.docW, docH = geom.docH, scale = geom.scale;
      var pivotX = w / 2, pivotY = tabH + h / 2;
      var theta = st.front.v, angle = theta * Math.PI / 180;
      var unfold = book ? clamp(-theta / 180, 0, 1) : 0;
      var shift = (w / 2) * unfold * (1 - st.anchor.v);
      var zoom = (1 + st.lift.v * 0.012) * st.squash.v * (0.94 + 0.06 * st.appear);
      root.style.opacity = st.appear < 0.999 ? st.appear.toFixed(3) : '';
      var desk = chain(move(pivotX, pivotY), turnX(st.rx.v), turnY(st.ry.v), stretch(zoom, zoom), move(-pivotX, -pivotY));
      var folderM = multiply(desk, move(shift, 0));
      var flipped = book && theta < -90;
      var frontZ = flipped ? '3' : '40';

      if (ground) {
        ground.style.transform = toCss(multiply(folderM, move(0, book ? tabH : tabH + h)));
        ground.style.opacity = (0.75 + st.lift.v * 0.25).toFixed(3);
      }
      if (back) {
        back.style.transform = toCss(folderM);
        back.style.setProperty('--folder-gutter', unfold.toFixed(3));
        back.style.setProperty('--folder-label', (book ? 1 : 1 - clamp((-theta - 18) / 26, 0, 1)).toFixed(3));
      }
      var rise = book ? Math.max(0, Math.sin(-angle)) : 0;
      if (cast) {
        cast.style.transform = toCss(chain(folderM, move(w * rise * 0.12, frontTop + h * rise * 0.04), stretch(Math.cos(angle), 1)));
        cast.style.opacity = (flipped ? 1 - rise * 0.7 : 0).toFixed(3);
      }
      if (shade) {
        var edge = w * Math.cos(angle) + w * rise * 0.36;
        shade.style.transform = toCss(chain(folderM, move(0, frontTop + h * rise * 0.03), stretch(edge / w, 1)));
        shade.style.zIndex = edge > 0 ? '39' : '2';
        shade.style.opacity = (clamp(rise * 4, 0, 1) * (1 - rise * 0.45)).toFixed(3);
      }

      var frontM = book
        ? chain(folderM, move(0, frontTop, 2 * scale * (1 - unfold)), turnY(theta))
        : chain(folderM, move(0, tabH + h, 2 * scale), turnX(theta), move(0, -frontH));
      var facing = book ? Math.sin(angle) * -0.42 + Math.cos(angle) * 0.9 : Math.sin(angle) * 0.5 + Math.cos(angle) * 0.86;
      var light = (flipped ? -facing : facing) / (book ? 0.9 : 0.86);
      var glint = clamp((light - 1) * 0.9, 0, 0.18);
      var dim = clamp((1 - light) * (book ? 0.5 : 0.22), 0, 0.5);
      if (front) {
        front.style.transform = toCss(frontM);
        front.style.zIndex = frontZ;
        front.setAttribute('data-face', flipped ? 'inner' : 'outer');
        front.style.setProperty('--folder-glint', glint.toFixed(3));
        front.style.setProperty('--folder-dim', dim.toFixed(3));
      }

      var outs = st.items.map(function (it, idx) { return [it, idx]; })
        .filter(function (p) { return p[0].layer === 'out'; })
        .sort(function (a, b) { return a[0].outOrder - b[0].outOrder; })
        .map(function (p) { return p[1]; });

      st.items.forEach(function (item, index) {
        var node = itemNodes[index];
        if (!node) return;
        var z = 3 * scale + item.z.v + item.hover.v * 26 * scale;
        var m = chain(desk, move(item.x.v + item.mx.v, item.y.v + item.my.v, z),
          turnY(item.ry.v), turnZ(item.r.v), stretch(item.s.v, item.s.v), move(-docW / 2, -docH / 2));
        var layer = 10 + count - item.rank;
        if (item.layer === 'inside' && st.phase === 'open' && st.hoveredItem === index) layer = 30;
        if (item.layer === 'out') layer = LAYERS.out + outs.indexOf(index);
        if (item.layer === 'drag') layer = LAYERS.drag;
        if (item.layer === 'focus') layer = LAYERS.focus;
        node.style.transform = toCss(m);
        node.style.zIndex = String(layer);
        node.style.setProperty('--folder-lift', clamp(item.hover.v, 0, 2.4).toFixed(3));
        node.style.opacity = item.alpha.v < 0.995 ? Math.max(0, item.alpha.v).toFixed(3) : '';
        var interactive = isOpen || item.place === 'out' || st.focus === index;
        if (interactive) node.setAttribute('role', 'button'); else node.removeAttribute('role');
        node.setAttribute('tabindex', interactive ? '0' : '-1');
      });
    }

    function frame(now) {
      st.raf = 0;
      var time = now / 1000;
      var dt = st.last ? Math.min(0.05, (now - st.last) / 1000) : 1 / 60;
      st.last = now;
      var phase = phaseOf(time);
      if (phase !== st.phase) { st.prev = st.phase; st.phase = phase; st.changedAt = now; }
      var elapsed = (now - st.changedAt) / 1000;
      var busy = time < st.receiveUntil;

      var ranks = [];
      st.items.forEach(function (it, idx) { if (it.place === 'inside') ranks.push(idx); });
      var insideCount = ranks.length;
      ranks.forEach(function (idx, rank) { st.items[idx].rank = rank; });
      if (st.focus >= 0 && phase !== 'open' && st.items[st.focus] && st.items[st.focus].place === 'inside') st.focus = -1;

      var closing = st.prev === 'open' && phase !== 'open';
      var frontDelay = closing && !reduceMotion ? ((book ? 0.1 : 0.06) + 0.035 * insideCount) / speed : 0;
      var frontPhase = elapsed < frontDelay ? st.prev : phase;
      var frontTarget = angles[frontPhase];

      if (!st.ready) {
        st.ready = true;
        snap(st.front, frontTarget);
        st.appear = 1;
        st.items.forEach(function (item) {
          var slot = place(item.rank, insideCount, phase);
          snap(item.x, slot.x); snap(item.y, slot.y); snap(item.z, slot.z);
          snap(item.r, slot.r); snap(item.ry, slot.ry); snap(item.s, slot.s);
          item.fresh = false;
        });
      }

      busy = integrate(st.front, frontTarget, frontOmega, zeta, dt) || busy;
      var restitution = 0.2 + 0.35 * bounce;
      if (book && st.front.v < -180) { st.front.v = -360 - st.front.v; st.front.vel = -st.front.vel * restitution; }
      else if (st.front.v > 0) { st.front.v = -st.front.v; st.front.vel = -st.front.vel * restitution; }
      if (elapsed < frontDelay) busy = true;
      busy = integrate(st.anchor, 0, frontOmega, 1, dt) || busy;

      var engaged = st.hovered && !reduceMotion;
      busy = integrate(st.rx, engaged ? -st.pointerY * 8 * tilt : 0, soft, 1, dt) || busy;
      busy = integrate(st.ry, engaged ? st.pointerX * 10 * tilt : 0, soft, 1, dt) || busy;
      busy = integrate(st.lift, st.hovered && phase !== 'open' ? 1 : 0, soft, 1, dt) || busy;
      busy = integrate(st.squash, st.pressed ? 0.975 : 1, TAU * 3.2, 0.6, dt) || busy;

      var opening = phase === 'open' && st.prev !== 'open';
      var drag = st.drag && st.drag.active ? st.drag : null;
      var hover = st.hoveredItem;
      var hovering = !drag && hover >= 0 && st.items[hover] ? st.items[hover] : null;
      var lead = hovering && hovering.place === 'inside' && phase === 'open' ? place(hovering.rank, insideCount, 'open') : null;

      st.items.forEach(function (item, index) {
        if (item.fresh) {
          var start = place(item.rank, insideCount, 'rest');
          snap(item.x, start.x); snap(item.y, start.y); snap(item.r, start.r);
          item.fresh = false;
        }
        var target, omega = itemOmega, damping = zeta, lift = 0, magnet = false;
        if (st.focus === index) {
          target = { x: geom.w / 2, y: focusY, z: 0, r: 0, ry: 0, s: focusScale };
          lift = 2.4; item.layer = 'focus';
        } else if (drag && drag.index === index) {
          var vx = velocityOf(drag.samples)[0];
          target = {
            x: st.deskX + drag.grabX, y: st.deskY + drag.grabY, z: 0,
            r: clamp(vx * 0.012, -14, 14), ry: 0, s: drag.scale * 1.05
          };
          omega = TAU * 5; damping = 0.78; lift = 1.4;
          if (!item.elevated && !inPocket(item)) item.elevated = true;
          item.layer = item.elevated ? 'drag' : 'inside';
        } else if (item.place === 'out') {
          target = { x: item.outX, y: item.outY, z: 0, r: item.outR, ry: 0, s: item.outS };
          lift = hover === index ? 1 : 0.15; magnet = hover === index; item.layer = 'out';
        } else {
          var order = opening ? (book ? insideCount - 1 - item.rank : item.rank) : item.rank;
          var delay = reduceMotion ? 0 : opening
            ? ((book ? 0.16 : 0.05) + order * (book ? 0.055 : 0.045)) / speed
            : (order * 0.03) / speed;
          var active = elapsed >= delay ? phase : st.prev;
          target = place(item.rank, insideCount, active);
          if (elapsed < delay) busy = true;
          item.layer = 'inside';
          if (lead && active === 'open') {
            if (hover === index) {
              target = { x: target.x, y: target.y - 6 * geom.scale, z: 0, r: target.r * 0.2, ry: 0, s: target.s * 1.05 };
              lift = 1; magnet = true;
            } else {
              var distance = target.x - lead.x;
              target = Object.assign({}, target, {
                x: target.x + Math.sign(distance) * 12 * geom.scale * Math.max(0, 1 - Math.abs(distance) / (geom.w * 1.1))
              });
              lift = 0.2;
            }
          } else if (active === 'open') {
            lift = 0.2;
          }
        }
        busy = integrate(item.x, target.x, omega, damping, dt) || busy;
        busy = integrate(item.y, target.y, omega, damping, dt) || busy;
        if (!book && item.layer === 'inside') {
          var t = item.r.v * Math.PI / 180;
          var reach = ((geom.docW * Math.abs(Math.sin(t)) + geom.docH * Math.abs(Math.cos(t))) * item.s.v) / 2;
          var floor = geom.tabH + geom.h - 2 * geom.scale - reach;
          if (item.y.v > floor) { item.y.v = floor; if (item.y.vel > 0) item.y.vel *= -0.25; }
        }
        busy = integrate(item.z, target.z, itemOmega, zeta, dt) || busy;
        busy = integrate(item.r, target.r, omega, damping, dt) || busy;
        busy = integrate(item.ry, target.ry, itemOmega, zeta, dt) || busy;
        busy = integrate(item.s, target.s, itemOmega, zeta, dt) || busy;
        busy = integrate(item.hover, lift, itemOmega, zeta, dt) || busy;
        busy = integrate(item.mx, magnet ? item.localX * 7 * geom.scale : 0, soft, 0.85, dt) || busy;
        busy = integrate(item.my, magnet ? item.localY * 7 * geom.scale : 0, soft, 0.85, dt) || busy;
      });

      write();
      if (busy || drag) st.raf = requestAnimationFrame(frame);
      else st.last = 0;
    }
    function wake() { if (!st.raf) st.raf = requestAnimationFrame(frame); }

    function updateReceiving() {
      var drag = st.drag;
      var item = drag ? st.items[drag.index] : null;
      st.receiving = Boolean(drag && drag.active && item && (item.place === 'out' || item.elevated) && overFolder(st.deskX, st.deskY));
    }
    function startDrag(drag) {
      var item = st.items[drag.index];
      if (!item) return;
      drag.active = true;
      drag.grabX = item.x.v - drag.downX;
      drag.grabY = item.y.v - drag.downY;
      drag.scale = item.place === 'out' ? item.outS : item.s.v;
      drag.clip = clipBounds();
      st.suppressClick = true;
      if (st.focus === drag.index) st.focus = -1;
      item.elevated = item.place === 'out' || !inPocket(item);
      root.setAttribute('data-dragging', '');
    }
    function drop(drag, cancelled) {
      var item = st.items[drag.index];
      st.receiving = false;
      root.removeAttribute('data-dragging');
      if (!item) return;
      var time = performance.now() / 1000;
      var vel = cancelled ? [0, 0] : velocityOf(drag.samples);
      if (overFolder(st.deskX, st.deskY)) {
        var entering = item.place === 'out' || item.elevated;
        item.place = 'inside';
        if (entering && !reduceMotion) {
          item.elevated = false;
          st.receiveUntil = time + 0.24 / speed;
        }
        if (opts.onItemDrop) opts.onItemDrop(entries[drag.index], drag.index, true);
        return;
      }
      var clip = drag.clip || clipBounds();
      var halfW = (geom.docW * drag.scale) / 2, halfH = (geom.docH * drag.scale) / 2;
      var x = st.deskX + drag.grabX + clamp(vel[0], -2400, 2400) * 0.09;
      var y = st.deskY + drag.grabY + clamp(vel[1], -2400, 2400) * 0.09;
      item.place = 'out'; item.elevated = true;
      var margin = 8 * geom.scale, reachX = halfW * 1.08 + margin, reachY = halfH * 1.08 + margin;
      item.outX = clamp(x, clip.left + reachX, Math.max(clip.left + reachX, clip.right - reachX));
      item.outY = clamp(y, clip.top + reachY, Math.max(clip.top + reachY, clip.bottom - reachY));
      item.outR = clamp(item.r.v * 0.5 + clamp(vel[0], -2400, 2400) * 0.003 + DROP_TURN[drag.index % 6] * 0.6, -12, 12);
      item.outS = drag.scale;
      st.dropCount += 1; item.outOrder = st.dropCount;
      if (opts.onItemDrop) opts.onItemDrop(entries[drag.index], drag.index, false);
    }

    function setOpen(next) {
      var v = typeof next === 'function' ? next(isOpen) : Boolean(next);
      if (v === isOpen) return;
      isOpen = v;
      root.setAttribute('data-open', isOpen ? '' : '');
      if (!isOpen) root.removeAttribute('data-open');
      stage.setAttribute('aria-expanded', String(isOpen));
      if (opts.onOpenChange) opts.onOpenChange(isOpen);
      wake();
    }

    function onMove(event) {
      var drag = st.drag;
      if (drag && event.pointerId === drag.id) {
        var p = toDesk(event.clientX, event.clientY);
        st.deskX = p[0]; st.deskY = p[1];
        var now = performance.now();
        drag.samples.push([now, p[0], p[1]]);
        while (drag.samples.length > 2 && now - drag.samples[0][0] > 100) drag.samples.shift();
        if (!drag.active) {
          var threshold = event.pointerType === 'touch' ? 8 : 4;
          if (Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY) > threshold) startDrag(drag);
        }
        if (drag.active) updateReceiving();
        wake();
      }
      if (event.pointerType === 'touch') return;
      var box = root.getBoundingClientRect();
      st.pointerX = clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1.5, 1.5);
      st.pointerY = clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1.5, 1.5);
      var target = event.target.closest ? event.target.closest('[data-folder-item]') : null;
      var index = target && root.contains(target) ? Number(target.getAttribute('data-folder-item')) : -1;
      st.hoveredItem = index;
      if (target && index >= 0 && !st.drag) {
        var rect = target.getBoundingClientRect();
        var item = st.items[index];
        if (item) {
          item.localX = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
          item.localY = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        }
      }
      if (!st.hovered) {
        st.hovered = true;
        if (openOn === 'hover') setOpen(true);
      }
      wake();
    }
    function onLeave(event) {
      if (event.pointerType === 'touch' || st.drag) return;
      st.hovered = false; st.pressed = false; st.hoveredItem = -1;
      if (openOn === 'hover') setOpen(false);
      wake();
    }
    function onDown(event) {
      if (event.button > 0) return;
      st.suppressClick = false;
      var target = event.target.closest ? event.target.closest('[data-folder-item]') : null;
      if (target && root.contains(target) && draggable) {
        var p = toDesk(event.clientX, event.clientY);
        st.deskX = p[0]; st.deskY = p[1];
        st.drag = {
          index: Number(target.getAttribute('data-folder-item')), id: event.pointerId,
          clientX: event.clientX, clientY: event.clientY, downX: p[0], downY: p[1],
          grabX: 0, grabY: 0, scale: 1, clip: null, active: false,
          samples: [[performance.now(), p[0], p[1]]]
        };
        try { target.setPointerCapture(event.pointerId); } catch (e) { st.drag.id = event.pointerId; }
      } else {
        st.pressed = true;
      }
      wake();
    }
    function onUp(event) {
      st.pressed = false;
      var drag = st.drag;
      if (drag && event.pointerId === drag.id) {
        st.drag = null;
        if (drag.active) drop(drag, event.type === 'pointercancel');
      }
      wake();
    }
    function onDocumentDown(event) {
      if (root.contains(event.target)) return;
      if (st.focus >= 0) { st.focus = -1; wake(); }
      if (isOpen && closeOnOutside) setOpen(false);
    }
    function onKey(event) {
      if (event.key === 'Escape') {
        if (st.focus >= 0) { st.focus = -1; wake(); return; }
        if (isOpen && closeOnOutside) setOpen(false);
      }
    }
    function onStageKey(event) {
      if (event.target !== stage) return;
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); }
    }
    function onItemClick(event, index) {
      if (st.suppressClick) { st.suppressClick = false; event.stopPropagation(); return; }
      var interactive = isOpen || st.items[index].place === 'out' || st.focus === index;
      if (!interactive) return;
      event.stopPropagation();
      if (zoomOnClick) st.focus = st.focus === index ? -1 : index;
      if (opts.onItemClick) opts.onItemClick(entries[index], index);
      wake();
    }
    function onItemKey(event, index) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      var interactive = isOpen || st.items[index].place === 'out' || st.focus === index;
      if (!interactive) return;
      event.preventDefault(); event.stopPropagation();
      if (zoomOnClick) st.focus = st.focus === index ? -1 : index;
      if (opts.onItemClick) opts.onItemClick(entries[index], index);
      wake();
    }
    function toggle() {
      if (st.focus >= 0) { st.focus = -1; wake(); return; }
      if (openOn === 'hover') return;
      setOpen(!isOpen);
    }

    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('click', toggle);
    stage.addEventListener('keydown', onStageKey);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.addEventListener('pointerdown', onDocumentDown);
    document.addEventListener('keydown', onKey);
    itemNodes.forEach(function (node, index) {
      node.addEventListener('click', function (e) { onItemClick(e, index); });
      node.addEventListener('keydown', function (e) { onItemKey(e, index); });
    });

    if (isOpen) root.setAttribute('data-open', '');
    stage.setAttribute('aria-expanded', String(isOpen));

    function measureLabel() {
      if (!measure) return;
      labelWidth = measure.offsetWidth;
      labelWidth = Math.max(labelWidth, 0);
      // tab geometry depends on label width; recompute once
      if (labelWidth > 0) {
        var g2 = measureFolder(book, scale, labelWidth, true, tabPosition);
        var tabW = g2.tabW, tabX = g2.tabX;
        if (tabText) { tabText.style.left = tabX + 'px'; tabText.style.width = tabW + 'px'; }
      }
    }
    measureLabel();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureLabel);

    wake();

    return {
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      toggle: toggle,
      isOpen: function () { return isOpen; },
      destroy: function () {
        cancelAnimationFrame(st.raf);
        stage.removeEventListener('pointermove', onMove);
        stage.removeEventListener('pointerleave', onLeave);
        stage.removeEventListener('pointerdown', onDown);
        stage.removeEventListener('click', toggle);
        stage.removeEventListener('keydown', onStageKey);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        document.removeEventListener('pointerdown', onDocumentDown);
        document.removeEventListener('keydown', onKey);
      }
    };
  }

  function readData(el) {
    var items = [];
    var raw = el.getAttribute('data-items');
    if (raw) {
      try { items = JSON.parse(raw); } catch (e) { items = []; }
    }
    if (!items.length) {
      Array.prototype.forEach.call(el.querySelectorAll('[data-folder-item-data]'), function (n) {
        items.push({ title: n.getAttribute('data-title') || n.textContent.trim(), description: n.getAttribute('data-description') || '' });
      });
    }
    var opts = {
      items: items,
      mode: el.getAttribute('data-mode') || 'flap',
      variant: el.getAttribute('data-variant') || 'solid',
      color: el.getAttribute('data-color') || '#3d8bff',
      paperColor: el.getAttribute('data-papercolor') || '#ffffff',
      label: el.getAttribute('data-label') || '',
      tabPosition: el.getAttribute('data-tabposition') || 'right',
      layout: el.getAttribute('data-layout') || 'spread',
      size: parseFloat(el.getAttribute('data-size')) || 1,
      openOn: el.getAttribute('data-openon') || 'click',
      defaultOpen: el.hasAttribute('data-defaultopen'),
      peek: el.getAttribute('data-peek') !== 'false',
      draggable: el.getAttribute('data-draggable') !== 'false',
      zoomOnClick: el.getAttribute('data-zoom') !== 'false',
      intro: el.getAttribute('data-intro') !== 'false',
      tilt: num(el, 'data-tilt', 0.5),
      speed: num(el, 'data-speed', 1),
      bounce: num(el, 'data-bounce', 0.4),
      frost: num(el, 'data-frost', 0.25),
      theme: el.getAttribute('data-theme') || 'dark',
      onItemClick: function (item, index) {
        // A panel action (new / history / results) hands control back to the page.
        if (item && item.action) {
          window.dispatchEvent(new CustomEvent('genepath:open-panel', { detail: { panel: item.action } }));
          return;
        }
        // Prefer an explicit url on the item (works before a run is loaded / standalone).
        if (item && item.url) {
          window.open(item.url, '_blank', 'noopener');
          return;
        }
        // Otherwise open the matching artifact anchor from the results panel.
        var links = document.querySelectorAll('#gpArtifacts a');
        if (links[index]) {
          window.open(links[index].href, '_blank', 'noopener');
        }
      }
    };
    return opts;
  }

  function autoMount() {
    var nodes = document.querySelectorAll('[data-folder]');
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.__folder) return;
      el.__folder = createFolder(el, readData(el));
    });
  }

  window.createFolder = createFolder;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else autoMount();
})();
