(function () {
  // Interactive pieces of the internal temperature lesson: the done temperature finder
  // and the "inside the loaf" slider. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function press(btns, on) {
    btns.forEach(function (b) {
      var is = b === on;
      b.classList.toggle("is-on", is);
      b.setAttribute("aria-pressed", is ? "true" : "false");
    });
  }
  function c(f) { return Math.round((f - 32) * 5 / 9); }

  // --- Is it done? -------------------------------------------------------
  var done = $("[data-done]");
  if (done) {
    // [name, regular low, regular high, gluten-free low, gluten-free high]. Same numbers as the chart.
    var bakes = [
      ["muffins", 200, 205, 205, 210],
      ["a cake or cupcakes", 200, 210, 200, 210],
      ["banana bread or a quick bread", 200, 205, 205, 210],
      ["crusty bread", 200, 210, 210, 215],
      ["sourdough", 205, 210, 205, 210],
      ["sandwich bread or soft rolls", 190, 200, 205, 210],
      ["brioche or cinnamon rolls", 185, 195, 200, 205],
      ["pound cake", 205, 210, 205, 210],
      ["fudgy brownies", 180, 190, 198, 202],
      ["cakey brownies", 200, 205, 200, 205],
      ["cookies", 175, 185, 198, 202],
      ["a fruit pie", 200, 205, 200, 205],
      ["pecan pie", 198, 202, 198, 202],
      ["pumpkin or custard pie", 170, 180, 170, 180],
      ["quiche", 165, 175, 165, 175],
      ["baked custard", 170, 175, 170, 175],
      ["bread pudding", 160, 165, 160, 165],
      ["cheesecake", 145, 150, 145, 150]
    ];
    var sel = $("[data-done-bake]", done);
    var flours = $$("[data-done-flour]", done);
    var flour = "reg";
    sel.innerHTML = bakes.map(function (b, i) { return '<option value="' + i + '">' + b[0] + "</option>"; }).join("");
    try { if (/^(gf|both)$/.test(localStorage.getItem("wb-bake") || "")) flour = "gf"; } catch (e) {}
    press(flours, flours.filter(function (b) { return b.getAttribute("data-done-flour") === flour; })[0]);
    var run = function () {
      var b = bakes[sel.value], lo = flour === "gf" ? b[3] : b[1], hi = flour === "gf" ? b[4] : b[2];
      $("[data-done-f]", done).textContent = lo + "\u2013" + hi + "\u00B0F";
      $("[data-done-c]", done).textContent = c(lo) + "\u2013" + c(hi) + "\u00B0C";
      $("[data-done-tip]", done).textContent = hi < 185
        ? "Measure in the very center. Let it cool slowly. It finishes setting as it cools."
        : flour === "gf"
          ? "Measure in the very center. Aim for the top of the range, and cool it completely before you cut."
          : "Measure in the very center. The crumb finishes setting as it cools.";
    };
    flours.forEach(function (b) {
      b.addEventListener("click", function () { flour = b.getAttribute("data-done-flour"); press(flours, b); run(); });
    });
    sel.addEventListener("change", run);
    run();
  }

  // --- Inside the loaf ---------------------------------------------------
  var core = $("[data-core]");
  if (core) {
    var ci = $("[data-core-input]", core);
    var stages = [
      { max: 95, word: "Warming up", rise: "Just getting started", crumb: "Still batter", now: "Raw" },
      { max: 125, word: "Rising fast", rise: "Gas is expanding and the bake is growing", crumb: "Fat has melted, still liquid", now: "Raw" },
      { max: 150, word: "Setting starts", rise: "Slowing down. Yeast is dying off", crumb: "Starch starts soaking up water", now: "Raw in the middle" },
      { max: 175, word: "Taking shape", rise: "Nearly finished", crumb: "The batter has started to set, starch is thickening", now: "It would collapse" },
      { max: 195, word: "Looks done, isn't", rise: "Finished", crumb: "Mostly set, still wet and sticky", now: "Gummy line through the center" },
      { max: 204, word: "Done for most wheat bakes", rise: "Finished", crumb: "Set and springy", now: "Good for wheat. Gluten-free needs more" },
      { max: 211, word: "Done for gluten-free", rise: "Finished", crumb: "Fully set, extra water is leaving", now: "Good for gluten-free and crusty bread" },
      { max: 999, word: "Drying out", rise: "Finished", crumb: "Losing water fast", now: "Dry. Pull it now" }
    ];
    // Cutaway: four layers from crust to center. The outside always runs hotter than the middle.
    var svg = $("[data-core-svg]", core), NS = "http://www.w3.org/2000/svg";
    var mk = function (tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
    var mixc = function (a, b, t) { t = Math.max(0, Math.min(1, t)); return "rgb(" + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(",") + ")"; };
    var WET = [246, 214, 112], GUM = [201, 150, 80], SET = [242, 224, 184], DRY = [226, 200, 150];
    var crumbColor = function (t) {
      if (t < 150) return mixc(WET, GUM, (t - 110) / 40);
      if (t < 200) return mixc(GUM, SET, (t - 178) / 22);
      return mixc(SET, DRY, (t - 211) / 4);
    };
    var crustColor = function (t) {
      if (t < 165) return mixc([238, 216, 170], [217, 150, 63], (t - 100) / 65);
      return mixc([217, 150, 63], [122, 69, 32], (t - 165) / 50);
    };
    var layers = [], pores = [], seed = 11, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var OFFSET = [45, 28, 14, 0], SCALE = [1, 0.8, 0.6, 0.4];
    mk("ellipse", { cx: 100, cy: 124, rx: 86, ry: 5, fill: "rgba(26,23,20,0.10)" });
    SCALE.forEach(function () { layers.push(mk("path", {})); });
    for (var i = 0; i < 46; i++) {
      var ang = rnd() * Math.PI * 2, rad = Math.sqrt(rnd());
      pores.push({ el: mk("ellipse", { fill: "rgba(26,23,20,0.2)" }), ax: Math.cos(ang) * rad, ay: Math.sin(ang) * rad, rad: rad, r: 1.6 + rnd() * 2.6 });
    }
    var shine = mk("ellipse", { fill: "rgba(255,255,255,0.55)" });
    var crust = mk("path", { fill: "none", "stroke-width": 7, "stroke-linejoin": "round" });
    var probe = mk("path", { fill: "none", stroke: "#1A1714", "stroke-width": 2.4, "stroke-linecap": "round" });
    var tip = mk("circle", { r: 3.2, fill: "#1A1714" });
    var shape = function (top, k, cy) { // loaf slice, scaled by k around its middle
      var x = function (v) { return 100 + (v - 100) * k; }, y = function (v) { return cy + (v - cy) * k; };
      return "M" + x(22) + " " + y(116) + " L" + x(22) + " " + y(top + 26) + " C" + x(22) + " " + y(top - 8) + " " + x(178) + " " + y(top - 8) + " " + x(178) + " " + y(top + 26) + " L" + x(178) + " " + y(116) + " Z";
    };
    var drawCut = function (f) {
      var rise = Math.max(0, Math.min(1, (f - 70) / 105)), top = 66 - 40 * rise, cy = (top + 116) / 2 + 4;
      layers.forEach(function (el, n) {
        el.setAttribute("d", shape(top, SCALE[n], cy));
        el.setAttribute("fill", crumbColor(Math.min(213, f + OFFSET[n])));
      });
      pores.forEach(function (o) {
        var local = Math.min(213, f + 45 * Math.pow(o.rad, 1.3)), open = Math.max(0, Math.min(1, (local - 190) / 12));
        o.el.setAttribute("cx", 100 + o.ax * 68); o.el.setAttribute("cy", cy + o.ay * (116 - top) * 0.4);
        o.el.setAttribute("rx", o.r * open); o.el.setAttribute("ry", o.r * open * 0.85);
      });
      shine.setAttribute("cx", 92); shine.setAttribute("cy", cy - 5); shine.setAttribute("rx", 16); shine.setAttribute("ry", 5);
      shine.setAttribute("opacity", Math.max(0, Math.min(1, (185 - f) / 40)));
      crust.setAttribute("d", shape(top, 1, cy)); crust.setAttribute("stroke", crustColor(f + 30));
      probe.setAttribute("d", "M186 " + (top - 14) + " L100 " + cy); tip.setAttribute("cx", 100); tip.setAttribute("cy", cy);
      var out = f < 105 ? "Pale" : f < 140 ? "Starting to color" : f < 170 ? "Golden" : f < 205 ? "Brown. It looks done" : f < 212 ? "Deep brown" : "Dark and drying";
      var inn = f < 150 ? "Raw batter" : f < 178 ? "Wet and sticky" : f < 196 ? "Gummy. Not set yet" : f < 205 ? "Set for wheat bakes" : f < 212 ? "Set, gluten-free too" : "Drying out";
      $("[data-core-out]", core).textContent = out;
      $("[data-core-in]", core).textContent = inn;
      $("[data-core-dot-out]", core).style.background = crustColor(f + 30);
      $("[data-core-dot-in]", core).style.background = crumbColor(f);
      core.classList.toggle("is-trap", f >= 170 && f < 196);
    };
    var draw = function () {
      var f = parseFloat(ci.value);
      if (svg) drawCut(f);
      var s = stages.filter(function (x) { return f <= x.max; })[0];
      $("[data-core-num]", core).textContent = f;
      $("[data-core-word]", core).textContent = s.word;
      $("[data-core-c]", core).textContent = c(f) + "°C";
      $("[data-core-rise]", core).textContent = s.rise;
      $("[data-core-crumb]", core).textContent = s.crumb;
      $("[data-core-now]", core).textContent = s.now;
    };
    ci.addEventListener("input", draw);
    draw();
  }
})();
