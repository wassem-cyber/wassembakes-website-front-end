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
    var draw = function () {
      var f = parseFloat(ci.value);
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
