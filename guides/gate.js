(function () {
  // Enrolled-only lessons. The page ships with the intro and the enroll box.
  // For an enrolled baker the rest of the lesson is fetched from the school
  // service and dropped in, and only then are the lesson's own scripts loaded
  // (they build their tools and the jump menu from what is on the page).
  var API = "https://us-central1-wassembakes-app.cloudfunctions.net/school";
  var KEY = "wb-school";
  var me = document.currentScript;
  var all = ((me && me.getAttribute("data-scripts")) || "").split(",").filter(Boolean);
  var lock = document.querySelector("[data-school-lock]");

  function run(list) {
    list.forEach(function (src) {
      var s = document.createElement("script");
      s.src = src;
      s.async = false;
      document.body.appendChild(s);
    });
  }
  if (!lock) { run(all); return; }

  var slug = lock.getAttribute("data-school-lock");
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { state = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function post(body) {
    return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }

  function shut(note) {
    lock.classList.remove("is-loading");
    var msg = lock.querySelector("[data-school-msg]");
    if (note && msg) msg.textContent = note;
    var form = lock.querySelector("[data-school-link]");
    if (form && state.email && form.elements.email) form.elements.email.value = state.email;
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.elements.email.value.trim().toLowerCase(), btn = form.querySelector("button");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "That email doesn't look right. Check it and try again."; return; }
      btn.disabled = true;
      msg.textContent = "Sending…";
      post({ action: "link", email: email })
        .then(function () { form.reset(); msg.textContent = "If that email has an account, a sign-in link is on its way. Open it on this device."; })
        .catch(function () { msg.textContent = "Sorry, that didn't go through. Please try again."; })
        .then(function () { btn.disabled = false; });
    });
    // Sidebar, question box and lesson count still work on the locked page.
    run(all.filter(function (src) { return /\/guides\/guides\.js/.test(src); }));
  }

  function open(html) {
    var parts = String(html).split("<!--quiz-->");
    var quiz = document.querySelector("[data-school-lock-quiz]");
    lock.insertAdjacentHTML("beforebegin", parts[0]);
    lock.parentNode.removeChild(lock);
    if (quiz) {
      if (parts[1]) quiz.insertAdjacentHTML("beforebegin", parts[1]);
      quiz.parentNode.removeChild(quiz);
    }
    run(all);
    if (location.hash.length > 1) {
      setTimeout(function () {
        var el = null;
        try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
        if (el) el.scrollIntoView();
      }, 400);
    }
  }

  if (!state.email || !state.token) { shut(); return; }
  lock.classList.add("is-loading");
  fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "lesson", email: state.email, token: state.token, slug: slug }) })
    .then(function (r) {
      // Signed out on the server (old-style link or signed out): ask for a fresh link.
      if (r.status === 403 || r.status === 404) {
        delete state.token; delete state.pdfKey; state.paid = false; save();
        return { expired: true };
      }
      return r.json();
    })
    .then(function (d) {
      if (d && d.expired) { shut("Please sign in again. Sign-in links now work once, so tap Send my link and open it on this device."); return; }
      if (d && d.ok && d.html) {
        if (!state.paid) { state.paid = true; save(); }
        open(d.html);
        return;
      }
      if (d && d.paid === false && d.verified === false) {
        shut("Open the sign-in link from your email on this device to unlock this lesson. Need a new one? Tap Send my link.");
      } else if (d && d.paid === false) {
        if (state.paid) { state.paid = false; save(); }
        shut("You're signed in as " + state.email + ", but that email hasn't pre-ordered yet.");
      } else shut();
    })
    .catch(function () { shut("I couldn't open the lesson. Check your connection and reload the page."); });
})();
