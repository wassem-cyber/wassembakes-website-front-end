(function () {
  // Interactive pieces of the oven temperature lesson: the converter and the pan swap.
  // The shared pieces (what do you bake, problem finder, quiz) live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function press(btns, on) {
    btns.forEach(function (b) {
      var is = b === on;
      b.classList.toggle("is-on", is);
      b.setAttribute("aria-pressed", is ? "true" : "false");
    });
  }
  function r5(n) { return Math.round(n / 5) * 5; }
  // Dial temperatures use the same rounding as the chart on the page and as recipes do.
  var F2C = { 225: 110, 250: 120, 275: 135, 300: 150, 325: 165, 340: 170, 350: 175, 375: 190, 400: 200, 425: 220, 450: 230, 475: 245, 500: 260 };
  var C2F = { 110: 225, 120: 250, 135: 275, 140: 275, 150: 300, 160: 325, 165: 325, 170: 340, 175: 350, 180: 350, 190: 375, 200: 400, 220: 425, 230: 450, 245: 475, 260: 500 };
  function toC(f) { return F2C[f] || r5((f - 32) * 5 / 9); }
  function toF(c) { return C2F[c] || r5(c * 9 / 5 + 32); }

  // --- Converter ---------------------------------------------------------
  var oven = $("[data-oven]");
  if (oven) {
    var input = $("[data-oven-input]", oven);
    var units = $$("[data-oven-unit]", oven);
    var unit = "F";
    var bands = [
      { max: 262, word: "Very low", home: "Meringues, drying fruit" },
      { max: 312, word: "Low", home: "Cheesecake, custards, slow roasting nuts" },
      { max: 337, word: "Moderately low", home: "Cakes, loaf cakes, fudgy brownies" },
      { max: 362, word: "Moderate", home: "Cakes, brownies, most cookies" },
      { max: 387, word: "Moderately hot", home: "Muffins, cookies with crisp edges, pies" },
      { max: 437, word: "Hot", home: "Pies, scones, biscuits, puff pastry, cookies baked from frozen" },
      { max: 487, word: "Very hot", home: "Crusty bread, pizza" },
      { max: 999, word: "As hot as it goes", home: "Bread in a Dutch oven, pizza on a steel" }
    ];
    var gas = function (f) {
      if (f < 212) return "Below the dial";
      if (f < 237) return "¼";
      if (f < 262) return "½";
      var g = Math.round((f - 250) / 25);
      return g > 10 ? "Past the dial" : String(g);
    };
    var draw = function () {
      var v = parseFloat(input.value);
      var f = unit === "F" ? v : toF(v);
      var c = unit === "C" ? v : toC(v);
      var band = bands.filter(function (b) { return f <= b.max; })[0];
      $("[data-oven-num]", oven).textContent = v;
      $("[data-oven-sym]", oven).textContent = "°" + unit;
      $("[data-oven-word]", oven).textContent = band.word;
      $("[data-oven-other-label]", oven).textContent = unit === "F" ? "In Celsius" : "In Fahrenheit";
      $("[data-oven-other]", oven).textContent = unit === "F" ? c + "°C" : f + "°F";
      $("[data-oven-fan]", oven).textContent = (f - 25) + "°F / " + toC(f - 25) + "°C";
      $("[data-oven-gas]", oven).textContent = gas(f);
      $("[data-oven-home]", oven).textContent = band.home;
      var min = parseFloat(input.min), max = parseFloat(input.max);
      input.style.setProperty("--fill", ((v - min) / (max - min) * 100) + "%");
    };
    units.forEach(function (b) {
      b.addEventListener("click", function () {
        var next = b.getAttribute("data-oven-unit");
        if (next === unit) return;
        var v = parseFloat(input.value);
        unit = next;
        if (unit === "C") { input.min = 90; input.max = 290; input.value = toC(v); }
        else { input.min = 200; input.max = 550; input.value = toF(v); }
        press(units, b);
        draw();
      });
    });
    input.addEventListener("input", draw);
    draw();
  }

  // --- Pan swap ----------------------------------------------------------
  var pan = $("[data-pan]");
  if (pan) {
    // Surface area in square inches.
    var pans = [
      ["6-inch round", 28], ["8-inch round", 50], ["9-inch round", 64], ["10-inch round", 79],
      ["8-inch square", 64], ["9-inch square", 81], ["9 x 13 inch", 117],
      ["8.5 x 4.5 inch loaf", 38], ["9 x 5 inch loaf", 45],
      ["Quarter sheet (9 x 13)", 117], ["Half sheet (13 x 18)", 234]
    ];
    var from = $("[data-pan-from]", pan), to = $("[data-pan-to]", pan);
    [from, to].forEach(function (sel) {
      sel.innerHTML = pans.map(function (p, i) { return '<option value="' + i + '">' + p[0] + "</option>"; }).join("");
    });
    from.value = "1"; to.value = "5";
    var run = function () {
      var a = pans[from.value][1], b = pans[to.value][1], x = b / a;
      var depth = a / b;
      var same = Math.abs(x - 1) < 0.06;
      $("[data-pan-x]", pan).textContent = same ? "1×" : (Math.round(x * 100) / 100) + "×";
      var pct = Math.round(Math.abs(depth - 1) * 100);
      $("[data-pan-depth]", pan).textContent = same ? "Same depth" : pct + "% " + (depth > 1 ? "deeper" : "shallower");
      $("[data-pan-depth-note]", pan).textContent = same ? "these two pans hold the same" : "if you don't change the recipe";
      var note;
      if (same) note = "These two are a straight swap. Same recipe, same temperature, same time.";
      else if (depth > 1) note = "Scale the recipe and it bakes at the same temperature, in about the same time. If you don't scale it, the batter sits deeper, so go 25°F lower and bake longer. Don't fill any pan more than two thirds.";
      else note = "Scale the recipe and it bakes at the same temperature, in about the same time. If you don't scale it, the batter sits shallower and finishes sooner, so start checking early.";
      $("[data-pan-note]", pan).textContent = note;
    };
    from.addEventListener("change", run);
    to.addEventListener("change", run);
    run();
  }
})();

