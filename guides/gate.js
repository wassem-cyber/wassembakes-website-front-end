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

  // Back from Google / Apple sign-in (#wbauth=<id token>): sign in, then open the lesson.
  var SSO = "https://kitchen.wassembakes.com/school-auth.html";
  function socialRow() {
    var form = lock.querySelector("[data-school-link]");
    if (!form || lock.querySelector(".school-social")) return;
    var r = encodeURIComponent(location.pathname);
    var d = document.createElement("div");
    d.className = "school-social";
    d.innerHTML = '<span class="school-or">or</span>' +
      '<a class="school-sso" href="' + SSO + "?p=google&r=" + r + '"><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg><span>Continue with Google</span></a>' +
      '<a class="school-sso is-apple" href="' + SSO + "?p=apple&r=" + r + '"><svg viewBox="0 0 17 20" width="16" height="18" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM11.6 3c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z"/></svg><span>Continue with Apple</span></a>';
    form.parentNode.insertBefore(d, form.nextSibling);
  }
  socialRow();
  var hs = new URLSearchParams(location.hash.slice(1)), idt = hs.get("wbauth"), herr = hs.get("wbautherr");
  if (idt || herr) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
  var ready = Promise.resolve(herr ? String(herr).slice(0, 200) : "");
  if (idt) ready = post({ action: "social", idToken: idt }).then(function (d) {
    if (!d || !d.ok || !d.token) return "Sign-in didn't work. Please try again, or use your email.";
    state.email = d.email; state.token = d.token; state.paid = d.paid === true; state.pdfKey = d.pdfKey || ""; state.social = d.provider;
    save();
    return "";
  }).catch(function () { return "Sign-in didn't work. Please try again, or use your email."; });

  ready.then(function (note) {
  if (note) { shut(note); return; }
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
        shut("You're signed in as " + state.email + ", but that email hasn't pre-ordered yet." + (state.social ? " Pre-ordered with another email? Connect it on the Baking School page." : ""));
      } else shut();
    })
    .catch(function () { shut("I couldn't open the lesson. Check your connection and reload the page."); });
  });
})();
