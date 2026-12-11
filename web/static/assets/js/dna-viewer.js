/* GenePath Runner · 可拖拽旋转的 3D DNA 双螺旋
 * Canvas 2D 透视投影 + 深度排序，支持鼠标/触摸拖拽旋转、惯性、空闲自转。
 * 不依赖任何框架；DOMContentLoaded 时自动挂载到 #dnaCanvas。
 */
(function () {
  "use strict";

  function boot() {
    var canvas = document.getElementById("dnaCanvas");
    if (!canvas || !canvas.getContext) return;
    new DNAViewer(canvas);
  }

  function DNAViewer(canvas) {
    var ctx = canvas.getContext("2d");
    var W = 320, H = 360;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var CX = W / 2, CY = H / 2;
    var AMP = 82, HGT = 296, F = 520;
    var TURNS = 2.35, NSEG = 170, NRUNG = 18;

    var yaw = -0.55, pitch = 0.12;
    var vx = 0, vy = 0;
    var dragging = false, lastX = 0, lastY = 0, idleFrames = 0;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function pt(t, phase) {
      var th = t * TURNS * 2 * Math.PI + phase;
      return { x: AMP * Math.sin(th), y: (t - 0.5) * HGT, z: AMP * Math.cos(th), t: t };
    }

    function rot(p) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw);
      var x1 = p.x * cy + p.z * sy;
      var z1 = -p.x * sy + p.z * cy;
      var cp = Math.cos(pitch), sp = Math.sin(pitch);
      var y1 = p.y * cp - z1 * sp;
      var z2 = p.y * sp + z1 * cp;
      return { x: x1, y: y1, z: z2, t: p.t };
    }

    function proj(p) {
      var s = F / (F - p.z);
      return { x: CX + p.x * s, y: CY + p.y * s, z: p.z, s: s, t: p.t };
    }

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function col(t, strand) {
      var a, b, f;
      var stops = strand === 0
        ? [[14, 157, 143], [47, 98, 230], [124, 92, 255]]
        : [[124, 92, 255], [47, 98, 230], [14, 157, 143]];
      if (t < 0.5) { a = stops[0]; b = stops[1]; f = t * 2; }
      else { a = stops[1]; b = stops[2]; f = (t - 0.5) * 2; }
      return [
        Math.round(a[0] + (b[0] - a[0]) * f),
        Math.round(a[1] + (b[1] - a[1]) * f),
        Math.round(a[2] + (b[2] - a[2]) * f)
      ];
    }

    function rgba(c, a) {
      return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
    }

    function frame() {
      if (!dragging) {
        yaw += vx;
        pitch = clamp(pitch + vy, -0.95, 0.95);
        vx *= 0.94;
        vy *= 0.94;
        idleFrames++;
        if (idleFrames > 150 && Math.abs(vx) < 0.0006 && Math.abs(vy) < 0.0006 && !reduce) {
          yaw += 0.0024;
        }
      }

      ctx.clearRect(0, 0, W, H);

      // 背景柔光
      var glow = ctx.createRadialGradient(CX, CY, 8, CX, CY, 148);
      glow.addColorStop(0, "rgba(124,92,255,.17)");
      glow.addColorStop(0.55, "rgba(47,98,230,.10)");
      glow.addColorStop(1, "rgba(14,157,143,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      var items = [];

      // 两条糖-磷酸骨架链：分段绘制，按深度定粗细/亮度
      for (var s = 0; s < 2; s++) {
        var phase = s * Math.PI;
        var prev = null;
        for (var i = 0; i <= NSEG; i++) {
          var t = i / NSEG;
          var cur = proj(rot(pt(t, phase)));
          if (prev) {
            let p1 = prev, p2 = cur;
            let zAvg = (p1.z + p2.z) / 2;
            let front = clamp((zAvg / AMP + 1) / 2, 0, 1);
            let segScale = (p1.s + p2.s) / 2;
            let segT = (p1.t + p2.t) / 2;
            let strand = s;
            items.push({
              z: zAvg,
              draw: function () {
                var c = col(segT, strand);
                var w = (1.1 + 3.8 * front) * segScale;
                ctx.lineCap = "round";
                ctx.strokeStyle = rgba(c, 0.22 + 0.78 * front);
                ctx.lineWidth = w;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
                if (front > 0.58) {
                  ctx.strokeStyle = "rgba(255,255,255," + ((front - 0.58) * 0.95).toFixed(3) + ")";
                  ctx.lineWidth = w * 0.26;
                  ctx.beginPath();
                  ctx.moveTo(p1.x, p1.y);
                  ctx.lineTo(p2.x, p2.y);
                  ctx.stroke();
                }
              }
            });
          }
          prev = cur;
        }
      }

      // 碱基对横档
      for (var r = 0; r < NRUNG; r++) {
        let rt = (r + 0.5) / NRUNG;
        let a = proj(rot(pt(rt, 0)));
        let b = proj(rot(pt(rt, Math.PI)));
        let rz = (a.z + b.z) / 2;
        let rf = clamp((rz / AMP + 1) / 2, 0, 1);
        items.push({
          z: rz,
          draw: function () {
            ctx.strokeStyle = "rgba(116,138,216," + (0.14 + 0.5 * rf).toFixed(3) + ")";
            ctx.lineWidth = (1 + 1.7 * rf) * ((a.s + b.s) / 2);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        });
      }

      // 碱基节点：径向渐变球，近大远小
      for (var s2 = 0; s2 < 2; s2++) {
        for (var r2 = 0; r2 < NRUNG; r2++) {
          let nt = (r2 + 0.5) / NRUNG;
          let np = proj(rot(pt(nt, s2 * Math.PI)));
          let nf = clamp((np.z / AMP + 1) / 2, 0, 1);
          let strand2 = s2;
          items.push({
            z: np.z,
            draw: function () {
              var rad = (1.8 + 2.6 * nf) * np.s;
              var g = ctx.createRadialGradient(np.x - rad * 0.35, np.y - rad * 0.35, rad * 0.1, np.x, np.y, rad);
              g.addColorStop(0, "rgba(255,255,255," + (0.55 + 0.45 * nf).toFixed(3) + ")");
              g.addColorStop(1, rgba(col(nt, strand2), 0.3 + 0.6 * nf));
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(np.x, np.y, rad, 0, Math.PI * 2);
              ctx.fill();
            }
          });
        }
      }

      // 画家算法：远的先画
      items.sort(function (m, n) { return m.z - n.z; });
      for (var k = 0; k < items.length; k++) items[k].draw();

      // 粒子微光
      if (!reduce) {
        var now = Date.now() / 1000;
        var sparks = [[0.13, 0.16], [0.86, 0.28], [0.1, 0.6], [0.9, 0.68], [0.28, 0.88], [0.74, 0.92]];
        for (var q = 0; q < sparks.length; q++) {
          var alpha = 0.2 + 0.55 * Math.abs(Math.sin(now * 1.3 + q * 1.7));
          ctx.fillStyle = "rgba(124,201,255," + alpha.toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(sparks[q][0] * W, sparks[q][1] * H, 1 + 1.2 * alpha, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      requestAnimationFrame(frame);
    }

    // ---------- 交互：指针拖拽旋转（鼠标 / 触摸 / 触控笔） ----------
    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      vx = 0; vy = 0;
      idleFrames = 0;
      canvas.style.cursor = "grabbing";
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      vx = clamp(dx * 0.006, -0.3, 0.3);
      vy = clamp(dy * 0.004, -0.2, 0.2);
      yaw += vx;
      pitch = clamp(pitch + vy, -0.95, 0.95);
      lastX = e.clientX;
      lastY = e.clientY;
      idleFrames = 0;
    });

    function endDrag() {
      dragging = false;
      canvas.style.cursor = "grab";
      idleFrames = 0;
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("lostpointercapture", endDrag);

    frame();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
