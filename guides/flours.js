(function () {
  // Blend builder for the gluten-free flours lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  var box = $("[data-blend]");
  if (!box) return;

  // Parts by weight. Same numbers as the blend table on the page.
  var BLENDS = {
    cake: {
      parts: [["white rice flour, finely ground", 33], ["potato starch", 11], ["tapioca flour", 6], ["xanthan gum", 1]],
      note: "The xanthan is already in it, so don't add more. Whisk it well before you scoop."
    },
    cookie: {
      parts: [["oat flour", 212], ["white rice flour", 132], ["tapioca flour", 63], ["potato starch", 14], ["xanthan gum", 4], ["psyllium husk powder", 2]],
      note: "Both binders are already in it. Rest the dough at least two hours before you scoop."
    }
  };
  var kind = $("[data-blend-kind]", box), grams = $("[data-blend-g]", box);
  var out = $("[data-blend-out]", box), note = $("[data-blend-note]", box);
  var fmt = function (n) { return (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10) + " g"; };

  var run = function () {
    var b = BLENDS[kind.value] || BLENDS.cake;
    var want = Math.max(0, parseFloat(grams.value) || 0);
    var total = b.parts.reduce(function (t, p) { return t + p[1]; }, 0);
    out.innerHTML = b.parts.map(function (p) {
      return "<div><b>" + fmt(want * p[1] / total) + "</b><span>" + p[0] + "</span></div>";
    }).join("");
    note.textContent = b.note;
  };
  kind.addEventListener("change", run);
  grams.addEventListener("input", run);
  run();
})();
