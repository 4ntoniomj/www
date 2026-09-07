(function () {
  "use strict";

  var root = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var toggle = document.getElementById("theme-toggle");

  function currentTheme() {
    var stamped = root.getAttribute("data-theme");
    if (stamped) return stamped;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  try {
    var saved = localStorage.getItem("4sys-theme");
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
  } catch (e) {}

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("4sys-theme", next); } catch (e) {}
    });
  }

  var nav = document.getElementById("nav");
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      nav.classList.toggle("is-stuck", window.scrollY > 12);
      ticking = false;
    });
  }
  if (nav) {
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  var hero = document.querySelector(".hero-sec");
  var targets = [].filter.call(
    document.querySelectorAll("[data-reveal]"),
    function (el) { return !hero || !hero.contains(el); }
  );

  requestAnimationFrame(function () {
    if (!hero) return;
    hero.querySelectorAll("[data-reveal]").forEach(function (el) {
      el.classList.add("is-in");
    });
  });

  if (reduced || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0 });

    targets.forEach(function (el) { io.observe(el); });
  }

  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    var pending = null;

    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (ev) {
        if (pending) return;
        pending = requestAnimationFrame(function () {
          pending = null;
          var box = card.getBoundingClientRect();
          card.style.setProperty("--mx", (ev.clientX - box.left) + "px");
          card.style.setProperty("--my", (ev.clientY - box.top) + "px");
        });
      }, { passive: true });
    });
  }

  var clock = document.getElementById("clock");
  var fmt = null;
  try {
    fmt = new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", hour12: false
    });
  } catch (e) {}

  if (clock && fmt) {
    (function tick() {
      clock.textContent = fmt.format(new Date());
      setTimeout(tick, 20000);
    })();
  } else if (clock) {
    clock.parentNode.style.display = "none";
  }

  var net  = document.querySelector(".net");
  var sigs = document.querySelector(".sigs");

  var RUTAS = [
    { p: [[60, 180], [330, 120], [860, 90]],       dur: 13, fase: .31 },
    { p: [[560, 960], [880, 820], [1240, 880]],    dur: 11, fase: .64 },
    { p: [[880, 820], [1380, 520], [1520, 300]],   dur: 15, fase: .13 },
    { p: [[1240, 880], [1560, 740], [1520, 300]],  dur: 12, fase: .75 },
    { p: [[70, 760], [250, 930], [560, 960]],      dur: 10, fase: .50 }
  ];

  var PINGS = [[860, 90, 0], [880, 820, 2.6], [1380, 520, 4.4]];

  var vivas = [];

  function mapa() {
    var caja = net.getBoundingClientRect();
    var e = Math.max(caja.width / 1600, caja.height / 1000);
    return {
      e: e,
      x: function (v) { return (caja.width  - 1600 * e) / 2 + v * e; },
      y: function (v) { return (caja.height - 1000 * e) / 2 + v * e; }
    };
  }

  function punto(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }

  function montarRed() {
    vivas.forEach(function (a) { a.cancel(); });
    vivas = [];
    sigs.textContent = "";

    var m = mapa();

    RUTAS.forEach(function (ruta) {
      var d1 = punto(ruta.p[0], ruta.p[1]);
      var corte = d1 / (d1 + punto(ruta.p[1], ruta.p[2]));
      var xy = ruta.p.map(function (p) {
        return "translate3d(" + m.x(p[0]).toFixed(1) + "px," + m.y(p[1]).toFixed(1) + "px,0)";
      });

      [[6, .95, 0], [4.2, .42, .022]].forEach(function (cfg) {
        var el = document.createElement("i");
        el.className = "sig";
        el.style.width = el.style.height = cfg[0] + "px";
        el.style.margin = (-cfg[0] / 2) + "px 0 0 " + (-cfg[0] / 2) + "px";
        sigs.appendChild(el);

        vivas.push(el.animate([
          { transform: xy[0], opacity: 0,      offset: 0 },
          { opacity: cfg[1],                   offset: .1 },
          { transform: xy[1],                  offset: corte },
          { opacity: cfg[1],                   offset: .88 },
          { transform: xy[2], opacity: 0,      offset: 1 }
        ], {
          duration: ruta.dur * 1000,
          iterations: Infinity,
          easing: "linear",
          delay: -(ruta.fase - cfg[2]) * ruta.dur * 1000
        }));
      });
    });

    PINGS.forEach(function (p) {
      var lado = 16 * m.e;
      var caja = document.createElement("i");
      caja.className = "ping-box";
      caja.style.width = caja.style.height = lado + "px";
      caja.style.transform = "translate3d(" + (m.x(p[0]) - lado / 2).toFixed(1) + "px,"
                                            + (m.y(p[1]) - lado / 2).toFixed(1) + "px,0)";
      sigs.appendChild(caja);

      var anillo = document.createElement("i");
      anillo.className = "ping";
      caja.appendChild(anillo);

      vivas.push(anillo.animate([
        { transform: "scale(.35)", opacity: 0 },
        { transform: "scale(1.1)", opacity: .45, offset: .18 },
        { transform: "scale(3.6)", opacity: 0 }
      ], {
        duration: 6000,
        iterations: Infinity,
        easing: "cubic-bezier(.22,.61,.36,1)",
        delay: -p[2] * 1000
      }));
    });
  }

  if (!reduced && net && sigs && "animate" in Element.prototype) {
    montarRed();

    var reajuste;
    window.addEventListener("resize", function () {
      clearTimeout(reajuste);
      reajuste = setTimeout(montarRed, 220);
    }, { passive: true });
  }

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function (ev) {
    if (!net || !sigs) return;
    if (ev.matches) {
      vivas.forEach(function (a) { a.cancel(); });
      vivas = [];
      sigs.textContent = "";
    } else {
      montarRed();
    }
  });

  document.addEventListener("visibilitychange", function () {
    document.body.classList.toggle("paused", document.hidden);
    vivas.forEach(function (a) { document.hidden ? a.pause() : a.play(); });
  });

  var drops = document.querySelectorAll(".nav-drop");

  function cerrar(drop) {
    drop.classList.remove("is-open");
    var c = drop.querySelector(".nav-caret");
    if (c) c.setAttribute("aria-expanded", "false");
  }

  function cerrarTodos(salvo) {
    drops.forEach(function (d) { if (d !== salvo) cerrar(d); });
  }

  drops.forEach(function (drop) {
    var caret = drop.querySelector(".nav-caret");
    if (!caret) return;

    caret.addEventListener("click", function () {
      var abierto = drop.classList.toggle("is-open");
      caret.setAttribute("aria-expanded", abierto ? "true" : "false");
      if (abierto) cerrarTodos(drop);
    });

    drop.querySelectorAll(".nav-menu-link").forEach(function (a) {
      a.addEventListener("click", function () { cerrarTodos(null); });
    });
  });

  if (drops.length) {
    document.addEventListener("click", function (ev) {
      var dentro = false;
      drops.forEach(function (d) { if (d.contains(ev.target)) dentro = true; });
      if (!dentro) cerrarTodos(null);
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      drops.forEach(function (d) {
        if (!d.classList.contains("is-open")) return;
        var c = d.querySelector(".nav-caret");
        cerrar(d);
        if (c) c.focus();
      });
    });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
