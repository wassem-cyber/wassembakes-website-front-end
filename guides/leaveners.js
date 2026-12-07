(function () {
  // Leavener calculator for the leaveners lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  var box = $("[data-lift]");
  if (!box) return;

  // [bake, first leavener, second leavener, note]. A leavener is [name, % low, % high, grams per teaspoon, extra words].
  // Same numbers as the chart on the page.
  var PWD = "baking powder", SODA = "baking soda";
  var BAKES = [
    ["a cake or cupcakes", [PWD, 3, 4, 4.6], [SODA, 0.5, 0.5, 4.6, ", only if the batter is acidic"], "Add the soda only when there's buttermilk, cocoa or citrus in the mix."],
    ["muffins or a quick bread", [PWD, 3, 4, 4.6], [SODA, 0.5, 1, 4.6], "Use the soda when there's banana, applesauce or yogurt."],
    ["banana muffins or banana bread", [PWD, 0, 2, 4.6], [SODA, 2, 3, 4.6], "For bakes with more banana than flour. My banana walnut muffins use soda only, 3% of the flour. My banana maple cake uses about 2% soda and 1.7% baking powder."],
    ["pancakes or waffles", [PWD, 4, 5, 4.6], null, "The most lift. A thin batter needs it."],
    ["scones or biscuits", [PWD, 4, 6, 4.6], null, "For a tall, layered jump."],
    ["cookies", [PWD, 0, 2, 4.6], [SODA, 0.5, 1, 4.6], "The soda needs brown sugar or molasses. It gives spread and color. My chocolate chip cookies use soda only."],
    ["brownies or blondies", [PWD, 0.5, 1, 4.6], null, "Dense on purpose. Keep the lift small."],
    ["yeasted bread or rolls", ["instant yeast", 1, 2, 3], null, "Let it proof. Don't rush the rise."],
    ["sourdough bread", ["ripe starter", 15, 25, 0], null, "That's the share of starter, not a chemical leavener."]
  ];
  var kind = $("[data-lift-kind]", box), grams = $("[data-lift-g]", box);
  kind.innerHTML = BAKES.map(function (b, i) { return '<option value="' + i + '">' + b[0] + "</option>"; }).join("");

  var fmt = function (n) { return n >= 20 ? String(Math.round(n)) : String(Math.round(n * 10) / 10); };
  var range = function (lo, hi) { return (fmt(lo) === fmt(hi) ? fmt(lo) : fmt(lo) + " to " + fmt(hi)) + " g"; };
  var FRAC = ["", "¼", "½", "¾"];
  var tsp = function (g, per) {
    var q = Math.round(g / per * 4);
    if (q < 1) return "a pinch";
    var whole = Math.floor(q / 4), part = FRAC[q % 4];
    return (whole ? whole : "") + part;
  };
  var spoons = function (lo, hi, per) {
    if (!per) return "";
    var a = tsp(lo, per), b = tsp(hi, per);
    if (a === "a pinch" && b === "a pinch") return ", a pinch";
    return ", about " + (a === b ? a : a + " to " + b) + " tsp";
  };
  var show = function (key, l, f) {
    var b = $("[data-lift-" + key + "]", box), label = $("[data-lift-" + key + "-label]", box);
    if (!l) { b.textContent = "None"; label.textContent = "baking soda"; return; }
    var lo = f * l[1] / 100, hi = f * l[2] / 100;
    var g = lo === 0 ? "up to " + fmt(hi) + " g" : range(lo, hi);
    // Small amounts lead with teaspoons, the way they get measured. Grams follow.
    if (l[3] && hi / l[3] <= 12) {
      var a = tsp(lo, l[3]), z = tsp(hi, l[3]);
      b.textContent = z === "a pinch" ? "A pinch" : lo === 0 ? "Up to " + z + " tsp" : (a === z ? a : (a === "a pinch" ? "A pinch" : a) + " to " + z) + " tsp";
      label.textContent = l[0] + ", " + g + (l[4] || "");
    } else {
      b.textContent = lo === 0 ? "Up to " + fmt(hi) + " g" : range(lo, hi);
      label.textContent = l[0] + (l[4] || "");
    }
  };
  var run = function () {
    var bake = BAKES[kind.value], f = Math.max(0, parseFloat(grams.value) || 0);
    show("a", bake[1], f);
    show("b", bake[2], f);
    $("[data-lift-note]", box).textContent = bake[3] + " Start in the middle of the range.";
  };
  kind.addEventListener("change", run);
  grams.addEventListener("input", run);
  run();
})();
