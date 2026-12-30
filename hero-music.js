/* MUSPIRATION hero: the staff and notes become the words. Load after script.js. */
(function () {
  'use strict';
  var root = document.documentElement;

  function boot() {
    if (!root.classList.contains('hm-pending')) { return; }   /* reduced motion, or failsafe already ran */
    var panel = document.querySelector('.hero-text');
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext && canvas.getContext('2d');
    var done = false, raf = 0, watchdog = 0, startWidth = window.innerWidth;
    var parts = [];

    function $(s) { return panel.querySelector(s); }
    function finish() {
      if (done) { return; }
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(watchdog);
      root.classList.remove('hm-pending');
      if (panel) {
        Array.prototype.forEach.call(panel.children, function (el) {
          el.style.opacity = ''; el.style.clipPath = '';
        });
        panel.removeEventListener('click', finish);
        panel.removeEventListener('focusin', finish);
      }
      window.removeEventListener('resize', onResize);
      canvas.remove();
    }
    function onResize() { if (window.innerWidth !== startWidth) { finish(); } }

    /* Skip if unsupported, or the visitor arrived further down the page */
    if (!panel || !ctx || panel.getBoundingClientRect().bottom < 120) { finish(); return; }
    window.hmStarted = true;
    watchdog = setTimeout(finish, 14000);
    panel.addEventListener('click', finish);      /* tap or click skips */
    panel.addEventListener('focusin', finish);    /* keyboard users never wait */
    window.addEventListener('resize', onResize);

    var entrance = panel.getAnimations ? panel.getAnimations().map(function (a) {
      return a.finished.catch(function () {});
    }) : [new Promise(function (r) { setTimeout(r, 1300); })];
    var fonts = document.fonts ? Promise.race([
      document.fonts.ready,
      new Promise(function (r) { setTimeout(r, 1500); })
    ]) : null;

    Promise.all(entrance.concat(fonts)).then(function () {
      if (!done) { run(); }
    }).catch(finish);

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
    function span(t, a, b) { return ease((t - a) / (b - a)); }

    /* Read the real letters' positions and sample their shapes */
    function sample(el, step) {
      var box = panel.getBoundingClientRect();
      var cs = getComputedStyle(el);
      var off = document.createElement('canvas');
      var W = off.width = panel.clientWidth, H = off.height = panel.clientHeight;
      var o = off.getContext('2d');
      o.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var asc = o.measureText('M').fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.95;
      var node = el.firstChild, range = document.createRange(), i, x, y, pts = [];
      for (i = 0; i < node.length; i++) {
        range.setStart(node, i); range.setEnd(node, i + 1);
        var r = range.getBoundingClientRect();
        o.fillText(node.textContent[i], r.left - box.left, r.top - box.top + asc);
      }
      var data = o.getImageData(0, 0, W, H).data;
      for (y = 0; y < H; y += step) {
        for (x = 0; x < W; x += step) {
          if (data[(y * W + x) * 4 + 3] > 128) { pts.push({ x: x, y: y }); }
        }
      }
      return pts;
    }

    function run() {
      var W = panel.clientWidth, H = panel.clientHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, W < 600 ? 1.5 : 2);
      canvas.className = 'hm-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.width = W * dpr; canvas.height = H * dpr;
      panel.appendChild(canvas);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var title = $('.hero-title'), tag = $('.hero-tagline');
      var mobile = W < 600;
      var titlePts = sample(title, mobile ? 3 : 4);
      var tagPts = sample(tag, mobile ? 2 : 3);
      var pad = W * 0.07;
      var gap = Math.max(10, Math.min(18, H / 34));
      var midY = title.offsetTop + title.offsetHeight / 2;
      function lineY(i) { return midY + (i - 2) * gap; }

      /* Notes: x position (0-1), staff step (0 = bottom line), beamed partner */
      var score = [[0.08, 2], [0.2, 4], [0.27, 5, 1], [0.42, 7], [0.54, 4], [0.62, 3, 1], [0.76, 6], [0.88, 2]];
      if (mobile) { score = [[0.08, 2], [0.24, 4], [0.33, 5, 1], [0.55, 7], [0.72, 3], [0.82, 4, 1]]; }
      var r = gap * 0.58;
      var notes = score.map(function (n) {
        return { x: pad + n[0] * (W - 2 * pad), y: lineY(4) - n[1] * gap / 2, beam: !!n[2] };
      });
      notes.forEach(function (n, i) {
        if (n.beam) {
          var p = notes[i - 1];
          p.top = n.top = Math.min(p.y, n.y) - gap * 3;
          n.mate = p; p.paired = true;
        }
      });

      /* Every letter point gets one particle. About 60% start on a staff
         line, the rest inside a note. Sorting by x keeps the flow ordered. */
      var targets = titlePts.concat(tagPts).map(function (p, i) {
        return { x: p.x, y: p.y, tag: i >= titlePts.length };
      }).sort(function (a, b) { return a.x - b.x; });
      var lineCount = Math.ceil(targets.length * 0.6 / 5);
      var seg = (W - 2 * pad) / lineCount;
      var li = 0, ni = 0;
      targets.forEach(function (t, i) {
        var f = i / targets.length;
        var p = { tx: t.x, ty: t.y, tag: t.tag, delay: f * 450 + Math.random() * 180, wave: Math.random() - 0.5 };
        if (i % 5 < 3) {
          p.line = li % 5;
          p.sx = pad + (Math.floor(li / 5) + 0.5) * seg;
          p.sy = lineY(p.line);
          li++;
        } else {
          var n = notes[Math.min(notes.length - 1, Math.floor(f * notes.length))];
          var a = Math.random() * 6.283, d = Math.sqrt(Math.random());
          p.note = true;
          if (ni % 3) { p.sx = n.x + Math.cos(a) * r * d; p.sy = n.y + Math.sin(a) * r * 0.75 * d; }
          else { p.sx = n.x + r * 0.9; p.sy = n.y - Math.random() * gap * 3; }
          p.bx = p.sx + (Math.random() - 0.5) * gap * 3;   /* gentle burst point */
          p.by = p.sy + (Math.random() - 0.5) * gap * 3;
          ni++;
        }
        parts.push(p);
      });

      var buttons = Array.prototype.map.call(panel.querySelectorAll('.btn'), function (b) {
        return { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight };
      });
      var row = $('.btn-row');
      /* offsets are relative to .btn-row if it is the offset parent, otherwise to the panel */
      buttons.forEach(function (b, i) {
        if (panel.querySelectorAll('.btn')[i].offsetParent === row) { b.x += row.offsetLeft; b.y += row.offsetTop; }
      });

      function drawNote(n, alpha, lift) {
        var y = n.y + lift, top = (n.top === undefined ? n.y - gap * 3.2 : n.top) + lift;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = ctx.strokeStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(n.x, y, r, r * 0.72, -0.35, 0, 6.283); ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(n.x + r * 0.9, y - 1); ctx.lineTo(n.x + r * 0.9, top); ctx.stroke();
        if (n.mate) {
          ctx.lineWidth = gap * 0.35;
          ctx.beginPath(); ctx.moveTo(n.mate.x + r * 0.9, top); ctx.lineTo(n.x + r * 0.9, top); ctx.stroke();
        } else if (!n.paired) {
          ctx.beginPath(); ctx.moveTo(n.x + r * 0.9, top);
          ctx.bezierCurveTo(n.x + r * 1.2, top + gap, n.x + r * 2.6, top + gap * 1.1, n.x + r * 1.9, top + gap * 2.2);
          ctx.stroke();
        }
      }

      var start = null;
      function show(sel, a) { var el = $(sel); if (el) { el.style.opacity = a; } }

      function frame(now) {
        try {
          if (start === null) { start = now; }
          var t = now - start;
          ctx.clearRect(0, 0, W, H);

          var draw = span(t, 0, 1100);          /* staff draws in */
          var burst = span(t, 2400, 3000);      /* notes dissolve */
          var handoff = span(t, 4600, 5200);    /* particles become real type */
          var fade = 1 - handoff;

          /* barlines */
          ctx.globalAlpha = 0.45 * draw * (1 - span(t, 2700, 3300));
          ctx.fillStyle = '#9DB8F5';
          ctx.fillRect(pad, lineY(0), 1, gap * 4);
          ctx.fillRect(W - pad, lineY(0), 1.5, gap * 4);

          if (t > 900 && burst < 1) {
            notes.forEach(function (n, i) {
              var a = span(t, 900 + i * 140, 1300 + i * 140);
              drawNote(n, a * (1 - burst), (1 - a) * 8 + Math.sin(t / 260 + i * 0.8) * 1.8);
            });
          }

          for (var i = 0; i < parts.length; i++) {
            var p = parts[i];
            var m = span(t, 2900 + p.delay, 4000 + p.delay);
            var x, y;
            if (p.note) {
              if (burst <= 0 || fade <= 0) { continue; }
              var fx = p.sx + (p.bx - p.sx) * burst, fy = p.sy + (p.by - p.sy) * burst;
              x = fx + (p.tx - fx) * m;
              y = fy + (p.ty - fy) * m + Math.sin(m * Math.PI) * p.wave * gap * 3;
              ctx.globalAlpha = burst * fade;
              ctx.fillStyle = m < 0.8 ? '#9DB8F5' : (p.tag ? '#B2C8F7' : '#fff');
              ctx.fillRect(x - 1, y - 1, 2.2, 2.2);
            } else {
              /* A staff line is a row of short dashes. They bend, part and shrink into letter points. */
              if (p.sx > pad + (W - 2 * pad) * draw || fade <= 0) { continue; }
              var bend = Math.sin(p.sx / W * 7 + t / 260 + p.line * 0.6) * gap * 1.4;
              var arc = Math.sin(m * Math.PI);
              x = p.sx + (p.tx - p.sx) * m;
              y = p.sy + (p.ty - p.sy) * m + bend * (arc + span(t, 2500, 2900) * (1 - m) * 0.45);
              var len = 2.2 + (seg + 0.6 - 2.2) * (1 - ease(m * 1.8));
              ctx.globalAlpha = (0.65 + 0.35 * m) * fade;
              ctx.fillStyle = m > 0.8 ? (p.tag ? '#B2C8F7' : '#fff') : '#9DB8F5';
              ctx.fillRect(x - len / 2, y - 0.8, len, m > 0.8 ? 2.2 : 1.3);
            }
          }

          /* point of light leading the drawing */
          if (draw > 0 && draw < 1) {
            ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff';
            for (var l = 0; l < 5; l++) {
              ctx.beginPath(); ctx.arc(pad + (W - 2 * pad) * draw, lineY(l), 1.8, 0, 6.283); ctx.fill();
            }
          }

          show('.hero-title', handoff);
          show('.eyebrow', span(t, 4900, 5400));
          show('.hero-tagline', span(t, 4850, 5450));
          show('.wave', span(t, 5300, 5800));

          /* paragraph: swept in by a single staff line, kept crisp for reading */
          var intro = $('.hero-intro'), sweep = span(t, 5500, 6500);
          intro.style.opacity = sweep > 0 ? 1 : 0;
          intro.style.clipPath = 'inset(0 ' + (100 - sweep * 100) + '% 0 0)';
          if (sweep > 0 && sweep < 1) {
            ctx.globalAlpha = Math.sin(sweep * Math.PI); ctx.fillStyle = '#2563EB';
            ctx.fillRect(intro.offsetLeft + intro.offsetWidth * sweep, intro.offsetTop, 2, intro.offsetHeight);
          }

          /* buttons: a blue line traces each outline, then the button appears */
          var trace = span(t, 6200, 6900);
          if (trace > 0) {
            ctx.strokeStyle = '#9DB8F5'; ctx.lineWidth = 1.5;
            ctx.globalAlpha = 1 - span(t, 6900, 7400);
            buttons.forEach(function (b) {
              var len = 2 * (b.w + b.h);
              ctx.setLineDash([len * trace, len]);
              ctx.strokeRect(b.x, b.y, b.w, b.h);
            });
            ctx.setLineDash([]);
          }
          show('.btn-row', span(t, 6700, 7300));

          if (t < 7450) { raf = requestAnimationFrame(frame); } else { finish(); }
        } catch (err) { finish(); }
      }
      raf = requestAnimationFrame(frame);
    }
  }

  /* script.js starts the panel entrance on DOMContentLoaded; we queue after it */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else { boot(); }
})();
