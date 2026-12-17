/* The Heartbeat of Chicago — interactions
   1. moving ECG behind the title
   2. menu: highlights the current section
   3. stethoscope: over .listen plots the mouse becomes a stethoscope; on a red day the diagnosis appears
   4. the body: each point opens its own bubble; "Show all" opens them all
   5. captions that change with the plot's dropdown (.figure[data-captions])
   6. X-ray: before/after slider (77 areas | 37 cells)
   7. triage board: the 96 irregular days sort themselves when scrolled into view */
(function () {
  "use strict";
  var BLUE = "#3d8bff", RED = "#ff4d5e";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var base = document.querySelector('link[rel="stylesheet"][href*="story.css"]').getAttribute("href").replace(/assets\/css\/story\.css.*$/, "");

  /* ---------- 0. intro: the 3 sentences appear one by one as you scroll (pinned hero) ---------- */
  var heroStage = 3, heroWrap = document.getElementById("hero-wrap"), heroAlarm = false, onHeroAlarm = function () {};
  if (heroWrap && !reduceMotion && window.matchMedia("(min-width: 701px)").matches) {
    var lines = heroWrap.querySelectorAll(".caption-hero .ln");
    heroWrap.classList.add("scrolly");
    var heroScroll = function () {
      var top = heroWrap.getBoundingClientRect().top + scrollY;
      var p = (scrollY - top) / Math.max(heroWrap.offsetHeight - innerHeight, 1);
      heroStage = p < 0.15 ? 1 : p < 0.5 ? 2 : 3;
      lines.forEach(function (el, i) { el.classList.toggle("on", i < heroStage); el.classList.toggle("dim", i < heroStage - 1); });
      heroWrap.classList.toggle("done", heroStage === 3);
      // the alarm: when the third sentence appears, the heart races, one big irregular beat crosses the screen,
      // the edges flash red once and the question appears; scrolling back up calms everything down
      var alarm = heroStage === 3;
      if (alarm !== heroAlarm) {
        heroAlarm = alarm;
        var q = document.getElementById("hero-q"), vig = document.getElementById("hero-vignette");
        if (q) q.classList.toggle("on", alarm);
        if (alarm && vig) { vig.classList.add("on"); setTimeout(function () { vig.classList.remove("on"); }, 900); }
        onHeroAlarm(alarm);
      }
    };
    window.addEventListener("scroll", heroScroll, { passive: true });
    heroScroll();
  }

  /* ---------- 1. ECG ---------- */
  var canvas = document.getElementById("ecg");
  if (canvas) {
    var ctx = canvas.getContext("2d"), offset = 0, beatW = 170, alarmBeat = null;
    onHeroAlarm = function (on) { alarmBeat = on ? Math.floor((offset + canvas.clientWidth * 0.95) / beatW) : null; };
    var resize = function () {
      canvas.width = canvas.clientWidth * devicePixelRatio;
      canvas.height = canvas.clientHeight * devicePixelRatio;
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    // one heartbeat (P wave, QRS spike, T wave) as a function of t in [0, 1)
    var beat = function (t, irregular, big) {
      var a = big ? 2.1 : irregular ? 1.55 : 1;
      if (t > 0.10 && t < 0.20) return 0.10 * Math.sin((t - 0.10) / 0.10 * Math.PI);
      if (t > 0.26 && t < 0.29) return -0.12 * a;
      if (t > 0.29 && t < 0.33) return a * (t < 0.31 ? (t - 0.29) / 0.02 : (0.33 - t) / 0.02);
      if (t > 0.33 && t < 0.36) return -0.22 * a;
      if (t > 0.48 && t < 0.64) return 0.18 * Math.sin((t - 0.48) / 0.16 * Math.PI);
      return 0;
    };
    var draw = function () {
      var w = canvas.clientWidth, h = canvas.clientHeight, mid = h * 0.62, amp = h * 0.42;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.shadowBlur = 14;
      var prevK = null;
      for (var x = 0; x <= w; x += 2) {
        var phase = (x + offset) / beatW, k = Math.floor(phase), t = phase - k;
        var big = k === alarmBeat;                          // the big irregular beat of the alarm
        var irregular = big || (heroStage >= 3 && k % 7 === 5); // then one irregular beat every 7
        var y = mid - amp * beat(irregular ? Math.min(t * (big ? 1.4 : 1.25), 0.99) : t, irregular, big);
        if (k !== prevK) {
          if (prevK !== null) ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y);
          ctx.strokeStyle = irregular ? RED : BLUE; ctx.shadowColor = ctx.strokeStyle;
          prevK = k;
        } else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // fade the right edge, like a monitor sweep
      var g = ctx.createLinearGradient(w - 140, 0, w, 0);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(5,14,36,1)");
      ctx.globalCompositeOperation = "destination-out"; ctx.shadowBlur = 0;
      ctx.fillStyle = g; ctx.fillRect(w - 140, 0, 140, h);
      ctx.globalCompositeOperation = "source-over";
      offset += heroAlarm ? 2.6 : 1.2;                     // the heart races during the alarm
      if (!reduceMotion) requestAnimationFrame(draw);
    };
    draw();
  }

  /* ---------- 2. menu ---------- */
  var links = document.querySelectorAll(".menu a");
  var sections = Array.prototype.map.call(links, function (a) { return document.getElementById(a.dataset.section); }).filter(Boolean);
  if ("IntersectionObserver" in window) {
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("active", a.dataset.section === e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { navObs.observe(s); });
  }

  /* helper: wait until the Plotly figure inside an iframe is drawn */
  var whenPlot = function (iframe, cb) {
    var tries = 0;
    var check = function () {
      try {
        var doc = iframe.contentDocument, gd = doc && doc.querySelector(".js-plotly-plot");
        if (gd && gd._fullLayout && gd._fullLayout.xaxis && iframe.contentWindow.Plotly) return cb(gd, iframe.contentWindow.Plotly);
      } catch (err) { return; }                            // other origin: no animation, the plot stays usable
      if (tries++ < 60) setTimeout(check, 150);
    };
    check();
  };

  var onVisible = function (el, cb) {
    if (!("IntersectionObserver" in window)) return cb();
    var obs = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { obs.disconnect(); cb(); }
    }, { threshold: 0.45 });
    obs.observe(el);
  };

  /* ---------- 3. stethoscope ---------- */
  var cursorUrl = new URL(base + "assets/img/stethoscope-cursor.png", location.href).href;
  document.querySelectorAll(".listen").forEach(function (fig) {
    var iframe = fig.querySelector("iframe");
    var pulse = document.createElement("div"); pulse.className = "pulse";
    fig.appendChild(pulse);
    iframe.addEventListener("load", function () {
      whenPlot(iframe, function (gd, Plotly) {
        // the mouse becomes a stethoscope (its chest piece is the pointer)
        var style = iframe.contentDocument.createElement("style");
        style.textContent = ".js-plotly-plot .plotly .nsewdrag, .js-plotly-plot .plotly .drag, .js-plotly-plot .plotly .cursor-crosshair, .js-plotly-plot .plotly .cursor-pointer" +
          " { cursor: url('" + cursorUrl + "') 10 114, crosshair !important; }";
        iframe.contentDocument.head.appendChild(style);

        var found = false, multi = fig.hasAttribute("data-multi");   // multi: a pulse on every red day, not only the first
        var hide = function () {
          found = false; pulse.classList.remove("on");
          if (gd._fullLayout.annotations && gd._fullLayout.annotations.length) Plotly.relayout(gd, { "annotations[0].visible": false });
        };
        hide();
        gd.on("plotly_buttonclicked", function () { setTimeout(hide, 60); });
        if (multi) gd.on("plotly_unhover", function () { found = false; });
        gd.on("plotly_hover", function (e) {
          if (found) return;
          var xa = gd._fullLayout.xaxis, ya = gd._fullLayout.yaxis;
          var red = gd._fullData.filter(function (t) { return t.visible === true && t.name === "irregular day"; })[0];
          if (!red) return;
          var redDays = Array.prototype.map.call(red.x, function (d) { return xa.d2l(d); });
          var hit = e.points.filter(function (p) { return redDays.indexOf(xa.d2l(p.x)) !== -1; })[0];
          if (!hit) return;
          found = true;
          var i = redDays.indexOf(xa.d2l(hit.x));
          pulse.style.left = (xa._offset + xa.l2p(redDays[i])) + "px";
          pulse.style.top = (ya._offset + ya.l2p(red.y[i])) + "px";
          pulse.classList.remove("on"); void pulse.offsetWidth; pulse.classList.add("on");
          if (gd._fullLayout.annotations && gd._fullLayout.annotations.length) Plotly.relayout(gd, { "annotations[0].visible": true });
        });
      });
    });
  });

  /* ---------- 4. the body ---------- */
  var stage = document.querySelector(".body-stage");
  if (stage) {
    var svg = stage.querySelector(".body-lines");
    var dots = stage.querySelectorAll(".dot"), bubbles = stage.querySelectorAll(".bubble");
    var showAll = document.querySelector(".show-all");
    var drawLines = function () {
      svg.innerHTML = "";
      var f = stage.getBoundingClientRect();
      bubbles.forEach(function (bubble) {
        if (!bubble.classList.contains("open") || getComputedStyle(bubble).position !== "absolute") return;
        var dot = stage.querySelector('.dot[data-organ="' + bubble.dataset.organ + '"]');
        var b = bubble.getBoundingClientRect(), d = dot.getBoundingClientRect();
        var left = bubble.classList.contains("left");
        var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", (left ? b.right : b.left) - f.left);
        line.setAttribute("y1", b.top + Math.min(40, b.height / 2) - f.top);
        line.setAttribute("x2", d.left + d.width / 2 - f.left);
        line.setAttribute("y2", d.top + d.height / 2 - f.top);
        svg.appendChild(line);
      });
    };
    var set = function (organ, on) {
      stage.querySelector('.bubble[data-organ="' + organ + '"]').classList.toggle("open", on);
      stage.querySelector('.dot[data-organ="' + organ + '"]').classList.toggle("active", on);
    };
    var refresh = function () {
      var allOpen = Array.prototype.every.call(bubbles, function (b) { return b.classList.contains("open"); });
      if (showAll) showAll.textContent = allOpen ? "Hide all" : "Show all";
      setTimeout(drawLines, 320);                               // after the bubbles have appeared
    };
    dots.forEach(function (d) {
      d.addEventListener("click", function () { set(d.dataset.organ, !d.classList.contains("active")); refresh(); });
    });
    bubbles.forEach(function (b) {
      b.querySelector(".close").addEventListener("click", function () { set(b.dataset.organ, false); refresh(); });
    });
    if (showAll) showAll.addEventListener("click", function () {
      var open = showAll.textContent === "Show all";
      bubbles.forEach(function (b) { set(b.dataset.organ, open); });
      refresh();
    });
    window.addEventListener("resize", drawLines);
  }

  /* ---------- 5. captions that follow the dropdown ---------- */
  document.querySelectorAll(".figure[data-captions]").forEach(function (fig) {
    var captions = JSON.parse(fig.dataset.captions), caption = fig.nextElementSibling;
    var iframe = fig.querySelector("iframe");
    iframe.addEventListener("load", function () {
      whenPlot(iframe, function (gd) {
        gd.on("plotly_buttonclicked", function (e) {
          if (caption && captions[e.active]) caption.textContent = captions[e.active];
        });
      });
    });
  });

  /* ---------- 6. X-ray before/after slider ---------- */
  document.querySelectorAll(".compare").forEach(function (box) {
    var before = box.querySelector("iframe.before"), handle = box.querySelector(".handle");
    var setX = function (x) {
      var w = box.clientWidth;
      x = Math.max(0, Math.min(w, x));
      handle.style.left = x + "px";
      before.style.clipPath = "inset(0 " + (w - x) + "px 0 0)";   // 77 areas on the left of the handle
      box.dataset.x = x / w;
    };
    setX(box.clientWidth / 2);
    handle.addEventListener("pointerdown", function (e) {
      handle.setPointerCapture(e.pointerId);
      var move = function (ev) { setX(ev.clientX - box.getBoundingClientRect().left); };
      var up = function () { handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", up);
    });
    handle.addEventListener("keydown", function (e) {
      var x = parseFloat(handle.style.left) || 0;
      if (e.key === "ArrowLeft") setX(x - 30);
      if (e.key === "ArrowRight") setX(x + 30);
    });
    window.addEventListener("resize", function () { setX((parseFloat(box.dataset.x) || 0.5) * box.clientWidth); });
  });

  /* ---------- 7. triage board ---------- */
  document.querySelectorAll(".triage").forEach(function (fig) {
    var iframe = fig.querySelector("iframe"), replay = fig.querySelector(".replay");
    iframe.addEventListener("load", function () {
      whenPlot(iframe, function (gd, Plotly) {
        var ready = function (cb) {                             // frames (sorted, mixed) are added just after the plot is drawn
          if (gd._transitionData && gd._transitionData._frames && gd._transitionData._frames.length) return cb();
          setTimeout(function () { ready(cb); }, 100);
        };
        ready(function () {
          var go = function (name) {
            Plotly.animate(gd, [name], { transition: { duration: reduceMotion ? 0 : 1400, easing: "cubic-in-out" }, frame: { duration: reduceMotion ? 0 : 1400, redraw: false }, mode: "immediate" });
          };
          var sorted = false;
          onVisible(fig, function () { setTimeout(function () { go("sorted"); sorted = true; replay.textContent = "Mix again"; }, 400); });
          replay.addEventListener("click", function () {
            sorted = !sorted; go(sorted ? "sorted" : "mixed");
            replay.textContent = sorted ? "Mix again" : "Sort";
          });
        });
      });
    });
  });

  /* ---------- 8. diagnosis: the button opens the report, then the stamp lands ---------- */
  var file = document.getElementById("report-file"), stamp = document.getElementById("stamp");
  if (file) {
    var btn = file.querySelector(".file-btn");
    btn.addEventListener("click", function () {
      var open = file.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
      btn.innerHTML = open ? 'Close the report <span aria-hidden="true">↑</span>' : 'Open the report <span aria-hidden="true">↓</span>';
      if (open && stamp && !stamp.classList.contains("on")) setTimeout(function () { stamp.classList.add("on"); }, 1100);
    });
  }

  /* ---------- 9. reading bar: fills with red as you scroll, the heart follows ---------- */
  var fill = document.getElementById("read-fill"), heart = document.getElementById("read-heart");
  if (fill) {
    var progress = function () {
      var total = document.documentElement.scrollHeight - innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, scrollY / total)) : 0;
      fill.style.width = (p * 100) + "%";
      if (heart) heart.style.left = (p * 100) + "%";
    };
    window.addEventListener("scroll", progress, { passive: true });
    window.addEventListener("resize", progress);
    progress();
  }
})();
