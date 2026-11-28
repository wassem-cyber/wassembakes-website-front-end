(function () {
  // Shared script for /guides/ pages: nav height, newsletter box, and the
  // lesson list + previous/next links, all driven by /guides/guides.json.
  var SUBSCRIBE_URL = "https://us-central1-wassembakes-app.cloudfunctions.net/subscribe";

  function syncNavHeight() {
    var nav = document.querySelector("nav");
    if (!nav) return;
    var set = function () {
      document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px");
    };
    set();
    window.addEventListener("resize", set);
    if (window.ResizeObserver) new ResizeObserver(set).observe(nav);
  }

  function wireNewsletter() {
    var form = document.querySelector("[data-newsletter-form]");
    if (!form) return;
    var msg = form.querySelector(".sb-newsletter-msg");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.querySelector('input[type="email"]').value;
      msg.textContent = "Signing you up…";
      fetch(SUBSCRIBE_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "email=" + encodeURIComponent(email),
      })
        .then(function () { msg.textContent = "Thanks, you're in."; form.reset(); })
        .catch(function () { msg.textContent = "Something went wrong. Try again."; });
    });
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function renderLessons(data) {
    var here = (location.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "").split("/").pop()) || "";
    var lessons = data.lessons || [];
    var list = document.querySelector("[data-lesson-list]");
    if (list) {
      list.innerHTML = lessons.map(function (l) {
        var num = '<span class="gl-num">' + l.n + "</span>";
        if (l.live && l.slug === here) return '<li class="is-current">' + num + "<span>" + esc(l.title) + "</span></li>";
        if (l.live) return "<li>" + num + '<a href="/guides/' + l.slug + '/">' + esc(l.title) + "</a></li>";
        return '<li class="is-soon">' + num + "<span>" + esc(l.title) + " <em>soon</em></span></li>";
      }).join("");
    }
    var pn = document.querySelector("[data-lesson-nav]");
    if (pn) {
      var live = lessons.filter(function (l) { return l.live; });
      var i = live.findIndex(function (l) { return l.slug === here; });
      var html = "";
      if (i > 0) html += '<a class="ln-prev" href="/guides/' + live[i - 1].slug + '/"><small>&larr; Previous lesson</small>' + esc(live[i - 1].title) + "</a>";
      if (i > -1 && i < live.length - 1) html += '<a class="ln-next" href="/guides/' + live[i + 1].slug + '/"><small>Next lesson &rarr;</small>' + esc(live[i + 1].title) + "</a>";
      pn.innerHTML = html;
      if (!html) pn.hidden = true;
    }
  }

  syncNavHeight();
  wireNewsletter();
  fetch("/guides/guides.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(renderLessons)
    .catch(function () {});
})();
