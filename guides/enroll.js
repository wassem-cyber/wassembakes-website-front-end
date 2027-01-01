(function () {
  // /guides/enroll/: start a Stripe Checkout for Baking School, and finish the
  // enrollment when Stripe sends the buyer back with ?paid=<checkout session>.
  // Baking School is its own product; it is not Recipe Builder Premium.
  var PAY = "https://us-central1-recipe-builder-ab81d.cloudfunctions.net/schoolPay";
  var API = "https://us-central1-wassembakes-app.cloudfunctions.net/school";
  var KEY = "wb-school";

  function $(s) { return document.querySelector(s); }
  function post(url, body) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function track(name, params) { try { if (window.gtag) window.gtag("event", name, params || {}); } catch (e) {} }
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { state = {}; }
  if (!state.done || typeof state.done !== "object") state.done = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var offer = $("[data-enroll-offer]"), done = $("[data-enroll-done]");
  var form = $("[data-enroll-form]"), msg = $("[data-enroll-msg]");
  function showDone(text) {
    if (offer) offer.hidden = true;
    if (done) done.hidden = false;
    var who = $("[data-enroll-who]");
    if (text && who) who.textContent = text;
    document.documentElement.classList.add("is-enrolled");
    window.scrollTo(0, 0);
  }

  var q = new URLSearchParams(location.search), sid = q.get("paid") || "";
  if (q.get("canceled") && msg) msg.textContent = "No charge was made. You can pre-order whenever you're ready.";
  if (sid || q.get("canceled")) { try { history.replaceState(null, "", location.pathname); } catch (e) {} }

  if (/^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) {
    if (msg) msg.textContent = "Finishing your pre-order…";
    var tries = 0;
    (function claim() {
      post(API, { action: "claim", session: sid })
        .then(function (d) {
          if (d && d.ok && d.paid && d.token) {
            var p = d.progress || {};
            Object.keys(p.done || {}).forEach(function (k) { if (!state.done[k]) state.done[k] = p.done[k]; });
            state.email = d.email; state.token = d.token; state.paid = true; state.pdfKey = d.pdfKey || "";
            save();
            track("school_enroll", { value: 49, currency: "USD" });
            showDone();
          } else if (d && d.ok && d.paid) {
            // Paid earlier: this page no longer signs in, the email link does.
            showDone("You're all set. Open the sign-in link I emailed to " + (d.email || "you") + " on this device.");
          } else if (++tries < 4) setTimeout(claim, 2500);
          else if (msg) msg.textContent = "Your payment went through, but I couldn't open your lessons from this page. Check your email for your link, or write to hello@wassembakes.com.";
        })
        .catch(function () {
          if (++tries < 4) setTimeout(claim, 2500);
          else if (msg) msg.textContent = "Your payment went through, but I couldn't open your lessons from this page. Check your email for your link, or write to hello@wassembakes.com.";
        });
    })();
  } else if (state.email && state.token && state.paid === true) {
    showDone("You're signed in as " + state.email + ". The essentials are open to you now, and the full school opens on March 15, 2027.");
  }

  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = form.elements.email.value.trim().toLowerCase(), btn = form.querySelector("button");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "That email doesn't look right. Check it and try again."; return; }
    btn.disabled = true;
    msg.textContent = "Taking you to checkout…";
    track("school_checkout_start");
    post(PAY, { action: "checkout", email: email })
      .then(function (d) {
        if (d && d.ok && d.url) { location.href = d.url; return; }
        if (d && d.ok && d.already) { post(API, { action: "link", email: email }).catch(function () {}); form.reset(); msg.textContent = "That email has already pre-ordered. I just sent your link. Open it on this device."; btn.disabled = false; return; }
        throw new Error("bad");
      })
      .catch(function () { msg.textContent = "Sorry, checkout didn't open. Please try again."; btn.disabled = false; });
  });
})();
