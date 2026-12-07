(function () {
  // Blend builder for the gluten-free flours lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  var box = $("[data-blend]");
  if (!box) return;

  // Grams per cup, spooned and leveled. Same numbers as the cups to grams lesson.
  var CUP = { rice: 142, oat: 92, potato: 152, tapioca: 113, xanthan: 144, psyllium: 288 };
  var NAMES = { rice: "white rice flour", oat: "oat flour", potato: "potato starch", tapioca: "tapioca flour", xanthan: "xanthan gum", psyllium: "psyllium husk powder" };
  var COLORS = { rice: "#FF8F1C", oat: "#C96A0B", potato: "#FFD451", tapioca: "#8DB9CA", xanthan: "#1A1714", psyllium: "#B9A98C" };

  // Parts by weight, straight from the recipes. Same numbers as the blend table on the page.
  var BLENDS = {
    all: {
      parts: [["rice", 33], ["potato", 11], ["tapioca", 6], ["xanthan", 1]],
      note: "My everyday blend. The xanthan is already in it, so don't add more. Whisk it well before you scoop."
    },
    muffin: {
      parts: [["rice", 200], ["oat", 100], ["potato", 95], ["tapioca", 65], ["xanthan", 3]],
      note: "The blend in my blueberry rosemary muffins. The xanthan is already in it."
    },
    cookie: {
      parts: [["oat", 212], ["rice", 132], ["tapioca", 63], ["potato", 14], ["xanthan", 4], ["psyllium", 2]],
      note: "The blend in my chocolate chip cookies. Both binders are already in it. Rest the dough at least two hours before you scoop."
    },
    pie: {
      parts: [["oat", 80], ["rice", 27], ["potato", 27], ["tapioca", 18], ["xanthan", 1]],
      note: "The blend in my bakery pie crust. The xanthan is already in it."
    },
    rolls: {
      parts: [["tapioca", 216], ["potato", 198], ["rice", 168], ["oat", 108], ["psyllium", 30], ["xanthan", 8]],
      note: "The blend in my cinnamon rolls and cheesy rolls. Keep the psyllium out of the jar. Whisk it into the recipe's water first and let it gel."
    },
    pizza: {
      parts: [["potato", 167], ["tapioca", 154], ["oat", 91], ["rice", 89], ["psyllium", 15]],
      note: "The blend in my double-baked pizza crust. Keep the psyllium out of the jar. Whisk it into the recipe's warm water first and let it gel."
    },
    sourdough: {
      parts: [["potato", 280], ["tapioca", 200], ["rice", 174], ["oat", 100], ["psyllium", 16], ["xanthan", 3]],
      note: "The blend in my sourdough bread. Keep the psyllium out of the jar. Whisk it into the recipe's water first and let it gel."
    }
  };
  var CUP_NOTE = " Cups are close, not exact. Spoon each one into the cup and level it.";

  var kind = $("[data-blend-kind]", box), amount = $("[data-blend-g]", box);
  var out = $("[data-blend-out]", box), note = $("[data-blend-note]", box), units = $$("[data-blend-unit]", box);
  var unit = "g";

  var FRAC = [[0, ""], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, ""]];
  var quarter = function (n) { // 1.25 -> "1¼"
    var w = Math.floor(n + 1e-9), f = Math.round((n - w) * 4);
    if (f === 4) { w += 1; f = 0; }
    return (w || (f ? "" : "0")) + ["", "¼", "½", "¾"][f];
  };
  // Grams of one ingredient as a kitchen measure.
  var vol = function (g, key) {
    var tsp = g / CUP[key] * 48;
    if (tsp < 0.125) return "a pinch";
    if (tsp < 3) { var t = Math.max(0.25, Math.round(tsp * 4) / 4); return t >= 3 ? "1 Tbsp" : quarter(t) + " tsp"; }
    if (tsp < 10.5) return quarter(Math.round(tsp / 3 * 2) / 2) + " Tbsp";
    var cups = tsp / 48, w = Math.floor(cups), rest = cups - w, best = FRAC[0], i;
    for (i = 0; i < FRAC.length; i++) if (Math.abs(FRAC[i][0] - rest) < Math.abs(best[0] - rest)) best = FRAC[i];
    var extra = 0;
    if (Math.abs(best[0] - rest) > 0.035) { // too far from a cup measure: go down a size and add tablespoons
      for (i = FRAC.length - 1; i >= 0; i--) if (FRAC[i][0] <= rest) { best = FRAC[i]; break; }
      extra = Math.round((rest - best[0]) * 16);
    }
    if (best[0] === 1) { w += 1; best = FRAC[0]; }
    var c = (w || "") + best[1];
    var s = c ? c + (w > 1 || (w === 1 && best[1]) ? " cups" : " cup") : "";
    if (extra) s += (s ? " + " : "") + extra + " Tbsp";
    return s;
  };
  var grams = function (n) { return (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10) + " g"; };
  var cupWeight = function (b) { // grams in one cup of the finished blend
    var total = 0, v = 0;
    b.parts.forEach(function (p) { total += p[1]; v += p[1] / CUP[p[0]]; });
    return total / v;
  };

  var run = function () {
    var b = BLENDS[kind.value] || BLENDS.all;
    var n = Math.max(0, parseFloat(amount.value) || 0);
    var want = unit === "cup" ? n * cupWeight(b) : n;
    var total = b.parts.reduce(function (t, p) { return t + p[1]; }, 0);
    var bar = $(".blend-bar", box);
    if (!bar) { bar = document.createElement("div"); bar.className = "blend-bar"; bar.setAttribute("aria-hidden", "true"); out.parentNode.insertBefore(bar, out); }
    bar.innerHTML = b.parts.map(function (p) {
      return '<i style="flex:' + p[1] + " 1 0;background:" + COLORS[p[0]] + '"></i>';
    }).join("");
    out.innerHTML = b.parts.map(function (p) {
      var g = want * p[1] / total, pct = p[1] / total * 100;
      var share = (pct >= 10 ? Math.round(pct) : Math.round(pct * 10) / 10) + "% of the blend";
      var name = NAMES[p[0]] + (p[0] === "rice" ? ", finely ground" : "");
      return '<div class="has-dot" style="--c:' + COLORS[p[0]] + '"><em>' + (unit === "cup" ? grams(g) + " &middot; " : "") + share + "</em><b>" +
        (unit === "cup" ? (want ? vol(g, p[0]) : "0 cups") : grams(g)) + "</b><span>" + name + "</span></div>";
    }).join("");
    note.textContent = b.note + (unit === "cup" ? CUP_NOTE : "");
  };

  var setUnit = function (u, convert) {
    if (u !== "g" && u !== "cup") u = "g";
    if (convert && u !== unit) {
      var per = cupWeight(BLENDS[kind.value] || BLENDS.all), n = Math.max(0, parseFloat(amount.value) || 0);
      amount.value = u === "cup" ? Math.max(0.25, Math.round(n / per * 4) / 4) : Math.round(n * per / 10) * 10;
    }
    unit = u;
    amount.step = u === "cup" ? "0.25" : "10";
    amount.setAttribute("aria-label", u === "cup" ? "Cups of flour blend" : "Grams of flour blend");
    units.forEach(function (bt) {
      var on = bt.getAttribute("data-blend-unit") === u;
      bt.classList.toggle("is-on", on);
      bt.setAttribute("aria-pressed", on ? "true" : "false");
    });
    try { localStorage.setItem("wb-blend-unit", u); } catch (e) {}
    run();
  };

  units.forEach(function (bt) {
    bt.addEventListener("click", function (e) { e.preventDefault(); setUnit(bt.getAttribute("data-blend-unit"), true); });
  });
  kind.addEventListener("change", run);
  amount.addEventListener("input", run);
  var saved = "g";
  try { saved = localStorage.getItem("wb-blend-unit") || "g"; } catch (e) {}
  setUnit(saved, saved !== "g");
})();
