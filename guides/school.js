(function () {
  // Baking School account. An account (just an email) saves which lessons are
  // finished, unlocks the printable charts of the open lessons and earns the
  // badge. Progress is always kept on this device and is synced to the account
  // once someone joins. Lessons marked "locked" in guides.json are for enrolled
  // (paid) members: gate.js opens them, and state.paid mirrors the account.
  var API = "https://us-central1-wassembakes-app.cloudfunctions.net/school";
  var KEY = "wb-school";
  var PASS = 0.7;

  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // --- State -------------------------------------------------------------
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!s || typeof s !== "object") s = {};
    if (!s.done || typeof s.done !== "object") s.done = {};
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();
  var member = function () { return !!(state.email && state.token); };
  var paid = function () { return member() && state.paid === true; };
  // Printable chart: a public file for an open lesson, served to enrolled members for a locked one.
  var pdfUrl = function (l) {
    return l.locked
      ? API + "?pdf=" + encodeURIComponent(l.slug) + "&m=" + encodeURIComponent(state.email || "") + "&k=" + encodeURIComponent(state.pdfKey || "")
      : "/guides/print/" + l.slug + ".pdf";
  };
  var canOpen = function (l) { return !l.locked || paid(); };
  var passed = function (slug) {
    var d = state.done[slug];
    return !!d && d.total > 0 && d.score / d.total >= PASS;
  };
  var progress = function () { return { done: state.done, last: state.last || "" }; };
  function merge(p) {
    if (!p || !p.done) return;
    Object.keys(p.done).forEach(function (slug) {
      var a = state.done[slug], b = p.done[slug];
      if (!a || b.score / b.total > a.score / a.total) state.done[slug] = b;
    });
    if (!state.last && p.last) state.last = p.last;
  }
  function call(body) {
    return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        // Signed out on the server (old link, signed out elsewhere): keep the email so one tap sends a new link.
        if (r.status === 403 || r.status === 404) { delete state.token; delete state.pdfKey; state.paid = false; save(); }
        return r.json();
      });
  }
  function sync() {
    if (!member()) return Promise.resolve();
    return call({ action: "sync", email: state.email, token: state.token, progress: progress() })
      .then(function (d) { if (d && d.ok) { merge(d.progress); state.paid = d.paid === true; state.pdfKey = d.pdfKey || ""; save(); } })
      .catch(function () {});
  }
  function track(name) { try { if (window.gtag) window.gtag("event", name); } catch (e) {} }

  // --- Page --------------------------------------------------------------
  var here = location.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "").split("/").pop() || "";
  var isHub = here === "guides";
  // One-page courses with a single quiz for the whole course.
  var COURSES = ["vegan-baking", "gluten-free-baking", "bake-it-right"];
  var isCourse = COURSES.indexOf(here) > -1;
  var unit = isCourse ? "course" : "lesson";
  var lessons = [];
  var live = function () { return lessons.filter(function (l) { return l.live; }); };
  var doneCount = function () { return live().filter(function (l) { return passed(l.slug); }).length; };
  var current = function () { return live().filter(function (l) { return l.slug === here; })[0]; };

  function nextUp() {
    var l = live(), open = l.filter(function (x) { return !passed(x.slug); });
    if (!open.length) return null;
    var last = open.filter(function (x) { return x.slug === state.last; })[0];
    if (!paid()) {
      // Not enrolled: only point at lessons they can read.
      var free = open.filter(function (x) { return !x.locked; });
      if (isHub) return (last && !last.locked ? last : free[0]) || null;
      return free.filter(function (x) { return x.slug !== here; })[0] || null;
    }
    if (isHub) return last || open[0];
    var i = l.findIndex(function (x) { return x.slug === here; });
    return l.slice(i + 1).filter(function (x) { return !passed(x.slug); })[0] || open.filter(function (x) { return x.slug !== here; })[0] || null;
  }

  var BADGE =
    '<svg class="school-badge" viewBox="0 0 240 240" role="img" aria-label="Baking School graduate badge" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><path id="sb-top" d="M 40 120 A 80 80 0 0 1 200 120"/><path id="sb-bot" d="M 30 120 A 90 90 0 0 0 210 120"/></defs>' +
    '<circle cx="120" cy="120" r="118" fill="#FF8F1C"/><circle cx="120" cy="120" r="111" fill="#1A1714"/><circle cx="120" cy="120" r="104" fill="#F5EFE4"/>' +
    '<circle cx="120" cy="120" r="64" fill="#FFD451"/><circle cx="120" cy="120" r="64" fill="none" stroke="#FF8F1C" stroke-width="3"/>' +
    '<circle cx="120" cy="120" r="57" fill="none" stroke="#1A1714" stroke-width="1" stroke-dasharray="1.5 4" stroke-linecap="round"/>' +
    '<text font-family="Georgia, serif" font-size="19" font-weight="700" letter-spacing="5" fill="#1A1714" text-anchor="middle"><textPath href="#sb-top" startOffset="50%">BAKING SCHOOL</textPath></text>' +
    '<text font-family="Georgia, serif" font-size="12.5" letter-spacing="4" fill="#1A1714" text-anchor="middle"><textPath href="#sb-bot" startOffset="50%">WASSEMBAKES.COM</textPath></text>' +
    '<circle cx="32" cy="120" r="3.5" fill="#FF8F1C"/><circle cx="208" cy="120" r="3.5" fill="#FF8F1C"/>' +
    '<path d="M120 76l3.1 6.6 7.2.9-5.3 5 1.4 7.1-6.4-3.5-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z" fill="#FF8F1C"/>' +
    '<text x="120" y="128" font-family="Georgia, serif" font-size="27" font-style="italic" font-weight="700" fill="#1A1714" text-anchor="middle">Graduate</text>' +
    '<path d="M96 138h48" stroke="#1A1714" stroke-width="2" stroke-linecap="round"/>' +
    '<text x="120" y="158" font-family="Georgia, serif" font-size="13" letter-spacing="3" fill="#1A1714" text-anchor="middle">%YEAR%</text>' +
    "</svg>";

  function bar() {
    var n = live().length, d = doneCount();
    return '<div class="school-bar" role="img" aria-label="' + d + " of " + n + ' lessons done"><span style="width:' + (n ? Math.round(d / n * 100) : 0) + '%"></span></div>' +
      '<p class="school-count">' + d + " of " + n + " lessons done</p>" +
      '<ol class="school-steps" aria-label="Lessons">' + live().map(function (l, i) {
        var ok = passed(l.slug), cls = (ok ? "is-done" : "") + (l.slug === here ? " is-here" : "");
        return '<li class="' + cls + '"><a href="/guides/' + l.slug + '/" title="' + esc(l.title) + (ok ? " (done)" : "") + '" aria-label="Lesson ' + (i + 1) + ": " + esc(l.title) + (ok ? ", done" : "") + '">' + (ok ? "&#10003;" : i + 1) + "</a></li>";
      }).join("") + "</ol>";
  }
  function againBox() {
    return '<div class="g-tool-label">Baking School account</div>' +
      "<h3>Sign in again.</h3>" +
      "<p>For your security, sign-in links now work once. I'll email a fresh one to " + esc(state.email) + ". Open it on this device.</p>" +
      '<p class="school-msg" data-school-msg aria-live="polite"></p>' +
      '<div class="school-actions"><button type="button" class="g-btn" data-school-again>Email me a sign-in link</button></div>' +
      '<p class="school-small">Not you? <button type="button" class="school-link" data-school-forget>Use a different email</button></p>';
  }
  function joinBox() {
    if (state.email && !state.token) return againBox();
    return '<div class="g-tool-label">Baking School account</div>' +
      "<h3>Save your place.</h3>" +
      "<p>Join with your email. I'll save the lessons you finish so you can pick up where you left off, and give you the printable charts for the open lessons. You'll get my newsletter too.</p>" +
      '<form class="school-form" data-school-form novalidate><input type="email" name="email" placeholder="your@email.com" autocomplete="email" required aria-label="Email address"><button type="submit">Join</button></form>' +
      '<p class="school-msg" data-school-msg aria-live="polite"></p>' +
      '<p class="school-small">Have an account or pre-ordered already? Enter the same email and I\'ll send a sign-in link.</p>';
  }
  function memberBox() {
    var n = live().length, d = doneCount(), all = n > 0 && d === n, next = nextUp(), cur = current();
    var html = '<div class="g-tool-label">Your Baking School</div>';
    if (isHub) html += "<h3>" + (all ? "You finished Baking School." : d ? "Welcome back." : "You're in.") + "</h3>";
    else html += "<h3>" + (passed(here) ? (isCourse ? "Course done." : "Lesson done.") : "Pass the quiz to finish this " + unit + ".") + "</h3>";
    if (!isCourse) html += bar();
    if (!isHub && !passed(here)) html += "<p>Get " + Math.ceil(PASS * 10) + " of 10 right on the quiz above and this " + unit + " is checked off.</p>";
    html += '<div class="school-actions">';
    if (!isHub && cur && cur.pdf && canOpen(cur)) html += '<a class="g-btn" href="' + esc(pdfUrl(cur)) + '" target="_blank" rel="noopener">Print this chart (PDF)</a>';
    if (next) html += '<a class="g-btn' + (!isHub && cur && cur.pdf ? " ghost" : "") + '" href="/guides/' + next.slug + '/">' + (isHub ? (d ? "Pick up where you left off: " : "Start with: ") : "Next up: ") + esc(next.title) + " &rarr;</a>";
    if (!isHub) html += '<a class="g-btn ghost" href="/guides/">All lessons</a>';
    html += "</div>";
    if (isHub) {
      if (!paid()) html += '<p class="school-small" style="margin-top:1rem">You have the open lessons. <a href="/guides/enroll/" style="border-bottom:1px solid currentColor">Pre-order for $49</a> to open the essentials today and the full school on March 15.</p>';
      var pdfs = live().filter(function (l) { return l.pdf && canOpen(l); });
      if (pdfs.length) html += '<div class="school-pdfs"><strong>Your printable charts</strong><p>One PDF per lesson. Tap to open, then print or save.</p><ul>' +
        pdfs.map(function (l) { return '<li><a href="' + esc(pdfUrl(l)) + '" target="_blank" rel="noopener"><i>PDF</i><span>' + esc(l.title) + '</span><b aria-hidden="true">&darr;</b></a></li>'; }).join("") + "</ul></div>";
    }
    if (isHub || all) {
      html += '<div class="school-grad' + (all ? " is-earned" : "") + '"><div class="school-badge-wrap">' + BADGE.replace("%YEAR%", String(new Date().getFullYear())) + (all ? "" : '<span class="school-lock">' + d + " of " + n + "</span>") + "</div>" +
        "<div>" + (all
          ? "<strong>Your badge</strong><p>You passed every lesson. Save it, share it, and tag me when you do.</p><button type=\"button\" class=\"g-btn\" data-school-badge>Save my badge</button>"
          : "<strong>Your badge</strong><p>Pass every lesson and this badge is yours to save and share.</p>") +
        "</div></div>";
    }
    html += '<p class="school-small">Signed in as ' + esc(state.email) + (paid() ? ", pre-ordered" : "") + '. <button type="button" class="school-link" data-school-out>Sign out</button></p>';
    return html;
  }

  var box = null;
  function render(note) {
    if (!box) return;
    box.innerHTML = member() ? memberBox() : joinBox();
    if (note) { var m = document.createElement("p"); m.className = "school-msg"; m.textContent = note; box.insertBefore(m, box.children[1] || null); }
    marks();
    prints();
  }

  // Tick finished lessons on the hub and in the sidebar list.
  function marks() {
    $$(".lessons .lesson.is-live").forEach(function (li) {
      var a = $("h2 a", li), tag = $("a.tag", li);
      if (!a) return;
      var slug = a.getAttribute("href").replace(/\/$/, "").split("/").pop();
      var ok = passed(slug);
      li.classList.toggle("is-done", ok);
      var l = lessons.filter(function (x) { return x.slug === slug; })[0];
      if (tag) tag.innerHTML = ok ? "Done &#10003;" : l && !canOpen(l) ? "Preview &rarr;" : "Start lesson &rarr;";
    });
    document.documentElement.classList.toggle("is-enrolled", paid());
    COURSES.forEach(function (c) {
      $$(".course.is-open a.go[href='/guides/" + c + "/']").forEach(function (a) {
        if (passed(c)) a.innerHTML = "Done &#10003;";
      });
    });
    $$("[data-lesson-list] li").forEach(function (li) {
      var a = $("a", li);
      var slug = a ? a.getAttribute("href").replace(/\/$/, "").split("/").pop() : (li.classList.contains("is-current") ? here : "");
      li.classList.toggle("is-done", !!slug && passed(slug));
    });
  }

  // Print buttons placed by a lesson: <div data-school-print></div>.
  function prints() {
    var cur = current();
    $$("[data-school-print]").forEach(function (el) {
      if (!cur || !cur.pdf) { el.innerHTML = ""; return; }
      el.innerHTML = member() && canOpen(cur)
        ? '<a class="g-btn" href="' + esc(pdfUrl(cur)) + '" target="_blank" rel="noopener">Print the chart (PDF)</a>'
        : '<a class="g-btn" href="#school">Print the chart (PDF)</a><span class="school-print-note">With a Baking School account.</span>';
    });
  }

  function saveBadge() {
    var svg = $(".school-badge", box);
    if (!svg) return;
    var xml = new XMLSerializer().serializeToString(svg);
    var img = new Image();
    img.onload = function () {
      var c = document.createElement("canvas");
      c.width = c.height = 1080;
      c.getContext("2d").drawImage(img, 0, 0, 1080, 1080);
      var a = document.createElement("a");
      a.download = "baking-school-graduate.png";
      a.href = c.toDataURL("image/png");
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  }

  function wire() {
    box.addEventListener("submit", function (e) {
      var form = e.target.closest("[data-school-form]");
      if (!form) return;
      e.preventDefault();
      var msg = $("[data-school-msg]", box), btn = $("button", form);
      var email = form.elements.email.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "That email doesn't look right. Check it and try again."; return; }
      btn.disabled = true;
      msg.textContent = "Signing you up…";
      call({ action: "join", email: email, progress: progress() })
        .then(function (d) {
          if (d && d.ok && d.token) {
            state.email = email; state.token = d.token; state.paid = false; merge(d.progress); save();
            track("school_join");
            render("You're in. I emailed you a sign-in link for your other devices.");
          } else if (d && d.ok && d.existing) {
            form.reset();
            msg.textContent = "You already have an account. Check your email for your sign-in link and open it on this device.";
          } else throw new Error("bad");
        })
        .catch(function () { msg.textContent = "Sorry, that didn't go through. Please try again."; })
        .then(function () { btn.disabled = false; });
    });
    box.addEventListener("click", function (e) {
      if (e.target.closest("[data-school-out]")) {
        if (state.token) call({ action: "signout", email: state.email, token: state.token }).catch(function () {});
        forget(); render();
      } else if (e.target.closest("[data-school-forget]")) {
        forget(); render();
      } else if (e.target.closest("[data-school-again]")) {
        var b = e.target.closest("[data-school-again]"), m = $("[data-school-msg]", box);
        b.disabled = true;
        sendLink(state.email).then(function (ok) {
          m.textContent = ok ? "Sent. Check your email and open the link on this device." : "Sorry, that didn't go through. Please try again.";
          b.disabled = ok;
        });
      } else if (e.target.closest("[data-school-badge]")) {
        saveBadge(); track("school_badge");
      }
    });
  }

  function mount() {
    box = $("[data-school]");
    if (!box) {
      box = document.createElement("div");
      var anchor = isHub ? $(".lessons") : $("[data-quiz]");
      if (!anchor) return;
      if (isHub) anchor.parentNode.insertBefore(box, anchor);
      else anchor.parentNode.insertBefore(box, anchor.nextSibling);
    }
    box.className = "g-tool g-school";
    box.id = "school";
    wire();
    render();
  }

  // The quiz in ph.js announces its result.
  document.addEventListener("wb-quiz-done", function (e) {
    if (!here || isHub) return;
    var d = e.detail || {}, old = state.done[here];
    if (!d.total) return;
    if (!old || d.right / d.total >= old.score / old.total) state.done[here] = { score: d.right, total: d.total, at: Date.now() };
    save();
    render();
    sync().then(function () { render(); });
    if (passed(here)) track("school_lesson_done");
  });

  function forget() { delete state.email; delete state.token; delete state.paid; delete state.pdfKey; save(); }
  function sendLink(email) {
    return call({ action: "link", email: email }).then(function (d) { return !!(d && d.ok); }).catch(function () { return false; });
  }

  // Sign-in link from the email: /guides/?m=<email>&c=<one-time code>.
  // It only signs in after a tap, so a mail app that opens links by itself
  // can't use it up. Old links (&k=) and used or expired ones offer a new link.
  function sheet(html) {
    var wrap = document.createElement("div");
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(26,23,20,.55);display:flex;align-items:center;justify-content:center;padding:1rem";
    wrap.innerHTML = '<div class="g-tool g-school" style="max-width:440px;width:100%;margin:0;box-shadow:0 20px 60px rgba(0,0,0,.25)">' + html + "</div>";
    document.body.appendChild(wrap);
    return wrap;
  }
  function expiredSheet(m, note) {
    var w = sheet('<div class="g-tool-label">Baking School</div><h3>This link has expired.</h3>' +
      "<p>" + (note || "Sign-in links work once, for your security.") + " I'll send a fresh one to " + esc(m) + ".</p>" +
      '<p class="school-msg" data-sheet-msg aria-live="polite"></p>' +
      '<div class="school-actions"><button type="button" class="g-btn" data-sheet-send>Email me a new link</button><button type="button" class="g-btn ghost" data-sheet-close>Not now</button></div>');
    w.addEventListener("click", function (e) {
      if (e.target.closest("[data-sheet-close]") || e.target === w) { w.remove(); return; }
      var b = e.target.closest("[data-sheet-send]");
      if (!b) return;
      b.disabled = true;
      sendLink(m).then(function (ok) {
        $("[data-sheet-msg]", w).textContent = ok ? "Sent. Check your email and open the new link on this device." : "Sorry, that didn't go through. Please try again.";
        b.disabled = ok;
      });
    });
  }
  function signInFromLink() {
    var q = new URLSearchParams(location.search), m = (q.get("m") || "").trim().toLowerCase(), c = q.get("c") || "", k = q.get("k") || "";
    if (!m || (!c && !k)) return Promise.resolve(false);
    try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) return Promise.resolve(false);
    if (!/^[a-f0-9]{32}$/.test(c)) { expiredSheet(m, "I changed how sign-in works: links now work once, for your security."); return Promise.resolve(false); }
    // Already signed in here as this email: nothing to do.
    if (state.email === m && state.token) return Promise.resolve(false);
    return new Promise(function (resolve) {
      var w = sheet('<div class="g-tool-label">Baking School</div><h3>Sign in to Baking School</h3>' +
        "<p>As " + esc(m) + ", on this device.</p>" +
        '<p class="school-msg" data-sheet-msg aria-live="polite"></p>' +
        '<div class="school-actions"><button type="button" class="g-btn" data-sheet-go>Sign in</button><button type="button" class="g-btn ghost" data-sheet-close>Cancel</button></div>');
      w.addEventListener("click", function (e) {
        if (e.target.closest("[data-sheet-close]")) { w.remove(); resolve(false); return; }
        var b = e.target.closest("[data-sheet-go]");
        if (!b) return;
        b.disabled = true;
        $("[data-sheet-msg]", w).textContent = "Signing you in…";
        call({ action: "redeem", email: m, code: c })
          .then(function (d) {
            if (!d || !d.ok || !d.token) { w.remove(); expiredSheet(m, "It was already used or is too old."); resolve(false); return; }
            if (state.email !== m) state.done = {};
            state.email = m; state.token = d.token; state.paid = d.paid === true; state.pdfKey = d.pdfKey || ""; merge(d.progress);
            if (d.progress && d.progress.last) state.last = d.progress.last;
            save();
            track("school_signin");
            // A locked lesson page reads the account on load, so open it fresh.
            if (document.querySelector("[data-school-lock]")) { location.reload(); return; }
            w.remove();
            resolve(true);
          })
          .catch(function () { b.disabled = false; $("[data-sheet-msg]", w).textContent = "Sorry, that didn't go through. Please try again."; });
      });
    });
  }

  function start(data) {
    if (lessons.length) return;
    lessons = (data && data.lessons) || [];
    if (!isHub && current()) { state.last = here; save(); }
    mount();
    signInFromLink().then(function (fresh) {
      if (fresh) render("You're signed in. Your progress is saved.");
      sync().then(function () { if (box) render(fresh ? "You're signed in. Your progress is saved." : ""); });
    });
  }

  if (window.WB_LESSONS) start(window.WB_LESSONS);
  else {
    document.addEventListener("wb-lessons", function (e) { start(e.detail); });
    // In case guides.js isn't on the page or loaded first without the event.
    setTimeout(function () {
      if (lessons.length) return;
      fetch("/guides/guides.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(start).catch(function () {});
    }, 1500);
  }
})();
