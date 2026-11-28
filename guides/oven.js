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
      { max: 437, word: "Hot", home: "Pies, scones, biscuits, puff pastry" },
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
