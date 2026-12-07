(function () {
  // Binder calculator and flax egg helper for the binders lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  var fmt = function (n) { return n >= 20 ? String(Math.round(n)) : String(Math.round(n * 10) / 10); };
  var range = function (lo, hi) { return (lo === hi ? fmt(lo) : fmt(lo) + " to " + fmt(hi)) + " g"; };

  var box = $("[data-bind]");
  if (box) {
    // [name, xanthan % low, high, psyllium % low, high, water per gram of psyllium low, high, note]
    // Same numbers as the charts on the page.
    var BAKES = [
      ["cake or cupcakes", 0.5, 1, 0, 1, 5, 5, "If the cake has eggs, it may not need the psyllium at all."],
      ["muffins", 0.5, 1, 0, 2, 4, 5, "My muffins take a pinch of psyllium at most. With eggs and xanthan in the recipe, you can skip it."],
      ["cookies", 0.5, 1, 0.5, 1.5, 6, 8, "Under 1% psyllium can go in dry with the flour."],
      ["a quick bread, like banana bread", 0.5, 1, 2, 3, 4, 4, "The psyllium holds moisture in the loaf."],
      ["yeasted bread or rolls", 0, 2, 3, 5, 10, 10, "Gel the psyllium first. My rolls use 10 g of water for every gram. Use the higher end for sandwich loaves."],
      ["sourdough bread", 0, 2, 2, 4, 10, 10, "Gel the psyllium first. I blend it into all of the water in the recipe. My loaf uses 2%."],
      ["pizza dough", 0, 2, 3, 4, 10, 10, "Gel the psyllium first. I whisk it into all of the warm water in the recipe. More than 4% makes the crust tough."]
    ];
    var kind = $("[data-bind-kind]", box), grams = $("[data-bind-g]", box);
    kind.innerHTML = BAKES.map(function (b, i) { return '<option value="' + i + '">' + b[0] + "</option>"; }).join("");
    var run = function () {
      var b = BAKES[kind.value], f = Math.max(0, parseFloat(grams.value) || 0);
      $("[data-bind-xan]", box).textContent = b[1] === 0 ? "Up to " + fmt(f * b[2] / 100) + " g" : range(f * b[1] / 100, f * b[2] / 100);
      $("[data-bind-psy]", box).textContent = b[3] === 0 ? "Up to " + fmt(f * b[4] / 100) + " g" : range(f * b[3] / 100, f * b[4] / 100);
      $("[data-bind-water]", box).textContent = b[3] === 0 ? "Up to " + fmt(f * b[4] / 100 * b[6]) + " g" : range(f * b[3] / 100 * b[5], f * b[4] / 100 * b[6]);
      // Xanthan is about 3 g a teaspoon, psyllium powder about 6 g. Small amounts get measured by the spoon.
      var spoon = function (lo, hi, per) {
        var q = function (g) { var n = Math.round(g / per * 4); return n < 1 ? "a pinch" : (Math.floor(n / 4) || "") + ["", "¼", "½", "¾"][n % 4] + " tsp"; };
        if (hi / per > 12) return "";
        var a = q(lo), z = q(hi);
        return (lo === 0 ? ", up to about " + z : ", about " + ( a === z ? a : a.replace(" tsp", "") + " to " + z));
      };
      var lab = function (key, text) { var el = $("[data-bind-" + key + "]", box); if (el && el.parentNode) { var sp = el.parentNode.querySelector("span"); if (sp) sp.textContent = text; } };
      lab("xan", "xanthan gum" + spoon(f * b[1] / 100, f * b[2] / 100, 3));
      lab("psy", "psyllium husk powder" + spoon(f * b[3] / 100, f * b[4] / 100, 6));
      $("[data-bind-note]", box).textContent = b[7] + " If your flour blend already has xanthan in it, don't add more.";
    };
    kind.addEventListener("change", run);
    grams.addEventListener("input", run);
    run();
  }

  var flax = $("[data-flax]");
  if (flax) {
    var n = $("[data-flax-n]", flax);
    var go = function () {
      var eggs = Math.max(0, Math.round(parseFloat(n.value) || 0));
      $("[data-flax-f]", flax).textContent = eggs * 7 + " g";
      $("[data-flax-w]", flax).textContent = eggs * 45 + " g";
      $("[data-flax-f-vol]", flax).textContent = "ground flax, about " + eggs + " Tbsp";
      $("[data-flax-w-vol]", flax).textContent = "water, about " + eggs * 3 + " Tbsp";
      $("[data-flax-note]", flax).textContent = eggs > 2
        ? "That's more than two eggs. Flax can't carry that much structure. Replace two with flax and cover the rest with fruit puree or aquafaba, plus a little extra baking powder."
        : "Stir and rest 5 to 10 minutes, until it's a thick gel.";
    };
    n.addEventListener("input", go);
    go();
  }
})();
