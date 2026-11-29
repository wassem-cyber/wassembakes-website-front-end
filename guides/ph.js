(function () {
  // Interactive pieces of the baking pH lesson. Everything here is progressive:
  // without this script the page still shows every card and answer.
  var root = document.documentElement;
  root.classList.add("g-js");
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function press(btns, on) {
    btns.forEach(function (b) {
      var is = b === on;
      b.classList.toggle("is-on", is);
      b.setAttribute("aria-pressed", is ? "true" : "false");
    });
  }

  // --- What do you bake? -------------------------------------------------
  var who = $("[data-who]");
  if (who) {
    var whoBtns = $$("[data-who-set]", who);
    var setWho = function (v) {
      root.setAttribute("data-bake", v);
      press(whoBtns, whoBtns.filter(function (b) { return b.getAttribute("data-who-set") === v; })[0]);
      try { localStorage.setItem("wb-bake", v); } catch (e) {}
    };
    whoBtns.forEach(function (b) {
      b.addEventListener("click", function () { setWho(b.getAttribute("data-who-set")); });
    });
    var saved = "all";
    try { saved = localStorage.getItem("wb-bake") || "all"; } catch (e) {}
    if (!/^(all|vegan|gf|both)$/.test(saved)) saved = "all";
    setWho(saved);
  }

  // --- pH dial -----------------------------------------------------------
  var dial = $("[data-dial]");
  if (dial) {
    var input = $("[data-dial-input]", dial);
    var top = $("[data-dial-top]", dial);
    var stops = [
      [4.0, [245, 232, 205]], [5.5, [238, 212, 160]], [7.0, [224, 168, 90]],
      [8.0, [150, 92, 44]], [9.0, [84, 50, 26]]
    ];
    var bands = [
      { max: 4.6, word: "Very acidic", color: "Pale, almost white", taste: "Sour and tangy", texture: "Tight and tender", home: "Fruit pie filling, sourdough" },
      { max: 6.2, word: "Acidic", color: "Light gold", taste: "Bright", texture: "Tender, sets early", home: "Yeasted bread and rolls" },
      { max: 7.6, word: "Neutral", color: "Golden", taste: "Clean and balanced", texture: "Soft, even crumb", home: "Muffins, vanilla cake, biscuits" },
      { max: 8.2, word: "A little alkaline", color: "Deep brown", taste: "Rich and round", texture: "More open, more spread", home: "Chocolate cake, chewy cookies" },
      { max: 99, word: "Too alkaline", color: "Very dark", taste: "Soapy and metallic", texture: "Coarse and crumbly", home: "Devil's food, and not much else" }
    ];
    var mix = function (p) {
      for (var i = 1; i < stops.length; i++) {
        if (p <= stops[i][0]) {
          var a = stops[i - 1], b = stops[i], t = (p - a[0]) / (b[0] - a[0]);
          return "rgb(" + a[1].map(function (c, k) { return Math.round(c + (b[1][k] - c) * t); }).join(",") + ")";
        }
      }
      return "rgb(" + stops[stops.length - 1][1].join(",") + ")";
    };
    var draw = function () {
      var p = parseFloat(input.value);
      var band = bands.filter(function (b) { return p <= b.max; })[0];
      // The dome is tallest near neutral and sinks toward either end.
      var lift = Math.max(0, 1 - Math.abs(p - 7.2) / 3.2);
      var peak = 66 - 30 * lift;
      top.setAttribute("d", "M30 92 C30 " + peak + " 170 " + peak + " 170 92 Q170 104 156 104 L44 104 Q30 104 30 92Z");
      top.setAttribute("fill", mix(p));
      $("[data-dial-num]", dial).textContent = p.toFixed(1);
      $("[data-dial-word]", dial).textContent = band.word;
      $("[data-dial-color]", dial).textContent = band.color;
      $("[data-dial-taste]", dial).textContent = band.taste;
      $("[data-dial-texture]", dial).textContent = band.texture;
      $("[data-dial-home]", dial).textContent = band.home;
      dial.classList.toggle("is-bad", p > 8.2);
      input.style.setProperty("--fill", ((p - 4) / 5 * 100) + "%");
    };
    input.addEventListener("input", draw);
    draw();
  }

  // --- Lesson sliders: same look as the pH dial, driven by the JSON in the tool ---
  $$("[data-slide]").forEach(function (box) {
    var cfg;
    try { cfg = JSON.parse($("script[type='application/json']", box).textContent); } catch (e) { return; }
    var input = $("input[type='range']", box), top = $("[data-dial-top]", box);
    var facts = $$("[data-slide-fact]", box), calc = $("[data-slide-calc]", box);
    var show = function (n) { return (Math.round(n * 10) / 10) + ""; };
    var draw = function () {
      var v = parseFloat(input.value);
      var band = cfg.bands.filter(function (b) { return v <= b.max; })[0] || cfg.bands[cfg.bands.length - 1];
      var peak = 80 - 46 * band.rise;
      top.setAttribute("d", "M30 92 C30 " + peak + " 170 " + peak + " 170 92 Q170 104 156 104 L44 104 Q30 104 30 92Z");
      top.setAttribute("fill", band.fill || "#E0A85A");
      $("[data-slide-num]", box).textContent = show(v) + (cfg.suffix || "");
      $("[data-slide-word]", box).textContent = band.word;
      facts.forEach(function (f, i) { f.textContent = band.facts[i]; });
      if (calc && cfg.calc) calc.textContent = show((cfg.calc.add || 0) + v * cfg.calc.mult) + " g";
      box.classList.toggle("is-bad", !!band.bad);
    };
    input.addEventListener("input", draw);
    draw();
  });

  // --- Where each bake sits: slide an amount, the bakes in that range light up ---
  $$("[data-range]").forEach(function (box) {
    var cfg;
    try { cfg = JSON.parse($("script[type='application/json']", box).textContent); } catch (e) { return; }
    var input = $("input[type='range']", box), rowsEl = $("[data-range-rows]", box);
    var span = cfg.max - cfg.min;
    var pct = function (v) { return (Math.min(cfg.max, v) - cfg.min) / span * 100; };
    var label = function (r) { return r.open ? r.lo + "% and up" : r.lo + "–" + r.hi + "%"; };
    rowsEl.innerHTML = cfg.rows.map(function (r) {
      return '<div class="range-row"><div class="range-name"><span aria-hidden="true">' + r.e + "</span> " + r.n +
        "<em>" + label(r) + '</em></div><div class="range-track"><i style="left:' + pct(r.lo) + "%;width:" +
        Math.max(1.5, pct(r.hi) - pct(r.lo)) + '%"></i></div></div>';
    }).join("");
    var rows = $$(".range-row", rowsEl);
    var draw = function () {
      var v = parseFloat(input.value), on = [];
      cfg.rows.forEach(function (r, i) {
        var hit = v >= r.lo && (r.open || v <= r.hi);
        rows[i].classList.toggle("is-on", hit);
        if (hit) on.push('<span class="range-chip"><span aria-hidden="true">' + r.e + "</span> " + r.n.split(":")[0] + "</span>");
      });
      $("[data-range-num]", box).textContent = v + "%";
      var calc = $("[data-range-calc]", box);
      if (calc) calc.textContent = Math.round(v * cfg.per / 100) + " g";
      $("[data-range-hits]", box).innerHTML = on.length ? on.join("") : '<span class="range-none">' + cfg.none + "</span>";
      box.style.setProperty("--pos", pct(v) + "%");
    };
    input.addEventListener("input", draw);
    draw();
  });

  // --- Binder slice: crumbles with too little xanthan, turns gummy with too much ---
  $$("[data-crumb]").forEach(function (box) {
    var cfg;
    try { cfg = JSON.parse($("script[type='application/json']", box).textContent); } catch (e) { return; }
    var input = $("input[type='range']", box), svg = $("svg", box);
    var facts = $$("[data-crumb-fact]", box);
    var NS = "http://www.w3.org/2000/svg", pieces = [], pores = [];
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var g = document.createElementNS(NS, "g");
    svg.appendChild(g);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 5; c++) {
      var rect = document.createElementNS(NS, "rect");
      rect.setAttribute("width", 30.6); rect.setAttribute("height", 26.6); rect.setAttribute("rx", 3);
      g.appendChild(rect);
      pieces.push({ el: rect, x: 25 + c * 30, y: 34 + r * 26, dx: (c - 2) * 0.9 + (rnd() - 0.5), dy: 0.4 + rnd() * 1.2 + (2 - r) * 0.25, rot: (rnd() - 0.5) * 50 });
    }
    for (var i = 0; i < 16; i++) {
      var dot = document.createElementNS(NS, "ellipse");
      dot.setAttribute("fill", "rgba(26,23,20,0.3)");
      g.appendChild(dot);
      pores.push({ el: dot, x: 34 + rnd() * 132, y: 42 + rnd() * 62, r: 2.6 + rnd() * 3.6 });
    }
    var shine = document.createElementNS(NS, "path");
    shine.setAttribute("fill", "none"); shine.setAttribute("stroke", "rgba(255,255,255,0.75)");
    shine.setAttribute("stroke-width", 3); shine.setAttribute("stroke-linecap", "round");
    g.appendChild(shine);
    var lerp = function (a, b, t) { return Math.round(a + (b - a) * t); };
    var draw = function () {
      var v = parseFloat(input.value);
      var band = cfg.bands.filter(function (b) { return v <= b.max; })[0] || cfg.bands[cfg.bands.length - 1];
      var crumble = Math.max(0, Math.min(1, (0.5 - v) / 0.5));
      var gum = Math.max(0, Math.min(1, (v - 1) / 2));
      var squash = 1 - 0.3 * gum, top = 34 + 78 * (1 - squash);
      var fill = "rgb(" + lerp(232, 176, gum) + "," + lerp(197, 124, gum) + "," + lerp(138, 62, gum) + ")";
      pieces.forEach(function (p) {
        var y = top + (p.y - 34) * squash;
        p.el.setAttribute("height", 26.6 * squash);
        p.el.setAttribute("fill", fill);
        p.el.setAttribute("transform", "translate(" + (p.x + p.dx * 13 * crumble) + " " + (y + p.dy * 13 * crumble) + ") rotate(" + p.rot * crumble + " 15 13)");
      });
      pores.forEach(function (o) {
        var open = Math.max(0, 1 - gum * 1.5) * (1 - crumble);
        o.el.setAttribute("cx", o.x); o.el.setAttribute("cy", top + (o.y - 34) * squash);
        o.el.setAttribute("rx", o.r * (0.35 + 0.65 * open)); o.el.setAttribute("ry", o.r * (0.35 + 0.65 * open) * squash);
        o.el.setAttribute("opacity", open);
      });
      shine.setAttribute("d", "M40 " + (top + 9) + " Q100 " + (top + 3) + " 160 " + (top + 9));
      shine.setAttribute("opacity", Math.max(0, gum - 0.3) * 1.4);
      $("[data-crumb-num]", box).textContent = (Math.round(v * 10) / 10) + "%";
      $("[data-crumb-word]", box).textContent = band.word;
      facts.forEach(function (f, i) { f.textContent = band.facts[i]; });
      $("[data-crumb-calc]", box).textContent = (Math.round(v * 30) / 10) + " g";
      box.classList.toggle("is-bad", !!band.bad);
    };
    input.addEventListener("input", draw);
    draw();
  });

  // --- Chart bars grow in when they scroll into view ---------------------
  var chart = $(".ph-chart");
  if (chart && "IntersectionObserver" in window) {
    chart.classList.add("is-waiting");
    new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { chart.classList.remove("is-waiting"); obs.disconnect(); }
      });
    }, { threshold: 0.08 }).observe(chart);
  }

  // --- What went wrong? --------------------------------------------------
  var fix = $("[data-fix-tool]");
  if (fix) {
    var fixBtns = $$("[data-fix-set]", fix);
    var cards = $$("[data-fix]", fix);
    var show = function (id) {
      cards.forEach(function (c) { c.hidden = c.getAttribute("data-fix") !== id; });
      press(fixBtns, fixBtns.filter(function (b) { return b.getAttribute("data-fix-set") === id; })[0]);
    };
    fixBtns.forEach(function (b) {
      b.addEventListener("click", function () { show(b.getAttribute("data-fix-set")); });
    });
    show(fixBtns[0].getAttribute("data-fix-set"));
  }

  // --- Soda and acid -----------------------------------------------------
  var calc = $("[data-calc]");
  if (calc) {
    var ci = $("[data-calc-input]", calc);
    var fmt = function (n) { return (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10) + " g"; };
    var run = function () {
      var g = Math.max(0, parseFloat(ci.value) || 0);
      $("[data-calc-vin]", calc).textContent = fmt(g * 14);
      $("[data-calc-cot]", calc).textContent = fmt(g * 2);
    };
    ci.addEventListener("input", run);
    run();
  }

  // --- Quiz --------------------------------------------------------------
  // Announces the result as a "wb-quiz-done" event so school.js can save it.
  var quiz = $("[data-quiz]");
  if (quiz) {
    var qs = $$(".quiz-q", quiz), right = 0, done = 0;
    var score = $("[data-quiz-score]", quiz);
    var need = Math.ceil(qs.length * 0.7);
    var again = document.createElement("button");
    again.type = "button";
    again.className = "g-chip quiz-again";
    again.textContent = "Try again";
    again.hidden = true;
    if (score) score.parentNode.insertBefore(again, score.nextSibling);
    again.addEventListener("click", function () {
      right = 0; done = 0;
      qs.forEach(function (q) {
        q.classList.remove("is-done");
        $$(".g-chip", q).forEach(function (b) { b.disabled = false; b.classList.remove("is-right", "is-wrong"); });
      });
      score.hidden = true;
      again.hidden = true;
      qs[0].scrollIntoView({ block: "center" });
    });
    qs.forEach(function (q) {
      var btns = $$(".g-chip", q), ans = parseInt(q.getAttribute("data-answer"), 10);
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () {
          if (q.classList.contains("is-done")) return;
          q.classList.add("is-done");
          btns[ans].classList.add("is-right");
          if (i === ans) right++; else b.classList.add("is-wrong");
          btns.forEach(function (x) { x.disabled = true; });
          done++;
          if (done === qs.length) {
            score.hidden = false;
            score.textContent = right + " out of " + qs.length + ". " +
              (right === qs.length ? "You've got it. Go bake something."
                : right >= need ? "That's a pass. Lesson done."
                : "You need " + need + " to finish the lesson. Scroll back up to the chart and try again.");
            again.hidden = right === qs.length;
            try { document.dispatchEvent(new CustomEvent("wb-quiz-done", { detail: { right: right, total: qs.length } })); } catch (e) {}
          }
        });
      });
    });
  }
})();
