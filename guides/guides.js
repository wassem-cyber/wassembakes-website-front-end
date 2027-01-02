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
    // "Lesson 5 of 10" in the kicker, and a Next lesson button once the quiz is passed.
    var liveAll = lessons.filter(function (l) { return l.live; });
    var at = liveAll.findIndex(function (l) { return l.slug === here; });
    var kick = document.querySelector(".guide-kicker span");
    if (kick && at > -1) kick.innerHTML = "&middot; Lesson " + liveAll[at].n + " of " + liveAll.length;
    document.addEventListener("wb-quiz-done", function (e) {
      var d = e.detail || {}, score = document.querySelector("[data-quiz-score]");
      var old = document.querySelector(".quiz-next");
      if (old) old.parentNode.removeChild(old);
      if (!score || at < 0 || d.right < Math.ceil(d.total * 0.7)) return;
      var nx = liveAll[at + 1];
      var link = document.createElement("a");
      link.className = "g-btn quiz-next";
      link.href = nx ? "/guides/" + nx.slug + "/" : "/guides/";
      link.innerHTML = nx ? "Next lesson: " + esc(nx.title) + " &rarr;" : "You finished the last lesson. Back to Baking School &rarr;";
      score.parentNode.insertBefore(link, score.nextSibling);
    });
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
  // guides.css sizes the chart tables on phones by how many columns they have.
  function labelTables() {
    Array.prototype.forEach.call(document.querySelectorAll(".g-scroll table:not([class])"), function (t) {
      var n = t.querySelectorAll("thead th").length;
      t.setAttribute("data-cols", n);
      if (n < 5) return;
      // Wide tables: short number cells squeeze to fit a phone. Wordy ones keep
      // their width, pin the first column and say they swipe.
      var cells = t.querySelectorAll("tbody td:not(:first-child)"), len = 0;
      Array.prototype.forEach.call(cells, function (c) { len += c.textContent.trim().length; });
      if (cells.length && len / cells.length <= 9) t.setAttribute("data-fit", "");
    });
  }
  labelTables();
  // Any chart still wider than the screen pins its first column and says it swipes.
  function markWide() {
    Array.prototype.forEach.call(document.querySelectorAll(".g-scroll"), function (w) {
      w.classList.toggle("is-wide", w.scrollWidth > w.clientWidth + 2);
    });
  }
  markWide();
  window.addEventListener("load", markWide);
  window.addEventListener("resize", markWide);
  // "In this lesson" jump menu, built from the lesson's own headings.
  function jumpMenu() {
    var body = document.querySelector(".post-body"), after = body && body.querySelector(".quick-answer");
    if (!after || !document.querySelector(".guide-kicker")) return;
    var heads = Array.prototype.filter.call(body.querySelectorAll("h2"), function (h) {
      return !h.closest(".g-tool, .comments, .rb-promo, .g-school");
    });
    if (heads.length < 3) return;
    var quiz = body.querySelector("[data-quiz]");
    var items = heads.map(function (h, i) {
      if (!h.id) h.id = "s" + (i + 1);
      return '<li><a href="#' + h.id + '"><span>' + (i + 1) + "</span>" + esc(h.textContent.trim()) + "</a></li>";
    });
    if (quiz) { if (!quiz.id) quiz.id = "quiz"; items.push('<li><a href="#' + quiz.id + '"><span>' + (items.length + 1) + "</span>Quiz: check yourself</a></li>"); }
    var nav = document.createElement("div");
    nav.className = "g-jump";
    nav.innerHTML = '<p class="g-jump-h">In this lesson</p><ol>' + items.join("") + "</ol>";
    after.parentNode.insertBefore(nav, after.nextSibling);
  }
  jumpMenu();
})();
