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

  // --- Where each bake sits: slide an amount and the bakes in that range pop up ---
  var INK = ' stroke="#1A1714" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  var SHADOW = '<ellipse cx="60" cy="92" rx="42" ry="5" fill="rgba(26,23,20,0.10)"/>';
  var BAKE_ART = {
    "🧁": '<path d="M22 54 C22 22 98 22 98 54 Q98 62 90 62 L30 62 Q22 62 22 54Z" fill="#E0A85A"' + INK + '/><circle cx="46" cy="44" r="3" fill="#8A5A22"/><circle cx="64" cy="37" r="3.4" fill="#8A5A22"/><circle cx="78" cy="48" r="3" fill="#8A5A22"/><path d="M32 62 L88 62 L81 90 L39 90Z" fill="#FAFAF7"' + INK + '/><path d="M44 62 L47 90 M56 62 L57 90 M66 62 L65 90 M77 62 L73 90" stroke="#1A1714" stroke-width="1.2" opacity="0.4"/>',
    "🍪": '<circle cx="60" cy="52" r="36" fill="#E0A85A"' + INK + '/><circle cx="46" cy="40" r="5" fill="#5A3418"/><circle cx="70" cy="36" r="4" fill="#5A3418"/><circle cx="76" cy="58" r="5.5" fill="#5A3418"/><circle cx="54" cy="62" r="4.5" fill="#5A3418"/><circle cx="38" cy="58" r="3.5" fill="#5A3418"/><circle cx="62" cy="76" r="3.5" fill="#5A3418"/>',
    "🍘": '<rect x="22" y="30" width="76" height="46" rx="5" fill="#EBC98A"' + INK + '/><path d="M47 30 L47 76 M73 30 L73 76" stroke="#1A1714" stroke-width="1.6" opacity="0.45"/><circle cx="34" cy="44" r="2.2" fill="#9A6230"/><circle cx="34" cy="62" r="2.2" fill="#9A6230"/><circle cx="60" cy="44" r="2.2" fill="#9A6230"/><circle cx="60" cy="62" r="2.2" fill="#9A6230"/><circle cx="86" cy="44" r="2.2" fill="#9A6230"/><circle cx="86" cy="62" r="2.2" fill="#9A6230"/>',
    "🍫": '<path d="M20 48 L74 34 L102 46 L48 62Z" fill="#7A4A26"' + INK + '/><path d="M20 48 L48 62 L48 84 L20 70Z" fill="#5A3418"' + INK + '/><path d="M48 62 L102 46 L102 68 L48 84Z" fill="#4A2A12"' + INK + '/><path d="M40 47 L56 44 M60 50 L78 45 M66 40 L80 42" stroke="#C99560" stroke-width="2" stroke-linecap="round"/>',
    "🍞": '<path d="M16 62 C16 26 104 26 104 62 L104 80 Q104 86 98 86 L22 86 Q16 86 16 80Z" fill="#D9963F"' + INK + '/><path d="M40 40 L50 56 M58 36 L68 54 M76 40 L86 56" stroke="#FAFAF7" stroke-width="4" stroke-linecap="round"/>',
    "🌾": '<path d="M16 62 C16 26 104 26 104 62 L104 80 Q104 86 98 86 L22 86 Q16 86 16 80Z" fill="#9A6230"' + INK + '/><path d="M40 40 L50 56 M58 36 L68 54 M76 40 L86 56" stroke="#E8C58A" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="66" r="2" fill="#E8C58A"/><circle cx="52" cy="72" r="2" fill="#E8C58A"/><circle cx="74" cy="68" r="2" fill="#E8C58A"/><circle cx="92" cy="74" r="2" fill="#E8C58A"/>',
    "🥖": '<path d="M12 70 C12 52 30 50 38 58 C44 46 76 46 82 58 C90 50 108 52 108 70 L108 80 Q108 86 102 86 L18 86 Q12 86 12 80Z" fill="#E0A85A"' + INK + '/><path d="M38 58 L38 84 M82 58 L82 84" stroke="#1A1714" stroke-width="1.6" opacity="0.45"/><path d="M52 62 L68 62" stroke="#FAFAF7" stroke-width="4" stroke-linecap="round"/>',
    "🍩": '<circle cx="60" cy="52" r="36" fill="#E0A85A"' + INK + '/><path d="M28 50 C28 22 92 22 92 50 C92 58 84 54 80 62 C76 70 70 60 62 66 C54 72 50 60 42 64 C34 68 28 60 28 50Z" fill="#FF8F1C"' + INK + '/><circle cx="60" cy="48" r="11" fill="#F6EFE2"' + INK + '/><path d="M40 36 L44 40 M76 34 L72 39 M52 30 L56 33 M82 46 L78 49" stroke="#FAFAF7" stroke-width="2.6" stroke-linecap="round"/>',
    "🥞": '<ellipse cx="60" cy="78" rx="42" ry="10" fill="#D9963F"' + INK + '/><ellipse cx="60" cy="66" rx="40" ry="10" fill="#E0A85A"' + INK + '/><ellipse cx="60" cy="54" rx="38" ry="10" fill="#E8B56A"' + INK + '/><path d="M30 54 C36 62 44 56 48 66 C50 72 56 70 56 62 C62 60 70 64 74 58 C80 62 88 58 90 54 C80 44 40 44 30 54Z" fill="#B9772E"/><rect x="52" y="44" width="16" height="9" rx="2" fill="#FFD451"' + INK + '/>',
    "🎂": '<path d="M20 44 Q20 38 26 38 L94 38 Q100 38 100 44 L100 86 L20 86Z" fill="#E8C58A"' + INK + '/><path d="M20 60 L100 60" stroke="#FAFAF7" stroke-width="6"/><path d="M20 44 Q20 38 26 38 L94 38 Q100 38 100 44 L100 50 C92 58 86 46 78 52 C70 58 64 46 56 52 C48 58 42 46 34 52 C28 56 22 54 20 50Z" fill="#FAFAF7"' + INK + '/><circle cx="60" cy="30" r="6" fill="#FF8F1C"' + INK + '/>',
    "🥐": '<path d="M18 84 L60 24 Q64 20 68 26 L102 84 Q104 88 98 88 L22 88 Q16 88 18 84Z" fill="#E0A85A"' + INK + '/><path d="M36 72 L84 72" stroke="#B9772E" stroke-width="3" stroke-linecap="round" opacity="0.6"/><circle cx="56" cy="52" r="3" fill="#8A5A22"/><circle cx="70" cy="62" r="3" fill="#8A5A22"/><circle cx="48" cy="66" r="2.6" fill="#8A5A22"/><circle cx="62" cy="40" r="2.6" fill="#8A5A22"/>',
    "🥧": '<path d="M14 58 L106 58 L92 86 Q90 90 86 90 L34 90 Q30 90 28 86Z" fill="#FAFAF7"' + INK + '/><path d="M12 58 C12 30 108 30 108 58 Q108 62 104 62 L16 62 Q12 62 12 58Z" fill="#E0A85A"' + INK + '/><path d="M44 42 L50 52 M60 39 L60 51 M76 42 L70 52" stroke="#8A5A22" stroke-width="3" stroke-linecap="round"/>'
  };
  $$("[data-range]").forEach(function (box) {
    var cfg;
    try { cfg = JSON.parse($("script[type='application/json']", box).textContent); } catch (e) { return; }
    var input = $("input[type='range']", box), stage = $("[data-range-hits]", box);
    var label = function (r) { return r.open ? r.lo + "% and up" : r.lo + "–" + r.hi + "%"; };
    var last = null, pop = stage, cookie = null;
    if (cfg.cookie) { // one dough ball on a tray: more sugar, more spread and more color
      stage.innerHTML = '<div class="cookie-tray"><svg viewBox="0 0 160 120" aria-hidden="true">' +
        '<rect x="6" y="8" width="148" height="104" rx="12" fill="#D9D3C7" stroke="#1A1714" stroke-width="2"/>' +
        '<rect x="14" y="16" width="132" height="88" rx="7" fill="#F4F1EA"/>' +
        '<circle data-ck-edge cx="80" cy="60" r="30" fill="#B9772E"/><circle data-ck cx="80" cy="60" r="28" fill="#E0A85A" stroke="#1A1714" stroke-width="2"/>' +
        '<g data-ck-cracks fill="none" stroke="rgba(90,52,24,0.55)" stroke-width="1.6" stroke-linecap="round"><path d="M66 50 L74 56 L70 64"/><path d="M88 46 L84 54 L92 60"/><path d="M76 72 L84 68 L90 74"/><path d="M60 62 L66 68"/></g>' +
        '<circle cx="80" cy="60" r="19" fill="none" stroke="#1A1714" stroke-width="1.4" stroke-dasharray="3 4" opacity="0.45"/>' +
        '</svg><span>Same dough ball. The dashes are where it started.</span></div><div class="cookie-pop" data-ck-pop></div>';
      pop = $("[data-ck-pop]", stage);
      cookie = { body: $("[data-ck]", stage), edge: $("[data-ck-edge]", stage), cracks: $("[data-ck-cracks]", stage) };
    }
    var blend = function (a, b, t) { t = Math.max(0, Math.min(1, t)); return "rgb(" + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(",") + ")"; };
    var drawCookie = function (v) {
      var spread = Math.max(0, Math.min(1, v / 110)), r = 19 + 27 * spread;
      var col = v < 60 ? blend([240, 226, 190], [224, 168, 90], v / 60) : blend([224, 168, 90], [150, 88, 36], (v - 60) / 100);
      cookie.body.setAttribute("r", r); cookie.body.setAttribute("fill", col);
      cookie.edge.setAttribute("r", r + 1 + 3 * Math.max(0, (v - 70) / 90));
      cookie.edge.setAttribute("opacity", Math.max(0, Math.min(1, (v - 50) / 40)));
      cookie.cracks.setAttribute("opacity", Math.max(0, Math.min(1, (v - 40) / 50)));
      cookie.cracks.setAttribute("transform", "translate(80 60) scale(" + (r / 30) + ") translate(-80 -60)");
    };
    var draw = function () {
      var v = parseFloat(input.value);
      var on = cfg.rows.filter(function (r) { return v >= r.lo && (r.open || v <= r.hi); });
      $("[data-range-num]", box).textContent = v + "%";
      var calc = $("[data-range-calc]", box);
      if (calc) calc.textContent = Math.round(v * cfg.per / 100) + " g";
      if (cfg.cookie) drawCookie(v);
      var key = on.map(function (r) { return r.n; }).join("|");
      if (cfg.words) {
        var w = cfg.words.filter(function (x) { return v <= x.max; })[0] || cfg.words[cfg.words.length - 1];
        $("[data-range-word]", box).textContent = w.word;
        box.classList.toggle("is-bad", !!w.bad);
      }
      if (key === last) return;
      last = key;
      if (cfg.shelf) { // every bake stays on the shelf; the ones in range step forward
        if (!stage.firstChild) {
          stage.innerHTML = '<div class="shelf-row">' + cfg.rows.map(function (r) {
            return '<span class="shelf-item"><svg viewBox="0 0 120 100" aria-hidden="true">' + SHADOW + (BAKE_ART[r.e] || "") + "</svg></span>";
          }).join("") + '</div><div class="shelf-board"></div><p class="shelf-cap" data-shelf-cap></p>';
        }
        var items = $$(".shelf-item", stage);
        cfg.rows.forEach(function (r, i) { items[i].classList.toggle("is-on", on.indexOf(r) > -1); });
        $("[data-shelf-cap]", stage).innerHTML = on.length ? on.map(function (r) { return "<b>" + r.n + "</b> <em>" + label(r) + "</em>"; }).join("<br>") : cfg.none;
        return;
      }
      pop.setAttribute("data-count", on.length);
      pop.innerHTML = on.length ? on.map(function (r) {
        var parts = r.n.split(": ");
        return '<figure class="range-fig"><svg viewBox="0 0 120 100" aria-hidden="true">' + SHADOW + (BAKE_ART[r.e] || BAKE_ART["🧁"]) +
          "</svg><figcaption><b>" + parts[0] + "</b>" + (parts[1] ? "<span>" + parts[1] + "</span>" : "") + "<em>" + label(r) + "</em></figcaption></figure>";
      }).join("") : '<p class="range-none">' + cfg.none + "</p>";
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
