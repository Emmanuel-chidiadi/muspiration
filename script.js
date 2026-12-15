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

})();