(function () {
  // Bake-off: one muffin, four oven temperatures, scrubbed through time.
  var box = document.querySelector("[data-bakeoff]");
  if (!box) return;
  var $ = function (q) { return box.querySelector(q); };
  var chips = Array.prototype.slice.call(box.querySelectorAll("[data-bo-temp]"));
  var time = $("[data-bo-time]"), top = $("[data-bo-top]"), crack = $("[data-bo-crack]"), glow = $("[data-bo-glow]");
  // Minutes until the crust is golden, minutes until the center is set, and the shape each oven gives.
  var OVENS = {
    300: { brown: 40, set: 32, lift: 0.55, peak: 0, glow: "#5A3A1E" },
    350: { brown: 23, set: 22, lift: 1, peak: 0, glow: "#7A4A1E" },
    400: { brown: 14, set: 19, lift: 1.12, peak: 0.6, glow: "#A8571A" },
    450: { brown: 9, set: 17, lift: 1.2, peak: 1, glow: "#D2601A" }
  };
  var temp = 350, timer = null;
  var mix = function (a, b, t) { t = Math.max(0, Math.min(1, t)); return "rgb(" + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(",") + ")"; };
  var crustColor = function (c) {
    if (c < 1) return mix([238, 222, 184], [224, 168, 90], c);
    if (c < 1.6) return mix([224, 168, 90], [140, 80, 34], (c - 1) / 0.6);
    return mix([140, 80, 34], [48, 30, 20], (c - 1.6) / 0.7);
  };
  var draw = function () {
    var o = OVENS[temp], t = parseFloat(time.value);
    var c = t / o.brown, center = Math.min(212, Math.round(70 + 135 * Math.pow(Math.min(1.15, t / o.set), 0.85)));
    var grow = Math.min(1, t / (o.set * 0.55)), h = 6 + 40 * o.lift * grow, w = 46 - 30 * o.peak * grow, y = 100 - h;
    top.setAttribute("d", "M66 96 C66 " + (100 - h * 0.75) + " " + (110 - w) + " " + y + " 110 " + y + " C" + (110 + w) + " " + y + " 154 " + (100 - h * 0.75) + " 154 96 Q154 104 146 104 L74 104 Q66 104 66 96Z");
    top.setAttribute("fill", crustColor(c));
    var split = o.peak * Math.max(0, Math.min(1, (t - o.set * 0.4) / 5));
    crack.setAttribute("d", "M" + (110 - 12 * split) + " " + (y + 9) + " L" + (110 - 4 * split) + " " + (y + 3) + " L" + (110 + 3 * split) + " " + (y + 8) + " L" + (110 + 12 * split) + " " + (y + 4));
    crack.setAttribute("opacity", split > 0.05 ? 1 : 0);
    glow.setAttribute("fill", o.glow);
    var out = c < 0.35 ? "Pale batter" : c < 0.8 ? "Starting to color" : c < 1.25 ? "Golden" : c < 1.7 ? "Dark brown" : "Burnt";
    var done = center >= 203;
    var inn = center + "°F. " + (center < 150 ? "Raw" : center < 185 ? "Wet" : center < 203 ? "Gummy" : center < 211 ? "Set" : "Drying out");
    var word, bad = false;
    if (t === 0) word = "Just went in";
    else if (c >= 1.7) { word = done ? "Burnt" : "Burnt outside, raw inside"; bad = true; }
    else if (!done && c >= 1.25) { word = "Looks done. It's raw inside"; bad = true; }
    else if (!done) word = "Still baking";
    else if (c < 0.8) { word = "Baked through, but flat and pale"; bad = true; }
    else if (c >= 1.25) { word = "Done inside, too dark outside"; bad = true; }
    else if (center >= 211) { word = "Overbaked. Drying out"; bad = true; }
    else word = "Done. Pull it now";
    $("[data-bo-min]").textContent = t;
    $("[data-bo-word]").textContent = word;
    $("[data-bo-out]").textContent = out + (o.peak && split > 0.5 ? ", peaked and cracked" : o.lift < 0.8 && grow === 1 ? ", flat" : "");
    $("[data-bo-in]").textContent = inn;
    box.classList.toggle("is-bad", bad);
    box.classList.toggle("is-good", word === "Done. Pull it now");
  };
  var stop = function () { if (timer) { clearInterval(timer); timer = null; $("[data-bo-play]").textContent = "Bake it"; } };
  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      temp = parseInt(b.getAttribute("data-bo-temp"), 10);
      chips.forEach(function (x) { var on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      draw();
    });
  });
  time.addEventListener("input", function () { stop(); draw(); });
  $("[data-bo-play]").addEventListener("click", function () {
    if (timer) { stop(); return; }
    if (parseFloat(time.value) >= 36) time.value = 0;
    this.textContent = "Pause";
    timer = setInterval(function () {
      time.value = parseFloat(time.value) + 1;
      draw();
      if (parseFloat(time.value) >= 36) stop();
    }, 260);
  });
  draw();
})();
