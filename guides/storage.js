(function () {
  // "How long will it keep?" for the storage lesson. Shared pieces live in ph.js.
  function $(s, el) { return (el || document).querySelector(s); }
  var keep = $("[data-keep]");
  if (!keep) return;

  var NO_FRIDGE = "It goes stale fastest here.";
  var TWO_HOURS = "It's perishable. Fridge within 2 hours.";
  // [name, counter, fridge, freezer, tip]. A place is [label, days] or a string saying why not.
  // Days are the top of the range in the chart on the page.
  var bakes = [
    ["a cake, plain or with buttercream", ["2 to 4 days", 4], NO_FRIDGE, ["1 to 3 months", 90], "Wrap it airtight once it's fully cool. Press plastic against any cut side."],
    ["a cake with cream cheese, custard, cream or fresh fruit", TWO_HOURS, ["3 to 4 days", 4], ["1 month", 30], "Wrap it airtight, and bring it back to room temperature before serving. Custard and whipped cream don't freeze well."],
    ["crusty bread", ["2 to 3 days", 3], NO_FRIDGE, ["3 months", 90], "Stand it cut side down on a board or keep it in a paper bag. Plastic softens the crust. Slice before freezing."],
    ["sandwich bread or rolls", ["3 to 5 days", 5], NO_FRIDGE, ["3 months", 90], "Bag it airtight once it's cool. Slice before freezing."],
    ["gluten-free bread", ["1 to 2 days", 2], NO_FRIDGE, ["3 months", 90], "Slice it and freeze it the day you bake it. Pull out a slice at a time."],
    ["muffins or a quick bread", ["2 to 3 days", 3], NO_FRIDGE, ["3 months", 90], "Airtight container once they're fully cool. A paper towel under them catches extra moisture."],
    ["soft cookies", ["3 to 5 days", 5], NO_FRIDGE, ["3 months", 90], "Airtight container. Keep them away from crisp cookies."],
    ["crisp cookies or biscotti", ["1 to 2 weeks", 14], "It makes them soft.", ["3 months", 90], "A tin with a tight lid. Keep them away from soft cookies."],
    ["brownies or bars", ["3 to 4 days", 4], NO_FRIDGE, ["3 months", 90], "Leave them uncut in the pan and cover tight, or wrap the slab. Cut as you eat."],
    ["scones or biscuits", ["1 to 2 days", 2], NO_FRIDGE, ["3 months", 90], "Best the day they're baked. Next time freeze them unbaked and bake from frozen."],
    ["cinnamon rolls", ["2 days", 2], "Only if they have cream cheese icing.", ["2 months", 60], "Cover tight. Warm them for a few minutes before eating."],
    ["a fruit pie", ["2 days", 2], ["2 more days after that", 4], ["3 months", 90], "Cover it loosely on the counter so the crust stays crisp."],
    ["a pumpkin, custard or cream pie", TWO_HOURS, ["3 to 4 days", 4], ["1 month, pumpkin only", 30], "Cover and refrigerate once it's cool. Custard and cream pies don't freeze well."],
    ["a cheesecake", TWO_HOURS, ["5 days", 5], ["2 months", 60], "Cover it so it doesn't pick up fridge smells. Freeze it without toppings."],
    ["cookie dough, scooped", "Don't leave dough out.", ["2 to 3 days", 3], ["3 months", 90], "Freeze the scoops on a tray, then bag them. Bake straight from frozen."],
    ["unbaked pie crust", "Don't leave dough out.", ["2 days", 2], ["3 months", 90], "Wrap it tight. Bake it straight from frozen."]
  ];

  var sel = $("[data-keep-bake]", keep), date = $("[data-keep-date]", keep);
  sel.innerHTML = bakes.map(function (b, i) { return '<option value="' + i + '">' + b[0] + "</option>"; }).join("");
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var today = new Date();
  date.value = today.getFullYear() + "-" + pad(today.getMonth() + 1) + "-" + pad(today.getDate());
  var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  var run = function () {
    var b = bakes[sel.value];
    var parts = (date.value || "").split("-");
    var start = parts.length === 3 ? new Date(+parts[0], +parts[1] - 1, +parts[2]) : null;
    if (start && isNaN(start.getTime())) start = null;
    ["counter", "fridge", "freezer"].forEach(function (place, i) {
      var v = b[i + 1], ok = typeof v !== "string";
      var card = $('[data-keep-card="' + place + '"]', keep);
      card.classList.toggle("is-no", !ok);
      $("[data-keep-" + place + "]", keep).textContent = ok ? v[0] : "Skip it";
      var until = "";
      if (!ok) until = v;
      else if (start) {
        var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + v[1]);
        until = "Good until " + (v[1] <= 14 ? days[end.getDay()] + ", " : "") + months[end.getMonth()] + " " + end.getDate();
      }
      $("[data-keep-" + place + "-until]", keep).textContent = until;
    });
    $("[data-keep-tip]", keep).textContent = b[4];
  };
  sel.addEventListener("change", run);
  date.addEventListener("input", run);
  run();
})();
