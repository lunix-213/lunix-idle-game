/* Canvas renderer: draws the battle simulation (LX.Sim) - dual-orientation battlefield (landscape
   desktop & vertical portrait mobile with Castle + Heroes on top and Enemies marching from bottom),
   multi-tier architectural fortress with 13 evolving facilities, crisp enemy sprites, hero portrait
   medallions, motion-trailed projectiles, layered attack/skill VFX, and juicy damage numbers. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var U = LX.Util, D = LX.D, ST = LX.Stats, AS = LX.Assets;
  var R = LX.Renderer = {};
  var canvas = null, ctx = null, W = 1, H = 1, dpr = 1;
  var portrait = false, u = 10, ox = 0, gap = 40, yC = 100, wallY = 180, spawnY = 600, laneW = 90;
  var t = 0;
  var q = { scale: 1, maxDpr: 2, particles: 1, anim: 1, glow: true, perf: false, shake: true, nums: true, detail: 2 };
  var cache = {};
  var zone = { key: null, prev: null, fade: 1 };
  var amb = [], sparks = [], localFx = [], flash = { a: 0, c: '#fff' };
  var wallRipple = 0;
  var FONT = '"Segoe UI Variable Display", "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
  var AMB = {
    borderlands: { c: ['#ffd89a', '#ff8a8a', '#b6dcff'], rise: -11, fall: 0 },
    ember_woods: { c: ['#ff9a4a', '#ffd34a', '#ff5a36'], rise: -30, fall: 0 },
    miasma_marsh: { c: ['#7ef5b5', '#6fd8ff', '#a8ff8a'], rise: -10, fall: 0 },
    frostveil: { c: ['#eef7ff', '#bfe6ff', '#d4c4ff'], rise: 0, fall: 24 },
    abyss_rift: { c: ['#d088ff', '#7a6bff', '#ff80d5'], rise: -18, fall: 0 },
    dragon_caldera: { c: ['#ff683a', '#ffc94a', '#ff3d2e'], rise: -36, fall: 0 }
  };

  /* ---------------- dual-orientation coordinate projection ---------------- */
  /* Landscape: wx (-5..96) left -> right, row (0..2) top -> bottom.
     Portrait : wx (-5..96) bottom -> top (wall & castle at top, enemies march upward), row (0..2) left -> right. */
  function SX(wx, row) {
    if (!portrait) return ox + wx * u;
    return W * 0.5 + ((row == null ? 1 : row) - 1) * laneW;
  }
  function SY(wx, row) {
    if (!portrait) return yC + ((row == null ? 1 : row) - 1) * gap;
    var norm = (wx + 5) / 101;
    return spawnY - norm * (spawnY - wallY);
  }
  function X(wx) { return SX(wx, 1); }
  function Y(row) { return SY(50, row); }

  /* Visual hero placement: prevents portrait medallion overlap when 4-5 heroes deploy together */
  function heroWorldPos(h) {
    var wx = h.x, row = h.row;
    if (!portrait) {
      /* Spread melee front (73..81 -> 62..74) and ranged back (85..94 -> 79..91) cleanly without overlap */
      if (h.melee) {
        var mCol = Math.max(0, Math.round((h.x - 73) / 4));
        wx = 62.5 + mCol * 6.0 + (row === 1 ? -1.8 : 1.0);
      } else {
        var colIdx = Math.max(0, Math.round((h.x - 85) / 3));
        wx = 79.8 + colIdx * 5.2 + (row === 1 ? -1.2 : 1.0);
        wx = Math.min(91.8, wx);
      }
      return { x: SX(wx, row), y: SY(wx, row) + (row - 1) * 0.7 * u, wx: wx, row: row };
    } else {
      /* Portrait: wall at wx=96 (top). Place ranged below wall (wx=85..74), melee forward (wx=66..52) */
      var pwx;
      if (h.melee) {
        var mIdx = Math.max(0, Math.round((h.x - 73) / 4));
        pwx = 66 - mIdx * 13 + (row === 1 ? -3 : 2);
      } else {
        var rIdx = Math.max(0, Math.round((h.x - 85) / 3));
        pwx = 85 - rIdx * 11 + (row === 1 ? -2 : 2);
      }
      return { x: SX(pwx, row), y: SY(pwx, row), wx: pwx, row: row };
    }
  }

  /* ---------------- low-level drawing primitives ---------------- */
  function col(c, a) {
    if (!c) c = '#ffffff';
    if (c.charAt(0) === '#') c = parseInt(c.slice(1, 3), 16) + ',' + parseInt(c.slice(3, 5), 16) + ',' + parseInt(c.slice(5, 7), 16);
    return 'rgba(' + c + ',' + a + ')';
  }
  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, r), 0, 6.2832); }
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function poly(pts, close) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close !== false) ctx.closePath();
  }
  function star(x, y, n, r1, r2, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1;
      if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function glow(x, y, r, c, a) {
    if (r <= 0.5 || a <= 0.005) return;
    if (q.glow) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
      g.addColorStop(0, col(c, a)); g.addColorStop(0.42, col(c, a * 0.42)); g.addColorStop(1, col(c, 0));
      ctx.fillStyle = g;
    } else ctx.fillStyle = col(c, a * 0.28);
    circle(x, y, r); ctx.fill();
  }
  function lin(x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function ready(img) { return !!(img && img.complete && img.naturalWidth > 0); }
  function silhouette(key, color) {
    var ck = key + '|' + color;
    if (cache[ck]) return cache[ck];
    var img = AS.img(key);
    if (!ready(img)) return null;
    var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    cache[ck] = c; return c;
  }
  function face(id) {
    var ck = 'face|' + id, key = 'hero/' + id;
    if (cache[ck]) return cache[ck];
    var img = AS.img(key);
    if (!ready(img)) return null;
    var S = 144, c = document.createElement('canvas'); c.width = c.height = S;
    var g = c.getContext('2d'), iw = img.naturalWidth, side = iw * 0.48;
    g.drawImage(img, iw * 0.26, img.naturalHeight * 0.06, side, side, 0, 0, S, S);
    g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 6.2832); g.fill();
    cache[ck] = c; return c;
  }
  function easeOut(p) { return 1 - (1 - p) * (1 - p); }
  function easeOutBack(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }

  /* ---------------- setup & resize ---------------- */
  R.init = function (cv) { canvas = cv; ctx = cv.getContext('2d'); R.resize(); };
  R.resize = function () {
    if (!canvas) return;
    W = Math.max(1, root.innerWidth || 1); H = Math.max(1, root.innerHeight || 1);
    dpr = Math.min(root.devicePixelRatio || 1, q.maxDpr) * q.scale;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    portrait = (H > W * 1.06 && W <= 760);
    if (!portrait) {
      u = Math.max(W / 118, H / 96);
      ox = W - 110.2 * u;
      gap = Math.min(4.7 * u, H * 0.082);
      yC = H * 0.725;
      wallY = yC; spawnY = yC; laneW = gap;
    } else {
      /* Vertical mobile battlefield: Castle + Wall at top beneath HUD, Heroes below wall, Enemies march up from bottom */
      var topSafe = Math.max(142, H * 0.172);
      var botSafe = Math.max(146, H * 0.178);
      wallY = topSafe + Math.max(98, H * 0.128);
      spawnY = H - botSafe;
      u = Math.max(7.5, Math.min(W / 32, (spawnY - wallY) / 46));
      laneW = Math.min(W * 0.285, 11.2 * u);
      ox = 0; gap = laneW; yC = (wallY + spawnY) * 0.5;
    }
    initAmbient();
  };
  R.applySettings = function (s) {
    var g = { low: 0.65, medium: 0.85, high: 1, ultra: 1 }[s.graphics] || 1;
    q.detail = { low: 0, medium: 1, high: 2, ultra: 3 }[s.graphics] || 2;
    q.maxDpr = s.graphics === 'ultra' ? 3 : 2;
    q.scale = s.performance ? Math.min(g, 0.75) : g;
    q.particles = (s.particles || 0) / 100;
    q.anim = s.animation === 'low' ? 0 : 1;
    q.perf = !!s.performance;
    q.glow = !q.perf && s.graphics !== 'low';
    q.shake = !!s.screenShake && q.anim === 1;
    q.nums = !!s.damageNumbers;
    R.resize();
  };
  R.world = function () { return { u: u, ox: ox, gap: gap, yC: yC, portrait: portrait, wallY: wallY, spawnY: spawnY, laneW: laneW, X: X, Y: Y, SX: SX, SY: SY }; };

  /* ---------------- ambient particles & local renderer VFX ---------------- */
  function initAmbient() {
    amb.length = 0;
    if (q.perf) return;
    var n = Math.round((q.detail === 0 ? 12 : q.detail === 1 ? 26 : q.detail === 2 ? 48 : 74) * q.particles * Math.min(1.5, (W * H) / (1280 * 720)));
    while (amb.length < n) amb.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.3, p: Math.random() * 6.28, c: Math.floor(Math.random() * 3), a: 0.22 + Math.random() * 0.52 });
  }
  function drawAmbient(dt, zid) {
    var z = AMB[zid] || AMB.borderlands, i, p, mv = q.anim && !q.perf;
    for (i = 0; i < amb.length; i++) {
      p = amb[i];
      if (mv) {
        p.p += dt * 1.5;
        p.y += (z.rise + z.fall) * dt * (0.5 + p.r * 0.28);
        p.x += Math.sin(p.p) * 11 * dt;
        if (p.y < -8) { p.y = H + 8; p.x = Math.random() * W; } else if (p.y > H + 8) { p.y = -8; p.x = Math.random() * W; }
      }
      var al = p.a * (0.62 + 0.38 * Math.sin(p.p * 1.8));
      var cc = z.c[p.c % z.c.length];
      if (q.glow && p.r > 1.7) glow(p.x, p.y, p.r * 3.1, cc, al * 0.45);
      ctx.globalAlpha = al;
      ctx.fillStyle = cc;
      circle(p.x, p.y, p.r); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function addSparksXY(x, y, n, colors, spread, grav) {
    if (q.particles <= 0 || q.perf) return;
    var max = Math.round(320 * q.particles);
    for (var i = 0; i < n; i++) {
      if (sparks.length >= max) sparks.shift();
      var a = Math.random() * 6.2832, sp = (spread || 75) * (0.35 + Math.random() * 0.9);
      sparks.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (grav === 0 ? 0 : 42),
        r: 1.1 + Math.random() * 2.4, c: colors[Math.floor(Math.random() * colors.length)],
        life: 0.32 + Math.random() * 0.45, max: 0.77, grav: grav == null ? 210 : grav,
        tail: Math.random() > 0.45
      });
    }
  }
  function addSparks(wx, row, n, colors, spread) {
    addSparksXY(SX(wx, row), SY(wx, row) - (portrait ? 0.8 : 1.5) * u, n, colors, spread);
  }
  function addLocalFx(o) {
    if (q.perf && localFx.length > 20) return;
    if (localFx.length > 90) localFx.shift();
    o.t0 = o.t;
    localFx.push(o);
  }
  function drawSparks(dt) {
    var i, p;
    for (i = sparks.length - 1; i >= 0; i--) {
      p = sparks[i]; p.life -= dt;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      var px = p.x, py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
      var al = Math.min(1, p.life / 0.25);
      ctx.globalAlpha = al;
      if (p.tail && q.detail >= 1) {
        ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(1, p.r * 0.9); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px - p.vx * 0.025, py - p.vy * 0.025); ctx.lineTo(p.x, p.y); ctx.stroke();
      } else {
        ctx.fillStyle = p.c; circle(p.x, p.y, p.r); ctx.fill();
      }
    }
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  }
  function drawLocalFx(dt) {
    var i, f, p, x, y, r;
    for (i = localFx.length - 1; i >= 0; i--) {
      f = localFx[i]; f.t -= dt;
      if (f.t <= 0) { localFx.splice(i, 1); continue; }
      p = 1 - f.t / f.t0;
      x = f.sx != null ? f.sx : SX(f.wx, f.row);
      y = f.sy != null ? f.sy : SY(f.wx, f.row);
      if (f.type === 'skillBurst') {
        r = (2.1 + easeOut(p) * 4.4) * u;
        var cy = y - (portrait ? 0 : 2.1 * u);
        glow(x, cy, r * 1.25, f.c, 0.55 * (1 - p));
        ctx.strokeStyle = col(f.c, 0.92 * (1 - p));
        ctx.lineWidth = Math.max(2, 0.34 * u * (1 - p));
        circle(x, cy, r); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - p)) + ')';
        ctx.lineWidth = Math.max(1, 0.12 * u * (1 - p));
        star(x, cy, 6, r * 0.85, r * 0.42, t * 4 + p * 2.5); ctx.stroke();
        if (f.label && q.detail >= 2 && !q.perf) {
          var sfs = Math.max(10, (portrait ? 0.82 : 0.9) * u);
          ctx.font = '800 ' + sfs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.globalAlpha = Math.min(1, (1 - p) * 2.2);
          var ly2 = cy - (2.4 + p * 1.4) * u;
          ctx.lineWidth = Math.max(2, sfs * 0.2); ctx.strokeStyle = 'rgba(5,8,20,0.88)'; ctx.strokeText(f.label, x, ly2);
          ctx.fillStyle = f.c; ctx.fillText(f.label, x, ly2);
          ctx.globalAlpha = 1;
        }
      } else if (f.type === 'bossPhase') {
        r = (3 + easeOut(p) * 16) * u;
        glow(x, y - 1.5 * u, r * 1.1, '#ff4d6d', 0.45 * (1 - p));
        ctx.strokeStyle = 'rgba(255,95,120,' + (0.9 * (1 - p)) + ')';
        ctx.lineWidth = Math.max(3, 0.55 * u * (1 - p));
        circle(x, y - 1.5 * u, r); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,220,130,' + (0.7 * (1 - p)) + ')';
        ctx.lineWidth = Math.max(1.5, 0.2 * u * (1 - p));
        circle(x, y - 1.5 * u, r * 0.72); ctx.stroke();
      } else if (f.type === 'muzzle') {
        r = (0.7 + easeOut(p) * 2.1) * u;
        ctx.fillStyle = 'rgba(220,226,240,' + (0.38 * (1 - p)) + ')';
        circle(f.sx + f.dx * p * 2.4 * u, f.sy + f.dy * p * 2.4 * u - p * 0.8 * u, r); ctx.fill();
      }
    }
  }
  function elemColors(e) {
    var c = (D.ELEM[e] || D.ELEM.neutral).color;
    return [c, '#ffffff', '#ffe9a0', c];
  }

  /* ---------------- background & battleground corridor ---------------- */
  function drawCover(img, alpha) {
    if (!ready(img)) return false;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var sc = Math.max(W / iw, H / ih), dw = iw * sc, dh = ih * sc;
    ctx.globalAlpha = alpha;
    if (!portrait) {
      ctx.drawImage(img, (W - dw) / 2, H - dh, dw, dh);
    } else {
      /* On mobile portrait, anchor the HD scene cleanly so the sky frames the top Castle and the central battle corridor runs top-to-bottom */
      ctx.drawImage(img, (W - dw) / 2, (H - dh) * 0.52, dw, dh);
    }
    ctx.globalAlpha = 1;
    return true;
  }
  function zoneKey(s) {
    if (s.mode === 'boss') return 'dragon_caldera';
    var z = (s.info && s.info.zone) || D.zoneForWave(s.wave);
    return z.id;
  }
  R.zoneKey = zoneKey;
  function drawBg(s, dt) {
    var zk = zoneKey(s), bg;
    if (zk !== zone.key) { zone.prev = zone.key; zone.key = zk; zone.fade = 0; initAmbient(); }
    zone.fade = Math.min(1, zone.fade + dt * 1.25);
    ctx.fillStyle = '#070a14'; ctx.fillRect(0, 0, W, H);
    if (zone.prev && zone.fade < 1) drawCover(AS.img('zone/' + zone.prev), 1);
    bg = drawCover(AS.img('zone/' + zk), zone.fade);
    if (!bg) { ctx.fillStyle = lin(0, 0, 0, H, [[0, '#0f1738'], [0.6, '#1e1c48'], [1, '#14132c']]); ctx.fillRect(0, 0, W, H); }
    if (s.mode === 'main') for (var i = 0; i < D.ZONES.length; i++) if (D.ZONES[i].min > s.wave) { AS.img('zone/' + D.ZONES[i].id); break; }
    return zk;
  }
  function drawGround(s) {
    var i;
    if (!portrait) {
      var top = SY(0, 0) - gap * 0.72, bot = SY(0, 2) + gap * 0.85;
      ctx.fillStyle = lin(0, top, 0, bot, [[0, 'rgba(6,9,22,0)'], [0.45, 'rgba(6,9,22,0.22)'], [1, 'rgba(5,7,18,0.52)']]);
      ctx.fillRect(0, top, W, bot - top);
      if (q.detail >= 1) {
        ctx.lineWidth = Math.max(1, u * 0.06);
        ctx.strokeStyle = 'rgba(210,225,255,0.065)';
        for (i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(SX(-8, i), SY(-8, i) + u * 0.45); ctx.lineTo(SX(95, i), SY(95, i) + u * 0.45); ctx.stroke();
        }
      }
    } else {
      /* Portrait vertical corridor shading + subtle 3-lane guides */
      var cLeft = W * 0.5 - laneW * 1.55, cW = laneW * 3.1;
      ctx.fillStyle = lin(0, wallY, 0, spawnY, [[0, 'rgba(6,9,22,0.34)'], [0.5, 'rgba(6,9,22,0.18)'], [1, 'rgba(6,9,22,0.38)']]);
      ctx.fillRect(cLeft, wallY, cW, spawnY - wallY + 40);
      if (q.detail >= 1) {
        ctx.strokeStyle = 'rgba(210,225,255,0.075)';
        ctx.lineWidth = 1;
        for (i = 0; i < 3; i++) {
          var lx = SX(0, i);
          ctx.beginPath(); ctx.moveTo(lx, wallY + 6); ctx.lineTo(lx, spawnY + 10); ctx.stroke();
        }
      }
    }
  }

  /* ---------------- architectural multi-tier fortress (Landscape + Portrait) ---------------- */
  function stoneBlock(x, y, w, h, cLight, cMid, cDark, courses) {
    ctx.fillStyle = lin(x, 0, x + w, 0, [[0, cLight], [0.52, cMid], [1, cDark]]);
    ctx.fillRect(x, y, w, h);
    /* Top bevel rim */
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, y, w, Math.max(1, h * 0.04));
    if (q.detail >= 1 && courses > 0) {
      ctx.strokeStyle = 'rgba(8,10,20,0.38)';
      ctx.lineWidth = 1;
      var ch = h / courses, r, cx2, cols = Math.max(2, Math.round(w / Math.max(6, ch * 1.5)));
      for (r = 1; r < courses; r++) {
        var ry = y + r * ch;
        ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
      }
      if (q.detail >= 2) {
        ctx.strokeStyle = 'rgba(8,10,20,0.22)';
        for (r = 0; r < courses; r++) {
          var off = (r % 2) * (w / cols * 0.5);
          for (var c2 = 1; c2 < cols; c2++) {
            cx2 = x + off + c2 * (w / cols);
            if (cx2 > x + 2 && cx2 < x + w - 2) {
              ctx.beginPath(); ctx.moveTo(cx2, y + r * ch); ctx.lineTo(cx2, y + (r + 1) * ch); ctx.stroke();
            }
          }
        }
      }
    }
  }
  function merlons(x, y, w, n, h, cTop, cSide) {
    var step = w / n, mw = step * 0.58;
    for (var i = 0; i < n; i++) {
      var mx = x + i * step + (step - mw) * 0.5;
      ctx.fillStyle = cTop;
      ctx.fillRect(mx, y - h, mw, h);
      ctx.fillStyle = cSide || 'rgba(0,0,0,0.25)';
      ctx.fillRect(mx + mw * 0.7, y - h, mw * 0.3, h);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(mx, y - h, mw, Math.max(1, h * 0.16));
    }
  }
  function archWindow(wx, wy, rw, rh, litColor, glowOn) {
    if (glowOn && q.glow) glow(wx, wy + rh * 0.35, rw * 3.4, litColor, 0.34);
    ctx.fillStyle = '#0c1020';
    ctx.beginPath(); ctx.moveTo(wx - rw * 1.25, wy + rh); ctx.lineTo(wx - rw * 1.25, wy);
    ctx.arc(wx, wy, rw * 1.25, Math.PI, 0); ctx.lineTo(wx + rw * 1.25, wy + rh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = litColor;
    ctx.beginPath(); ctx.moveTo(wx - rw, wy + rh - 1); ctx.lineTo(wx - rw, wy);
    ctx.arc(wx, wy, rw, Math.PI, 0); ctx.lineTo(wx + rw, wy + rh - 1); ctx.closePath(); ctx.fill();
    /* Cross mullion */
    ctx.strokeStyle = 'rgba(20,16,32,0.55)'; ctx.lineWidth = Math.max(0.8, rw * 0.24);
    ctx.beginPath(); ctx.moveTo(wx, wy - rw); ctx.lineTo(wx, wy + rh); ctx.moveTo(wx - rw, wy + rh * 0.35); ctx.lineTo(wx + rw, wy + rh * 0.35); ctx.stroke();
  }
  function pennant(x, y, len, color, dir, goldTrim) {
    ctx.strokeStyle = '#e6c978'; ctx.lineWidth = Math.max(1.2, u * 0.08);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - len); ctx.stroke();
    ctx.fillStyle = '#ffe8a3'; circle(x, y - len, Math.max(1.4, u * 0.11)); ctx.fill();
    var wv1 = q.anim ? Math.sin(t * 5.2 + x * 0.15) * 0.11 : 0;
    var wv2 = q.anim ? Math.cos(t * 6.4 + x * 0.2) * 0.14 : 0;
    var fw = len * 0.72 * dir, fh = len * 0.34;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - len * 0.96);
    ctx.quadraticCurveTo(x + fw * 0.5, y - len * 0.96 + wv1 * len, x + fw, y - len * 0.86 + wv2 * len);
    ctx.lineTo(x + fw * 0.78, y - len * 0.76 + wv2 * len * 0.7);
    ctx.lineTo(x + fw, y - len * 0.64 + wv2 * len);
    ctx.quadraticCurveTo(x + fw * 0.5, y - len * 0.62 + wv1 * len, x, y - len * 0.62);
    ctx.closePath(); ctx.fill();
    if (goldTrim) {
      ctx.strokeStyle = 'rgba(255,232,160,0.7)'; ctx.lineWidth = Math.max(0.8, u * 0.045); ctx.stroke();
    }
  }
  function drawTorch(x, y, sc) {
    var flick = q.anim ? 0.85 + 0.22 * Math.sin(t * 14 + x * 0.7) : 1;
    if (q.glow) glow(x, y - 0.2 * sc, 1.35 * sc * flick, '#ff9a3c', 0.45);
    ctx.fillStyle = '#ff7a28';
    poly([[x - 0.18 * sc, y], [x, y - 0.55 * sc * flick], [x + 0.18 * sc, y]]); ctx.fill();
    ctx.fillStyle = '#fff0a8';
    poly([[x - 0.09 * sc, y], [x, y - 0.32 * sc * flick], [x + 0.09 * sc, y]]); ctx.fill();
  }
  function drawTowerById(s, id) {
    for (var k = 0; k < s.towers.length; k++) if (s.towers[k].id === id) return s.towers[k];
    return null;
  }

  /* ---- LANDSCAPE FORTRESS (Right side of battlefield) ---- */
  function drawWallLandscape(s, yG, hFrac) {
    var lv = s.state.fortress.wall || 0, stoneW = lv > 0;
    var x0 = SX(94.8, 1), x1 = SX(97.7, 1), w = x1 - x0, i;
    var h = stoneW ? (4.8 + Math.min(lv, 16) * 0.28) * u : 3.8 * u, top = yG - h;

    /* Shadow cast left onto ground */
    if (!q.perf) {
      ctx.fillStyle = lin(x0 - 2.2 * u, 0, x0, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.42)']]);
      ctx.fillRect(x0 - 2.2 * u, yG - 0.35 * u, 2.2 * u, 0.7 * u);
    }
    if (stoneW) {
      stoneBlock(x0, top, w, h, '#677494', '#3f4966', '#21273b', 4 + Math.min(4, Math.floor(lv / 4)));
      /* Stone plinth base */
      stoneBlock(x0 - 0.22 * u, yG - 0.75 * u, w + 0.35 * u, 0.75 * u, '#525d78', '#2e364d', '#191e2e', 1);
      /* Cornice ledge + merlons */
      ctx.fillStyle = '#7b88ab'; ctx.fillRect(x0 - 0.18 * u, top - 0.12 * u, w + 0.3 * u, 0.26 * u);
      merlons(x0 - 0.1 * u, top - 0.12 * u, w + 0.16 * u, 3 + Math.min(5, Math.floor(lv / 3)), 0.56 * u, '#7784a6', '#2b3248');
      /* Tier gold inlay + arcane protection runes */
      if (lv >= 6) {
        ctx.fillStyle = lin(x0, 0, x1, 0, [[0, '#fff0b3'], [0.5, '#e2b042'], [1, '#8c631a']]);
        ctx.fillRect(x0, top + 0.55 * u, w, 0.24 * u);
      }
      if (lv >= 12) {
        var rPulse = 0.55 + 0.35 * Math.sin(t * 3.5);
        for (i = 0; i < 3; i++) {
          var ry = top + h * (0.28 + i * 0.22);
          glow(x0 + w * 0.38, ry, 0.75 * u, '#6ad8ff', 0.45 * rPulse);
          ctx.fillStyle = col('#bfefff', 0.85 * rPulse);
          poly([[x0 + w * 0.38, ry - 0.24 * u], [x0 + w * 0.52, ry], [x0 + w * 0.38, ry + 0.24 * u], [x0 + w * 0.24, ry]]); ctx.fill();
        }
      }
      /* Shimmering defensive barrier along wall face at high wall levels or on hit */
      if ((lv >= 10 && hFrac > 0.35) || wallRipple > 0) {
        var ba = (lv >= 10 ? 0.16 + 0.06 * Math.sin(t * 3) : 0) + wallRipple * 0.45;
        ctx.strokeStyle = col('#7dd3fc', Math.min(0.85, ba * 2.2));
        ctx.lineWidth = Math.max(1.5, 0.16 * u);
        ctx.beginPath(); ctx.moveTo(x0 - 0.35 * u, yG); ctx.quadraticCurveTo(x0 - 0.85 * u, top + h * 0.5, x0 - 0.3 * u, top - 0.8 * u); ctx.stroke();
        ctx.fillStyle = lin(x0 - 1.1 * u, 0, x0, 0, [[0, 'rgba(125,211,252,0)'], [1, col('#7dd3fc', Math.min(0.4, ba))]]);
        ctx.fillRect(x0 - 1.1 * u, top - 0.6 * u, 1.1 * u, h + 0.6 * u);
      }
      if (lv >= 3) pennant(x0 + w * 0.52, top - 0.62 * u, 1.85 * u, lv >= 12 ? '#e0b040' : '#c83a4b', -1, lv >= 8);
      drawTorch(x0 + 0.15 * u, top + 0.15 * u, u * 0.72);
    } else {
      /* Wooden palisade with sharpened stakes and iron crossbar */
      ctx.fillStyle = lin(x0, 0, x1, 0, [[0, '#a87d4c'], [0.55, '#724e2a'], [1, '#3c2714']]);
      for (i = 0; i < 6; i++) {
        var lx = x0 + (i + 0.5) * w / 6, lw = w / 6 * 0.88;
        poly([[lx - lw / 2, yG], [lx - lw / 2, top + 0.38 * u], [lx, top - 0.25 * u], [lx + lw / 2, top + 0.38 * u], [lx + lw / 2, yG]]); ctx.fill();
      }
      ctx.fillStyle = '#4a321a'; ctx.fillRect(x0 - 0.08 * u, top + h * 0.28, w + 0.16 * u, 0.32 * u);
      ctx.fillRect(x0 - 0.08 * u, top + h * 0.68, w + 0.16 * u, 0.32 * u);
    }
    /* Cracks & flames when damaged */
    if (hFrac < 0.6) {
      ctx.strokeStyle = 'rgba(8,8,16,0.82)'; ctx.lineWidth = Math.max(1.2, u * 0.1);
      poly([[x0 + w * 0.24, top + 0.2 * u], [x0 + w * 0.48, top + h * 0.36], [x0 + w * 0.32, top + h * 0.66], [x0 + w * 0.54, top + h * 0.88]], false); ctx.stroke();
    }
    if (hFrac < 0.3) {
      for (i = 0; i < 3; i++) drawTorch(x0 + w * (0.22 + i * 0.28), top - 0.05 * u, u * 0.95);
    }

    /* Wall-mounted Archer & Cannon emplacements */
    var twA = drawTowerById(s, 'archer');
    if (twA) {
      var ax = x0 + w * 0.28, asc = 1 + Math.min(0.45, ((s.state.fortress.archer || 1) - 1) * 0.04);
      ctx.fillStyle = '#6b4c35'; ctx.fillRect(ax - 0.95 * u * asc, top - 0.45 * u, 1.9 * u * asc, 0.36 * u);
      ctx.fillStyle = '#4a3322'; ctx.fillRect(ax - 0.85 * u * asc, top - 1.35 * u * asc, 0.16 * u, 0.95 * u * asc);
      ctx.fillStyle = '#2d3752'; poly([[ax - 1.05 * u * asc, top - 1.3 * u * asc], [ax, top - 1.95 * u * asc], [ax + 1.05 * u * asc, top - 1.3 * u * asc]]); ctx.fill();
      /* Archer silhouette + gleaming longbow */
      ctx.fillStyle = '#1b1d30'; circle(ax, top - 0.95 * u * asc, 0.28 * u * asc); ctx.fill();
      ctx.fillRect(ax - 0.18 * u, top - 0.72 * u, 0.36 * u, 0.45 * u);
      ctx.strokeStyle = '#f0c869'; ctx.lineWidth = Math.max(1.4, u * 0.08);
      ctx.beginPath(); ctx.arc(ax - 0.38 * u, top - 0.85 * u, 0.44 * u * asc, 1.15, 4.3); ctx.stroke();
      if (twA.flash > 0) {
        glow(ax - 0.75 * u, top - 0.88 * u, 1.45 * u, '#ffe9a0', 0.85);
        ctx.strokeStyle = '#fff8d6'; ctx.lineWidth = Math.max(1.5, u * 0.09);
        ctx.beginPath(); ctx.moveTo(ax - 0.4 * u, top - 0.88 * u); ctx.lineTo(ax - 1.7 * u, top - 0.88 * u); ctx.stroke();
      }
    }
    var twC = drawTowerById(s, 'cannon');
    if (twC) {
      var cx = x0 + w * 0.72, recoil = twC.flash > 0 ? Math.min(1, twC.flash / 0.18) * 0.42 * u : 0;
      /* Carriage & wheel */
      ctx.fillStyle = '#5a3d28'; rr(cx - 0.72 * u, top - 0.72 * u, 1.44 * u, 0.48 * u, 0.12 * u); ctx.fill();
      ctx.fillStyle = '#2b2438'; circle(cx - 0.35 * u, top - 0.25 * u, 0.32 * u); ctx.fill();
      ctx.strokeStyle = '#c89b44'; ctx.lineWidth = Math.max(1, u * 0.06); circle(cx - 0.35 * u, top - 0.25 * u, 0.32 * u); ctx.stroke();
      /* Barrel with brass bands + recoil */
      ctx.save(); ctx.translate(cx - 0.18 * u + recoil, top - 0.72 * u); ctx.rotate(-0.24);
      ctx.fillStyle = lin(0, -0.28 * u, 0, 0.28 * u, [[0, '#59607a'], [0.45, '#2b2f45'], [1, '#151828']]);
      rr(-1.35 * u, -0.28 * u, 1.55 * u, 0.56 * u, 0.14 * u); ctx.fill();
      ctx.fillStyle = '#e0b040'; ctx.fillRect(-1.28 * u, -0.3 * u, 0.16 * u, 0.6 * u); ctx.fillRect(-0.48 * u, -0.29 * u, 0.14 * u, 0.58 * u);
      ctx.restore();
      if (twC.flash > 0) {
        var mx = cx - 1.58 * u + recoil, my = top - 1.04 * u;
        glow(mx, my, 1.9 * u, '#ff8f32', 0.9);
        ctx.fillStyle = '#fff5cc'; star(mx, my, 6, 0.65 * u, 0.24 * u, t * 18); ctx.fill();
      }
    }
  }

  function drawMagicTowerLandscape(s, yG, wx, lv) {
    var bx = SX(wx, 1), h = (7.2 + Math.min(14, lv) * 0.3) * u, w = 2.25 * u, top = yG - h;
    stoneBlock(bx - w * 0.66, yG - 0.65 * u, w * 1.32, 0.65 * u, '#7d8ab0', '#485378', '#252c48', 1);
    /* Tapered arcane stone spire */
    ctx.fillStyle = lin(bx - w / 2, 0, bx + w / 2, 0, [[0, '#6a78ad'], [0.55, '#3e4776'], [1, '#202648']]);
    poly([[bx - w * 0.52, yG - 0.6 * u], [bx - w * 0.35, top + 1.45 * u], [bx + w * 0.35, top + 1.45 * u], [bx + w * 0.52, yG - 0.6 * u]]); ctx.fill();
    /* Glowing vertical rune strip */
    ctx.strokeStyle = col('#7dd3fc', 0.55 + 0.25 * Math.sin(t * 3.2)); ctx.lineWidth = Math.max(1.2, u * 0.08);
    ctx.beginPath(); ctx.moveTo(bx, yG - 1.4 * u); ctx.lineTo(bx, top + 2.1 * u); ctx.stroke();
    /* Crown balcony & prongs */
    ctx.fillStyle = '#2d255e'; poly([[bx - w * 0.56, top + 1.48 * u], [bx - w * 0.42, top + 0.72 * u], [bx + w * 0.42, top + 0.72 * u], [bx + w * 0.56, top + 1.48 * u]]); ctx.fill();
    ctx.fillStyle = '#d8b25c'; ctx.fillRect(bx - w * 0.5, top + 1.35 * u, w, 0.16 * u);
    /* Levitating faceted crystal + orbiting rune rings */
    var tw = drawTowerById(s, 'magic');
    var pulse = tw && tw.flash > 0 ? 1.55 : 1 + 0.1 * Math.sin(t * 3.5);
    var cy = top - 0.15 * u + (q.anim ? Math.sin(t * 3) * 0.22 * u : 0);
    glow(bx, cy, 2.2 * u * pulse, '#60d5ff', 0.58);
    if (q.detail >= 1) {
      ctx.save(); ctx.translate(bx, cy); ctx.rotate(q.anim ? t * 1.4 : 0);
      ctx.strokeStyle = col('#a5e8ff', 0.65); ctx.lineWidth = Math.max(1, u * 0.06);
      ctx.beginPath(); ctx.ellipse(0, 0, 1.08 * u * pulse, 0.38 * u * pulse, 0.35, 0, 6.2832); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 1.08 * u * pulse, 0.38 * u * pulse, -0.35, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#9ce7ff';
    poly([[bx, cy - 0.82 * u * pulse], [bx + 0.42 * u * pulse, cy], [bx, cy + 0.72 * u * pulse], [bx - 0.42 * u * pulse, cy]]); ctx.fill();
    ctx.fillStyle = '#ffffff';
    poly([[bx, cy - 0.55 * u * pulse], [bx + 0.18 * u * pulse, cy], [bx, cy + 0.42 * u * pulse], [bx - 0.12 * u * pulse, cy]]); ctx.fill();
  }

  function drawWatchtowerLandscape(s, yG, wx, lv) {
    var bx = SX(wx, 1), h = (8.8 + Math.min(16, lv) * 0.36) * u, w = 1.5 * u, top = yG - h;
    /* Sweeping volumetric spotlight */
    if (q.glow && lv > 0) {
      var sweep = q.anim ? Math.sin(t * 0.9) * 2.4 * u : 0;
      ctx.fillStyle = lin(bx, top + 1.8 * u, bx - 13 * u, top + 6 * u + sweep, [[0, 'rgba(255,236,158,0.22)'], [0.65, 'rgba(255,236,158,0.06)'], [1, 'rgba(255,236,158,0)']]);
      poly([[bx - 0.2 * u, top + 1.8 * u], [bx - 13.5 * u, top + 3.2 * u + sweep], [bx - 13.5 * u, top + 7.4 * u + sweep]]); ctx.fill();
    }
    stoneBlock(bx - w * 0.34, top + 1.7 * u, w * 0.68, h - 1.7 * u, '#665c80', '#40385a', '#241f38', 5);
    /* Lantern cabin */
    stoneBlock(bx - w * 0.64, top + 1.45 * u, w * 1.28, 1.15 * u, '#594c78', '#392f54', '#221b36', 1);
    ctx.fillStyle = '#2d224f'; poly([[bx - w * 0.85, top + 1.48 * u], [bx, top + 0.35 * u], [bx + w * 0.85, top + 1.48 * u]]); ctx.fill();
    ctx.strokeStyle = '#e6c268'; ctx.lineWidth = Math.max(1, u * 0.05); ctx.stroke();
    glow(bx, top + 2.02 * u, 1.25 * u, '#ffe680', 0.68);
    ctx.fillStyle = '#fff7cc'; circle(bx, top + 2.02 * u, 0.28 * u); ctx.fill();
  }

  function drawCastleLandscape(s, yG, lv, hFrac) {
    var cx = SX(104.2, 1), tier = lv >= 20 ? 3 : lv >= 10 ? 2 : 1;
    var w0 = (6.8 + (tier - 1) * 0.9) * u;
    var h = (8.4 + Math.min(24, lv) * 0.56) * u;
    var steps = tier === 1 ? 2 : tier === 2 ? 3 : 4;
    var top = yG, i, k, wi, hi, x, y;
    var roofGrad = function (rx0, rx1, gold) {
      return gold
        ? lin(rx0, 0, rx1, 0, [[0, '#fff4ba'], [0.48, '#e6b441'], [1, '#8c6018']])
        : lin(rx0, 0, rx1, 0, [[0, '#4a649e'], [0.5, '#293963'], [1, '#141c36']]);
    };

    /* Flanking side turrets unlocked at Tier 2+ */
    if (tier >= 2) {
      var fw = w0 * 0.24, fh = h * 0.62;
      for (var side = -1; side <= 1; side += 2) {
        var fx = cx + side * w0 * 0.44 - fw / 2, fy = yG - fh;
        stoneBlock(fx, fy, fw, fh, '#5d6988', '#39425e', '#1e2438', 5);
        merlons(fx - 0.08 * u, fy, fw + 0.16 * u, 3, 0.36 * u, '#7380a3', '#272e44');
        ctx.fillStyle = roofGrad(fx, fx + fw, tier >= 3);
        poly([[fx - fw * 0.18, fy - 0.32 * u], [fx + fw * 0.5, fy - 2.15 * u], [fx + fw * 1.18, fy - 0.32 * u]]); ctx.fill();
        archWindow(fx + fw * 0.5, fy + fh * 0.32, 0.16 * u, 0.48 * u, hFrac < 0.35 ? '#ff9452' : '#ffd978', q.detail >= 2);
        pennant(fx + fw * 0.5, fy - 2.15 * u, 1.35 * u, side < 0 ? '#4a85e0' : '#d63e52', -1, tier >= 3);
      }
    }

    /* Main stepped stone keep */
    for (i = 0; i < steps; i++) {
      wi = w0 * (1 - i * 0.17);
      hi = h * (i === 0 ? 1.45 : 0.95) / (steps + 0.45);
      y = top - hi; x = cx - wi / 2;
      stoneBlock(x, y, wi, hi + 0.3 * u, '#657294', '#3b4561', '#1f2538', 3 + (i === 0 ? 2 : 0));
      /* Buttress pillars on ground floor */
      if (i === 0) {
        stoneBlock(x - 0.24 * u, y + hi * 0.22, 0.58 * u, hi * 0.78, '#7583a8', '#465170', '#232940', 3);
        stoneBlock(x + wi - 0.34 * u, y + hi * 0.22, 0.58 * u, hi * 0.78, '#7583a8', '#465170', '#232940', 3);
      }
      /* Gilded cornice on Tier 2+ */
      if (tier >= 2) {
        ctx.fillStyle = lin(x, 0, x + wi, 0, [[0, '#ffefb0'], [0.5, '#d9a438'], [1, '#7a5514']]);
        ctx.fillRect(x - 0.08 * u, y + 0.04 * u, wi + 0.16 * u, (tier >= 3 ? 0.22 : 0.14) * u);
      }
      merlons(x - 0.08 * u, y, wi + 0.16 * u, 4 + i, 0.42 * u, '#7885a8', '#2a3148');
      /* Lit arched windows */
      var wn = i === 0 ? 2 : 1 + (i % 2);
      for (k = 0; k < wn; k++) {
        var wx2 = x + wi * (k + 1) / (wn + 1), wy2 = y + hi * (i === 0 ? 0.36 : 0.46);
        archWindow(wx2, wy2, 0.19 * u, 0.54 * u, hFrac < 0.35 ? '#ff9452' : '#ffe082', q.detail >= 2);
      }
      top = y;
    }

    /* Grand central spire keep + royal roof */
    var kw = w0 * 0.36, kh = h * 0.36, ky = top - kh;
    stoneBlock(cx - kw / 2, ky, kw, kh + 0.2 * u, '#707ea3', '#424c6b', '#22283d', 3);
    merlons(cx - kw / 2 - 0.08 * u, ky, kw + 0.16 * u, 3, 0.36 * u, '#8492b8', '#2c334a');
    /* Stained-glass rose window */
    if (tier >= 2) {
      glow(cx, ky + kh * 0.48, 0.9 * u, tier >= 3 ? '#ffe082' : '#7dd3fc', 0.42);
      ctx.fillStyle = tier >= 3 ? '#fff0a8' : '#9ad8ff'; circle(cx, ky + kh * 0.48, 0.34 * u); ctx.fill();
      ctx.strokeStyle = '#d9a438'; ctx.lineWidth = Math.max(1, u * 0.06); circle(cx, ky + kh * 0.48, 0.34 * u); ctx.stroke();
    }
    var spireH = (tier === 3 ? 3.1 : tier === 2 ? 2.5 : 2.1) * u;
    ctx.fillStyle = roofGrad(cx - kw * 0.75, cx + kw * 0.75, tier >= 3);
    poly([[cx - kw * 0.76, ky - 0.28 * u], [cx, ky - spireH], [cx + kw * 0.76, ky - 0.28 * u]]); ctx.fill();
    ctx.strokeStyle = tier >= 3 ? 'rgba(255,245,190,0.65)' : 'rgba(180,205,255,0.28)'; ctx.lineWidth = Math.max(1, u * 0.05); ctx.stroke();

    /* Tier 3 Celestial Halo + Apex Crystal */
    if (tier >= 3 && q.glow) {
      var haloY = ky - spireH * 0.72;
      glow(cx, haloY, 3.2 * u, '#ffe280', 0.36 + 0.08 * Math.sin(t * 2.4));
      ctx.save(); ctx.translate(cx, haloY); ctx.rotate(q.anim ? t * 0.55 : 0);
      ctx.strokeStyle = 'rgba(255,232,150,0.55)'; ctx.lineWidth = Math.max(1.2, u * 0.07);
      ctx.setLineDash([0.55 * u, 0.3 * u]);
      ctx.beginPath(); ctx.ellipse(0, 0, 2.2 * u, 0.65 * u, 0, 0, 6.2832); ctx.stroke();
      ctx.setLineDash([]); ctx.restore();
    }
    pennant(cx, ky - spireH, 2.1 * u, '#f0c156', -1, true);

    /* Arched portcullis gate + twin warm gate torches */
    var gx = cx - w0 * 0.06, gw = w0 * 0.24, gh = 1.65 * u;
    ctx.fillStyle = '#121022';
    ctx.beginPath(); ctx.moveTo(gx - gw / 2, yG); ctx.lineTo(gx - gw / 2, yG - gh * 0.7);
    ctx.arc(gx, yG - gh * 0.7, gw / 2, Math.PI, 0); ctx.lineTo(gx + gw / 2, yG); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9c7c38'; ctx.lineWidth = Math.max(1, u * 0.055);
    for (i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(gx + i * gw * 0.26, yG); ctx.lineTo(gx + i * gw * 0.26, yG - gh); ctx.stroke();
    }
    drawTorch(gx - gw * 0.72, yG - gh * 0.52, u * 0.72);
    drawTorch(gx + gw * 0.72, yG - gh * 0.52, u * 0.72);

    if (hFrac < 0.5) {
      ctx.strokeStyle = 'rgba(8,8,18,0.8)'; ctx.lineWidth = Math.max(1.4, u * 0.1);
      poly([[cx - w0 * 0.28, yG], [cx - w0 * 0.18, yG - h * 0.45], [cx - w0 * 0.3, yG - h * 0.76]], false); ctx.stroke();
    }
  }

  function drawFortressLandscape(s) {
    var F = s.state.fortress, yG = SY(96, 2) + gap * 0.46, hFrac = s.wall.max ? s.wall.hp / s.wall.max : 1, i;
    /* Barracks tents & Training dummy behind the frontline */
    var slots = s.fac.slots;
    for (i = 0; i < slots; i++) {
      var tx = SX(65.5 + i * 2.15, 0), ty = SY(0, 0) - gap * 0.52;
      ctx.fillStyle = lin(tx - 0.9 * u, 0, tx + 0.9 * u, 0, [[0, '#4c5f8c'], [0.5, '#2f3c5e'], [1, '#182038']]);
      poly([[tx - 0.92 * u, ty], [tx, ty - 1.32 * u], [tx + 0.92 * u, ty]]); ctx.fill();
      ctx.fillStyle = '#0e1324'; poly([[tx - 0.28 * u, ty], [tx, ty - 0.78 * u], [tx + 0.28 * u, ty]]); ctx.fill();
      pennant(tx, ty - 1.32 * u, 0.78 * u, '#f0c156', 1, false);
    }
    if ((F.training || 0) > 0) {
      var dx = SX(61.5, 0), dy = SY(0, 0) - gap * 0.25;
      ctx.strokeStyle = '#7a5532'; ctx.lineWidth = Math.max(2, u * 0.14);
      ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx, dy - 2.1 * u); ctx.moveTo(dx - 0.72 * u, dy - 1.48 * u); ctx.lineTo(dx + 0.72 * u, dy - 1.48 * u); ctx.stroke();
      ctx.fillStyle = '#e2c174'; circle(dx, dy - 1.9 * u, 0.29 * u); ctx.fill();
      ctx.fillStyle = '#5c6680'; ctx.fillRect(dx - 0.24 * u, dy - 1.48 * u, 0.48 * u, 0.62 * u);
    }
    /* Rear guild residence */
    if ((F.residence || 0) > 0) {
      var rx = SX(100.8, 1), rw = 3.2 * u, rh = 2.4 * u;
      stoneBlock(rx - rw / 2, yG - rh, rw, rh, '#8c6d52', '#614734', '#38271c', 2);
      ctx.fillStyle = '#4e2f72'; poly([[rx - rw * 0.6, yG - rh], [rx, yG - rh - 1.25 * u], [rx + rw * 0.6, yG - rh]]); ctx.fill();
      var wn = 1 + Math.min(2, Math.floor(F.residence / 3));
      for (i = 0; i < wn; i++) archWindow(rx - rw * 0.28 + i * rw * 0.28, yG - rh * 0.62, 0.15 * u, 0.38 * u, '#ffe082', false);
    }
    drawWallLandscape(s, yG, hFrac);
    if ((F.magic || 0) > 0) drawMagicTowerLandscape(s, yG, 98.7, F.magic);
    drawCastleLandscape(s, yG, F.castle || 0, hFrac);
    if ((F.watchtower || 0) > 0) drawWatchtowerLandscape(s, yG, 101.9, F.watchtower);
    /* Front courtyard facilities */
    if ((F.blacksmith || 0) > 0) {
      var bx = SX(98.5, 1), by = yG;
      stoneBlock(bx - 0.75 * u, by - 1.25 * u, 1.5 * u, 1.25 * u, '#4a4259', '#2e293d', '#191624', 2);
      ctx.fillStyle = '#201a2c'; poly([[bx - 0.9 * u, by - 1.25 * u], [bx, by - 1.8 * u], [bx + 0.9 * u, by - 1.25 * u]]); ctx.fill();
      drawTorch(bx - 0.2 * u, by - 0.25 * u, u * 0.9);
    }
    if ((F.lab || 0) > 0) {
      var lx = SX(99.8, 1), ly = yG, cr = Math.min(1.5, 0.95 + F.lab * 0.04) * u;
      ctx.fillStyle = 'rgba(80,225,225,0.28)'; ctx.beginPath(); ctx.ellipse(lx, ly, cr, cr * 0.68, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#8ff2ec'; ctx.lineWidth = Math.max(1.2, u * 0.07); ctx.beginPath(); ctx.ellipse(lx, ly, cr, cr * 0.68, 0, Math.PI, 0); ctx.stroke();
      glow(lx, ly - cr * 0.85, cr * 1.15, '#6af0e0', 0.52);
      ctx.fillStyle = '#d4fff8'; poly([[lx, ly - cr * 1.45], [lx + 0.22 * u, ly - cr * 0.9], [lx, ly - cr * 0.4], [lx - 0.22 * u, ly - cr * 0.9]]); ctx.fill();
    }
    if ((F.healing || 0) > 0) {
      var hx = SX(101.2, 1), hy = yG;
      ctx.fillStyle = lin(hx - 1.0 * u, 0, hx + 1.0 * u, 0, [[0, '#f4fbff'], [0.5, '#bce6ce'], [1, '#7ab89a']]);
      poly([[hx - 1.0 * u, hy], [hx, hy - 1.45 * u], [hx + 1.0 * u, hy]]); ctx.fill();
      ctx.fillStyle = '#f43f5e'; ctx.fillRect(hx - 0.24 * u, hy - 0.9 * u, 0.48 * u, 0.16 * u); ctx.fillRect(hx - 0.08 * u, hy - 1.06 * u, 0.16 * u, 0.48 * u);
      if (F.healing >= 3 && q.glow) glow(hx, hy - 1.3 * u, 1.35 * u, '#6effa8', 0.36);
    }
    if ((F.storage || 0) > 0) {
      var n = 1 + Math.min(3, Math.floor(F.storage / 3));
      for (i = 0; i < n; i++) {
        var sx2 = SX(106.8, 1) + (i % 2) * 0.78 * u, sy2 = yG - Math.floor(i / 2) * 0.62 * u, sw = 0.64 * u;
        ctx.fillStyle = i % 2 ? '#967242' : '#b2884f'; ctx.fillRect(sx2 - sw, sy2 - sw, sw * 2, sw);
        ctx.strokeStyle = '#4f3718'; ctx.lineWidth = 1; ctx.strokeRect(sx2 - sw, sy2 - sw, sw * 2, sw);
      }
    }
  }

  /* ---- PORTRAIT FORTRESS (Horizontal bastion across TOP of mobile battlefield) ---- */
  function drawFortressPortrait(s) {
    var F = s.state.fortress, hFrac = s.wall.max ? s.wall.hp / s.wall.max : 1;
    var lvC = F.castle || 0, lvW = F.wall || 0, tier = lvC >= 20 ? 3 : lvC >= 10 ? 2 : 1;
    var wx0 = W * 0.05, wx1 = W * 0.95, ww = wx1 - wx0;
    var wh = (lvW > 0 ? 2.5 + Math.min(lvW, 12) * 0.08 : 2.1) * u;
    var wy = wallY - wh;

    /* Central Castle Citadel rising behind top wall — bounded cleanly below top HUD */
    var fortH = Math.max(88, wallY - Math.max(142, H * 0.172));
    wh = Math.min(wh, fortH * 0.30);
    wy = wallY - wh;
    var cx = W * 0.5, cw = Math.min(W * 0.36, 11.8 * u), ch = fortH * (0.30 + tier * 0.045), cy = wy - ch + 0.35 * u;
    var roofGrad = function (rx0, rx1, gold) {
      return gold
        ? lin(rx0, 0, rx1, 0, [[0, '#fff4ba'], [0.48, '#e6b441'], [1, '#8c6018']])
        : lin(rx0, 0, rx1, 0, [[0, '#4a649e'], [0.5, '#293963'], [1, '#141c36']]);
    };

    /* Flanking side turrets on Tier 2+ */
    if (tier >= 2) {
      var fw = cw * 0.24, fh = ch * 0.78;
      for (var sd = -1; sd <= 1; sd += 2) {
        var fx = cx + sd * cw * 0.56 - fw / 2, fy = wy - fh + 0.3 * u;
        stoneBlock(fx, fy, fw, fh, '#5d6988', '#39425e', '#1e2438', 3);
        ctx.fillStyle = roofGrad(fx, fx + fw, tier >= 3);
        poly([[fx - fw * 0.16, fy], [fx + fw * 0.5, fy - fortH * 0.16], [fx + fw * 1.16, fy]]); ctx.fill();
        pennant(fx + fw * 0.5, fy - fortH * 0.16, fortH * 0.11, sd < 0 ? '#4a85e0' : '#d63e52', 1, tier >= 3);
      }
    }
    /* Main central Keep */
    stoneBlock(cx - cw / 2, cy, cw, ch, '#657294', '#3b4561', '#1f2538', 3);
    if (tier >= 2) {
      ctx.fillStyle = lin(cx - cw / 2, 0, cx + cw / 2, 0, [[0, '#ffefb0'], [0.5, '#d9a438'], [1, '#7a5514']]);
      ctx.fillRect(cx - cw / 2, cy + 0.08 * u, cw, 0.18 * u);
    }
    merlons(cx - cw / 2, cy, cw, 5, 0.34 * u, '#7885a8', '#2a3148');
    /* Central spire */
    var kw = cw * 0.38, kh = fortH * 0.17, ky = cy - kh * 0.78;
    stoneBlock(cx - kw / 2, ky, kw, kh, '#707ea3', '#424c6b', '#22283d', 2);
    var roofH = fortH * 0.19;
    ctx.fillStyle = roofGrad(cx - kw * 0.72, cx + kw * 0.72, tier >= 3);
    poly([[cx - kw * 0.72, ky], [cx, ky - roofH], [cx + kw * 0.72, ky]]); ctx.fill();
    if (tier >= 3 && q.glow) glow(cx, ky - roofH * 0.6, 2.2 * u, '#ffe280', 0.42);
    pennant(cx, ky - roofH, fortH * 0.12, '#f0c156', 1, true);
    archWindow(cx - cw * 0.24, cy + ch * 0.36, 0.17 * u, 0.44 * u, hFrac < 0.35 ? '#ff9452' : '#ffe082', false);
    archWindow(cx + cw * 0.24, cy + ch * 0.36, 0.17 * u, 0.44 * u, hFrac < 0.35 ? '#ff9452' : '#ffe082', false);

    /* Left Magic Tower */
    if ((F.magic || 0) > 0) {
      var mx = wx0 + ww * 0.14, mh = fortH * 0.38, my = wy - mh + 0.35 * u, mw2 = 1.8 * u;
      stoneBlock(mx - mw2 / 2, my, mw2, mh, '#6a78ad', '#3e4776', '#202648', 3);
      var twM = drawTowerById(s, 'magic'), mp = twM && twM.flash > 0 ? 1.45 : 1 + 0.1 * Math.sin(t * 3.5);
      glow(mx, my - 0.55 * u, 1.75 * u * mp, '#60d5ff', 0.62);
      ctx.fillStyle = '#a8ecff'; poly([[mx, my - 1.1 * u * mp], [mx + 0.38 * u * mp, my - 0.55 * u], [mx, my + 0.05 * u], [mx - 0.38 * u * mp, my - 0.55 * u]]); ctx.fill();
    }
    /* Right Watchtower with downward sweeping spotlight */
    if ((F.watchtower || 0) > 0) {
      var wtx = wx0 + ww * 0.86, wth = fortH * 0.42, wty = wy - wth + 0.35 * u, wtw = 1.45 * u;
      if (q.glow) {
        var sw = q.anim ? Math.sin(t * 1.0) * W * 0.18 : 0;
        ctx.fillStyle = lin(wtx, wty + u, wtx + sw, wallY + (spawnY - wallY) * 0.45, [[0, 'rgba(255,236,158,0.2)'], [1, 'rgba(255,236,158,0)']]);
        poly([[wtx, wty + 1.0 * u], [wtx - 3.6 * u + sw, wallY + (spawnY - wallY) * 0.42], [wtx + 3.6 * u + sw, wallY + (spawnY - wallY) * 0.42]]); ctx.fill();
      }
      stoneBlock(wtx - wtw / 2, wty, wtw, wth, '#665c80', '#40385a', '#241f38', 3);
      ctx.fillStyle = '#2d224f'; poly([[wtx - wtw * 0.75, wty], [wtx, wty - 1.0 * u], [wtx + wtw * 0.75, wty]]); ctx.fill();
      glow(wtx, wty + 0.45 * u, 1.05 * u, '#ffe680', 0.65);
    }

    /* Full-width Horizontal Defense Wall at y = wallY */
    if (lvW > 0) {
      stoneBlock(wx0, wy, ww, wh, '#687596', '#404b68', '#22283d', 2);
      if (lvW >= 6) {
        ctx.fillStyle = lin(wx0, 0, wx1, 0, [[0, '#8c631a'], [0.5, '#ffeaa8'], [1, '#8c631a']]);
        ctx.fillRect(wx0, wy + 0.35 * u, ww, 0.2 * u);
      }
      merlons(wx0, wy, ww, Math.max(8, Math.round(ww / (2.3 * u))), 0.42 * u, '#7b89ab', '#2a3148');
      /* Shimmering energy barrier below wall face */
      if ((lvW >= 10 && hFrac > 0.35) || wallRipple > 0) {
        var ba = (lvW >= 10 ? 0.18 + 0.06 * Math.sin(t * 3) : 0) + wallRipple * 0.45;
        ctx.strokeStyle = col('#7dd3fc', Math.min(0.85, ba * 2.2)); ctx.lineWidth = Math.max(1.5, 0.14 * u);
        ctx.beginPath(); ctx.moveTo(wx0, wallY + 0.28 * u); ctx.lineTo(wx1, wallY + 0.28 * u); ctx.stroke();
        ctx.fillStyle = lin(0, wallY, 0, wallY + 1.2 * u, [[0, col('#7dd3fc', Math.min(0.35, ba))], [1, 'rgba(125,211,252,0)']]);
        ctx.fillRect(wx0, wallY, ww, 1.2 * u);
      }
    } else {
      ctx.fillStyle = lin(0, wy, 0, wallY, [[0, '#a87d4c'], [0.6, '#724e2a'], [1, '#3c2714']]);
      ctx.fillRect(wx0, wy, ww, wh);
      ctx.fillStyle = '#4a321a'; ctx.fillRect(wx0, wy + wh * 0.3, ww, 0.28 * u); ctx.fillRect(wx0, wy + wh * 0.72, ww, 0.28 * u);
    }
    /* Central arched gate on the horizontal wall */
    var gw = Math.min(3.4 * u, cw * 0.35);
    ctx.fillStyle = '#121022';
    ctx.beginPath(); ctx.moveTo(cx - gw / 2, wallY); ctx.lineTo(cx - gw / 2, wallY - wh * 0.62);
    ctx.arc(cx, wallY - wh * 0.62, gw / 2, Math.PI, 0); ctx.lineTo(cx + gw / 2, wallY); ctx.closePath(); ctx.fill();
    drawTorch(cx - gw * 0.72, wallY - wh * 0.42, u * 0.65);
    drawTorch(cx + gw * 0.72, wallY - wh * 0.42, u * 0.65);

    /* Wall-mounted Archer (left-center) & Cannon (right-center) pointing DOWNWARD toward enemies */
    var twA = drawTowerById(s, 'archer');
    if (twA) {
      var ax = wx0 + ww * 0.30;
      ctx.fillStyle = '#6b4c35'; rr(ax - 0.9 * u, wy - 0.2 * u, 1.8 * u, 1.1 * u, 0.2 * u); ctx.fill();
      ctx.strokeStyle = '#f0c869'; ctx.lineWidth = Math.max(1.4, u * 0.08);
      ctx.beginPath(); ctx.arc(ax, wy + 0.65 * u, 0.52 * u, 0.15, Math.PI - 0.15); ctx.stroke();
      if (twA.flash > 0) glow(ax, wy + 1.15 * u, 1.3 * u, '#ffe9a0', 0.85);
    }
    var twC = drawTowerById(s, 'cannon');
    if (twC) {
      var ccx = wx0 + ww * 0.70, rec = twC.flash > 0 ? Math.min(1, twC.flash / 0.18) * 0.38 * u : 0;
      ctx.fillStyle = '#5a3d28'; rr(ccx - 0.75 * u, wy - 0.1 * u, 1.5 * u, 1.0 * u, 0.2 * u); ctx.fill();
      ctx.fillStyle = '#2b2f45'; rr(ccx - 0.34 * u, wy + 0.15 * u - rec, 0.68 * u, 1.45 * u, 0.15 * u); ctx.fill();
      ctx.fillStyle = '#e0b040'; ctx.fillRect(ccx - 0.36 * u, wy + 1.3 * u - rec, 0.72 * u, 0.18 * u);
      if (twC.flash > 0) {
        glow(ccx, wy + 1.85 * u - rec, 1.7 * u, '#ff8f32', 0.9);
        ctx.fillStyle = '#fff5cc'; star(ccx, wy + 1.8 * u - rec, 6, 0.58 * u, 0.22 * u, t * 18); ctx.fill();
      }
    }
    /* Damage indicators on portrait wall */
    if (hFrac < 0.35) {
      for (var fi = 0; fi < 4; fi++) drawTorch(wx0 + ww * (0.2 + fi * 0.2), wy + 0.2 * u, u * 0.85);
    }
  }

  function drawFortress(s) {
    if (portrait) drawFortressPortrait(s);
    else drawFortressLandscape(s);
  }

  /* ---------------- units (enemies, heroes, summons, turrets) ---------------- */
  function bar(x, y, w, h, frac, c1, c2) {
    var r = h * 0.5;
    ctx.fillStyle = 'rgba(6,9,18,0.86)'; rr(x - w / 2, y, w, h, r); ctx.fill();
    if (frac > 0) {
      var fw = Math.max(h * 0.6, w * Math.min(1, frac));
      ctx.fillStyle = lin(x - w / 2, 0, x + w / 2, 0, [[0, c1], [1, c2]]);
      rr(x - w / 2, y, fw, h, r); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = Math.max(1, u * 0.045);
    rr(x - w / 2, y, w, h, r); ctx.stroke();
  }

  function drawEnemy(e, s) {
    var key = 'enemy/' + e.defn.id, img = AS.img(key);
    if (!ready(img)) { AS.img(key); return; }
    var scaleMul = portrait ? 4.4 : 5.2;
    var h = e.size * scaleMul * u, w = h * img.naturalWidth / img.naturalHeight;
    var bx = SX(e.x, e.row), by = SY(e.x, e.row), x = bx, y = by, i, k;
    var sp = e.spawnT > 0 ? Math.max(0.25, 1 - e.spawnT / 0.45) : 1, al = e.spawnT > 0 ? sp : 1;
    if (e._px === undefined) e._px = e.x;
    if (Math.abs(e.x - e._px) > 0.0015) e._mv = 0.12;
    e._px = e.x; if (e._mv > 0) e._mv -= 1 / 60;
    var bob = q.anim && e._mv > 0 && !e.boss ? -Math.abs(Math.sin(t * 9.5 + e.x * 0.35)) * h * 0.04 : 0;
    if (e.anim > 0) {
      var lung = Math.sin(Math.min(1, e.anim / 0.25) * Math.PI) * 0.75 * u;
      if (portrait) y -= lung; else x += lung;
    }
    var fly = e.fly ? -h * 0.28 : 0;

    if (!q.perf) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath(); ctx.ellipse(bx, by + h * 0.03, w * 0.42 * sp, h * 0.095, 0, 0, 6.2832); ctx.fill();
    }
    if (e.boss) glow(bx, by - h * 0.45, h * 0.65, e.elite ? '#ffd34a' : '#e11d48', 0.38 + 0.1 * Math.sin(t * 3.5));
    else if (e.elite) glow(bx, by - h * 0.42, h * 0.48, '#ffd34a', 0.32);

    if (al < 1) ctx.globalAlpha = al;
    ctx.drawImage(img, x - w * sp / 2, y - h * sp + bob + fly, w * sp, h * sp);
    ctx.globalAlpha = 1;

    var sil;
    if (e.hitT > 0) {
      sil = silhouette(key, '#ffffff');
      if (sil) { ctx.globalAlpha = Math.min(0.88, e.hitT / 0.12 * 0.88); ctx.drawImage(sil, x - w * sp / 2, y - h * sp + bob + fly, w * sp, h * sp); ctx.globalAlpha = 1; }
    }
    if (s.t < e.slowUntil) {
      sil = silhouette(key, '#5ab0ff');
      if (sil) { ctx.globalAlpha = 0.42; ctx.drawImage(sil, x - w * sp / 2, y - h * sp + bob + fly, w * sp, h * sp); ctx.globalAlpha = 1; }
    }
    if (e.shield > 0) {
      ctx.strokeStyle = 'rgba(120,210,255,0.85)'; ctx.lineWidth = Math.max(1.5, u * 0.1);
      ctx.beginPath(); ctx.ellipse(bx, by - h * 0.5, w * 0.56, h * 0.54, 0, 0, 6.2832); ctx.stroke();
      glow(bx, by - h * 0.5, w * 0.52, '#6ab8ff', 0.25);
    }
    if (s.t < e.stunUntil && q.anim) {
      for (i = 0; i < 3; i++) {
        var a = t * 6.5 + i * 2.09;
        ctx.fillStyle = '#ffe680';
        star(bx + Math.cos(a) * w * 0.32, by - h * 0.96 + Math.sin(a) * h * 0.08 + fly, 4, 0.26 * u, 0.1 * u, a); ctx.fill();
      }
    }
    if (q.detail >= 1 && e.dots && e.dots.length) {
      var burn = 0, poison = 0;
      for (k = 0; k < e.dots.length; k++) { if (e.dots[k].burn) burn++; else poison++; }
      if (burn) { ctx.fillStyle = '#ff8a3a'; circle(x - w * 0.28, y - h * 1.04 + fly, 0.17 * u); ctx.fill(); }
      if (poison) { ctx.fillStyle = '#b46bff'; circle(x - w * 0.28 + (burn ? 0.4 : 0) * u, y - h * 1.04 + fly, 0.17 * u); ctx.fill(); }
    }
    if (e.rage > 0) glow(x, y - h * 0.55, w * 0.52, '#ff3a3a', 0.32);

    var bw = (e.boss ? Math.min(13, Math.max(6.5, e.size * 4.2)) : e.elite ? 3.5 : 2.65) * u;
    var bh = Math.max(3, (e.boss ? 0.36 : 0.22) * u);
    var barY = by - h + fly - (e.boss ? 1.2 * u : 0.72 * u);
    if (e.boss || e.elite || e.hp < e.hpMax) bar(bx, barY, bw, bh, e.hp / e.hpMax, e.boss ? '#f43f5e' : '#22c55e', e.boss ? '#fbbf24' : '#86efac');
    if (e.boss) {
      var fs = Math.max(11, 1.0 * u);
      ctx.font = '800 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.lineWidth = Math.max(2.5, fs * 0.2); ctx.strokeStyle = 'rgba(6,8,20,0.9)'; ctx.strokeText(LX.L(e.defn.name), bx, barY - 0.35 * u);
      ctx.fillStyle = '#ffe9a0'; ctx.fillText(LX.L(e.defn.name), bx, barY - 0.35 * u);
    } else if (e.elite) {
      ctx.fillStyle = '#ffd34a'; star(bx, barY - 0.55 * u, 5, 0.24 * u, 0.1 * u, -1.5708); ctx.fill();
    }
  }

  function drawHero(h, s) {
    var def = D.HERO_BY_ID[h.id], fc = face(h.id), hp = heroWorldPos(h);
    var bx = hp.x, by = hp.y;
    var r = (portrait ? 2.15 : 2.08) * u;
    var cyBase = portrait ? by : by - 2.15 * u;
    var cx = bx, cy = cyBase;

    if (h.dead) {
      ctx.save(); ctx.globalAlpha = 0.52; ctx.translate(bx, portrait ? by : by - r * 0.45); ctx.rotate(-1.3);
      ctx.fillStyle = D.RARITY[def.rar].color; circle(0, 0, r * 0.88); ctx.fill();
      if (fc) { ctx.fillStyle = '#090d1a'; circle(0, 0, r * 0.78); ctx.fill(); ctx.globalAlpha = 0.38; ctx.drawImage(fc, -r * 0.78, -r * 0.78, r * 1.56, r * 1.56); }
      ctx.restore();
      if (isFinite(h.reviveAt) && h.reviveAt > s.t) {
        var ry2 = portrait ? by : by - r * 0.45;
        ctx.fillStyle = 'rgba(7,10,20,0.82)'; circle(bx, ry2, 0.92 * u); ctx.fill();
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = Math.max(1.8, u * 0.12);
        ctx.beginPath(); ctx.arc(bx, ry2, 0.92 * u, -1.5708, -1.5708 + 6.2832 * (1 - (h.reviveAt - s.t) / Math.max(0.1, s.fac.heal.revive))); ctx.stroke();
      }
      return;
    }

    var bob = q.anim ? Math.sin(t * 2.4 + h.slot * 1.35) * 0.1 * u : 0;
    var lng = 0;
    if (h.anim > 0) {
      var k = Math.min(1, h.anim / (h.anim > 0.3 ? 0.4 : 0.25));
      lng = Math.sin(k * Math.PI) * (h.melee ? 1.25 : -0.35) * u;
    }
    if (portrait) { cy += lng + bob; } else { cx -= lng; cy += bob; }

    /* Ground shadow + rarity ring */
    if (!q.perf) {
      var shY = portrait ? by + r * 0.88 : by + u * 0.12;
      ctx.fillStyle = 'rgba(0,0,0,0.44)'; ctx.beginPath(); ctx.ellipse(bx, shY, r * 0.86, r * 0.22, 0, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = col(D.RARITY[def.rar].color, 0.35); ctx.lineWidth = Math.max(1, u * 0.06);
      ctx.beginPath(); ctx.ellipse(bx, shY, r * 0.94, r * 0.25, 0, 0, 6.2832); ctx.stroke();
    }

    /* Elemental aura & portrait medallion */
    var eCol = D.ELEM[h.elem].color, rCol = D.RARITY[def.rar].color;
    glow(cx, cy, r * (h.anim > 0.25 ? 1.65 : 1.35), eCol, h.anim > 0.25 ? 0.38 : 0.22);
    ctx.fillStyle = '#090d1a'; circle(cx, cy, r + 0.28 * u); ctx.fill();
    ctx.strokeStyle = rCol; ctx.lineWidth = Math.max(2, 0.2 * u); circle(cx, cy, r + 0.1 * u); ctx.stroke();
    if (fc) ctx.drawImage(fc, cx - r, cy - r, r * 2, r * 2);
    else { ctx.fillStyle = eCol; circle(cx, cy, r * 0.6); ctx.fill(); AS.img('hero/' + def.id); }
    /* Specular glass highlight arc on portrait */
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = Math.max(1, 0.06 * u);
    ctx.beginPath(); ctx.arc(cx, cy, r - 0.06 * u, -2.5, -0.6); ctx.stroke();

    /* Element gem (bottom-right) */
    ctx.fillStyle = '#090d1a'; circle(cx + r * 0.78, cy + r * 0.74, 0.52 * u); ctx.fill();
    ctx.fillStyle = eCol; circle(cx + r * 0.78, cy + r * 0.74, 0.35 * u); ctx.fill();

    /* Skill ready indicator gem (top-left) */
    var readySkill = h.skCd <= 0.05;
    ctx.fillStyle = '#090d1a'; circle(cx - r * 0.78, cy - r * 0.74, 0.46 * u); ctx.fill();
    ctx.fillStyle = readySkill ? '#ffe082' : 'rgba(180,192,220,0.32)';
    circle(cx - r * 0.78, cy - r * 0.74, (readySkill && q.glow ? 0.35 : 0.24) * u); ctx.fill();
    if (readySkill && q.glow) glow(cx - r * 0.78, cy - r * 0.74, 0.85 * u, '#ffe082', 0.52);

    /* Shield barrier ring */
    if (h.shield > 0 && s.t < h.shieldUntil) {
      ctx.strokeStyle = 'rgba(125,220,255,0.92)'; ctx.lineWidth = Math.max(1.8, u * 0.11); circle(cx, cy, r + 0.44 * u); ctx.stroke();
      if (q.glow) glow(cx, cy, r * 1.4, '#7dd3fc', 0.2);
    }

    /* HP bar + shield overlay */
    var barY = portrait ? by + r + 0.38 * u : by + 0.22 * u;
    var barW = (portrait ? 4.3 : 4.2) * u;
    bar(bx, barY, barW, Math.max(3.5, 0.34 * u), h.hp / h.hpMax, '#16a34a', '#86efac');
    if (h.shield > 0 && s.t < h.shieldUntil) {
      ctx.fillStyle = 'rgba(125,211,252,0.8)';
      var sw = barW * Math.min(1, h.shield / h.hpMax);
      rr(bx - barW / 2, barY, sw, Math.max(2, 0.15 * u), 2); ctx.fill();
    }
    if (h.hitT > 0) {
      ctx.strokeStyle = 'rgba(255,80,95,' + Math.min(0.92, h.hitT / 0.12 * 0.92) + ')';
      ctx.lineWidth = Math.max(2.2, u * 0.16); circle(cx, cy, r + 0.24 * u); ctx.stroke();
    }
  }

  function drawSummon(m, s) {
    var x = SX(m.x, m.row), y = SY(m.x, m.row), h = (portrait ? 2.1 : 2.35) * u, k = m.summon;
    if (!q.perf) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x, y + h * 0.04, h * 0.32, h * 0.08, 0, 0, 6.2832); ctx.fill(); }
    var lunge = m.anim > 0 ? Math.sin(Math.min(1, m.anim / 0.25) * Math.PI) * (m.melee ? 0.65 : -0.22) * u : 0;
    if (portrait) y += lunge; else x -= lunge;
    ctx.lineWidth = Math.max(1.2, u * 0.08);
    if (k === 'skeleton') {
      ctx.fillStyle = '#eef2ff'; circle(x, y - h * 0.82, h * 0.17); ctx.fill();
      ctx.fillStyle = '#1a1a2a'; circle(x - h * 0.06, y - h * 0.84, h * 0.035); ctx.fill(); circle(x + h * 0.06, y - h * 0.84, h * 0.035); ctx.fill();
      ctx.strokeStyle = '#eef2ff'; ctx.beginPath(); ctx.moveTo(x, y - h * 0.64); ctx.lineTo(x, y - h * 0.3); ctx.moveTo(x - h * 0.16, y - h * 0.55); ctx.lineTo(x + h * 0.16, y - h * 0.55); ctx.moveTo(x, y - h * 0.3); ctx.lineTo(x - h * 0.12, y); ctx.moveTo(x, y - h * 0.3); ctx.lineTo(x + h * 0.12, y); ctx.stroke();
      ctx.strokeStyle = '#c9cede'; ctx.beginPath(); ctx.moveTo(x - h * 0.2, y - h * 0.6); ctx.lineTo(x - h * 0.42, y - h * 0.1); ctx.stroke();
    } else if (k === 'star_spirit') {
      glow(x, y - h * 0.5, h * 0.72, '#ffe680', 0.55);
      ctx.fillStyle = '#fff5b8'; star(x, y - h * 0.5, 5, h * 0.32, h * 0.14, q.anim ? t * 2.4 : 0); ctx.fill();
    } else if (k === 'fox') {
      ctx.fillStyle = '#ff8a3a'; ctx.beginPath(); ctx.ellipse(x, y - h * 0.3, h * 0.3, h * 0.16, 0, 0, 6.2832); ctx.fill();
      circle(x - h * 0.3, y - h * 0.48, h * 0.13); ctx.fill();
      poly([[x - h * 0.4, y - h * 0.58], [x - h * 0.36, y - h * 0.76], [x - h * 0.28, y - h * 0.58]]); ctx.fill();
      poly([[x - h * 0.3, y - h * 0.58], [x - h * 0.22, y - h * 0.76], [x - h * 0.2, y - h * 0.56]]); ctx.fill();
      ctx.fillStyle = '#fff0d0'; ctx.beginPath(); ctx.moveTo(x + h * 0.25, y - h * 0.3); ctx.quadraticCurveTo(x + h * 0.55, y - h * 0.35, x + h * 0.5, y - h * 0.7); ctx.lineTo(x + h * 0.3, y - h * 0.32); ctx.fill();
    } else if (k === 'shade') {
      glow(x, y - h * 0.45, h * 0.58, '#8b5cf6', 0.45);
      ctx.fillStyle = 'rgba(38,18,72,0.88)'; ctx.beginPath(); ctx.moveTo(x - h * 0.3, y);
      ctx.quadraticCurveTo(x - h * 0.42, y - h * 0.9, x, y - h * 0.9); ctx.quadraticCurveTo(x + h * 0.42, y - h * 0.9, x + h * 0.3, y); ctx.fill();
      ctx.fillStyle = '#d896ff'; circle(x - h * 0.08, y - h * 0.62, h * 0.045); ctx.fill(); circle(x + h * 0.08, y - h * 0.62, h * 0.045); ctx.fill();
    } else if (k === 'familiar') {
      glow(x, y - h * 0.5, h * 0.58, '#6ad8ff', 0.5);
      ctx.fillStyle = '#bfe9ff'; ctx.beginPath(); ctx.ellipse(x - h * 0.22, y - h * 0.55, h * 0.22, h * 0.09, -0.5, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + h * 0.22, y - h * 0.55, h * 0.22, h * 0.09, 0.5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#6ad8ff'; circle(x, y - h * 0.5, h * 0.16); ctx.fill();
      ctx.fillStyle = '#0b0f2a'; circle(x - h * 0.05, y - h * 0.52, h * 0.03); ctx.fill(); circle(x + h * 0.05, y - h * 0.52, h * 0.03); ctx.fill();
    } else {
      var fc = m.owner && face(m.owner.id);
      ctx.globalAlpha = 0.58;
      if (fc) ctx.drawImage(fc, x - h * 0.44, y - h * 1.1, h * 0.88, h * 0.88);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#9b6bff'; circle(x, y - h * 0.66, h * 0.44); ctx.stroke();
    }
    bar(SX(m.x, m.row), SY(m.x, m.row) + 0.12 * u, 2 * u, Math.max(2, 0.18 * u), m.hp / m.hpMax, '#60a5fa', '#bfdbfe');
  }

  function drawTurret(tu) {
    var x = SX(tu.x, tu.row), y = SY(tu.x, tu.row), rec = tu.anim > 0 ? 0.18 * u : 0;
    ctx.fillStyle = '#4a4660'; ctx.fillRect(x - 0.26 * u, y - 0.9 * u, 0.52 * u, 0.9 * u);
    ctx.fillStyle = '#8585a8'; circle(x, y - 1.15 * u, 0.52 * u); ctx.fill();
    ctx.fillStyle = '#2a2838';
    for (var i = 0; i < 6; i++) {
      var a = i * 1.047 + t * (q.anim ? 2.4 : 0);
      ctx.fillRect(x + Math.cos(a) * 0.52 * u - 0.09 * u, y - 1.15 * u + Math.sin(a) * 0.52 * u - 0.09 * u, 0.18 * u, 0.18 * u);
    }
    ctx.fillStyle = '#1c1a28';
    if (portrait) ctx.fillRect(x - 0.16 * u, y - 0.9 * u - rec, 0.32 * u, 0.85 * u);
    else ctx.fillRect(x - 1.15 * u + rec, y - 1.3 * u, 0.88 * u, 0.3 * u);
    bar(x, y + 0.12 * u, 1.5 * u, Math.max(2, 0.15 * u), Math.min(1, tu.ttl / 20), '#d9a438', '#ffe082');
  }

  function drawUnits(s) {
    var list = [], i;
    for (i = 0; i < s.enemies.length; i++) list.push(s.enemies[i]);
    for (i = 0; i < s.heroes.length; i++) list.push(s.heroes[i]);
    for (i = 0; i < s.summons.length; i++) list.push(s.summons[i]);
    for (i = 0; i < s.turrets.length; i++) list.push(s.turrets[i]);
    /* Sort back-to-front by screen Y */
    list.sort(function (a, b) {
      if (!portrait) return a.row - b.row || a.x - b.x;
      return b.x - a.x || a.row - b.row;
    });
    for (i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.kind === 'enemy') { if (!o.dead) drawEnemy(o, s); }
      else if (o.kind === 'hero') drawHero(o, s);
      else if (o.kind === 'summon') { if (!o.dead) drawSummon(o, s); }
      else drawTurret(o);
    }
  }

  function drawZones(s) {
    var i, r;
    for (i = 0; i < s.zones.length; i++) {
      var z = s.zones[i];
      for (r = 0; r < 3; r++) {
        var x = SX(z.x, r), y = SY(z.x, r), w = z.r * u * (portrait ? 0.85 : 1.0);
        ctx.fillStyle = lin(x - w, 0, x + w, 0, [[0, 'rgba(255,90,30,0)'], [0.5, 'rgba(255,130,45,0.52)'], [1, 'rgba(255,90,30,0)']]);
        ctx.beginPath(); ctx.ellipse(x, y, w, (portrait ? 0.55 : 0.44) * u, 0, 0, 6.2832); ctx.fill();
        if (q.anim && !q.perf) for (var k = 0; k < 3; k++) {
          var fx2 = x + (k - 1) * w * 0.48 + Math.sin(t * 7 + k + r) * 0.16 * u;
          var fh = (0.4 + 0.3 * Math.abs(Math.sin(t * 9.5 + k * 2 + r))) * u;
          ctx.fillStyle = k % 2 ? '#ffd35a' : '#ff6b2a';
          poly([[fx2 - 0.18 * u, y], [fx2, y - fh], [fx2 + 0.18 * u, y]]); ctx.fill();
        }
      }
    }
  }

  /* ---------------- motion-trailed projectiles + layered attack/skill VFX ---------------- */
  function drawProjectiles(s) {
    var i, p;
    var yOff = portrait ? -0.4 * u : -1.35 * u;
    for (i = 0; i < s.projs.length; i++) {
      p = s.projs[i]; if (p.gone) continue;
      var x = SX(p.x, p.row), y = SY(p.x, p.row) + yOff;
      var tx = SX(p.lx, p.ly), ty = SY(p.lx, p.ly) + yOff;
      var ang = Math.atan2(ty - y, tx - x);
      var c = D.ELEM[p.elem] || D.ELEM.neutral;
      var trailLen = (p.kind === 'magic' ? 3.2 : p.kind === 'fire' ? 2.9 : p.kind === 'arrow' ? 2.4 : 2.1) * u;
      var bx = x - Math.cos(ang) * trailLen, by = y - Math.sin(ang) * trailLen;

      if (p.kind === 'arrow') {
        /* Glowing motion streak behind arrow */
        ctx.strokeStyle = lin(x, y, bx, by, [[0, col(p.home === 'tower' ? '#ffe9a0' : c.color, 0.72)], [1, col(c.color, 0)]]);
        ctx.lineWidth = Math.max(1.5, 0.18 * u); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = p.home === 'tower' ? '#ffe9a0' : '#f4f7ff'; ctx.lineWidth = Math.max(1.6, u * 0.1);
        ctx.beginPath(); ctx.moveTo(-1.15 * u, 0); ctx.lineTo(0.55 * u, 0); ctx.stroke();
        /* Fletching */
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1, u * 0.06);
        ctx.beginPath(); ctx.moveTo(-1.0 * u, 0); ctx.lineTo(-1.32 * u, -0.22 * u); ctx.moveTo(-1.0 * u, 0); ctx.lineTo(-1.32 * u, 0.22 * u); ctx.stroke();
        /* Glowing elemental arrowhead */
        ctx.fillStyle = c.color; poly([[1.0 * u, 0], [0.32 * u, -0.24 * u], [0.32 * u, 0.24 * u]]); ctx.fill();
        ctx.fillStyle = '#ffffff'; poly([[0.9 * u, 0], [0.46 * u, -0.1 * u], [0.46 * u, 0.1 * u]]); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'gear') {
        ctx.strokeStyle = lin(x, y, bx, by, [[0, 'rgba(255,220,130,0.55)'], [1, 'rgba(255,220,130,0)']]);
        ctx.lineWidth = Math.max(1.5, 0.2 * u); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 16 + i);
        ctx.fillStyle = '#b4b8d6'; star(0, 0, 6, 0.44 * u, 0.28 * u, 0); ctx.fill();
        ctx.fillStyle = '#2d3048'; circle(0, 0, 0.16 * u); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'shade' || p.kind === 'enemy') {
        var ec = p.kind === 'shade' ? '#8b5cf6' : (p.elem && p.elem !== 'neutral' ? c.color : '#f43f5e');
        ctx.strokeStyle = lin(x, y, bx, by, [[0, col(ec, 0.72)], [1, col(ec, 0)]]);
        ctx.lineWidth = Math.max(2, 0.34 * u); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
        if (q.glow) glow(x, y, 1.15 * u, ec, 0.6);
        ctx.fillStyle = ec; circle(x, y, 0.36 * u); ctx.fill();
        ctx.fillStyle = '#fff0f6'; circle(x, y, 0.16 * u); ctx.fill();
      } else {
        /* Magic / Fire / Orb / Tower cannonball — luminous comet with tapered plasma ribbon */
        var isCannon = p.home === 'tower' && p.kind === 'fire';
        var rad = p.kind === 'magic' ? 0.56 : isCannon ? 0.52 : p.kind === 'orb' ? 0.44 : 0.38;
        ctx.strokeStyle = lin(x, y, bx, by, [[0, col(c.color, 0.85)], [0.55, col(c.color, 0.38)], [1, col(c.color, 0)]]);
        ctx.lineWidth = Math.max(2.2, rad * 1.45 * u); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
        /* White inner hot streak */
        ctx.strokeStyle = lin(x, y, (x + bx) * 0.5, (y + by) * 0.5, [[0, 'rgba(255,255,255,0.85)'], [1, 'rgba(255,255,255,0)']]);
        ctx.lineWidth = Math.max(1.2, rad * 0.52 * u);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo((x + bx) * 0.5, (y + by) * 0.5); ctx.stroke();
        if (q.glow) glow(x, y, rad * 3.8 * u, c.color, 0.62);
        ctx.fillStyle = isCannon ? '#2d2438' : c.color; circle(x, y, rad * u); ctx.fill();
        ctx.fillStyle = isCannon ? '#ffcf66' : '#ffffff'; circle(x, y, rad * u * 0.52); ctx.fill();
      }
    }
    ctx.lineCap = 'butt';
  }

  function drawSlashArc(x, y, r, startA, endA, color, width, alpha) {
    ctx.lineCap = 'round';
    if (q.glow) {
      ctx.strokeStyle = col(color, alpha * 0.45);
      ctx.lineWidth = Math.max(4, width * 2.2);
      ctx.beginPath(); ctx.arc(x, y, r, startA, endA); ctx.stroke();
    }
    ctx.strokeStyle = col(color, alpha * 0.95);
    ctx.lineWidth = Math.max(2.2, width);
    ctx.beginPath(); ctx.arc(x, y, r, startA, endA); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (alpha * 0.92) + ')';
    ctx.lineWidth = Math.max(1.2, width * 0.36);
    ctx.beginPath(); ctx.arc(x, y, r * 0.94, startA + 0.08, endA - 0.08); ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function drawFxList(s) {
    var i, f, x, y, p, r, c, k, n;
    var yMid = portrait ? -0.4 * u : -1.4 * u;
    var baseRot = portrait ? Math.PI * 0.5 : 0;

    for (i = 0; i < s.fx.length; i++) {
      f = s.fx[i]; p = f.t0 > 0 ? Math.min(1, Math.max(0, 1 - f.t / f.t0)) : 1;
      x = SX(f.x, f.row); y = SY(f.x, f.row); c = D.ELEM[f.elem] || D.ELEM.neutral;
      var al = 1 - p;
      switch (f.type) {
        case 'slash':
          r = (f.size || 1) * (f.big ? 3.1 : 2.25) * u;
          drawSlashArc(x + (portrait ? 0 : -0.4 * u), y + (portrait ? 0.2 * u : -r * 0.8), r, baseRot - 1.35 + p * 1.5, baseRot + 0.55 + p * 1.5, f.big ? '#ffe280' : c.color, 0.34 * u * (1 - p * 0.55), al);
          break;
        case 'slashBig':
          r = Math.max(3.1, (f.size || 1) * 2.45) * u;
          glow(x, y + yMid, r * 1.2, c.color, 0.55 * al);
          drawSlashArc(x + (portrait ? 0 : -0.5 * u), y + (portrait ? 0.3 * u : -r * 0.72), r, baseRot - 1.65 + p * 1.75, baseRot + 0.55 + p * 1.75, c.color, 0.52 * u * (1 - p * 0.45), al);
          drawSlashArc(x + (portrait ? 0 : -0.5 * u), y + (portrait ? 0.3 * u : -r * 0.72), r * 0.72, baseRot - 1.2 + p * 1.6, baseRot + 0.35 + p * 1.6, '#ffe9a0', 0.26 * u * al, al * 0.85);
          break;
        case 'cleave':
          r = (f.r || 6) * u * (0.72 + 0.35 * easeOut(p));
          glow(x, y + yMid, r, c.color || '#ffe9a0', 0.42 * al);
          drawSlashArc(x, y + (portrait ? 0 : 0.2 * u), r * 0.9, Math.PI + 0.15 + baseRot + p * 0.55, Math.PI * 2 - 0.15 + baseRot + p * 0.55, '#ffe9a0', 0.48 * u * al, al);
          break;
        case 'dash':
          ctx.strokeStyle = col(c.color, 0.8 * al); ctx.lineWidth = Math.max(2, 0.22 * u * al); ctx.lineCap = 'round';
          for (k = -1; k <= 1; k++) {
            if (portrait) { ctx.beginPath(); ctx.moveTo(x + k * 0.65 * u, y - 3.6 * u * al); ctx.lineTo(x + k * 0.65 * u, y + 1.4 * u); ctx.stroke(); }
            else { ctx.beginPath(); ctx.moveTo(x + 3.8 * u * al, y - 1.5 * u + k * 0.6 * u); ctx.lineTo(x - 1.4 * u, y - 1.5 * u + k * 0.6 * u); ctx.stroke(); }
          }
          ctx.lineCap = 'butt';
          break;
        case 'hit': case 'impact':
          r = (0.55 + 1.35 * easeOut(p)) * u * (f.type === 'hit' ? 1.25 : 1.05);
          glow(x, y + yMid, r * 2.2, c.color, 0.65 * al);
          ctx.strokeStyle = col(c.color, 0.75 * al); ctx.lineWidth = Math.max(1.4, 0.14 * u * al);
          circle(x, y + yMid, r * 0.82); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * al) + ')'; ctx.lineWidth = Math.max(1.5, 0.15 * u * al);
          for (k = 0; k < 6; k++) {
            var aa = k * 1.047 + 0.35;
            ctx.beginPath(); ctx.moveTo(x + Math.cos(aa) * r * 0.35, y + yMid + Math.sin(aa) * r * 0.35);
            ctx.lineTo(x + Math.cos(aa) * r * 1.22, y + yMid + Math.sin(aa) * r * 1.22); ctx.stroke();
          }
          break;
        case 'boom': case 'explode': case 'meteor':
          r = (f.r || 4.2) * u * easeOut(p);
          var ey = portrait ? r * 0.8 : r * 0.48;
          glow(x, y - 0.5 * u, r * 1.45, f.type === 'meteor' ? '#ff6a2a' : '#ff9838', 0.78 * al);
          ctx.fillStyle = 'rgba(255,220,110,' + (0.58 * al) + ')'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.78, ey * 0.78, 0, 0, 6.2832); ctx.fill();
          ctx.strokeStyle = 'rgba(255,245,195,' + (0.92 * al) + ')'; ctx.lineWidth = Math.max(2.4, 0.32 * u * al); ctx.beginPath(); ctx.ellipse(x, y, r, ey, 0, 0, 6.2832); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,120,45,' + (0.72 * al) + ')'; ctx.lineWidth = Math.max(1.5, 0.18 * u * al); ctx.beginPath(); ctx.ellipse(x, y, r * 1.24, ey * 1.24, 0, 0, 6.2832); ctx.stroke();
          break;
        case 'star':
          r = (f.r || 4.2) * u * easeOut(p);
          glow(x, y + yMid, r * 1.35, '#ffe680', 0.7 * al);
          ctx.fillStyle = 'rgba(255,248,200,' + (0.88 * al) + ')'; star(x, y + yMid, 6, r, r * 0.36, p * 2.6); ctx.fill();
          ctx.strokeStyle = 'rgba(255,220,100,' + (0.8 * al) + ')'; ctx.lineWidth = Math.max(1.5, 0.14 * u); circle(x, y + yMid, r * 0.95); ctx.stroke();
          break;
        case 'whirl':
          r = 5.2 * u;
          glow(x, y + yMid, r * 0.9, '#8fd8ff', 0.28 * al);
          ctx.strokeStyle = 'rgba(210,240,255,' + (0.82 * al) + ')'; ctx.lineWidth = Math.max(2.2, 0.26 * u); ctx.lineCap = 'round';
          for (k = 0; k < 4; k++) {
            var wr = r * (1 - k * 0.19);
            ctx.beginPath(); ctx.ellipse(x, y + yMid, wr, wr * (portrait ? 0.72 : 0.42), 0, t * 16 + k * 1.57, t * 16 + k * 1.57 + 1.45); ctx.stroke();
          }
          ctx.lineCap = 'butt';
          break;
        case 'meteorIn':
          r = (f.r || 5) * u;
          ctx.strokeStyle = 'rgba(255,95,65,' + (0.55 + 0.4 * Math.sin(p * 42)) + ')'; ctx.lineWidth = Math.max(1.8, u * 0.11); ctx.setLineDash([0.45 * u, 0.28 * u]);
          ctx.beginPath(); ctx.ellipse(x, y, r, r * (portrait ? 0.72 : 0.46), 0, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(255,70,40,' + (0.14 + 0.14 * p) + ')'; ctx.beginPath(); ctx.ellipse(x, y, r * p, r * p * (portrait ? 0.72 : 0.46), 0, 0, 6.2832); ctx.fill();
          var mx = x + 9 * u * (1 - p), my = y - 16 * u * (1 - p);
          ctx.strokeStyle = lin(mx, my, mx + 4.4 * u, my - 7.4 * u, [[0, 'rgba(255,210,90,0.92)'], [0.5, 'rgba(255,110,35,0.65)'], [1, 'rgba(255,60,20,0)']]);
          ctx.lineWidth = Math.max(3, 0.62 * u); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(mx + 4.4 * u, my - 7.4 * u); ctx.lineTo(mx, my); ctx.stroke(); ctx.lineCap = 'butt';
          glow(mx, my, 2.2 * u, '#ff7a2a', 0.9);
          ctx.fillStyle = '#fff2b0'; circle(mx, my, 0.65 * u); ctx.fill();
          break;
        case 'nova':
          r = (f.r || 24) * u * easeOut(p);
          glow(x, y, r * 1.15, c.color, 0.38 * al);
          ctx.strokeStyle = col(c.color, 0.95 * al); ctx.lineWidth = Math.max(3.5, 0.65 * u * al + 0.12 * u);
          ctx.beginPath(); ctx.ellipse(x, y, r, r * (portrait ? 0.78 : 0.52), 0, 0, 6.2832); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * al) + ')'; ctx.lineWidth = Math.max(1.8, 0.22 * u);
          ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r * (portrait ? 0.64 : 0.42), 0, 0, 6.2832); ctx.stroke();
          break;
        case 'stomp':
          r = (f.r || 8) * u * easeOut(p);
          ctx.fillStyle = 'rgba(220,198,165,' + (0.42 * al) + ')'; ctx.beginPath(); ctx.ellipse(x, y, r, r * (portrait ? 0.65 : 0.4), 0, 0, 6.2832); ctx.fill();
          ctx.strokeStyle = 'rgba(255,235,195,' + (0.88 * al) + ')'; ctx.lineWidth = Math.max(3, 0.48 * u * al); ctx.beginPath(); ctx.ellipse(x, y, r, r * (portrait ? 0.65 : 0.4), 0, 0, 6.2832); ctx.stroke();
          break;
        case 'bolt': case 'strike':
          var len = (f.len || 4) * u, seed = (f.x * 7 + f.row * 13) % 1;
          var pts = [], bx2, by2;
          if (f.type === 'strike') {
            pts.push([x + 0.8 * u, y - 15 * u]);
            for (k = 1; k < 6; k++) pts.push([x + 0.8 * u * (1 - k / 6) + Math.sin(k * 9.3 + seed * 20 + f.t * 45) * 0.65 * u, y - 15 * u + k * 2.5 * u]);
            pts.push([x, y]);
          } else {
            for (k = 0; k <= 6; k++) {
              var frac2 = k / 6 - 0.5;
              var jit = (k === 0 || k === 6) ? 0 : Math.sin(k * 8.1 + seed * 20 + f.t * 44) * 0.62 * u;
              pts.push(portrait ? [x + jit, y + frac2 * len] : [x + frac2 * len, y + yMid + jit]);
            }
          }
          ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          /* Electric outer bloom */
          ctx.strokeStyle = col('#7dd3fc', 0.55 * al); ctx.lineWidth = Math.max(4, 0.48 * u);
          poly(pts, false); ctx.stroke();
          /* Yellow-gold bolt */
          ctx.strokeStyle = f.type === 'strike' ? '#fff4b0' : '#ffe14a'; ctx.lineWidth = Math.max(2, 0.2 * u);
          poly(pts, false); ctx.stroke();
          /* White hot core */
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 0.08 * u);
          poly(pts, false); ctx.stroke();
          /* Fork branch */
          if (pts.length > 3) {
            bx2 = pts[2][0]; by2 = pts[2][1];
            ctx.strokeStyle = col('#ffe880', 0.7 * al); ctx.lineWidth = Math.max(1.2, 0.11 * u);
            ctx.beginPath(); ctx.moveTo(bx2, by2); ctx.lineTo(bx2 + 1.1 * u, by2 + 0.9 * u); ctx.lineTo(bx2 + 1.8 * u, by2 + 1.9 * u); ctx.stroke();
          }
          glow(x, f.type === 'strike' ? y : y + yMid, (f.type === 'strike' ? 2.4 : len * 0.35) * u, '#ffe14a', 0.65 * al);
          ctx.lineCap = 'butt';
          break;
        case 'beam':
          var bl = (f.len || 20) * u, wdt = 0.68 * u * (1 - p * 0.65);
          ctx.save(); ctx.translate(x, y + yMid); if (portrait) ctx.rotate(Math.PI * 0.5);
          glow(0, 0, bl * 0.52, c.color, 0.42 * al);
          ctx.fillStyle = lin(0, -wdt * 1.4, 0, wdt * 1.4, [[0, col(c.color, 0)], [0.5, col(c.color, 0.92 * al)], [1, col(c.color, 0)]]);
          ctx.fillRect(-bl / 2, -wdt * 1.4, bl, wdt * 2.8);
          ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * al) + ')';
          ctx.fillRect(-bl / 2, -wdt * 0.26, bl, Math.max(1.5, wdt * 0.52));
          ctx.restore();
          break;
        case 'snipe':
          var tx2 = SX(f.tx, f.row), ty2 = SY(f.tx, f.row) + yMid;
          ctx.strokeStyle = col('#ffe9a0', 0.88 * al); ctx.lineWidth = Math.max(1.8, 0.14 * u);
          ctx.beginPath(); ctx.moveTo(x, y + yMid); ctx.lineTo(tx2, ty2); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * al) + ')'; ctx.lineWidth = Math.max(1, 0.06 * u);
          ctx.beginPath(); ctx.moveTo(x, y + yMid); ctx.lineTo(tx2, ty2); ctx.stroke();
          glow(tx2, ty2, 1.5 * u, '#ffe9a0', 0.7 * al);
          break;
        case 'gust':
          var gl = (f.len || 22) * u;
          ctx.save(); ctx.translate(x, y + yMid); if (portrait) ctx.rotate(Math.PI * 0.5);
          ctx.strokeStyle = 'rgba(210,245,255,' + (0.72 * al) + ')'; ctx.lineWidth = Math.max(1.8, 0.15 * u); ctx.lineCap = 'round';
          for (k = 0; k < 6; k++) {
            var gy = (k - 2.5) * 0.55 * u, off = -p * 4 * u;
            ctx.beginPath(); ctx.moveTo(-gl * 0.35 + off + k * 0.6 * u, gy); ctx.lineTo(gl * 0.35 + off + k * 0.6 * u, gy); ctx.stroke();
          }
          ctx.lineCap = 'butt'; ctx.restore();
          break;
        case 'breath':
          var brl = (f.len || 6) * u;
          ctx.save(); ctx.translate(x, y + yMid); if (portrait) ctx.rotate(-Math.PI * 0.5);
          ctx.fillStyle = lin(0, 0, -brl, 0, [[0, col(c.color, 0.85 * al)], [0.6, col('#ffd34a', 0.45 * al)], [1, col(c.color, 0)]]);
          poly([[0, -0.5 * u], [-brl, -1.6 * u], [-brl, 1.6 * u], [0, 0.5 * u]]); ctx.fill();
          ctx.restore();
          break;
        case 'drain':
          ctx.strokeStyle = 'rgba(186,105,255,' + (0.85 * al) + ')'; ctx.lineWidth = Math.max(2, 0.18 * u);
          for (k = 0; k < 4; k++) {
            var ph = (p + k / 4) % 1;
            circle(x + (portrait ? Math.sin(ph * 6) * 0.5 * u : -2.4 * u + ph * 2.2 * u), y + yMid - ph * 1.4 * u, 0.32 * u); ctx.stroke();
          }
          break;
        case 'heal':
          glow(x, y + yMid, 2.0 * u, '#6eff9b', 0.5 * al);
          ctx.fillStyle = 'rgba(155,255,185,' + (0.95 * al) + ')';
          var hy2 = y + yMid - 1.1 * u - p * 1.2 * u;
          ctx.fillRect(x - 0.16 * u, hy2 - 0.45 * u, 0.32 * u, 0.9 * u);
          ctx.fillRect(x - 0.45 * u, hy2 - 0.16 * u, 0.9 * u, 0.32 * u);
          break;
        case 'healAll': case 'sanctuary': case 'shieldAll': case 'buff': case 'curse':
          var big = f.type === 'sanctuary' || f.type === 'shieldAll' || f.type === 'curse';
          var wxC = f.type === 'curse' ? f.x : Math.min(92, Math.max(f.x, 76));
          var cx2 = SX(wxC, 1), cy2 = SY(wxC, 1);
          r = (f.type === 'curse' ? (f.r || 6) : (portrait ? 11 : 9.5)) * u * (0.62 + 0.4 * easeOut(p));
          var cc = f.type === 'healAll' || f.type === 'sanctuary' ? '#6eff9b' : f.type === 'shieldAll' ? '#60c5ff' : f.type === 'curse' ? '#c084fc' : c.color;
          glow(cx2, cy2 + yMid, r, cc, 0.34 * al);
          ctx.strokeStyle = col(cc, 0.9 * al); ctx.lineWidth = Math.max(2.2, 0.28 * u * al + 0.06 * u);
          ctx.beginPath(); ctx.ellipse(cx2, cy2, r * 1.05, r * (portrait ? 0.52 : 0.32), 0, 0, 6.2832); ctx.stroke();
          if (big) {
            ctx.fillStyle = col(cc, 0.12 * al);
            ctx.beginPath(); ctx.ellipse(cx2, cy2, r * 1.05, r * (portrait ? 0.52 : 0.32), 0, 0, 6.2832); ctx.fill();
          }
          if (q.anim && !q.perf && f.type !== 'curse') for (k = 0; k < 8; k++) {
            var px = cx2 + r * 0.9 * Math.sin(k * 0.785 + t * 2), py = cy2 - (p * 3.8 + (k % 3)) * u;
            ctx.fillStyle = col(cc, 0.85 * al); circle(px, py, 0.18 * u); ctx.fill();
          }
          break;
        case 'shield': case 'shieldHit':
          r = ((f.size || 1) * 2.6 + p * 0.55) * u;
          ctx.strokeStyle = 'rgba(125,215,255,' + (0.95 * al) + ')'; ctx.lineWidth = Math.max(2, 0.18 * u); circle(x, y + yMid, r); ctx.stroke();
          glow(x, y + yMid, r, '#60c5ff', 0.34 * al);
          break;
        case 'cast':
          r = (f.boss ? 2.8 : 2.0) * u;
          ctx.strokeStyle = col(c.color, 0.9); ctx.lineWidth = Math.max(1.6, 0.12 * u);
          circle(x, y, r * 1.08); ctx.stroke();
          star(x, y, 6, r, r * 0.48, t * 3.6); ctx.stroke();
          glow(x, y, r * 1.5, c.color, 0.5);
          break;
        case 'spawn': case 'summon':
          r = ((f.size || 1) * 2 + p * 1.4) * u;
          var sc2 = f.type === 'summon' ? c.color : '#b46bff';
          ctx.strokeStyle = col(sc2, 0.92 * al); ctx.lineWidth = Math.max(2, 0.18 * u); circle(x, y, r); ctx.stroke();
          star(x, y, 5, r * 0.82, r * 0.38, t * 2.5); ctx.stroke();
          glow(x, y, r * 1.15, sc2, 0.44 * al);
          break;
        case 'poof': case 'death':
          n = f.type === 'death' ? (f.boss ? 12 : 6) : 4;
          for (k = 0; k < n; k++) {
            var pa = k * 6.2832 / n + 0.5, pr = (f.size || 1) * (0.6 + p * 1.6) * u;
            var px2 = x + Math.cos(pa) * pr, py2 = y - 0.8 * u - p * 1.4 * u + Math.sin(pa) * pr * 0.45;
            ctx.fillStyle = f.type === 'death' ? 'rgba(215,205,245,' + (0.65 * al) + ')' : 'rgba(180,180,205,' + (0.55 * al) + ')';
            circle(px2, py2, (f.size || 1) * 0.42 * u * (1 - p * 0.5)); ctx.fill();
          }
          if (f.boss) glow(x, y - 2 * u, 9 * u * p + 1, '#fff5cc', 0.88 * al);
          break;
        case 'down':
          ctx.strokeStyle = 'rgba(255,90,95,' + (0.85 * al) + ')'; ctx.lineWidth = Math.max(2.2, 0.16 * u);
          ctx.beginPath(); ctx.moveTo(x - 0.6 * u, y - 3.4 * u - p * 0.7 * u); ctx.lineTo(x + 0.6 * u, y - 2.2 * u - p * 0.7 * u);
          ctx.moveTo(x + 0.6 * u, y - 3.4 * u - p * 0.7 * u); ctx.lineTo(x - 0.6 * u, y - 2.2 * u - p * 0.7 * u); ctx.stroke();
          break;
        case 'revive': case 'wind':
          var rc = f.type === 'wind' ? '#7ae0ff' : '#fff0a0';
          glow(x, y + yMid, 3.0 * u, rc, 0.68 * al);
          ctx.fillStyle = lin(x - 0.8 * u, 0, x + 0.8 * u, 0, [[0, col(rc, 0)], [0.5, col(rc, 0.45 * al)], [1, col(rc, 0)]]);
          ctx.fillRect(x - 0.8 * u, y - 8 * u, 1.6 * u, 8.5 * u);
          break;
        case 'roar': case 'rage':
          r = ((f.size || 1) * 2.2 + p * 3.6) * u;
          ctx.strokeStyle = 'rgba(255,70,55,' + (0.9 * al) + ')'; ctx.lineWidth = Math.max(3, 0.44 * u * al); circle(x, y + yMid, r); ctx.stroke();
          glow(x, y + yMid, r * 1.25, '#ff3a2a', 0.38 * al);
          break;
        case 'claw':
          for (k = 0; k < 3; k++) {
            var ox2 = (k - 1) * 0.55 * u;
            ctx.strokeStyle = 'rgba(255,65,75,' + (0.92 * al) + ')'; ctx.lineWidth = Math.max(2.2, 0.18 * u); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x + ox2 - 0.55 * u, y - 3.2 * u); ctx.lineTo(x + ox2 + 0.35 * u, y - 0.3 * u); ctx.stroke();
          }
          ctx.lineCap = 'butt';
          break;
        case 'crush':
          r = 7.5 * u * easeOut(p);
          glow(x, y, r, '#ffe680', 0.55 * al);
          ctx.strokeStyle = 'rgba(255,235,150,' + (0.92 * al) + ')'; ctx.lineWidth = Math.max(3, 0.42 * u * al);
          for (k = 0; k < 8; k++) { var ca = k * 0.785 + 0.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ca) * r, y + Math.sin(ca) * r * (portrait ? 0.7 : 0.5)); ctx.stroke(); }
          break;
        case 'stun':
          break;
        case 'dragon':
          if (!portrait) {
            var dw = (SX(96, 1) - x) * easeOut(Math.min(1, p * 1.3));
            ctx.fillStyle = lin(x, 0, x + dw, 0, [[0, 'rgba(255,120,40,0)'], [0.3, 'rgba(255,120,40,' + (0.58 * al) + ')'], [1, 'rgba(255,235,125,' + (0.78 * al) + ')']]);
            ctx.fillRect(x, SY(0, 0) - 2.6 * u, dw, (SY(0, 2) - SY(0, 0)) + 4.2 * u);
          } else {
            var dh = (y - wallY) * easeOut(Math.min(1, p * 1.3));
            ctx.fillStyle = lin(0, y, 0, y - dh, [[0, 'rgba(255,120,40,0)'], [0.35, 'rgba(255,120,40,' + (0.58 * al) + ')'], [1, 'rgba(255,235,125,' + (0.78 * al) + ')']]);
            ctx.fillRect(W * 0.1, y - dh, W * 0.8, dh);
          }
          break;
        case 'apoc':
          var axC = SX(f.x, 1), ayC = SY(f.x, 1);
          glow(axC, ayC, 38 * u, '#8b24c8', 0.6 * al);
          ctx.strokeStyle = 'rgba(225,130,255,' + (0.9 * al) + ')'; ctx.lineWidth = Math.max(3, 0.52 * u * al);
          for (k = 0; k < 10; k++) {
            var ax2 = k * 0.628 + 0.2;
            ctx.beginPath(); ctx.moveTo(axC, ayC); ctx.lineTo(axC + Math.cos(ax2) * 42 * u * easeOut(p), ayC + Math.sin(ax2) * (portrait ? 28 : 10) * u * easeOut(p)); ctx.stroke();
          }
          break;
        default:
          glow(x, y + yMid, (1.1 + p * 1.2) * u, c.color, 0.62 * al);
      }
    }
  }

  /* ---------------- juicy damage numbers ---------------- */
  var NUM_STYLE = { dmg: ['#ffffff', 1], crit: ['#ffe066', 1.58], tower: ['#7fe3ff', 1.02], dot: ['#a3e675', 0.82], heal: ['#6eff9b', 1.04], taken: ['#ff6b78', 1.04], wall: ['#ffb057', 1.12], miss: ['#c9cede', 0.88] };
  function drawNums(s) {
    var i, n, st, txt, fs, age, popSc;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (i = 0; i < s.nums.length; i++) {
      n = s.nums[i]; if (n.t <= 0) continue;
      st = NUM_STYLE[n.kind] || NUM_STYLE.dmg;
      if (n.kind === 'dot' && q.detail < 2) continue;
      age = 1 - n.t / n.t0;
      popSc = age < 0.16 ? easeOutBack(age / 0.16) : 1;
      if (n.kind === 'crit' && age < 0.24) popSc *= 1.15;
      txt = n.kind === 'miss' ? 'MISS' : (n.kind === 'heal' ? '+' : '') + U.fmt(n.v) + (n.kind === 'crit' ? '!' : '');
      fs = Math.max(11, (portrait ? 0.96 : 1.05) * u * st[1] * popSc);
      ctx.font = '800 ' + fs + 'px ' + FONT;
      ctx.globalAlpha = Math.min(1, n.t / 0.28);
      var nx = SX(n.x, n.row) + ((i * 37) % 5 - 2) * 0.22 * u;
      var ny = SY(n.x, n.row) - (portrait ? 2.2 : 3.4) * u - age * 2.8 * u;
      if (n.kind === 'crit' && q.glow) glow(nx, ny, fs * 1.1, '#ffd34a', 0.28 * ctx.globalAlpha);
      ctx.lineWidth = Math.max(2.4, fs * 0.19); ctx.strokeStyle = 'rgba(5,8,20,0.9)'; ctx.strokeText(txt, nx, ny);
      ctx.fillStyle = st[0]; ctx.fillText(txt, nx, ny);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- atmospheric overlays ---------------- */
  function drawOverlays(s, zk, dt) {
    ctx.fillStyle = lin(0, 0, 0, H * 0.18, [[0, 'rgba(5,8,18,0.72)'], [1, 'rgba(5,8,18,0)']]); ctx.fillRect(0, 0, W, H * 0.18);
    ctx.fillStyle = lin(0, H * 0.80, 0, H, [[0, 'rgba(5,8,18,0)'], [1, 'rgba(5,8,18,0.74)']]); ctx.fillRect(0, H * 0.80, W, H * 0.20);
    if (s.mode === 'tower') { ctx.fillStyle = 'rgba(110,50,210,0.18)'; ctx.fillRect(0, 0, W, H); }
    else if (s.mode === 'boss') { ctx.fillStyle = 'rgba(190,30,60,0.16)'; ctx.fillRect(0, 0, W, H); }
    var boss = LX.Sim.boss(s);
    if (boss) { ctx.fillStyle = 'rgba(200,30,50,' + (0.05 + 0.035 * Math.sin(t * 4)) + ')'; ctx.fillRect(0, 0, W, H); }
    if (s.wall.hp / s.wall.max < 0.25 && s.result === 'running') { ctx.fillStyle = 'rgba(255,40,40,' + (0.08 + 0.05 * Math.sin(t * 5)) + ')'; ctx.fillRect(0, 0, W, H); }
    if (s.result === 'defeat') { ctx.fillStyle = 'rgba(140,20,40,' + (0.25 + 0.1 * Math.sin(t * 3)) + ')'; ctx.fillRect(0, 0, W, H); }
    if (s.result === 'win') { ctx.fillStyle = 'rgba(255,210,90,0.14)'; ctx.fillRect(0, 0, W, H); }
    if (s.paused) { ctx.fillStyle = 'rgba(6,8,26,0.45)'; ctx.fillRect(0, 0, W, H); }
    if (flash.a > 0) { flash.a = Math.max(0, flash.a - dt * 2.6); ctx.fillStyle = flash.c; ctx.globalAlpha = flash.a; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }

  /* ---------------- frame ---------------- */
  R.frame = function (dt, now) {
    if (!ctx) return;
    var s = LX.Game.sim, st = LX.Game.state;
    t = now / 1000;
    if (wallRipple > 0) wallRipple = Math.max(0, wallRipple - dt * 2.5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    if (!s || !st) { ctx.fillStyle = '#070a14'; ctx.fillRect(0, 0, W, H); return; }
    var zk = drawBg(s, dt);
    var sx = 0, sy = 0;
    if (s.shake > 0 && q.shake && !q.perf) {
      var m = Math.min(1, s.shake) * 7.5;
      sx = (Math.random() - 0.5) * 2 * m; sy = (Math.random() - 0.5) * 2 * m;
    }
    ctx.save(); ctx.translate(sx, sy);
    drawGround(s);
    drawZones(s);
    drawFortress(s);
    drawUnits(s);
    drawProjectiles(s);
    drawFxList(s);
    drawLocalFx(dt);
    if (q.nums) drawNums(s);
    drawSparks(dt);
    ctx.restore();
    drawAmbient(dt, zk);
    drawOverlays(s, zk, dt);
  };

  /* ---------------- battle events -> sparks, bursts & flashes ---------------- */
  R.bind = function () {
    var B = LX.Bus;
    B.on('sim:kill', function (e) {
      if (e.boss) {
        addSparks(e.x, e.row, 54, ['#ffd34a', '#ffffff', '#ff8a3a', '#ff4d6d'], 180);
        flash.a = 0.5; flash.c = '#fff6d0';
      } else {
        addSparks(e.x, e.row, e.elite ? 14 : 6, e.elite ? ['#ffd34a', '#ffffff', '#ffe082'] : elemColors(e.elem), e.elite ? 115 : 75);
      }
    });
    B.on('sim:bossSpawn', function () { flash.a = 0.55; flash.c = '#ffd0d8'; });
    B.on('sim:bossPhase', function (e) {
      flash.a = 0.32; flash.c = '#ff6b80';
      var s = LX.Game.sim, b = s && LX.Sim.boss(s);
      if (b) {
        addLocalFx({ type: 'bossPhase', wx: b.x, row: b.row, t: 0.65 });
        addSparks(b.x, b.row, 26, ['#ff4d6d', '#ffd34a', '#ffffff'], 150);
      }
    });
    B.on('sim:defeat', function () { flash.a = 0.55; flash.c = '#ff2a3a'; });
    B.on('sim:win', function () { flash.a = 0.5; flash.c = '#ffe9a0'; });
    B.on('sim:skill', function (e) {
      var colE = (D.ELEM[e.elem] || D.ELEM.neutral).color;
      var s = LX.Game.sim, h = null, i;
      if (s && e.id) for (i = 0; i < s.heroes.length; i++) if (s.heroes[i].id === e.id) { h = s.heroes[i]; break; }
      var hp = h ? heroWorldPos(h) : { x: SX(e.x, e.row), y: SY(e.x, e.row) };
      addSparksXY(hp.x, hp.y - (portrait ? 0 : 2.0 * u), 14, elemColors(e.elem), 105);
      addLocalFx({ type: 'skillBurst', sx: hp.x, sy: hp.y, wx: e.x, row: e.row, c: colE, label: e.name ? LX.L(e.name) : '', t: 0.65 });
    });
    B.on('sim:wallHit', function () {
      wallRipple = 1;
      if (portrait) addSparksXY(W * 0.5 + (Math.random() - 0.5) * W * 0.4, wallY, 5, ['#7dd3fc', '#ffe9a0'], 60, 120);
      else addSparksXY(SX(95, 1), SY(95, 1) - u, 5, ['#7dd3fc', '#ffe9a0'], 60, 120);
    });
    B.on('sim:evolve', function () { flash.a = 0.5; flash.c = '#d8a0ff'; });
  };
})(typeof window !== 'undefined' ? window : globalThis);
