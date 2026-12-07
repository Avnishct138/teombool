/* ═══════════════════════════════════════════════════════════════
   वाणी — SDF engine
   The code panel shows the REAL source of the scene that is drawing
   the glass pill on screen — same maths, same numbers.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var W = 512, H = 88;
  var CX = W / 2, CY = H / 2;

  /* ── signed distance helpers ──────────────────────── */
  function sdCircle(px, py, cx, cy, r) {
    var dx = px - cx, dy = py - cy;
    return Math.sqrt(dx * dx + dy * dy) - r;
  }
  function sdRoundBox(px, py, cx, cy, halfW, halfH, r) {
    var qx = Math.abs(px - cx) - halfW + r;
    var qy = Math.abs(py - cy) - halfH + r;
    return Math.min(Math.max(qx, qy), 0) +
      Math.sqrt(Math.max(qx, 0) * Math.max(qx, 0) + Math.max(qy, 0) * Math.max(qy, 0)) - r;
  }
  function sdCapsule(px, py, cx, cy, halfW, halfH) {
    return sdRoundBox(px, py, cx, cy, halfW, halfH, Math.min(halfW, halfH));
  }
  function sdRing(px, py, cx, cy, r, w) {
    return Math.abs(sdCircle(px, py, cx, cy, r)) - w;
  }
  function sdArc(px, py, cx, cy, r, a0, a1) {
    var ang = Math.atan2(py - cy, px - cx);
    var d = Math.abs(sdCircle(px, py, cx, cy, r));
    if (ang < a0 || ang > a1) d += r * 0.5;
    return d;
  }
  function smin(a, b, k) {
    var h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t, e0, e1) {
    var x = Math.max(0, Math.min(1, (t - e0) / (e1 - e0)));
    return x * x * (3 - 2 * x);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ── scenes: each one is a real SDF + its own source text ── */
  var SCENES = {
    talk: {
      file: 'talk.js',
      label: 'बात',
      accent: [43, 224, 138],
      build: function (t) {
        var env = 0.55 + 0.45 * Math.sin(t * 2.8);
        var wave = 0.5 + 0.32 * Math.sin(t * 9.5);
        var breathe = clamp(Math.sin(t * 1.4) * 4.5, 0, 9);
        var bh = clamp(6 + wave * 26 * env, 5, 32);
        return {
          sdf: function (px, py) {
            var body = sdCapsule(px, py, CX, CY, 246, bh);
            var pulse = sdCircle(px, py, CX + Math.sin(t * 2.1) * 70, CY, 16 + breathe);
            return smin(body, pulse, 26);
          },
          source:
            '// Audio-reactive breathing capsule\n' +
            'const env = 0.55 + 0.45 * Math.sin(t * 2.8);\n' +
            'const wave = 0.5 + 0.32 * Math.sin(t * 9.5 + i * 0.85);\n' +
            'const bh = clamp(6 + wave * bell * 26 * env, 5, 32);\n' +
            'const breathe = clamp((peakEnergy - 10) * 0.38, 0, 8.5);\n' +
            '\n' +
            'const sdf = (px, py) => {\n' +
            '  const body = sdCapsule(px, py, CX, CY, w, bh);\n' +
            '  const pulse = sdCircle(px, py, peakX, CY, 16 + breathe);\n' +
            '  return smin(body, pulse, 26);\n' +
            '};\n' +
            'this.applyGlass(sdf, bounds);',
        };
      },
    },

    art: {
      file: 'art.js',
      label: 'चित्र',
      accent: [255, 138, 76],
      build: function (t) {
        var p = (t * 0.35) % 1;
        var ox = CX + 70 * Math.cos(t * 1.1);
        var oy = CY + 30 * Math.sin(t * 1.7);
        var k = lerp(34, 10, smoothstep(p, 0.45, 0.85));
        return {
          sdf: function (px, py) {
            var d = sdCapsule(px, py, CX, CY, 230, 24);
            var orb = sdCircle(px, py, ox, oy, 17);
            return smin(d, orb, k);
          },
          source:
            '// Radial optical lens, satellites budding out\n' +
            'const ox = lerp(CX, orb.ax, p);\n' +
            'const oy = lerp(PILL_Y, orb.ay + hoverLift, p);\n' +
            'const k = lerp(34, 10, smoothstep(seg(p, 0.45, 0.85)));\n' +
            '\n' +
            'const sdf = (px, py) => {\n' +
            '  let d = sdCapsule(px, py, CX, PILL_Y, w, BASE_H);\n' +
            '  for (const o of orbs) if (o.p > 0.03)\n' +
            '    d = smin(d, sdCircle(px, py, o.ox, o.oy, o.r), o.k);\n' +
            '  return d;\n' +
            '};\n' +
            'this.applyGlass(sdf, bounds);',
        };
      },
    },

    keys: {
      file: 'keys.js',
      label: 'कुंजी',
      accent: [154, 123, 255],
      build: function (t) {
        var lift = Math.sin(t * 1.6) * 2.5;
        return {
          sdf: function (px, py) {
            var shackle = sdArc(px, py, CX, CY - 16 + lift, 24, Math.PI, 2 * Math.PI);
            var body = sdRoundBox(px, py, CX, CY + 14 + lift, 38, 28, 10);
            var core = sdCircle(px, py, CX, CY + 12 + lift, 8 + Math.sin(t * 3) * 2);
            return smin(smin(shackle, body, 7), core, 10);
          },
          source:
            '// Vault seal — shackle under a glass dome\n' +
            'const shackle = sdArc(px, py, CX, CY - 16 + lift, 24, PI, TAU);\n' +
            'const body = sdRoundBox(px, py, CX, CY + 14 + lift, 38, 28, 10);\n' +
            'const core = sdCircle(px, py, CX, CY + 12 + lift, 8 + 2 * Math.sin(t * 3));\n' +
            '\n' +
            'const sdf = (px, py) => {\n' +
            '  const d = smin(shackle, body, 7);\n' +
            '  return smin(d, core, 10);\n' +
            '};\n' +
            'this.applyGlass(sdf, bounds);',
        };
      },
    },

    sign: {
      file: 'sign.js',
      label: 'साइन-इन',
      accent: [79, 163, 255],
      build: function (t) {
        return {
          sdf: function (px, py) {
            var ring = sdRing(px, py, CX, CY, 30 + 3 * Math.sin(t * 1.3), 5);
            var dot = sdCircle(px, py, CX + Math.cos(t * 1.6) * 44, CY + Math.sin(t * 1.6) * 26, 7);
            return smin(ring, dot, 6);
          },
          source:
            '// Orbit gate — the sign-in ring\n' +
            'const ring = sdRing(px, py, CX, CY, 30 + 3 * Math.sin(t * 1.3), 5);\n' +
            'const dot = sdCircle(px, py, CX + Math.cos(t * 1.6) * 44, CY + Math.sin(t * 1.6) * 26, 7);\n' +
            '\n' +
            'const sdf = (px, py) => smin(ring, dot, 6);\n' +
            'this.applyGlass(sdf, bounds);',
        };
      },
    },
  };

  function create(canvas, sceneName) {
    var ctx = canvas.getContext('2d', { alpha: true });
    var img = ctx.createImageData(W, H);
    var t = 0;
    var raf = 0;

    function frame() {
      var scene = SCENES[sceneName] || SCENES.talk;
      var built = scene.build(t);
      var accent = scene.accent;
      var d = img.data;
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          var dist = built.sdf(x, y);
          var inside = clamp(-dist / 12, 0, 1);
          var glow = Math.exp(-Math.max(dist, 0) / 18) * 0.5;
          var a = clamp(inside * 0.8 + glow * (1 - inside), 0, 1);
          var i = (y * W + x) * 4;
          d[i] = accent[0];
          d[i + 1] = accent[1];
          d[i + 2] = accent[2];
          d[i + 3] = Math.round(a * 235);
        }
      }
      ctx.putImageData(img, 0, 0);
      t += 0.03;
      raf = requestAnimationFrame(frame);
    }

    canvas.width = W;
    canvas.height = H;
    frame();

    return {
      scene: function (name) { if (SCENES[name]) sceneName = name; },
      current: function () { return sceneName; },
      source: function () {
        var scene = SCENES[sceneName] || SCENES.talk;
        return { file: scene.file, code: scene.build(t).source };
      },
      stop: function () { cancelAnimationFrame(raf); },
    };
  }

  window.VaaniSDF = { create: create, scenes: SCENES };
})();
