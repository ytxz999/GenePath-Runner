/* GenePath Runner · Three.js 3D DNA 双螺旋
 * 使用现成工业级 3D 引擎（three.js r149 UMD）渲染：
 * 发光管状骨架 + 球状碱基节点 + 碱基横档 + 粒子场；支持拖拽旋转、惯性、空闲自转。
 * 依赖：assets/js/vendor/three.min.js（全局 THREE）。无 WebGL 时优雅降级。
 */
(function () {
  "use strict";

  var CFG = {
    radius: 3.2,
    height: 17,
    turns: 2.35,
    rungs: 24,
    tubeSegments: 260,
    tubeRadius: 0.3,
    nodeRadius: 0.46
  };

  var COL_A = [new THREE.Color(0x0e9d8f), new THREE.Color(0x2f62e6)];
  var COL_B = [new THREE.Color(0x7c5cff), new THREE.Color(0x2f62e6)];

  function boot() {
    var canvas = document.getElementById("dnaCanvas");
    if (!canvas || typeof THREE === "undefined") return;
    try {
      new DNAScene(canvas);
    } catch (err) {
      // WebGL 不可用时保留静态提示，不让页面报错中断
      canvas.style.display = "none";
      var hint = document.querySelector(".dna-hint");
      if (hint) hint.textContent = "3D 预览需要 WebGL 支持";
    }
  }

  function DNAScene(canvas) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0.6, 23);
    camera.lookAt(0, 0, 0);

    var dna = new THREE.Group();
    scene.add(dna);

    // ---- 灯光：冷暖补光让发光材质有层次 ----
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    var key = new THREE.PointLight(0x3d7bff, 1.5, 60);
    key.position.set(8, 10, 14);
    scene.add(key);
    var fill = new THREE.PointLight(0x12c2a5, 1.1, 60);
    fill.position.set(-10, -6, 10);
    scene.add(fill);
    var rim = new THREE.PointLight(0x8b5cf6, 1.0, 60);
    rim.position.set(0, 14, -12);
    scene.add(rim);

    // ---- 两条糖-磷酸骨架：沿螺旋采样的平滑曲线 + 管状几何 ----
    function helixPoints(phase) {
      var pts = [];
      var n = 90;
      for (var i = 0; i <= n; i++) {
        var t = i / n;
        var a = t * CFG.turns * Math.PI * 2 + phase;
        pts.push(new THREE.Vector3(
          CFG.radius * Math.sin(a),
          (t - 0.5) * CFG.height,
          CFG.radius * Math.cos(a)
        ));
      }
      return pts;
    }

    function makeStrand(phase, palette) {
      var curve = new THREE.CatmullRomCurve3(helixPoints(phase));
      var geo = new THREE.TubeGeometry(curve, CFG.tubeSegments, CFG.tubeRadius, 12, false);

      // 顶点颜色：沿高度在两种主题色之间渐变
      var pos = geo.attributes.position;
      var colors = [];
      var tmp = new THREE.Color();
      for (var i = 0; i < pos.count; i++) {
        var t = (pos.getY(i) / CFG.height) + 0.5;
        tmp.copy(palette[0]).lerp(palette[1], THREE.MathUtils.clamp(t, 0, 1));
        colors.push(tmp.r, tmp.g, tmp.b);
      }
      geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));

      var mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.28,
        metalness: 0.32,
        emissive: palette[1],
        emissiveIntensity: 0.22
      });
      var mesh = new THREE.Mesh(geo, mat);
      dna.add(mesh);
      return { mesh: mesh, curve: curve, mat: mat };
    }

    var strandA = makeStrand(0, COL_A);
    var strandB = makeStrand(Math.PI, COL_B);

    // ---- 碱基横档 + 两端发光球节点 ----
    var rungMat = new THREE.MeshStandardMaterial({
      color: 0xdce8ff, emissive: 0x6f9dff, emissiveIntensity: 0.45,
      roughness: 0.4, metalness: 0.2, transparent: true, opacity: 0.85
    });
    var nodeGeo = new THREE.SphereGeometry(CFG.nodeRadius, 16, 16);
    var nodeMatA = new THREE.MeshStandardMaterial({
      color: 0x8ff3e4, emissive: COL_A[1], emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.1
    });
    var nodeMatB = new THREE.MeshStandardMaterial({
      color: 0xc9b8ff, emissive: COL_B[0], emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.1
    });

    var up = new THREE.Vector3(0, 1, 0);
    for (var r = 0; r < CFG.rungs; r++) {
      var t = (r + 0.5) / CFG.rungs;
      var a = t * CFG.turns * Math.PI * 2;
      var pa = new THREE.Vector3(CFG.radius * Math.sin(a), (t - 0.5) * CFG.height, CFG.radius * Math.cos(a));
      var pb = new THREE.Vector3(-pa.x, pa.y, -pa.z);

      var dir = new THREE.Vector3().subVectors(pb, pa);
      var len = dir.length();
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, len, 8), rungMat);
      rod.position.copy(pa).add(pb).multiplyScalar(0.5);
      rod.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      dna.add(rod);

      var na = new THREE.Mesh(nodeGeo, nodeMatA);
      na.position.copy(pa);
      dna.add(na);
      var nb = new THREE.Mesh(nodeGeo, nodeMatB);
      nb.position.copy(pb);
      dna.add(nb);
    }

    // ---- 粒子场：加色混合的柔光微粒 ----
    var P = 160;
    var ppos = new Float32Array(P * 3);
    for (var q = 0; q < P; q++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = CFG.radius + 1.2 + Math.random() * 4.5;
      ppos[q * 3] = Math.sin(ang) * rad;
      ppos[q * 3 + 1] = (Math.random() - 0.5) * (CFG.height + 8);
      ppos[q * 3 + 2] = Math.cos(ang) * rad;
    }
    var pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute("position", new THREE.BufferAttribute(ppos, 3));
    var pmat = new THREE.PointsMaterial({
      color: 0x8fd8ff, size: 0.13, transparent: true, opacity: 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    var particles = new THREE.Points(pgeo, pmat);
    dna.add(particles);

    // ---- 交互：拖拽旋转 + 惯性 + 空闲自转 ----
    var targetY = -0.55, targetX = 0.12;
    var curY = targetY, curX = targetX;
    var velY = 0, velX = 0;
    var dragging = false, lastPX = 0, lastPY = 0, idle = 0;

    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      idle = 0;
      lastPX = e.clientX;
      lastPY = e.clientY;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastPX;
      var dy = e.clientY - lastPY;
      lastPX = e.clientX;
      lastPY = e.clientY;
      targetY += dx * 0.008;
      targetX = THREE.MathUtils.clamp(targetX + dy * 0.006, -0.9, 0.9);
      velY = dx * 0.008;
      velX = dy * 0.006;
    });
    function endDrag() { dragging = false; }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", endDrag);

    function resize() {
      var w = canvas.clientWidth || 300;
      var h = canvas.clientHeight || 340;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize);

    function frame() {
      if (!dragging) {
        if (Math.abs(velY) > 0.00001 || Math.abs(velX) > 0.00001) {
          targetY += velY;
          targetX = THREE.MathUtils.clamp(targetX + velX, -0.9, 0.9);
          velY *= 0.93;
          velX *= 0.93;
          idle = 0;
        } else {
          idle++;
          if (idle > 90 && !reduce) targetY += 0.0032;
        }
      }
      curY += (targetY - curY) * 0.12;
      curX += (targetX - curX) * 0.12;
      dna.rotation.y = curY;
      dna.rotation.x = curX;
      if (!reduce) {
        particles.rotation.y -= 0.0007;
        var s = 0.85 + 0.15 * Math.sin(Date.now() * 0.0016);
        particles.material.opacity = 0.55 + 0.25 * s;
      }
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    frame();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
