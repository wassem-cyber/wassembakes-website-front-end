(function () {
  // Interactive pieces of the internal temperature lesson: the doneness checker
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
    var sel = $("[data-done-bake]", done), input = $("[data-done-input]", done);
    var flours = $$("[data-done-flour]", done), unitBtn = $("[data-done-unit]", done);
    var flour = "reg", unit = "F";
    sel.innerHTML = bakes.map(function (b, i) { return '<option value="' + i + '">' + b[0] + "</option>"; }).join("");
    try { if (/^(gf|both)$/.test(localStorage.getItem("wb-bake") || "")) flour = "gf"; } catch (e) {}
    press(flours, flours.filter(function (b) { return b.getAttribute("data-done-flour") === flour; })[0]);
    var run = function () {
      var b = bakes[sel.value], lo = flour === "gf" ? b[3] : b[1], hi = flour === "gf" ? b[4] : b[2];
      var v = parseFloat(input.value), head, text, state;
      var f = unit === "F" ? v : v * 9 / 5 + 32;
      if (isNaN(v)) { head = "Type in what your thermometer says."; text = "Measure in the very center."; state = ""; }
      else if (f < lo - 15) { head = "Not close yet."; text = "Keep the door shut and check again in about 10 minutes."; state = "is-wait"; }
      else if (f < lo) {
        var gap = Math.ceil(unit === "F" ? lo - f : (lo - f) * 5 / 9);
        head = "Almost. " + gap + (gap === 1 ? " degree" : " degrees") + " to go."; text = "Check again in 3 to 5 minutes."; state = "is-wait";
      }
      else if (f <= hi + 0.5) { head = "Done. Pull it."; text = hi < 185 ? "Let it cool slowly. It finishes setting as it cools." : "Then let it cool. The crumb finishes setting on the way down."; state = "is-done"; }
      else { head = "Past done. Pull it now."; text = "It may be a little dry. Next time start checking 5 minutes sooner."; state = "is-over"; }
      var box = $("[data-done-verdict]", done);
      box.className = "done-verdict " + state;
      $("[data-done-head]", done).textContent = head;
      $("[data-done-text]", done).textContent = text;
      $("[data-done-target]", done).textContent = "Target for " + b[0] + (flour === "gf" ? ", gluten-free" : "") +
        ": " + lo + " to " + hi + "\u00B0F (" + c(lo) + " to " + c(hi) + "\u00B0C).";
    };
    flours.forEach(function (b) {
      b.addEventListener("click", function () { flour = b.getAttribute("data-done-flour"); press(flours, b); run(); });
    });
    unitBtn.addEventListener("click", function () {
      var v = parseFloat(input.value);
      unit = unit === "F" ? "C" : "F";
      unitBtn.textContent = "°" + unit;
      if (!isNaN(v)) input.value = unit === "C" ? c(v) : Math.round(v * 9 / 5 + 32);
      run();
    });
    sel.addEventListener("change", run);
    input.addEventListener("input", run);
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
      { max: 175, word: "Taking shape", rise: "Nearly finished", crumb: "Eggs have set, starch is thickening", now: "It would collapse" },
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
