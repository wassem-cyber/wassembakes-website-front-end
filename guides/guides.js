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

  // Questions and answers. Uses the same comments service as the blog, keyed
  // by the section's data-qa value.
  var COMMENTS_URL = "https://us-central1-wassembakes-app.cloudfunctions.net/comments";
  function wireQA() {
    var box = document.querySelector("[data-qa]");
    if (!box) return;
    var slug = box.getAttribute("data-qa");
    var list = box.querySelector("[data-qa-list]");
    var form = box.querySelector("[data-qa-form]");
    var msg = box.querySelector("[data-qa-msg]");

    function item(c, reply) {
      var d = c.createdAt ? new Date(c.createdAt) : null;
      var date = d && !isNaN(d) ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
      return '<li class="comment' + (reply ? " is-reply" : "") + (c.isOwner ? " is-owner" : "") + '">' +
        '<div class="comment-head"><span class="comment-author">' + esc(c.name || "Anonymous") + "</span>" +
        (c.isOwner ? '<span class="comment-owner-badge">Wassem</span>' : "") +
        (date ? '<span class="comment-date">' + date + "</span>" : "") + "</div>" +
        '<div class="comment-body">' + esc(c.body || "").replace(/\n/g, "<br>") + "</div>" +
        (reply ? "" : "%REPLIES%") + "</li>";
    }
    function render(comments) {
      if (!comments.length) {
        list.innerHTML = '<li class="comments-empty">No questions yet. Be the first to ask.</li>';
        return;
      }
      var roots = comments.filter(function (c) { return !c.parentId; });
      list.innerHTML = roots.map(function (r) {
        var kids = comments.filter(function (c) { return c.parentId === r.id; });
        var html = kids.length ? '<ul class="comment-replies">' + kids.map(function (k) { return item(k, true); }).join("") + "</ul>" : "";
        return item(r, false).replace("%REPLIES%", html);
      }).join("");
    }
    function load() {
      fetch(COMMENTS_URL + "?slug=" + encodeURIComponent(slug))
        .then(function (r) { return r.json(); })
        .then(function (d) { render(Array.isArray(d.comments) ? d.comments : []); })
        .catch(function () { render([]); });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim();
      var body = form.elements.body.value.trim();
      if (!name || !body) { msg.textContent = "Please add your name and your question."; return; }
      if (form.elements.website.value) { form.reset(); msg.textContent = "Thanks, your question is in."; return; }
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      msg.textContent = "Sending…";
      fetch(COMMENTS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slug, name: name, email: form.elements.email.value.trim(), body: body, website: "" }),
      })
        .then(function (r) { if (!r.ok) throw new Error("bad"); return r.json(); })
        .then(function (d) {
          if (!d || !d.ok) throw new Error("bad");
          form.reset();
          msg.textContent = d.held ? "Thanks, your question will show up after review." : "Thanks, your question is in.";
          if (!d.held) setTimeout(load, 500);
        })
        .catch(function () { msg.textContent = "Sorry, that didn't go through. Please try again."; })
        .then(function () { btn.disabled = false; });
    });
    load();
  }

  syncNavHeight();
  wireNewsletter();
  wireQA();
  fetch("/guides/guides.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      renderLessons(data);
      // school.js picks the lesson list up from here.
      window.WB_LESSONS = data;
      try { document.dispatchEvent(new CustomEvent("wb-lessons", { detail: data })); } catch (e) {}
    })
    .catch(function () {});
  // Phones show the plain chart tables as stacked cards (guides.css). Each cell needs its column name.
  function labelTables() {
    Array.prototype.forEach.call(document.querySelectorAll(".g-scroll table:not([class])"), function (t) {
      var heads = Array.prototype.map.call(t.querySelectorAll("thead th"), function (th) { return th.textContent.trim(); });
      Array.prototype.forEach.call(t.querySelectorAll("tbody tr"), function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, n) { if (n && heads[n]) td.setAttribute("data-label", heads[n]); });
      });
    });
  }
  labelTables();
})();
