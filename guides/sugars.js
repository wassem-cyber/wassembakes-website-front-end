(function () {
  // Sweetener swap for the sugars lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  var box = $("[data-sweet]");
  if (!box) return;

  // [name, grams per gram of white sugar, liquid to take out per gram of white sugar, note]
  // Same numbers as the swap chart on the page.
  var SWAPS = [
    ["brown sugar", 1, 0, "Expect a thicker, chewier, moister bake with a little less spread."],
    ["coconut sugar", 1, 0, "Darker, with a caramel taste. A little drier, with slightly less spread."],
    ["powdered sugar", 1, 0, "Much less spread and a more tender crumb. Weigh it. A cup of powdered sugar is far lighter than a cup of white."],
    ["honey", 1.25, 0.2, "Lower the oven by 25°F. Honey browns fast. Expect a softer, moister bake."],
    ["maple syrup", 1.2, 0.25, "Lower the oven by 25°F. Expect a softer bake and a maple taste."],
    ["agave", 1.1, 0.25, "Lower the oven by 25°F. Agave browns the fastest of the three."]
  ];
  var to = $("[data-sweet-to]", box), grams = $("[data-sweet-g]", box);
  to.innerHTML = SWAPS.map(function (s, i) { return '<option value="' + i + '">' + s[0] + "</option>"; }).join("");
  var fmt = function (n) { return (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10) + " g"; };

  var run = function () {
    var s = SWAPS[to.value], g = Math.max(0, parseFloat(grams.value) || 0);
    $("[data-sweet-amt]", box).textContent = fmt(g * s[1]);
    $("[data-sweet-amt-label]", box).textContent = s[0];
    $("[data-sweet-liq]", box).textContent = s[2] ? fmt(g * s[2]) : "None";
    $("[data-sweet-liq-label]", box).textContent = s[2] ? "to take out of the milk or water" : "change to the other liquid";
    $("[data-sweet-note]", box).textContent = s[3] + (s[2] ? " This is a starting point. Test it, then adjust 10% at a time." : "");
  };
  to.addEventListener("change", run);
  grams.addEventListener("input", run);
  run();
})();
