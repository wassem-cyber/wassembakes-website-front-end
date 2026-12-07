(function () {
  // Converter and "why cups lie" demo for the cups to grams lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function press(btns, on) {
    btns.forEach(function (b) {
      var is = b === on;
      b.classList.toggle("is-on", is);
      b.setAttribute("aria-pressed", is ? "true" : "false");
    });
  }

  // Same numbers as the tables on the page. g is grams per teaspoon.
  var ITEMS = [{"n": "All-purpose flour", "g": 2.5, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Wheat flours"}, {"n": "Bread flour", "g": 2.5, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Wheat flours"}, {"n": "Cake flour", "g": 2.375, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Wheat flours"}, {"n": "Whole wheat flour", "g": 2.3541666666666665, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Wheat flours"}, {"n": "Self-rising flour", "g": 2.3541666666666665, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Wheat flours"}, {"n": "Gluten-free flour blend", "g": 2.9166666666666665, "note": "Blends vary from about 120 to 160 grams a cup. Check your bag.", "grp": "Gluten-free flours and starches"}, {"n": "White rice flour", "g": 2.9583333333333335, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Brown rice flour", "g": 2.6666666666666665, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Oat flour", "g": 1.9166666666666667, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Almond flour", "g": 2.0, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Coconut flour", "g": 2.6666666666666665, "note": "It drinks far more liquid than other flours, so never swap it one for one.", "grp": "Gluten-free flours and starches"}, {"n": "Sorghum flour", "g": 2.875, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Buckwheat flour", "g": 2.5, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Tapioca starch", "g": 2.3541666666666665, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Potato starch", "g": 3.1666666666666665, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Cornstarch", "g": 2.3333333333333335, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Gluten-free flours and starches"}, {"n": "Granulated sugar", "g": 4.166666666666667, "note": "Sugar is one of the few dry ingredients that measures about the same every time.", "grp": "Sugars and sweeteners"}, {"n": "Brown sugar, packed", "g": 4.4375, "note": "Pressed firmly into the cup. Loose, it's much less.", "grp": "Sugars and sweeteners"}, {"n": "Powdered sugar", "g": 2.3541666666666665, "note": "Unsifted. Sifted, it's lighter.", "grp": "Sugars and sweeteners"}, {"n": "Coconut sugar", "g": 3.2291666666666665, "note": "", "grp": "Sugars and sweeteners"}, {"n": "Honey", "g": 7.083333333333333, "note": "It sticks to the cup, so weighing is easier and more accurate.", "grp": "Sugars and sweeteners"}, {"n": "Maple syrup", "g": 6.5625, "note": "It sticks to the cup, so weighing is easier and more accurate.", "grp": "Sugars and sweeteners"}, {"n": "Molasses", "g": 7.083333333333333, "note": "It sticks to the cup, so weighing is easier and more accurate.", "grp": "Sugars and sweeteners"}, {"n": "Butter", "g": 4.729166666666667, "note": "Two sticks. One stick is 113 grams.", "grp": "Fats"}, {"n": "Plant-based butter", "g": 4.729166666666667, "note": "Sticks weigh the same as dairy butter. Tubs are softer and a little lighter.", "grp": "Fats"}, {"n": "Vegetable or olive oil", "g": 4.541666666666667, "note": "", "grp": "Fats"}, {"n": "Coconut oil", "g": 4.541666666666667, "note": "Weighs about the same solid or melted.", "grp": "Fats"}, {"n": "Shortening", "g": 3.9583333333333335, "note": "", "grp": "Fats"}, {"n": "Peanut or almond butter", "g": 5.625, "note": "", "grp": "Fats"}, {"n": "Water", "g": 4.9375, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Milk", "g": 5.0, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Plant milk", "g": 5.0, "note": "Soy, oat and almond all weigh about the same as dairy milk.", "grp": "Liquids, dairy and eggs"}, {"n": "Buttermilk", "g": 5.0, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Heavy cream", "g": 4.833333333333333, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Yogurt", "g": 5.104166666666667, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Sour cream", "g": 5.0, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Applesauce", "g": 5.3125, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Pumpkin puree", "g": 5.104166666666667, "note": "", "grp": "Liquids, dairy and eggs"}, {"n": "Mashed banana", "g": 4.729166666666667, "note": "About two medium bananas.", "grp": "Liquids, dairy and eggs"}, {"n": "Eggs, beaten", "g": 5.0625, "note": "One large egg is about 50 grams without the shell.", "grp": "Liquids, dairy and eggs"}, {"n": "Cocoa powder", "g": 1.75, "note": "Spooned into the cup and leveled. Scooped straight from the bag, it's more.", "grp": "Add-ins"}, {"n": "Chocolate chips", "g": 3.5416666666666665, "note": "", "grp": "Add-ins"}, {"n": "Rolled oats", "g": 1.8541666666666667, "note": "", "grp": "Add-ins"}, {"n": "Chopped nuts", "g": 2.3541666666666665, "note": "Depends on how fine you chop them.", "grp": "Add-ins"}, {"n": "Raisins", "g": 3.1041666666666665, "note": "", "grp": "Add-ins"}, {"n": "Shredded coconut", "g": 1.7708333333333333, "note": "", "grp": "Add-ins"}, {"n": "Ground flax", "g": 2.1666666666666665, "note": "", "grp": "Add-ins"}, {"n": "Chia seeds", "g": 3.3333333333333335, "note": "", "grp": "Add-ins"}, {"n": "Baking powder", "g": 4.6, "note": "", "grp": "Small amounts", "small": 1}, {"n": "Baking soda", "g": 4.6, "note": "", "grp": "Small amounts", "small": 1}, {"n": "Cream of tartar", "g": 3, "note": "", "grp": "Small amounts", "small": 1}, {"n": "Instant or active dry yeast", "g": 3, "note": "One packet is 7 grams, about 2¼ teaspoons.", "grp": "Small amounts", "small": 1}, {"n": "Table salt or fine sea salt", "g": 6, "note": "", "grp": "Small amounts", "small": 1}, {"n": "Kosher salt, Morton", "g": 5, "note": "", "grp": "Small amounts", "small": 1}, {"n": "Kosher salt, Diamond Crystal", "g": 3, "note": "About half the weight of fine salt, spoon for spoon.", "grp": "Small amounts", "small": 1}, {"n": "Xanthan gum", "g": 3, "note": "Approximate. Weigh it on a pocket scale if you can.", "grp": "Small amounts", "small": 1}, {"n": "Psyllium husk powder", "g": 6, "note": "Approximate. Whole husks are lighter than powder.", "grp": "Small amounts", "small": 1}, {"n": "Ground cinnamon and most ground spices", "g": 2.6, "note": "", "grp": "Small amounts", "small": 1}, {"n": "Vanilla extract", "g": 4.2, "note": "", "grp": "Small amounts", "small": 1}, {"n": "Vinegar or lemon juice", "g": 5, "note": "", "grp": "Small amounts", "small": 1}];

  // --- Converter ---------------------------------------------------------
  var conv = $("[data-conv]");
  if (conv) {
    var item = $("[data-conv-item]", conv), amount = $("[data-conv-amount]", conv), unit = $("[data-conv-unit]", conv);
    var html = "", grp = "";
    ITEMS.forEach(function (it, i) {
      if (it.grp !== grp) { html += (grp ? "</optgroup>" : "") + '<optgroup label="' + it.grp + '">'; grp = it.grp; }
      html += '<option value="' + i + '">' + it.n + "</option>";
    });
    item.innerHTML = html + "</optgroup>";
    var num = function (n) {
      if (n >= 100) return String(Math.round(n));
      if (n >= 10) return String(Math.round(n * 2) / 2);
      return String(Math.round(n * 10) / 10);
    };
    var FR = [[0, ""], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, ""]];
    var frac = function (x) {
      // Nearest kitchen fraction, as "1 ½".
      var whole = Math.floor(x), rest = x - whole, best = FR[0];
      FR.forEach(function (f) { if (Math.abs(f[0] - rest) < Math.abs(best[0] - rest)) best = f; });
      if (best[0] === 1) { whole += 1; best = FR[0]; }
      return (whole ? whole : "") + (whole && best[1] ? " " : "") + best[1];
    };
    var volume = function (tsp) {
      if (tsp < 0.2) return "A pinch";
      if (tsp < 3) { var t = frac(tsp); return (t || "¼") + " tsp"; }
      if (Math.abs(tsp - 12) < 0.5) return "\u00BC cup";
      if (Math.abs(tsp - 16) < 0.6) return "\u2153 cup";
      if (tsp < 24) {
        var tb = Math.floor(tsp / 3), left = Math.round(tsp - tb * 3);
        if (left === 3) { tb += 1; left = 0; }
        return tb + " tbsp" + (left ? " + " + left + " tsp" : "");
      }
      var cups = frac(tsp / 48);
      if (!cups) return Math.round(tsp / 3) + " tbsp";
      return cups + (tsp / 48 > 1.1 ? " cups" : " cup");
    };
    var PER = { cup: 48, tbsp: 3, tsp: 1 };
    var run = function () {
      var it = ITEMS[item.value], v = Math.max(0, parseFloat(amount.value) || 0), u = unit.value;
      var grams = u === "g" ? v : u === "oz" ? v * 28.35 : v * PER[u] * it.g;
      $("[data-conv-g]", conv).textContent = num(grams) + " g";
      $("[data-conv-oz]", conv).textContent = (Math.round(grams / 28.35 * 10) / 10) + " oz";
      $("[data-conv-vol]", conv).textContent = grams ? volume(grams / it.g) : "0";
      $("[data-conv-note]", conv).textContent = it.note || "Level the cup or spoon. Better yet, weigh it.";
    };
    var lastSmall = false;
    item.addEventListener("change", function () {
      // Small-amount ingredients make more sense in teaspoons.
      var small = !!ITEMS[item.value].small;
      if (small !== lastSmall && (unit.value === "cup" || unit.value === "tsp")) unit.value = small ? "tsp" : "cup";
      lastSmall = small;
      run();
    });
    amount.addEventListener("input", run);
    unit.addEventListener("change", run);
    run();
  }

  // --- Why cups lie ------------------------------------------------------
  var scoop = $("[data-scoop]");
  if (scoop) {
    var ways = {
      sift: [110, "Sifting adds air, so less flour fits. The bake comes out wetter and looser than the recipe meant."],
      spoon: [120, "This is what most recipes mean by a cup. Most people don't fill it this way."],
      dip: [140, "This is how most people do it. Dragging the cup through the bag packs the flour in."],
      pack: [160, "A third more flour than the recipe meant. That's a dry, dense, crumbly bake."]
    };
    var btns = $$("[data-scoop-set]", scoop);
    var show = function (k) {
      var g = ways[k][0], diff = Math.round((g - 120) / 120 * 100);
      $("[data-scoop-g]", scoop).textContent = g + " g";
      $("[data-scoop-pct]", scoop).textContent = diff === 0 ? "Right on" : (diff > 0 ? diff + "% too much" : Math.abs(diff) + "% too little");
      $("[data-scoop-vs]", scoop).textContent = diff === 0 ? "what the recipe meant" : "compared with what the recipe meant";
      $("[data-scoop-note]", scoop).textContent = ways[k][1];
      $("[data-scoop-fill]", scoop).style.width = (g / 160 * 100) + "%";
      scoop.classList.toggle("is-good", diff === 0);
      scoop.classList.toggle("is-over", diff > 10);
      press(btns, btns.filter(function (b) { return b.getAttribute("data-scoop-set") === k; })[0]);
    };
    btns.forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-scoop-set")); }); });
    show("spoon");
  }
})();
