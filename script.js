/* MUSPIRATION official website: small, dependency-free JavaScript */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 0. Floating pill header on scroll */
  var siteHeader = document.querySelector('.site-header');

  if (siteHeader) {
    var scrollThreshold = 80;
    var scrollTicking = false;

    function updateFloatingHeader() {
      siteHeader.classList.toggle('is-compact', window.scrollY > scrollThreshold);
      scrollTicking = false;
    }

    window.addEventListener('scroll', function () {
      if (!scrollTicking) {
        window.requestAnimationFrame(updateFloatingHeader);
        scrollTicking = true;
      }
    }, { passive: true });

    updateFloatingHeader();
  }

  /* 1. Footer year: always shows the current year */
  var year = document.getElementById('year');
  if (year) { year.textContent = new Date().getFullYear(); }

  /* 2. Mobile menu */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  var desktopQuery = window.matchMedia('(min-width: 900px)');

  function setMenu(open) {
    if (!toggle || !nav) { return; }
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { setMenu(false); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.site-header')) { setMenu(false); }
    });
    var onResize = function (q) { if (q.matches) { setMenu(false); } };
    if (desktopQuery.addEventListener) { desktopQuery.addEventListener('change', onResize); }
  }

  /* 3. After an in-page link is used, move keyboard focus to that section */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) { return; }
    var id = link.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : null;
    if (target && target.tagName === 'SECTION') {
      window.setTimeout(function () { target.focus({ preventScroll: true }); }, reduceMotion ? 0 : 600);
    }
  });

  /* 4. Highlight the nav link of the section currently on screen */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a'));
  var sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var activeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        navLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + entry.target.id;
          a.classList.toggle('is-active', on);
          if (on) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { activeObserver.observe(s); });
  }

  /* 5. Gentle reveal as sections scroll into view */
  var revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          helloCard(entry.target);   /* section 8: the card's icon says hello */
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* 6. Decorative sound-wave bars in the hero */
  document.querySelectorAll('.wave').forEach(function (wave) {
    var count = parseInt(wave.getAttribute('data-bars'), 10) || 30;
    for (var i = 0; i < count; i++) {
      var envelope = Math.pow(Math.sin(Math.PI * (i + 0.5) / count), 0.8);
      var variation = Math.abs(Math.sin(i * 0.75) * 0.6 + Math.sin(i * 1.9 + 1) * 0.4);
      var bar = document.createElement('i');
      bar.style.height = Math.round(14 + 86 * envelope * (0.3 + 0.7 * variation)) + '%';
      wave.appendChild(bar);
    }
  });

  /* 7. MUSPIRATION atmospheric particles */
  (function () {
    var canvas = document.getElementById('muspiration-particles');
    if (!canvas || reduceMotion) { return; }

    var ctx = canvas.getContext('2d');
    if (!ctx) { return; }

    var particles = [];
    var width = 0;
    var height = 0;
    var dpr = 1;
    var animationFrame;
    var startTime = performance.now();

    var cycleDuration = 24000;
    var colours = [
      'rgba(225, 232, 245,',
      'rgba(190, 205, 225,',
      'rgba(157, 184, 245,',
      'rgba(255, 255, 255,'
    ];

    function random(min, max) {
      return Math.random() * (max - min) + min;
    }

    function createParticle(index, count) {
      return {
        x: random(0, width),
        y: random(0, height),
        size: random(0.5, 1.8),
        speed: random(0.08, 0.35),
        drift: random(-0.3, 0.3),
        phase: random(0, Math.PI * 2),
        angle: (index / Math.max(1, count)) * Math.PI * 2,
        orbit: random(20, Math.min(width, height) * 0.25),
        alpha: random(0.2, 0.75),
        colour: colours[Math.floor(random(0, colours.length))],
        spark: Math.random() > 0.94
      };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.min(
        110,
        Math.max(45, Math.round(width * height / 18000))
      );

      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push(createParticle(i, count));
      }
    }

    function smooth(value) {
      return value * value * (3 - 2 * value);
    }

    function draw(time) {
      if (document.hidden) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      var elapsed = time - startTime;
      var motionTime = elapsed + 4200 * (1 - Math.exp(-elapsed / 1800)); 
      var progress = (motionTime % cycleDuration) / cycleDuration;

      /* Gather particles towards a rotating formation, then disperse */
      var gather = (1 - Math.cos(progress * Math.PI * 2)) / 2;
      gather = smooth(gather);

      var centreX = width * 0.5;
      var centreY = height * 0.48;
      var rotation = motionTime * 0.00016;

      particles.forEach(function (p, index) {
        var entranceBoost = 1 + 0.75 * (1 - smooth(Math.min(elapsed / 5000, 1)));
        
        p.x += p.drift * p.speed * entranceBoost;
        p.y -= p.speed * entranceBoost;

        if (p.x < -10) { p.x = width + 10; }
        if (p.x > width + 10) { p.x = -10; }
        if (p.y < -10) { p.y = height + 10; }

        var angle = p.angle + rotation + index * 0.035;
        var targetRadius = p.orbit * (p.spark ? 1.35 : 1);

        var targetX = centreX + Math.cos(angle) * targetRadius;
        var targetY = centreY + Math.sin(angle) * targetRadius * 0.65;

        var x = p.x + (targetX - p.x) * gather;
        var y = p.y + (targetY - p.y) * gather;

        var twinkle = 0.65 + Math.sin(elapsed * 0.002 + p.phase) * 0.35;
        var alpha = p.alpha * twinkle;

        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.colour + alpha + ')';
        ctx.shadowBlur = p.spark ? 12 : 5;
        ctx.shadowColor = p.spark
          ? 'rgba(157, 184, 245, 0.8)'
          : 'rgba(220, 230, 255, 0.35)';
        ctx.fill();

        /* Occasional brighter sparks */
        if (p.spark && Math.sin(elapsed * 0.003 + p.phase) > 0.88) {
          ctx.beginPath();
          ctx.arc(x, y, p.size * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.fill();
        }
      });

      ctx.shadowBlur = 0;
      animationFrame = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !animationFrame) {
        animationFrame = requestAnimationFrame(draw);
      }
    });

    animationFrame = requestAnimationFrame(draw);
  })();

  /* 8. Card motion: staggered entrances, light, tilt, icon personalities.
        The entrance itself is CSS (style.css section 23) and rides on the
        .is-visible class added by section 5, so there is only one observer.
        This section only (a) works out each card's column, so the stagger
        follows the visual grid at any width, (b) follows the mouse over a
        card, (c) plays icons, and (d) one optional soft note on icon click.
        Skipped entirely for visitors who prefer reduced motion. */
 var CARD_SETS = [
  {
    grid: '#explore .pillars',
    card: '.pillar',
    mode: 'beat',
    tilt: 9.5,
    pull: 5,
    notes: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]
  }, /* C major pentatonic */

  {
    grid: '#collaborate .collab-grid',
    card: '.collab',
    mode: 'ensemble',
    tilt: 6.75,
    pull: 4,
    notes: [261.63, 329.63, 392.00, 523.25]
  }, /* C major chord */

  {
    grid: '.interest-grid',
    card: '.interest-card',
    mode: 'deal',
    tilt: 4.75,
    pull: 4,
    notes: [220.00, 261.63, 293.66, 329.63, 392.00, 440.00]
  }, /* A minor pentatonic */

  {
    grid: '.statements',
    card: '.statement',
    mode: 'staff'
  },

  {
    grid: '.hero-grid',
    card: '.hero-text, .hero-art',
    mode: 'hero',
    tilt: 6,
    pull: 3.5
  }
];
  var cardSets = [];
  var activeCard = null;
  var lastMove = null;
  var moveFrame = 0;
  var lastPointerType = 'mouse';
  var audioCtx = null;

  /* Icon movement: adds .is-play for a moment (CSS does the rest). Declared
     as functions so section 5 can call helloCard before this section runs. */
  function playIcon(card) {
    if (reduceMotion || card.classList.contains('is-play')) { return; }
    card.classList.add('is-play');
    window.clearTimeout(card._playTimer);
    card._playTimer = window.setTimeout(function () { card.classList.remove('is-play'); }, 1500);
  }

  /* When a card is revealed, its icon plays once, after the card's own
     entrance has completely finished. The entrance is a CSS animation, so
     the script waits for that animation's own "finished" signal (stagger
     delay and duration included, whatever the CSS says). If the animation
     cannot be found, it falls back to adding the two computed times. */
  function helloCard(el) {
    if (   !el._set ||   el._set.def.mode === 'staff' ||   el._set.def.mode === 'hero' ) {   return; }
    var play = function () { window.setTimeout(function () { playIcon(el); }, 80); };
    var entrance = el.getAnimations ? el.getAnimations().filter(function (a) { return a.animationName === 'mus-card-in'; })[0] : null;
    if (entrance) {
      entrance.finished.then(play, function () { /* cancelled: do nothing */ });
      return;
    }
    var cs = window.getComputedStyle(el);
    var toMs = function (v) { return (parseFloat(v) || 0) * (/ms/.test(v) ? 1 : 1000); };
    window.setTimeout(play, toMs(cs.animationDelay.split(',')[0]) + toMs(cs.animationDuration.split(',')[0]));
  }

  function layoutCards() {
    function unique(list) {
      return list.filter(function (v, i) { return list.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    }
    cardSets.forEach(function (set) {
      var lefts = unique(set.cards.map(function (c) { return Math.round(c.offsetLeft); }));
      var tops = unique(set.cards.map(function (c) { return Math.round(c.offsetTop); }));
      var n = lefts.length;
      set.cards.forEach(function (c, i) {
        var col = lefts.indexOf(Math.round(c.offsetLeft));
        var row = tops.indexOf(Math.round(c.offsetTop));
        var d = 0;
        var side = n > 1 ? (col * 2 < n - 1 ? 'l' : 'r') : (i % 2 ? 'r' : 'l');
        if (n === 1) { col = i % 2; }   /* one column: alternate heavy and light beats */
        if (n > 1) {
          if (set.def.mode === 'beat') { d = col * 90 + row * 80; }
          else if (set.def.mode === 'ensemble') { d = n === 4 ? Math.abs(col - 1.5) * 120 : col * 100 + row * 80; }
          else if (set.def.mode === 'deal') { d = col * 150 + row * 80; }
          else { d = col * 140; }
        }
        c.style.setProperty('--d', Math.round(d) + 'ms');
        c.setAttribute('data-col', col);
        c.setAttribute('data-side', side);
      });
    });
  }

  function leaveCard() {
    if (!activeCard) { return; }
    activeCard.classList.remove('is-hot');
    ['--rx', '--ry', '--tx', '--ty', '--mx', '--my', '--ea'].forEach(function (p) {
      activeCard.style.removeProperty(p);
    });
    activeCard = null;
  }

  function followPointer() {
    moveFrame = 0;
    if (!activeCard || !lastMove) { return; }
    var def = activeCard._set.def;
    var rect = activeCard.getBoundingClientRect();
    var px = (lastMove.clientX - (rect.left + rect.width / 2)) / activeCard.offsetWidth + 0.5;
    var py = (lastMove.clientY - (rect.top + rect.height / 2)) / activeCard.offsetHeight + 0.5;
    px = Math.min(1, Math.max(0, px));
    py = Math.min(1, Math.max(0, py));
    var dx = px - 0.5;
    var dy = py - 0.5;
    var s = activeCard.style;
    var k = lastMove.pointerType === 'touch' ? 0.8 : 1;   /* a finger gets a gentler tilt than a mouse */
    s.setProperty('--rx', (-dy * 2 * def.tilt * k).toFixed(2) + 'deg');
    s.setProperty('--ry', (dx * 2 * def.tilt * k).toFixed(2) + 'deg');
    s.setProperty('--tx', (dx * 2 * def.pull).toFixed(2) + 'px');
    s.setProperty('--ty', (dy * 2 * def.pull).toFixed(2) + 'px');
    s.setProperty('--mx', (px * 100).toFixed(1) + '%');
    s.setProperty('--my', (py * 100).toFixed(1) + '%');
    s.setProperty('--ea', (Math.atan2(dx, -dy) * 180 / Math.PI + 180).toFixed(1) + 'deg');
  }

  /* One soft plucked note, only when an icon is clicked or tapped */
  function pluck(card) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return; }
    try {
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') { audioCtx.resume(); }
      var notes = card._set.def.notes;
      card._clicks = (card._clicks || 0) + 1;
      var freq = notes[(card._idx + (card._clicks - 1) * 2) % notes.length];
      var t = audioCtx.currentTime;
      var master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, t);
      master.gain.exponentialRampToValueAtTime(0.09, t + 0.012);
      master.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      master.connect(audioCtx.destination);
      [['triangle', freq, 1], ['sine', freq * 2, 0.28]].forEach(function (p) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = p[0];
        osc.frequency.value = p[1];
        gain.gain.value = p[2];
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + 1.2);
      });
    } catch (err) { /* sound is a bonus; ignore any failure */ }
  }

  function ripple(card, e) {
    var rect = card.getBoundingClientRect();
    var dot = document.createElement('span');
    dot.className = 'mus-ripple';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.left = (e.clientX - rect.left) + 'px';
    dot.style.top = (e.clientY - rect.top) + 'px';
    card.appendChild(dot);
    dot.addEventListener('animationend', function () { dot.remove(); });
    window.setTimeout(function () { dot.remove(); }, 1000);
  }

  (function () {
    if (reduceMotion) { return; }

    CARD_SETS.forEach(function (def) {
      var grid = document.querySelector(def.grid);
      if (!grid) { return; }
      var cards = Array.prototype.filter.call(grid.children, function (c) { return c.matches(def.card); });
      if (!cards.length) { return; }
      var set = { def: def, cards: cards };
      cards.forEach(function (c, i) { c._set = set; c._idx = i; });
      cardSets.push(set);
    });
    if (!cardSets.length) { return; }

    layoutCards();
    var resizeTimer;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(layoutCards, 150);
    });

