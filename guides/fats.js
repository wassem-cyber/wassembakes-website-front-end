(function () {
  // Butter and oil swap for the fats lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  var box = $("[data-swap]");
  if (!box) return;
  var from = $("[data-swap-from]", box), grams = $("[data-swap-g]", box);
  var fmt = function (n) { return (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10) + " g"; };

  // Butter is about 80% fat. 200 g of butter becomes 160 g of oil plus about 36 g of liquid.
  var run = function () {
    var g = Math.max(0, parseFloat(grams.value) || 0), toOil = from.value === "butter";
    var fat = toOil ? g * 0.8 : g * 1.25;
    var liq = toOil ? g * 0.18 : g * 1.25 * 0.18;
    $("[data-swap-fat]", box).textContent = fmt(fat);
    $("[data-swap-liq]", box).textContent = fmt(liq);
    $("[data-swap-fat-label]", box).textContent = toOil ? "oil to use instead" : "butter or vegan butter to use instead";
    $("[data-swap-liq-label]", box).textContent = toOil ? "extra liquid to add" : "liquid to take out";
    $("[data-swap-note]", box).textContent = toOil
      ? "Butter is about 80% fat and 18% water. Oil is 100% fat. Use less oil and add the water back."
      : "Butter is about 80% fat and 18% water. Use more butter and take that much liquid out.";
  };
  from.addEventListener("change", run);
  grams.addEventListener("input", run);
  run();
})();