/* Tilt, magnet and light: mouse and pen only, on large screens */
var finePointer = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');

document.addEventListener('pointerdown', function (e) {
  lastPointerType = e.pointerType;
}, { passive: true });

document.addEventListener('pointermove', function (e) {
  if ((e.pointerType !== 'mouse' && e.pointerType !== 'pen') || !finePointer.matches) {
    return;
  }

  lastPointerType = e.pointerType;

  var card = e.target.closest ? e.target.closest('[data-col]') : null;

  if (card && !(card._set && card._set.def.tilt)) {
    card = null;
  }

  if (card !== activeCard) {
    leaveCard();

    if (card) {
      activeCard = card;
      card.classList.add('is-hot');

      if (card._set.def.mode !== 'hero') {
        playIcon(card);
      }
    }
  }

  if (activeCard) {
    lastMove = e;

    if (!moveFrame) {
      moveFrame = window.requestAnimationFrame(followPointer);
    }
  }
}, { passive: true });
    /* Touch: the same tilt, driven by the finger. Nothing here calls
       preventDefault, and the cards use touch-action: pan-y (style.css), so
       the browser keeps full control of vertical scrolling: if the finger starts to scroll the
       page, the browser sends pointercancel and the card is released at once.
       The tilt only engages after a short hold (so a quick scroll flick never
       tilts anything) and is dropped if the finger drifts vertically first. */
    var touchCard = null;
    var touchTimer = 0;
    var touchStart = null;

    function touchEnd() {
      window.clearTimeout(touchTimer);
      touchCard = null;
      touchStart = null;
      leaveCard();   /* clears the variables; the CSS transition eases the card back */
    }
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch' || !e.isPrimary) { return; }
      var card = e.target.closest ? e.target.closest('[data-col]') : null;
      if (!card || !card._set || !card._set.def.tilt) { return; }
      touchEnd();
      touchCard = card;
      touchStart = { x: e.clientX, y: e.clientY };
      lastMove = e;
      touchTimer = window.setTimeout(function () {
        if (!touchCard) { return; }
        leaveCard();
        activeCard = touchCard;
        activeCard.classList.add('is-hot');
        if (!moveFrame) { moveFrame = window.requestAnimationFrame(followPointer); }
      }, 70);
    }, { passive: true });
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'touch' || !e.isPrimary || !touchCard) { return; }
      lastMove = e;
      if (activeCard === touchCard) {
        if (!moveFrame) { moveFrame = window.requestAnimationFrame(followPointer); }
      } else if (Math.abs(e.clientY - touchStart.y) > 8) {
        touchEnd();   /* moving up or down before the hold: this is a scroll, not a tilt */
      }
    }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        if (e.pointerType === 'touch' && e.isPrimary) { touchEnd(); }
      }, { passive: true });
    });

    document.documentElement.addEventListener('mouseleave', leaveCard);
    window.addEventListener('blur', leaveCard);
    window.addEventListener('scroll', leaveCard, { passive: true });

           /* Click or tap: a soft ripple from the point of contact. */
    document.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('[data-col]') : null;

      if (
        !card ||
        !card._set ||
        card._set.def.mode === 'staff' ||
        card._set.def.mode === 'hero'
      ) {
        return;
      }

      ripple(card, e);

      var chip = e.target.closest(
        '.pillar-icon, .collab-icon, .interest-icon'
      );

      if (lastPointerType === 'touch' || chip) {
        playIcon(card);
      }

      if (chip) {
        pluck(card);
      }
    });

  })(); /* End of card-interaction system */


  /* =========================================
     MUSPIRATION HERO ENTRANCE
     Panel from left, logo from right
     ========================================= */

  (function () {
    function animateHeroEntrance() {
      var panel = document.querySelector('.hero-text');
      var logo = document.querySelector('.hero-art img');

      if (!panel || !logo || reduceMotion) return;

      var panelRect = panel.getBoundingClientRect();
      var logoRect = logo.getBoundingClientRect();

      var panelDistance = window.innerWidth + panelRect.right + 40;
      var logoDistance = window.innerWidth - logoRect.left + 40;

      var settings = {
        duration: 1800,
        delay: 150,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards'
      };

      var panelAnimation = panel.animate([
        { transform: 'translateX(-' + panelDistance + 'px)', opacity: 0 },
        { transform: 'translateX(18px)', opacity: 1, offset: 0.8 },
        { transform: 'translateX(0)', opacity: 1 }
      ], settings);

      var logoAnimation = logo.animate([
        { transform: 'translateX(' + logoDistance + 'px)', opacity: 0 },
        { transform: 'translateX(-18px)', opacity: 1, offset: 0.8 },
        { transform: 'translateX(0)', opacity: 1 }
      ], settings);

      panelAnimation.onfinish = function () {
        panelAnimation.cancel();
      };

      logoAnimation.onfinish = function () {
        logoAnimation.cancel();
      };
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', animateHeroEntrance, {
        once: true
      });
    } else {
      animateHeroEntrance();
    }
  })();

})(); /* End of main website script */
