(function () {
  // Links from Instagram/BabyChat DMs end in #recipe. Land readers at the top
  // of the post instead (more of the post, and its ads, gets seen) and make
  // the "Skip to recipe" button stand out so the recipe is still one tap away.
  // In-page taps on that button still jump, since this only runs on arrival.
  if (location.hash === "#recipe" && document.querySelector(".skip-to-recipe")) {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const toTop = () => window.scrollTo(0, 0);
    toTop();
    window.addEventListener("load", toTop, { once: true });
    document.querySelector(".skip-to-recipe").classList.add("is-arrival");
    // On phones the header button sits below the fold, so also float a
    // "Jump to recipe" pill at the bottom until the recipe card is reached.
    const pill = document.createElement("a");
    pill.className = "jump-recipe-float";
    pill.href = "#recipe";
    pill.innerHTML = "Jump to recipe &darr;";
    document.body.appendChild(pill);
    const card = document.getElementById("recipe");
    if (card && "IntersectionObserver" in window) {
      new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting || e.boundingClientRect.top < 0) pill.classList.add("is-hidden");
          else pill.classList.remove("is-hidden");
        });
      }).observe(card);
    }
  }

  const APPSCRIPT_URL = "https://us-central1-wassembakes-app.cloudfunctions.net/subscribe";

  // Comments backend — a Firebase HTTP Cloud Function (see
  // .claude/comments-backend/ for the source + deploy steps). GET ?slug=
  // returns approved comments; POST publishes one immediately (and emails a
  // heads-up to the admin).
  // Until the function is deployed the widget degrades gracefully (shows the
  // form + an empty state; submitting shows a friendly "try later" message).
  const COMMENTS_URL = "https://us-central1-wassembakes-app.cloudfunctions.net/comments";

  // "Email this recipe" mailer — sends the branded HTML from hello@wassembakes.com
  // via the Studio (Zoho) backend. Replaced the old Google Apps Script, which
  // could only send from info@.
  const RECIPE_MAIL_URL = "https://us-central1-wassembakes-app.cloudfunctions.net/sendRecipeMail";

  const PRINT_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="6" y="13" width="12" height="8" rx="1"/></svg>';
  const EMAIL_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7.5 9 6 9-6"/></svg>';
  const PINTEREST_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345c-.091.378-.293 1.194-.333 1.361-.052.22-.174.266-.402.16-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"/></svg>';

  const CURRENT_SLUG =
    document.querySelector('meta[name="post-slug"]')?.content || "";

  const VIDEO_FEED_URL =
    "https://us-central1-wassembakes-app.cloudfunctions.net/videoFeed";

  // --- YouTube auto-embed (lazy facade, no player JS until clicked) ---
  const YT_STOP = new Set(["the","a","an","and","or","to","of","for","in","with","your","you","my","how","why","best","easy","recipe","recipes","vegan","gluten","free","glutenfree","make","making","use","this","that","is","it","at","on","get","from","guide"]);
  function ytNorm(s) {
    return String(s || "").toLowerCase().replace(/&[a-z]+;/g, " ").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function ytTokens(s) {
    return ytNorm(s).split(" ").filter((w) => w.length > 2 && !YT_STOP.has(w));
  }
  // Best title match between this post and the channel's recent videos.
  function ytBestMatch(title, videos) {
    const pt = ytTokens(title);
    if (!pt.length) return null;
    let best = null, bestRatio = 0;
    (videos || []).forEach((v) => {
      const vt = ytTokens(v.title);
      if (!vt.length) return;
      const setv = new Set(vt);
      const shared = pt.filter((w) => setv.has(w)).length;
      const ratio = shared / Math.min(pt.length, vt.length);
      if (shared >= 2 && ratio > bestRatio) { bestRatio = ratio; best = v; }
    });
    return bestRatio >= 0.6 ? best : null;
  }

  async function embedYouTube() {
    const body = document.querySelector(".post-body");
    const h1 = document.querySelector(".post-header h1");
    if (!body || !h1) return; // only on post pages
    const title = h1.textContent.trim();

    // Priority: a video pinned in the Studio (by slug) > a <meta name="youtube-id">
    // in the page > automatic title match against the channel's recent uploads.
    let feed = null;
    try { feed = await (await fetch(VIDEO_FEED_URL)).json(); } catch (e) { /* offline is fine */ }
    const artPublished = document.querySelector('meta[name="article:published_time"]')?.content || "";
    const metaDesc = document.querySelector('meta[name="description"]')?.content || "";
    const byId = (id) => (feed && Array.isArray(feed.videos) ? feed.videos.find((v) => v.id === id) : null) || null;
    const mk = (id) => { const v = byId(id) || {}; return { id, title: v.title || title, published: v.published || artPublished, description: v.description || metaDesc }; };

    let video = null;
    const ovrId = feed && feed.overrides && CURRENT_SLUG ? feed.overrides[CURRENT_SLUG] : "";
    const pin = document.querySelector('meta[name="youtube-id"]')?.content?.trim();
    if (pin === "none") return; // page opted out of any video
    if (ovrId) video = mk(ovrId);
    else if (pin) video = mk(pin);
    else if (feed && feed.ok && Array.isArray(feed.videos)) video = ytBestMatch(title, feed.videos);
    if (!video || !video.id) return;

    const id = video.id;
    const thumb = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    const thumbHd = "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg";
    // Optional per-page overrides: a local poster image (sharp cover, no YouTube
    // placeholder) and a vertical 9:16 frame for Shorts.
    const poster = document.querySelector('meta[name="youtube-poster"]')?.content?.trim();
    const vertical = document.querySelector('meta[name="youtube-shape"]')?.content?.trim() === "vertical";
    const wrap = document.createElement("div");
    wrap.className = "yt-embed" + (vertical ? " yt-vertical" : "");
    // Use the HD thumbnail, falling back to hqdefault if the video has none.
    wrap.innerHTML =
      '<div class="yt-cap">Watch me make it</div>' +
      '<button type="button" class="yt-facade" aria-label="Play video"><img class="yt-thumb" src="' + (poster || thumbHd) + '"' + (poster ? '' : ' onerror="this.onerror=null;this.src=\'' + thumb + '\'"') + ' alt="" decoding="async"><span class="yt-play" aria-hidden="true"></span></button>';
    wrap.querySelector(".yt-facade").addEventListener("click", function () {
      const f = document.createElement("iframe");
      f.className = "yt-frame";
      f.src = "https://www.youtube.com/embed/" + id + "?autoplay=1&rel=0";
      f.title = "YouTube video player";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      f.setAttribute("allowfullscreen", "");
      this.replaceWith(f);
    });

    const firstP = body.querySelector("p");
    if (firstP && firstP.nextSibling) body.insertBefore(wrap, firstP.nextSibling);
    else body.insertBefore(wrap, body.firstChild);

    // VideoObject structured data -> video thumbnail in Google results
    const desc = video.description || document.querySelector('meta[name="description"]')?.content || title;
    const ld = {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: video.title || title,
      description: desc,
      thumbnailUrl: thumb,
      contentUrl: "https://www.youtube.com/watch?v=" + id,
      embedUrl: "https://www.youtube.com/embed/" + id
    };
    if (video.published) ld.uploadDate = video.published;
    const sc = document.createElement("script");
    sc.type = "application/ld+json";
    sc.textContent = JSON.stringify(ld);
    document.head.appendChild(sc);
  }

  async function loadPosts() {
    try {
      const res = await fetch("posts.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("fetch failed");
      const posts = await res.json();
      return posts.sort((a, b) => b.date.localeCompare(a.date));
    } catch (e) {
      return [];
    }
  }

  const TAG_SECTIONS = [
    { type: "tag", tag: "Recipes" },
    { type: "tag", tag: "Baking Tips" },
    { type: "group", label: "Specialty Baking", tags: ["Gluten-Free", "Vegan"] },
    { type: "tag", tag: "Health & Wellness" },
  ];

  const TAG_BADGE_DISPLAY = {
    "Vegan": "Vegan",
    "Gluten-Free": "Gluten-Free",
    "Health & Wellness": "Health Focused",
  };

  function recipeTagSet(p) {
    return new Set([...(p.tags || []), ...(p.recipeTags || [])]);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function imgVariants(image, title, sizes) {
    const dot = image.lastIndexOf(".");
    // Tolerate an image given as an already-sized variant ("x-800w.jpg").
    const base = image.substring(0, dot).replace(/-(480|800|1200)w$/, "");
    const ext = image.substring(dot);
    const srcset = [480, 800, 1200]
      .map((w) => `images/${base}-${w}w${ext} ${w}w`)
      .join(", ");
    return `src="images/${base}-800w${ext}" srcset="${srcset}" sizes="${sizes}" alt="${title}"`;
  }

  function renderTagBadges(p) {
    const set = recipeTagSet(p);
    const matched = Object.keys(TAG_BADGE_DISPLAY).filter((t) => set.has(t));
    if (!matched.length) return "";
    return `<div class="post-card-badges">${matched
      .map(
        (t) =>
          `<span class="post-card-badge">${TAG_BADGE_DISPLAY[t]}</span>`
      )
      .join("")}</div>`;
  }

  function renderCard(p, cardOptions) {
    const badges =
      cardOptions && cardOptions.showTags ? renderTagBadges(p) : "";
    const sizes =
      (cardOptions && cardOptions.sizes) || "(max-width: 600px) 100vw, 400px";
    return `
      <li class="post-card${p.image ? "" : " no-image"}">
        <a href="${p.slug}">
          ${p.image ? `<div class="post-card-image"><img ${imgVariants(p.image, p.title, sizes)} loading="lazy" decoding="async"></div>` : ""}
          <div class="post-card-content">
            <div class="post-card-date">${p.dateDisplay}</div>
            <h2>${p.title}</h2>
            ${badges}
            <p class="post-card-excerpt">${p.excerpt}</p>
          </div>
        </a>
      </li>`;
  }

  function renderSection(title, posts, options) {
    if (!posts.length) return "";
    options = options || {};
    const titleEl = options.small
      ? `<h3 class="posts-subsection-title">${title}</h3>`
      : `<h2 class="posts-section-title">${title}</h2>`;
    const seeAll = options.seeAll
      ? `<a class="posts-section-link" href="${options.seeAll.href}">${options.seeAll.label} &rarr;</a>`
      : "";
    const heading = seeAll
      ? `<div class="posts-section-head">${titleEl}${seeAll}</div>`
      : titleEl;
    const filterLinks = options.filterLinks
      ? `<div class="posts-section-filters">${options.filterLinks
          .map(
            (f) =>
              `<a class="recipe-filter" href="${f.href}">${f.label}</a>`
          )
          .join("")}</div>`
      : "";
    const extra = options.className ? " " + options.className : "";
    if (options.grid) {
      return `
      <section class="posts-section is-grid${extra}">
        ${heading}
        ${filterLinks}
        <ul class="posts">${posts.map((p) => renderCard(p, { showTags: !!options.showTags })).join("")}</ul>
      </section>`;
    }
    const sectionClass = (options.small ? "posts-section is-sub" : "posts-section") + extra;
    const arrowLeft = `<button class="posts-arrow left" type="button" aria-label="Scroll left" data-scroll="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>`;
    const arrowRight = `<button class="posts-arrow right" type="button" aria-label="Scroll right" data-scroll="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`;
    return `
      <section class="${sectionClass}">
        ${heading}
        ${filterLinks}
        <div class="posts-row">
          ${arrowLeft}
          <ul class="posts">${posts.map((p) => renderCard(p, { showTags: !!options.showTags })).join("")}</ul>
          ${arrowRight}
        </div>
      </section>`;
  }

  function renderGroup(label, tagSections) {
    const inner = tagSections.filter((s) => s).join("");
    if (!inner) return "";
    return `<div class="posts-group"><h2 class="posts-group-title">${label}</h2>${inner}</div>`;
  }

  const PAGE_SIZE = 12;

  function renderPagination(currentPage, totalPages) {
    if (totalPages <= 1) return "";
    let html = '<div class="posts-pagination">';
    const prevDisabled = currentPage === 1 ? " disabled" : "";
    html += `<button class="posts-page-btn posts-page-nav" type="button" data-page="${currentPage - 1}" aria-label="Previous page"${prevDisabled}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>`;
    for (let i = 1; i <= totalPages; i++) {
      const active = i === currentPage ? " is-active" : "";
      html += `<button class="posts-page-num${active}" type="button" data-page="${i}">${i}</button>`;
    }
    const nextDisabled = currentPage === totalPages ? " disabled" : "";
    html += `<button class="posts-page-btn posts-page-nav" type="button" data-page="${currentPage + 1}" aria-label="Next page"${nextDisabled}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`;
    html += "</div>";
    return html;
  }

  // Wires the buttons rendered by renderPagination(). onGo receives the target
  // page; scrollEl is scrolled back to the top of the list after the re-render.
  function wirePagination(container, onGo, scrollEl) {
    container.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        onGo(parseInt(btn.dataset.page, 10));
        (scrollEl || container).scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
  }

  function pickRandom(arr, n) {
    const shuffled = arr.slice().sort(() => Math.random() - 0.5);
    return shuffled.slice(0, n);
  }

  // Which ISO-ish week of the year we're in — used to rotate the Featured picks
  // once a week (stable within a week, advances every week).
  function weekIndex() {
    const d = new Date();
    const start = new Date(d.getFullYear(), 0, 1);
    return Math.floor((d - start) / (7 * 24 * 60 * 60 * 1000));
  }
  // Pick n consecutive posts (wrapping) from a week-based offset, so the
  // Featured set holds steady for a week, then shifts to the next posts —
  // cycling through the whole catalog over time.
  function pickWeekly(arr, n) {
    if (arr.length <= n) return arr.slice();
    const startAt = weekIndex() % arr.length;
    const out = [];
    for (let i = 0; i < n; i++) out.push(arr[(startAt + i) % arr.length]);
    return out;
  }

  const FEATURED_PINS = ["pie-crust-tricks", "par-bake-vs-blind-bake"];

  function renderHeroSection(posts) {
    if (!posts.length) return "";
    const newest = posts[0];
    // Hand-picked fall favorites; falls back to the weekly rotation if empty.
    const pinned = FEATURED_PINS.map((slug) => posts.find((p) => p.slug === slug))
      .filter((p) => p && p !== newest);
    const featured = pinned.length ? pinned.slice(0, 2) : pickWeekly(posts.slice(1), 2);
    const newColumn = `
      <section class="posts-hero-col is-new">
        <h2 class="posts-section-title">New</h2>
        <ul class="posts is-stack">${renderCard(newest, { sizes: "(max-width: 800px) 100vw, 560px" })}</ul>
      </section>`;
    const featuredColumn = featured.length
      ? `
      <section class="posts-hero-col is-featured">
        <h2 class="posts-section-title">Featured</h2>
        <ul class="posts is-stack">${featured.map(renderCard).join("")}</ul>
      </section>`
      : "";
    return `<div class="posts-hero">${newColumn}${featuredColumn}</div>`;
  }

  function wirePostsArrows() {
    document.querySelectorAll(".posts-row").forEach((row) => {
      const ul = row.querySelector(".posts");
      if (!ul) return;
      const left = row.querySelector(".posts-arrow.left");
      const right = row.querySelector(".posts-arrow.right");
      function update() {
        const overflow = ul.scrollWidth - ul.clientWidth;
        if (overflow <= 1) {
          if (left) left.classList.add("hidden");
          if (right) right.classList.add("hidden");
          return;
        }
        if (left) {
          left.classList.remove("hidden");
          left.disabled = ul.scrollLeft <= 0;
        }
        if (right) {
          right.classList.remove("hidden");
          right.disabled = ul.scrollLeft >= overflow - 1;
        }
      }
      [left, right].forEach((btn) => {
        if (!btn) return;
        btn.addEventListener("click", () => {
          const dir = parseInt(btn.dataset.scroll, 10);
          ul.scrollBy({ left: dir * ul.clientWidth * 0.8, behavior: "smooth" });
        });
      });
      ul.addEventListener("scroll", update);
      window.addEventListener("resize", update);
      update();
    });
  }

  function renderIndexList(posts) {
    const el = document.querySelector("[data-posts-list]");
    if (!el) return;
    if (!posts.length) {
      el.innerHTML =
        '<ul class="posts"><li class="posts-empty">First post coming soon.</li></ul>';
      return;
    }

    function showCurated() {
      renderCurated(el, posts);
      wirePostsArrows();
    }

    function showSearch(query) {
      const q = query.toLowerCase();
      const terms = q.split(/\s+/).filter(Boolean);
      const matches = posts.filter((p) => {
        const haystack = [
          p.title,
          p.excerpt,
          ...(p.tags || []),
          ...(p.recipeTags || []),
        ]
          .join(" ")
          .toLowerCase();
        return terms.every((t) => haystack.includes(t));
      });
      const n = matches.length;
      const summary = `<div class="posts-search-summary">${n} result${
        n === 1 ? "" : "s"
      } for &ldquo;${escapeHtml(query)}&rdquo;</div>`;
      if (!n) {
        el.innerHTML =
          summary +
          '<ul class="posts"><li class="posts-empty">No posts match your search.</li></ul>';
        return;
      }
      el.innerHTML =
        summary +
        `<section class="posts-section is-grid is-results"><ul class="posts">${matches
          .map((p) => renderCard(p))
          .join("")}</ul></section>`;
    }

    const input = document.querySelector("[data-search-input]");
    if (input) {
      const clearBtn = document.querySelector("[data-search-clear]");
      const form = document.querySelector("[data-blog-search]");
      function apply() {
        const q = input.value.trim();
        if (clearBtn) clearBtn.hidden = !q;
        if (q) showSearch(q);
        else showCurated();
      }
      input.addEventListener("input", apply);
      if (form) form.addEventListener("submit", (e) => e.preventDefault());
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          input.value = "";
          apply();
          input.focus();
        });
      }
    }

    // Deep link from the nav/home search: /blog/?q=term shows the results list
    // to pick from, instead of jumping straight to one post.
    const initialQ = new URLSearchParams(location.search).get("q");
    if (input && initialQ && initialQ.trim()) {
      input.value = initialQ.trim();
      const cb = document.querySelector("[data-search-clear]");
      if (cb) cb.hidden = false;
      showSearch(initialQ.trim());
    } else {
      showCurated();
    }
  }

  function renderCurated(el, posts) {
    const tagSections = TAG_SECTIONS.map((item) => {
      if (item.type === "tag") {
        const opts =
          item.tag === "Recipes"
            ? {
                seeAll: { href: "recipes.html", label: "See all recipes" },
                className: "is-featured",
                showTags: true,
                filterLinks: [
                  { label: "Vegan", href: "recipes.html?filter=Vegan" },
                  { label: "Gluten-Free", href: "recipes.html?filter=Gluten-Free" },
                  {
                    label: "Health Focused",
                    href:
                      "recipes.html?filter=" +
                      encodeURIComponent("Health & Wellness"),
                  },
                ],
              }
            : undefined;
        return renderSection(
          item.tag,
          posts.filter((p) => (p.tags || []).includes(item.tag)),
          opts
        );
      }
      if (item.type === "group") {
        const subs = item.tags.map((t) =>
          renderSection(
            t,
            posts.filter((p) => (p.tags || []).includes(t)),
            { small: true }
          )
        );
        return renderGroup(item.label, subs);
      }
      return "";
    }).join("");
    const heroSection = renderHeroSection(posts);
    el.innerHTML = heroSection + tagSections + '<div data-all-posts></div>';

    const allEl = el.querySelector("[data-all-posts]");
    const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
    let currentPage = 1;

    function renderAll() {
      const start = (currentPage - 1) * PAGE_SIZE;
      const slice = posts.slice(start, start + PAGE_SIZE);
      allEl.innerHTML =
        renderSection("All Posts", slice, { grid: true }) +
        renderPagination(currentPage, totalPages);
      wirePagination(allEl, (page) => {
        currentPage = page;
        renderAll();
      });
    }

    renderAll();
  }

  function renderRecipesList(posts) {
    const el = document.querySelector("[data-recipes-list]");
    if (!el) return;
    const recipes = posts.filter((p) => (p.tags || []).includes("Recipes"));
    let activeFilter = "all";
    let searchQuery = "";
    let currentPage = 1;

    const params = new URLSearchParams(window.location.search);
    const requestedFilter = params.get("filter");
    if (requestedFilter) {
      const match = document.querySelector(
        `[data-recipe-filters] .recipe-filter[data-filter="${requestedFilter.replace(/"/g, '\\"')}"]`
      );
      if (match) {
        activeFilter = requestedFilter;
        document
          .querySelectorAll("[data-recipe-filters] .recipe-filter")
          .forEach((b) => b.classList.toggle("is-active", b === match));
      }
    }

    function render() {
      let filtered =
        activeFilter === "all"
          ? recipes
          : recipes.filter((p) => recipeTagSet(p).has(activeFilter));
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter((p) => {
          const haystack = [
            p.title,
            p.excerpt,
            ...(p.tags || []),
            ...(p.recipeTags || []),
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(q);
        });
      }
      if (!filtered.length) {
        const msg = searchQuery
          ? "No recipes match your search."
          : "No recipes match this filter yet.";
        el.innerHTML = `<ul class="posts"><li class="posts-empty">${msg}</li></ul>`;
        return;
      }
      const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (currentPage > totalPages) currentPage = totalPages;
      const start = (currentPage - 1) * PAGE_SIZE;
      const slice = filtered.slice(start, start + PAGE_SIZE);
      el.innerHTML = `
        <section class="posts-section is-grid">
          <ul class="posts">${slice.map((p) => renderCard(p, { showTags: true })).join("")}</ul>
        </section>${renderPagination(currentPage, totalPages)}`;
      wirePagination(el, (page) => {
        currentPage = page;
        render();
      });
    }

    // Filtering or searching changes the result set, so start back at page 1.
    function renderFromFirstPage() {
      currentPage = 1;
      render();
    }

    document.querySelectorAll("[data-recipe-filters] .recipe-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        document
          .querySelectorAll("[data-recipe-filters] .recipe-filter")
          .forEach((b) => b.classList.toggle("is-active", b === btn));
        renderFromFirstPage();
      });
    });

    const input = document.querySelector("[data-search-input]");
    if (input) {
      const clearBtn = document.querySelector("[data-search-clear]");
      const form = document.querySelector("[data-blog-search]");
      input.addEventListener("input", () => {
        searchQuery = input.value.trim();
        if (clearBtn) clearBtn.hidden = !searchQuery;
        renderFromFirstPage();
      });
      if (form) form.addEventListener("submit", (e) => e.preventDefault());
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          input.value = "";
          searchQuery = "";
          clearBtn.hidden = true;
          renderFromFirstPage();
          input.focus();
        });
      }
    }

    render();
  }

  function renderPostTags(posts) {
    const el = document.querySelector("[data-post-tags]");
    if (!el) return;
    const post = posts.find((p) => p.slug === CURRENT_SLUG);
    if (!post || !post.tags || !post.tags.length) {
      el.remove();
      return;
    }
    // Only the diet tags (Wassem 2026-12-24): category words like
    // "Recipes" or "Baking Tips" meant nothing to readers.
    const diet = post.tags.filter((t) => /^(vegan|gluten-free)$/i.test(t));
    if (!diet.length) { el.remove(); return; }
    el.innerHTML = diet
      .map((t) => `<span class="post-tag post-tag-${t.toLowerCase()}">${t}</span>`)
      .join("");
  }

  function renderSidebarLatest(posts) {
    const block = document.querySelector("[data-latest-list]")?.closest(".sb-block");
    if (!block) return;
    const others = posts.filter((p) => p.slug !== CURRENT_SLUG).slice(0, 4);
    if (!others.length) {
      block.remove();
      return;
    }
    const [feat, ...rest] = others;
    const featuredHtml = `
      <a class="sb-latest-feature" href="${feat.slug}">
        ${feat.image ? `<img class="sb-latest-feature-img" ${imgVariants(feat.image, feat.title, "(max-width: 600px) 100vw, 600px")} loading="lazy">` : ""}
        <div class="sb-latest-feature-text">
          <span class="sb-latest-date">${feat.dateDisplay}</span>
          <span class="sb-latest-feature-title">${feat.title}</span>
        </div>
      </a>`;
    const restHtml = rest.length
      ? `<ul class="sb-latest-list">${rest
          .map(
            (p) => `
        <li>
          <a href="${p.slug}"${p.image ? "" : ' class="sb-latest-noimg"'}>
            ${p.image ? `<img class="sb-latest-img" ${imgVariants(p.image, p.title, "(max-width: 600px) 50vw, 200px")} loading="lazy">` : ""}
            <div class="sb-latest-text">
              <span class="sb-latest-date">${p.dateDisplay}</span>
              <span class="sb-latest-title">${p.title}</span>
            </div>
          </a>
        </li>`
          )
          .join("")}</ul>`
      : "";
    const label = block.querySelector(".sb-label");
    block.innerHTML = (label ? label.outerHTML : "") + featuredHtml + restHtml;
  }

  // "Keep reading" — three related posts at the end of every post, so a
  // reader who finishes one has somewhere to go next. Related = most shared
  // tags; ties and gaps are filled with the newest posts.
  function renderKeepReading(posts) {
    if (!CURRENT_SLUG) return;
    const article = document.querySelector("article.post");
    if (!article || article.querySelector(".keep-reading")) return;
    const current = posts.find((p) => p.slug === CURRENT_SLUG);
    const mine = current ? recipeTagSet(current) : new Set();
    const picks = posts
      .filter((p) => p.slug !== CURRENT_SLUG)
      .map((p, i) => ({ p, i, score: [...recipeTagSet(p)].filter((t) => mine.has(t)).length }))
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .slice(0, 3)
      .map((x) => x.p);
    if (!picks.length) return;
    const section = document.createElement("section");
    section.className = "keep-reading";
    section.innerHTML =
      '<h2 class="keep-reading-title">Keep reading</h2>' +
      '<ul class="keep-reading-list">' +
      picks
        .map(
          (p) => `
        <li>
          <a href="${p.slug}">
            ${p.image ? `<div class="keep-reading-img"><img ${imgVariants(p.image, escapeHtml(p.title), "(max-width: 600px) 100vw, 260px")} loading="lazy" decoding="async"></div>` : ""}
            <span class="keep-reading-name">${p.title}</span>
          </a>
        </li>`
        )
        .join("") +
      "</ul>";
    const footer = article.querySelector(".post-footer");
    if (footer) footer.after(section);
    else article.appendChild(section);
  }


  function wireNewsletterForm() {
    const form = document.querySelector("[data-newsletter-form]");
    if (!form) return;
    const msg = form.querySelector(".sb-newsletter-msg");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!APPSCRIPT_URL) {
        msg.textContent = "Newsletter launching soon — check back.";
        return;
      }
      const email = form.querySelector('input[type="email"]').value;
      msg.textContent = "Signing you up…";
      fetch(APPSCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "email=" + encodeURIComponent(email),
      })
        .then(() => {
          msg.textContent = "Thanks — you're in.";
          form.reset();
        })
        .catch(() => {
          msg.textContent = "Something went wrong. Try again.";
        });
    });
  }

  // --- Comments --------------------------------------------------------------

  // Owner ("reply as the site owner") mode. A valid admin secret is stored
  // locally and sent with the owner's comments/replies; the backend verifies it
  // and marks those as isOwner (Author badge + spam-filter bypass). The secret
  // stays in the owner's own browser.
  const OWNER_NAME = "Wassem";
  const OWNER_SECRET_KEY = "wb_owner_secret";

  function getOwnerSecret() {
    try {
      return localStorage.getItem(OWNER_SECRET_KEY) || "";
    } catch (e) {
      return "";
    }
  }
  function setOwnerSecret(v) {
    try {
      if (v) localStorage.setItem(OWNER_SECRET_KEY, v);
      else localStorage.removeItem(OWNER_SECRET_KEY);
    } catch (e) {}
  }

  function formatCommentDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  // Shared inner markup for a comment (used by both roots and replies).
  function commentInner(c) {
    const body = escapeHtml(c.body || "").replace(/\n/g, "<br>");
    const date = formatCommentDate(c.createdAt);
    const badge = c.isOwner
      ? '<span class="comment-owner-badge">Author</span>'
      : "";
    const id = escapeHtml(c.id || "");
    const name = escapeHtml(c.name || "");
    return (
      '<div class="comment-head">' +
        '<span class="comment-author">' + (name || "Anonymous") + "</span>" +
        badge +
        (date ? '<span class="comment-date">' + date + "</span>" : "") +
      "</div>" +
      '<div class="comment-body">' + body + "</div>" +
      '<button type="button" class="comment-reply-btn" data-reply-to="' + id +
        '" data-reply-name="' + name + '">Reply</button>'
    );
  }

  function renderReply(c) {
    const cls = "comment is-reply" + (c.isOwner ? " is-owner" : "");
    return (
      '<li class="' + cls + '" data-comment-id="' + escapeHtml(c.id || "") + '">' +
        commentInner(c) +
      "</li>"
    );
  }

  function renderThread(root, replies) {
    const cls = "comment" + (root.isOwner ? " is-owner" : "");
    const repliesHtml = replies.length
      ? '<ul class="comment-replies">' + replies.map(renderReply).join("") + "</ul>"
      : "";
    return (
      '<li class="' + cls + '" data-comment-id="' + escapeHtml(root.id || "") + '">' +
        commentInner(root) +
        repliesHtml +
        '<div class="comment-reply-zone"></div>' +
      "</li>"
    );
  }

  function renderCommentsList(listEl, titleEl, comments) {
    const n = comments.length;
    if (titleEl) {
      titleEl.textContent = n ? `Comments (${n})` : "Comments";
    }
    if (!n) {
      listEl.innerHTML =
        '<li class="comments-empty">No comments yet — start the conversation.</li>';
      return;
    }
    // Group into 2-level threads: roots in API order (oldest first), replies
    // under their root. A reply whose parent isn't visible falls back to a root.
    const byId = {};
    comments.forEach((c) => { byId[c.id] = c; });
    const roots = [];
    const childrenOf = {};
    comments.forEach((c) => {
      if (c.parentId && byId[c.parentId]) {
        (childrenOf[c.parentId] = childrenOf[c.parentId] || []).push(c);
      } else {
        roots.push(c);
      }
    });
    listEl.innerHTML = roots
      .map((r) => renderThread(r, childrenOf[r.id] || []))
      .join("");
  }

  async function loadComments(listEl, titleEl) {
    try {
      const res = await fetch(
        COMMENTS_URL + "?slug=" + encodeURIComponent(CURRENT_SLUG),
        { cache: "no-cache" }
      );
      if (!res.ok) throw new Error("fetch failed");
      const data = await res.json();
      const comments = Array.isArray(data.comments) ? data.comments : [];
      renderCommentsList(listEl, titleEl, comments);
    } catch (e) {
      // Backend not reachable yet — show an inviting empty state, not an error.
      renderCommentsList(listEl, titleEl, []);
    }
  }

  // Build a comment form's HTML — the main top-level form, or a compact reply
  // form when isReply is true.
  function buildCommentForm(isReply) {
    const cls = "comment-form" + (isReply ? " comment-reply-form" : "");
    const heading = isReply
      ? ""
      : '<h3 class="comment-form-title">Leave a comment</h3>';
    const rows = isReply ? "3" : "4";
    const btnLabel = isReply ? "Post reply" : "Post comment";
    const cancel = isReply
      ? '<button type="button" class="comment-reply-cancel">Cancel</button>'
      : "";
    return (
      '<form class="' + cls + '" data-comment-form novalidate>' +
        heading +
        '<div class="comment-form-row">' +
          '<input type="text" name="name" placeholder="Your name" maxlength="80" autocomplete="name" required>' +
          '<input type="email" name="email" placeholder="Email (optional, never shown)" maxlength="120" autocomplete="email">' +
        "</div>" +
        '<textarea name="body" placeholder="Share your thoughts…" rows="' + rows + '" maxlength="2000" required></textarea>' +
        // Honeypot: real people leave this empty; bots tend to fill every field.
        '<div class="comment-hp" aria-hidden="true">' +
          '<label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label>' +
        "</div>" +
        '<div class="comment-form-actions">' +
          '<button type="submit">' + btnLabel + "</button>" +
          cancel +
          '<span class="comment-form-msg" data-comment-msg></span>' +
        "</div>" +
      "</form>"
    );
  }

  function postComment(payload) {
    return fetch(COMMENTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.ok) throw new Error("bad response");
        return res.json();
      })
      .then((data) => {
        if (!data || !data.ok) throw new Error("not ok");
        return data;
      });
  }

  // Wire one comment form. parentId is null for the top-level form or the
  // thread root id for a reply; onPosted runs once a comment publishes.
  function wireCommentForm(form, parentId, onPosted) {
    const msg = form.querySelector("[data-comment-msg]");
    const submitBtn = form.querySelector('button[type="submit"]');
    const nameInput = form.querySelector('input[name="name"]');

    // Signed-in owner: default the name to the owner's.
    if (getOwnerSecret() && nameInput && !nameInput.value) {
      nameInput.value = OWNER_NAME;
    }

    const cancelBtn = form.querySelector(".comment-reply-cancel");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        const zone = form.closest(".comment-reply-zone");
        if (zone) zone.innerHTML = "";
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const name = nameInput.value.trim();
      const email = form.querySelector('input[name="email"]').value.trim();
      const body = form.querySelector('textarea[name="body"]').value.trim();
      const website = form.querySelector('input[name="website"]').value; // honeypot

      if (!name || !body) {
        msg.textContent = "Please add your name and a comment.";
        return;
      }
      // Bot filled the honeypot — pretend success, send nothing.
      if (website) {
        form.reset();
        msg.textContent = "Thanks — your comment has been posted.";
        return;
      }

      submitBtn.disabled = true;
      msg.textContent = "Posting…";

      const payload = {
        slug: CURRENT_SLUG,
        name: name,
        email: email,
        body: body,
        website: website,
      };
      if (parentId) payload.parentId = parentId;
      const secret = getOwnerSecret();
      if (secret) payload.secret = secret;

      postComment(payload)
        .then((data) => {
          form.reset();
          if (secret && nameInput) nameInput.value = OWNER_NAME;
          if (data.held) {
            // Held by the link/profanity filter — awaits manual approval.
            msg.textContent = "Thanks — your comment will appear after review.";
          } else {
            msg.textContent = "Thanks — your comment has been posted.";
            // Published immediately, so refresh the thread to show it.
            if (onPosted) setTimeout(onPosted, 500);
          }
        })
        .catch(() => {
          msg.textContent =
            "Sorry, we couldn't post that just now. Please try again later.";
        })
        .finally(() => {
          submitBtn.disabled = false;
        });
    });
  }

  // The "sign in / out as the site owner" control under the comment form.
  function renderOwnerBar(barEl, mainForm) {
    function refreshMainName() {
      if (!mainForm) return;
      const ni = mainForm.querySelector('input[name="name"]');
      if (!ni) return;
      if (getOwnerSecret()) {
        if (!ni.value) ni.value = OWNER_NAME;
      } else if (ni.value === OWNER_NAME) {
        ni.value = "";
      }
    }

    if (getOwnerSecret()) {
      barEl.innerHTML =
        '<span class="comment-owner-status">Replying as ' +
          escapeHtml(OWNER_NAME) + "</span>" +
        '<button type="button" class="comment-owner-link" data-owner-signout>Sign out</button>';
      barEl
        .querySelector("[data-owner-signout]")
        .addEventListener("click", function () {
          setOwnerSecret("");
          renderOwnerBar(barEl, mainForm);
          refreshMainName();
        });
      refreshMainName();
      return;
    }

    barEl.innerHTML =
      '<button type="button" class="comment-owner-link" data-owner-signin>' +
        "Site owner? Sign in to reply as " + escapeHtml(OWNER_NAME) + "</button>" +
      '<span class="comment-owner-entry" hidden>' +
        '<input type="password" class="comment-owner-secret" placeholder="Admin secret" autocomplete="off">' +
        '<button type="button" class="comment-owner-save">Save</button>' +
      "</span>";

    const signin = barEl.querySelector("[data-owner-signin]");
    const entry = barEl.querySelector(".comment-owner-entry");
    const input = barEl.querySelector(".comment-owner-secret");
    const save = barEl.querySelector(".comment-owner-save");

    signin.addEventListener("click", function () {
      signin.hidden = true;
      entry.hidden = false;
      input.focus();
    });
    function attempt() {
      const v = input.value.trim();
      if (!v) return;
      save.disabled = true;
      // Verify against the admin-only endpoint before storing the secret.
      fetch(COMMENTS_URL + "?pending=1", { headers: { "X-Admin-Secret": v } })
        .then((r) => {
          if (!r.ok) throw new Error("bad secret");
          setOwnerSecret(v);
          renderOwnerBar(barEl, mainForm);
          refreshMainName();
        })
        .catch(() => {
          input.value = "";
          input.placeholder = "Incorrect — try again";
          save.disabled = false;
        });
    }
    save.addEventListener("click", attempt);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        attempt();
      }
    });
  }

  function wireComments() {
    if (!CURRENT_SLUG) return; // posts only, never listing pages
    const article = document.querySelector("article.post");
    if (!article) return;

    const section = document.createElement("section");
    section.className = "comments";
    section.id = "comments";
    section.innerHTML =
      '<h2 class="comments-title">Comments</h2>' +
      '<ul class="comments-list" data-comments-list></ul>' +
      buildCommentForm(false) +
      '<div class="comment-owner-bar" data-owner-bar></div>';

    article.appendChild(section);

    const listEl = section.querySelector("[data-comments-list]");
    const titleEl = section.querySelector(".comments-title");
    const form = section.querySelector("[data-comment-form]");
    const ownerBar = section.querySelector("[data-owner-bar]");

    loadComments(listEl, titleEl);
    renderOwnerBar(ownerBar, form);
    wireCommentForm(form, null, function () {
      loadComments(listEl, titleEl);
    });

    // Reply buttons open an inline reply form inside the thread's root li.
    listEl.addEventListener("click", function (e) {
      const btn = e.target.closest(".comment-reply-btn");
      if (!btn) return;
      const threadLi = btn.closest("li.comment:not(.is-reply)");
      if (!threadLi) return;
      const zone = threadLi.querySelector(".comment-reply-zone");
      if (!zone) return;
      // Toggle closed if a reply form is already open here.
      if (zone.firstChild) {
        zone.innerHTML = "";
        return;
      }
      zone.innerHTML = buildCommentForm(true);
      const replyForm = zone.querySelector("[data-comment-form]");
      const ta = replyForm.querySelector('textarea[name="body"]');
      const nameHint = btn.getAttribute("data-reply-name");
      if (nameHint && ta) ta.value = "@" + nameHint + " ";
      const parentId = threadLi.getAttribute("data-comment-id");
      wireCommentForm(replyForm, parentId, function () {
        loadComments(listEl, titleEl);
      });
      const focusTarget = getOwnerSecret()
        ? ta
        : replyForm.querySelector('input[name="name"]');
      if (focusTarget) focusTarget.focus();
    });
  }

  // Every post's sidebar points to the two other things I make: the free
  // Recipe Builder and Baking School. Added here so all posts get them.
  function renderSidebarPromos() {
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar || sidebar.querySelector(".sb-promo")) return;
    const after = sidebar.querySelector(".sb-newsletter") || sidebar.querySelector(".sb-about");
    if (!after) return;
    const wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="sb-block sb-newsletter sb-promo">' +
        '<div class="sb-label">My App</div>' +
        "<h4>Build your own recipe</h4>" +
        "<p>Free. See the ratios, scale any batch, swap ingredients.</p>" +
        '<a class="sb-promo-btn" href="/recipe-builder/">Open the Recipe Builder</a>' +
      "</div>" +
      '<div class="sb-block sb-newsletter sb-promo">' +
        '<div class="sb-label">Baking School</div>' +
        "<h4>Learn why it works</h4>" +
        "<p>Charts and lessons from my bakery, one topic at a time.</p>" +
        '<a class="sb-promo-btn" href="/guides/">Start a lesson</a>' +
      "</div>";
    let ref = after;
    Array.from(wrap.children).forEach((el) => { ref.insertAdjacentElement("afterend", el); ref = el; });
  }

  function alignSidebarToTitle() {
    const sidebar = document.querySelector(".sidebar");
    const title = document.querySelector(".post-header h1");
    const hero = document.querySelector(".post-hero");
    if (!sidebar || !title) return;

    function update() {
      sidebar.style.marginTop = "0px";
      if (window.innerWidth <= 1000) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const titleTop = title.getBoundingClientRect().top;
      const sidebarTop = sidebar.getBoundingClientRect().top;
      sidebar.style.marginTop = Math.max(0, titleTop - sidebarTop - 20 * rem) + "px";
    }

    update();
    if (hero && !hero.complete) hero.addEventListener("load", update);
    window.addEventListener("resize", update);
  }

  // --- Save This Recipe: print + email ---------------------------------------

  function recipePrintDoc(innerHtml, title) {
    const css =
      "*{box-sizing:border-box;}" +
      "body{font-family:Georgia,'Times New Roman',serif;color:#1A1714;margin:0;padding:2rem;line-height:1.55;}" +
      ".print-wrap{max-width:720px;margin:0 auto;}" +
      ".recipe-card-title{font-size:1.9rem;margin:0 0 .6rem;}" +
      ".recipe-card-meta{display:flex;gap:2.5rem;list-style:none;margin:0 0 1.2rem;padding:0;flex-wrap:wrap;}" +
      ".recipe-meta-label{font-size:.68rem;text-transform:uppercase;letter-spacing:.12em;margin:0;opacity:.65;}" +
      ".recipe-meta-value{margin:.1rem 0 0;font-weight:700;font-size:1.15rem;}" +
      "picture{display:block;}" +
      "img.recipe-card-hero{max-width:340px;width:100%;height:auto;border-radius:6px;margin:0 0 1.2rem;}" +
      "h3{margin:1.3rem 0 .4rem;font-size:1.1rem;}" +
      "ul,ol{margin:0 0 1rem 1.25rem;padding:0;}" +
      "li{margin-bottom:.35rem;}" +
      ".print-source{margin-top:1.5rem;font-size:.8rem;color:#888;border-top:1px solid #ddd;padding-top:.8rem;}" +
      "@media print{body{padding:0;}a{color:inherit;text-decoration:none;}img.recipe-card-hero{max-width:300px;}}";
    return (
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      "<title>" + escapeHtml(title) + "</title>" +
      '<base href="' + location.href + '">' +
      "<style>" + css + "</style></head><body><div class=\"print-wrap\">" +
      innerHtml +
      '<p class="print-source">Recipe from wassembakes.com &middot; ' + escapeHtml(location.href) + "</p>" +
      "</div><scr" + "ipt>window.onload=function(){setTimeout(function(){window.focus();window.print();},350);};</scr" + "ipt>" +
      "</body></html>"
    );
  }

  function recipeCardClone(card) {
    const clone = card.cloneNode(true);
    clone.querySelectorAll("[data-recipe-save], .recipe-meta-icon, .rbk").forEach((n) => n.remove());
    clone.querySelectorAll(".rbk-src").forEach((n) => n.classList.remove("rbk-src"));
    clone.classList.remove("rbk-on");
    return clone;
  }

  // Build a fully branded, inline-styled HTML email from the recipe card.
  // Email clients drop the page stylesheet, so EVERY style must be inline and
  // the layout email-safe (no flexbox — use inline-block). Wraps the recipe in
  // the wassembakes brand shell (yellow header + wordmark, orange rule, footer).
  function recipeEmailHtml(card) {
    const clone = recipeCardClone(card);

    // Flatten <picture> → single absolute-URL <img> so it renders in email.
    clone.querySelectorAll("picture").forEach((pic) => {
      const img = pic.querySelector("img");
      if (!img) { pic.remove(); return; }
      const abs = new URL(img.getAttribute("src"), location.href).href;
      const replacement = document.createElement("img");
      replacement.src = abs;
      replacement.alt = img.getAttribute("alt") || "";
      replacement.setAttribute("width", "544");
      replacement.style.cssText = "display:block;max-width:100%;height:auto;border-radius:8px;margin:0 0 20px;";
      pic.replaceWith(replacement);
    });
    clone.querySelectorAll("img[srcset]").forEach((im) => im.removeAttribute("srcset"));
    clone.querySelectorAll("img").forEach((im) => {
      // Email needs an absolute src. A plain <img> (not wrapped in <picture>) keeps
      // its relative "images/…" path, which every mail client shows as broken — so
      // resolve it against the post URL here.
      const s = im.getAttribute("src");
      if (s && !/^https?:\/\//i.test(s)) im.src = new URL(s, location.href).href;
      im.removeAttribute("onerror");   // inline JS never runs in email; only leaves an alt-text stub
      if (!im.style.cssText) im.style.cssText = "display:block;max-width:100%;height:auto;border-radius:8px;margin:0 0 20px;";
    });

    // Inline-style the recipe elements (the .recipe-card CSS won't be present).
    const setStyle = (sel, css) => clone.querySelectorAll(sel).forEach((el) => { el.style.cssText = css; });
    setStyle(".recipe-card-title", "font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:700;line-height:1.2;margin:0 0 14px;color:#2B2620;");
    setStyle(".recipe-card-meta", "margin:0 0 20px;padding:0;list-style:none;");
    setStyle(".recipe-meta-item", "display:inline-block;margin:0 24px 8px 0;vertical-align:top;");
    setStyle(".recipe-meta-label", "margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#9B9082;");
    setStyle(".recipe-meta-value", "margin:2px 0 0;font-family:Georgia,serif;font-weight:700;font-size:16px;color:#2B2620;");
    setStyle(".recipe-subhead", "font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;color:#FF8F1C;margin:24px 0 8px;");
    setStyle("h3", "font-family:Georgia,serif;font-size:18px;color:#2B2620;margin:22px 0 8px;");
    setStyle("ul,ol", "margin:0 0 16px;padding:0 0 0 20px;font-family:Georgia,serif;font-size:15px;line-height:1.65;color:#2B2620;");
    setStyle("li", "margin:0 0 6px;");
    setStyle("p", "font-family:Georgia,serif;font-size:15px;line-height:1.65;color:#2B2620;margin:0 0 12px;");

    const inner = clone.innerHTML;
    const url = location.href;
    return (
      '<div style="margin:0;padding:24px 0;background:#F3ECDE;">' +
        '<div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;">' +
          '<div style="background:#FFD451;padding:18px 28px;text-align:center;">' +
            '<img src="https://wassembakes.com/assets/wordmark-email.png" alt="Wassem Bakes" width="190" style="display:inline-block;height:auto;border:0;max-width:100%;">' +
          '</div>' +
          '<div style="height:4px;background:#FF8F1C;font-size:0;line-height:0;">&nbsp;</div>' +
          '<div style="padding:28px 28px 6px;">' + inner + '</div>' +
          '<div style="border-top:1px solid #E6DDCF;margin:6px 28px 0;"></div>' +
          '<div style="padding:16px 28px 26px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#6E6458;">' +
            'Baked up by <a href="https://wassembakes.com" style="color:#C2681E;text-decoration:none;font-weight:700;">Wassem Bakes</a>' +
            ' &middot; <a href="' + url + '" style="color:#6E6458;text-decoration:underline;">view the full post</a>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  let recipeModalCard = null;
  let recipeModalTitle = "";

  function ensureRecipeEmailModal() {
    let overlay = document.querySelector("[data-recipe-modal]");
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "recipe-modal-overlay";
    overlay.setAttribute("data-recipe-modal", "");
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="recipe-modal" role="dialog" aria-modal="true" aria-labelledby="recipeModalTitle">' +
        '<button type="button" class="recipe-modal-close" data-recipe-modal-close aria-label="Close">&times;</button>' +
        '<h3 id="recipeModalTitle">Email this recipe</h3>' +
        "<p>Enter your email and we&rsquo;ll send the full recipe plus a link to the post.</p>" +
        '<form class="email-form recipe-modal-form" data-recipe-email-form>' +
          '<input type="email" placeholder="your@email.com" required>' +
          '<label class="recipe-modal-check"><input type="checkbox" data-recipe-newsletter checked> Join the Wassem Bakes newsletter</label>' +
          "<button type=\"submit\">Send Recipe</button>" +
        "</form>" +
        '<div class="recipe-modal-msg" data-recipe-modal-msg></div>' +
      "</div>";
    document.body.appendChild(overlay);

    const form = overlay.querySelector("[data-recipe-email-form]");
    const msg = overlay.querySelector("[data-recipe-modal-msg]");
    function close() {
      overlay.classList.remove("show");
      setTimeout(() => { overlay.hidden = true; }, 300);
    }
    overlay.querySelector("[data-recipe-modal-close]").addEventListener("click", close);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !overlay.hidden) close();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!recipeModalCard) return;
      const email = form.querySelector('input[type="email"]').value;
      if (!RECIPE_MAIL_URL) {
        msg.textContent = "Email sending isn’t set up yet — check back soon.";
        return;
      }
      msg.textContent = "Sending…";
      // Optional newsletter opt-in — same Google Sheet as the newsletter form.
      const wantsNewsletter = form.querySelector("[data-recipe-newsletter]")?.checked;
      if (wantsNewsletter && APPSCRIPT_URL) {
        fetch(APPSCRIPT_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "email=" + encodeURIComponent(email) + "&source=recipe-email",
        }).catch(() => {});
      }
      fetch(RECIPE_MAIL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: email,
          subject: recipeModalTitle + " — Recipe from Wassem Bakes",
          html: recipeEmailHtml(recipeModalCard),
          token: "rb_recipe_email_v1",
        }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d && d.ok) {
            msg.textContent = "Sent! Check your inbox.";
            form.reset();
            setTimeout(close, 1600);
          } else {
            msg.textContent = "Couldn’t send: " + ((d && d.error) || "please try again.");
          }
        })
        .catch(() => {
          msg.textContent = "Something went wrong. Try again.";
        });
    });

    overlay._close = close;
    return overlay;
  }

  function openRecipeEmailModal(card, title) {
    recipeModalCard = card;
    recipeModalTitle = title;
    const overlay = ensureRecipeEmailModal();
    const form = overlay.querySelector("[data-recipe-email-form]");
    const msg = overlay.querySelector("[data-recipe-modal-msg]");
    msg.textContent = "";
    form.reset();
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("show"));
    setTimeout(() => form.querySelector('input[type="email"]').focus(), 50);
  }

  // --- Recipe card stats: line icons (same stroke style as the recipe builder app)
  const META_ICONS = {
    yield:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M9 4.5c0 1.2 1 1.5 1 2.7"/><path d="M14 4.5c0 1.2 1 1.5 1 2.7"/></svg>',
    time:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/><path d="M12 2v3"/></svg>',
    temp:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V4.5a2 2 0 0 0-4 0v10.26a4 4 0 1 0 4 0z"/><path d="M12 11v6"/><path d="M17.5 5h2.5"/><path d="M17.5 9h2.5"/></svg>',
    cold:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M4 7l16 10"/><path d="M20 7L4 17"/><path d="M9.5 3.5L12 6l2.5-2.5"/><path d="M9.5 20.5L12 18l2.5 2.5"/></svg>',
  };

  function metaIconKey(label) {
    const l = label.toLowerCase();
    if (/temp/.test(l)) return "temp";
    if (/yield|makes|serves/.test(l)) return "yield";
    if (/chill|freeze/.test(l)) return "cold";
    if (/time|bake|prep|proof|prove|ferment|rest|wait|cook|dry/.test(l)) return "time";
    return null;
  }

  function wireRecipeMetaIcons() {
    document.querySelectorAll(".recipe-card .recipe-meta-item").forEach((item) => {
      if (item.querySelector(".recipe-meta-icon")) return;
      const label = item.querySelector(".recipe-meta-label");
      const key = label && metaIconKey(label.textContent);
      if (!key) return;
      const ic = document.createElement("span");
      ic.className = "recipe-meta-icon";
      ic.setAttribute("aria-hidden", "true");
      ic.innerHTML = META_ICONS[key];
      item.insertBefore(ic, item.firstChild);
      item.classList.add("has-icon");
    });
  }

  // Blog recipes the recipe builder app can open (?recipe=<slug>). Must match
  // the slugs in recipe-builder-app public/blog-recipes-data.js.
  const APP_RECIPES = [
    "par-bake-vs-blind-bake", "chocolate-frosting", "gluten-free-crumb-topping", "gluten-free-flour-blend", "make-coconut-yogurt-at-home", "sourdough-and-yeasted-cinnamon-rolls", "the-best-gluten-free-sourdough-bread",
    "bakery-style-chocolate-chip-cookies", "canned-apple-pie-trick", "oatmeal-brookies", "make-your-own-oat-milk", "frozen-chocolate-crunch-bars", "apple-spice-pie", "cheesy-rolls", "chocolate-chip-lava-cookies", "no-refined-sugar-oatmeal-raisin-cookies", "blueberry-cheesecake-buns", "square-banana-maple-cake", "3-ingredient-pie-crust-and-crumble", "blueberry-rosemary-muffins", "bakery-style-muffins-with-the-creaming-method", "vegan-sweetened-condensed-milk", "sugar-free-protein-brownies", "diy-yogurt-substitute", "whippable-vegan-heavy-cream", "pumpkin-pie-muffin", "protein-packed-rice-krispie-treats", "gut-healthy-postbiotics-with-fermented-beets", "scoby-secrets-making-kombucha-at-home", "the-perfect-cold-brew"
  ];

  function wireRecipeSave() {
    const card = document.querySelector(".recipe-card");
    if (!card) return;

    const save = document.createElement("div");
    save.className = "recipe-save";
    save.setAttribute("data-recipe-save", "");
    save.innerHTML =
      '<span class="recipe-save-label">Save This Recipe</span>' +
      '<div class="recipe-save-actions">' +
        '<button type="button" class="recipe-save-btn" data-recipe-print aria-label="Print recipe">' +
          PRINT_ICON + "</button>" +
        '<button type="button" class="recipe-save-btn" data-recipe-email aria-label="Email recipe">' +
          EMAIL_ICON + "</button>" +
        '<button type="button" class="recipe-save-btn is-pinterest" data-recipe-pin aria-label="Save recipe to Pinterest">' +
          PINTEREST_ICON + "</button>" +
      "</div>";

    // "Open in my app" box sits right under the Save This Recipe row.
    // Posts without their own app box get it too when the recipe is in the app
    // (APP_RECIPES); the link opens that recipe directly.
    const appBox = card.querySelector(".app-open");
    const boxLink = appBox && appBox.querySelector("a[href]");
    const pageSlug = (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
    const appHref = boxLink
      ? boxLink.href
      : APP_RECIPES.indexOf(pageSlug) !== -1
        ? "https://kitchen.wassembakes.com/?recipe=" + encodeURIComponent(pageSlug)
        : "";
    if (appBox) appBox.remove();
    let cta = null;
    if (appHref) {
      cta = document.createElement("div");
      cta.className = "recipe-app-cta";
      cta.innerHTML =
        '<img class="recipe-app-cta-icon" src="/assets/icon-192.png" alt="" width="52" height="52">' +
        '<p class="recipe-app-cta-text"><strong>Bake it in my free app</strong>' +
        "Scale it, see the ratios, use timers.</p>";
      const a = document.createElement("a");
      a.className = "recipe-app-btn";
      a.href = appHref;
      a.target = "_blank";
      a.rel = "noopener";
      a.innerHTML =
        '<span class="recipe-app-btn-main">Open in my app &rarr;</span>';
      a.addEventListener("click", function () {
        if (typeof window.gtag === "function") {
          window.gtag("event", "app_open_click", {
            recipe_slug: pageSlug,
            link_url: appHref,
            placement: "recipe_card_top"
          });
        }
      });
      cta.appendChild(a);
    }

    // Place directly below the recipe card image (falls back to meta, then top).
    const hero = card.querySelector(".recipe-card-hero");
    const anchor =
      (hero && hero.closest("picture")) ||
      hero ||
      card.querySelector(".recipe-card-meta");
    if (anchor && card.contains(anchor)) {
      anchor.insertAdjacentElement("afterend", save);
    } else {
      card.insertBefore(save, card.firstChild);
    }

    if (cta) save.insertAdjacentElement("afterend", cta);

    const title = (
      card.querySelector(".recipe-card-title")?.textContent || document.title
    ).trim();

    save.querySelector("[data-recipe-print]").addEventListener("click", function () {
      const clone = recipeCardClone(card);
      const win = window.open("", "_blank");
      if (!win) return;
      win.document.open();
      win.document.write(recipePrintDoc(clone.innerHTML, title));
      win.document.close();
    });

    save.querySelector("[data-recipe-email]").addEventListener("click", function () {
      openRecipeEmailModal(card, title);
    });

    save.querySelector("[data-recipe-pin]").addEventListener("click", function () {
      const heroImg = card.querySelector(".recipe-card-hero");
      let media = "";
      if (heroImg) {
        const src = (heroImg.getAttribute("src") || "").replace(/-800w\./, "-1200w.");
        if (src) media = new URL(src, location.href).href;
      }
      const pinUrl =
        "https://www.pinterest.com/pin/create/button/?url=" +
        encodeURIComponent(location.href) +
        "&media=" + encodeURIComponent(media) +
        "&description=" + encodeURIComponent(title);
      window.open(pinUrl, "_blank", "noopener,noreferrer,width=750,height=600");
    });
  }

  // ---------------------------------------------------------------------
  // Recipe builder look for the recipe card (Wassem, 2027-01-01).
  // Redraws the card's ingredient lists and tables the way the recipe
  // builder app shows a recipe: photo on top, tiles, Recipe / Ratios tabs,
  // batch buttons (half, 1x, 2x), name on the left and amount on the right,
  // a batch total and a yellow button into the app. The post's own HTML is
  // never changed: the original lists stay in the page (class rbk-src,
  // hidden) and are what print and email use. If anything fails the card
  // is left exactly as it was.
  const RBK_FR = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
  const RBK_FRC = "¼½¾⅓⅔⅛⅜⅝⅞";
  const RBK_NUM = "(?:\\d+(?:\\.\\d+)?\\s?[" + RBK_FRC + "]|[" + RBK_FRC + "]|\\d+\\s\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)";
  const RBK_RANGE = RBK_NUM + "(?:\\s?(?:–|-|to)\\s?" + RBK_NUM + ")?";
  const RBK_UNIT = "(?:grams?|kg|g|ml|oz|lbs?|[Tt]sp|[Tt]bsp|[Tt]bs|[Tt]easpoons?|[Tt]ablespoons?|[Cc]ups?|[Pp]inch(?:es)?|cans?)";
  const RBK_QU = "(" + RBK_RANGE + ")(\\s?)(" + RBK_UNIT + ")(?![A-Za-z])";

  function rbkNum(s) {
    s = String(s).trim();
    let m = s.match(new RegExp("^(\\d+(?:\\.\\d+)?)?\\s?([" + RBK_FRC + "])$"));
    if (m) return (m[1] ? parseFloat(m[1]) : 0) + RBK_FR[m[2]];
    m = s.match(/^(\d+)\s(\d+)\/(\d+)$/);
    if (m) return +m[1] + +m[2] / +m[3];
    m = s.match(/^(\d+)\/(\d+)$/);
    if (m) return +m[1] / +m[2];
    return parseFloat(s);
  }
  function rbkRange(s) {
    const m = s.match(new RegExp("^(" + RBK_NUM + ")(?:(\\s?(?:–|-|to)\\s?)(" + RBK_NUM + "))?$"));
    if (!m) return null;
    const a = rbkNum(m[1]);
    const b = m[3] != null ? rbkNum(m[3]) : null;
    if (!isFinite(a) || (b != null && !isFinite(b))) return null;
    return { a: a, b: b, sep: m[2] || "" };
  }
  function rbkFrac(v) {
    const whole = Math.floor(v + 1e-9);
    const rem = v - whole;
    const opts = [[0, ""], [0.0625, "1/16"], [0.125, "⅛"], [1 / 6, "⅙"], [0.25, "¼"], [1 / 3, "⅓"], [0.375, "⅜"], [0.5, "½"], [0.625, "⅝"], [2 / 3, "⅔"], [0.75, "¾"], [5 / 6, "⅚"], [0.875, "⅞"], [1, ""]];
    let best = opts[0];
    opts.forEach(function (o) { if (Math.abs(o[0] - rem) < Math.abs(best[0] - rem)) best = o; });
    if (Math.abs(best[0] - rem) > 0.04) return String(Math.round(v * 100) / 100);
    const w = best[0] === 1 ? whole + 1 : whole;
    if (!best[1]) return String(w);
    return (w ? w + " " : "") + best[1];
  }
  function rbkFmt(v, kind) {
    if (kind === "g") return String(v >= 20 ? Math.round(v) : Math.round(v * 10) / 10);
    return rbkFrac(v);
  }
  function rbkKind(unit) {
    return /^(g|grams?|kg|ml|oz|lbs?)$/i.test(unit) ? "g" : "v";
  }
  // One scalable amount. big=true draws the app's bold number + light unit.
  function rbkSpan(qty, sep, unit, big) {
    const r = rbkRange(qty);
    if (!r) return null;
    const s = document.createElement("span");
    s.className = "rbk-q";
    s._rbk = { r: r, sep: sep, unit: unit, kind: unit ? rbkKind(unit) : "v", big: !!big, orig: qty };
    rbkDraw(s, 1);
    return s;
  }
  function rbkDraw(s, x) {
    const d = s._rbk;
    let num = d.orig;
    if (x !== 1) {
      num = rbkFmt(d.r.a * x, d.kind);
      if (d.r.b != null) num += (d.r.sep.trim() === "to" ? " to " : "–") + rbkFmt(d.r.b * x, d.kind);
    }
    let unit = d.unit;
    const pl = unit.match(/^(cup|can|pinch|teaspoon|tablespoon)(e?s)?$/i);
    if (/^pinch/i.test(unit)) num = d.orig;
    else if (pl && x !== 1) {
      const top = (d.r.b != null ? d.r.b : d.r.a) * x;
      unit = pl[1] + (top > 1 ? (/pinch/i.test(pl[1]) ? "es" : "s") : "");
    }
    s.textContent = "";
    if (d.big) {
      const b = document.createElement("b");
      b.textContent = num;
      s.appendChild(b);
      if (unit) s.appendChild(document.createTextNode(" " + unit));
    } else {
      s.textContent = num + d.sep + unit;
    }
  }
  // Wrap every "number + unit" found in the text under root.
  function rbkScalify(root, big) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (node.parentNode.closest && node.parentNode.closest(".rbk-q")) return;
      const text = node.nodeValue;
      const re = new RegExp(RBK_QU, "g");
      let m, last = 0, frag = null;
      while ((m = re.exec(text))) {
        const before = text.charAt(m.index - 1);
        if (before && /[A-Za-z0-9.,\/×x°%-]/.test(before)) continue;
        if (/^\s*each\b/i.test(text.slice(re.lastIndex))) continue;
        const span = rbkSpan(m[1], m[2], m[3], big);
        if (!span) continue;
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        frag.appendChild(span);
        last = re.lastIndex;
      }
      if (frag) {
        frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      }
    });
  }
  // Split "280g Potato starch", "1/2 cup (115 g) vegan butter",
  // "Baking powder (1 tsp) — note" into amount, name and small notes.
  function rbkParse(html) {
    html = String(html).replace(/&mdash;/g, "—").replace(/&nbsp;/g, " ").trim();
    const out = { main: "", name: html, notes: [] };
    const lead = html.match(new RegExp("^" + RBK_QU + "\\.?\\s*"));
    if (lead) {
      out.main = (lead[1] + lead[2] + lead[3]).trim();
      let rest = html.slice(lead[0].length);
      const alt = rest.match(new RegExp("^\\/\\s?" + RBK_QU + "\\s*"));
      if (alt) { out.notes.push((alt[1] + alt[2] + alt[3]).trim()); rest = rest.slice(alt[0].length); }
      const par = rest.match(/^\(([^()<]*)\)\s*/);
      if (par) {
        const grams = par[1].match(new RegExp("(" + RBK_RANGE + ")(\\s?)(g)(?![A-Za-z])"));
        if (grams && rbkKind(lead[3]) !== "g") {
          out.notes.push(out.main);
          out.main = grams[0];
          const extra = par[1].replace(grams[0], "").trim();
          if (extra) out.notes.push(extra);
        } else {
          out.notes.push(par[1].trim());
        }
        rest = rest.slice(par[0].length);
      }
      out.name = rest;
    } else {
      const mid = html.match(new RegExp("^([^()<\\d]{2,60}?)\\s*\\(" + RBK_QU + "\\)\\s*([\\s\\S]*)$"));
      if (mid) {
        out.main = (mid[2] + mid[3] + mid[4]).trim();
        out.name = mid[1].trim() + (mid[5] ? " " + mid[5] : "");
      }
    }
    const di = out.name.search(/\s+—\s+/);
    if (di > 0) {
      const head = out.name.slice(0, di);
      if ((head.match(/\(/g) || []).length === (head.match(/\)/g) || []).length) {
        out.notes.push(out.name.slice(di).replace(/^\s+—\s+/, ""));
        out.name = head;
      }
    }
    out.name = out.name.replace(/^[\s,;:\/]+|[\s,;:]+$/g, "").replace(/^of\s+/i, "");
    if (/^[a-z]/.test(out.name)) out.name = out.name.charAt(0).toUpperCase() + out.name.slice(1);
    return out;
  }
  function rbkRow(parsed) {
    const row = document.createElement("div");
    row.className = "rbk-r";
    const n = document.createElement("div");
    n.className = "rbk-n";
    const name = document.createElement("b");
    name.innerHTML = parsed.name;
    // A count with no unit at the very start ("3 bananas", "8 tea bags").
    function count(el) {
      const first = el.firstChild;
      if (!first || first.nodeType !== 3) return;
      const c = first.nodeValue.match(new RegExp("^(" + RBK_RANGE + ")(\\s)(?=[A-Za-z(])(?!pinch|inch|x\\b)", "i"));
      if (!c || new RegExp("^" + RBK_QU).test(first.nodeValue)) return;
      const span = rbkSpan(c[1], "", "", false);
      if (!span) return;
      first.nodeValue = first.nodeValue.slice(c[1].length);
      el.insertBefore(span, first);
    }
    if (!parsed.main) count(name);
    n.appendChild(name);
    parsed.notes.filter(Boolean).forEach(function (t) {
      const sm = document.createElement("small");
      sm.innerHTML = t;
      count(sm);
      n.appendChild(sm);
    });
    rbkScalify(n, false);
    row.appendChild(n);
    const a = document.createElement("span");
    a.className = "rbk-a";
    if (parsed.main) {
      a.textContent = parsed.main;
      rbkScalify(a, true);
      const q = a.querySelector(".rbk-q");
      const only = q && a.textContent.trim() === q.textContent.trim();
      if (only && q._rbk.kind === "g" && /^(g|grams?|kg)$/i.test(q._rbk.unit) && q._rbk.r.b == null) {
        row._g = q._rbk.r.a * (/^kg$/i.test(q._rbk.unit) ? 1000 : 1);
        // "14 g ground flax + 74 g water": count the second amount too.
        name.querySelectorAll(".rbk-q").forEach(function (s) {
          if (/^g$/i.test(s._rbk.unit) && s._rbk.r.b == null) row._g += s._rbk.r.a;
        });
      }
    }
    row.appendChild(a);
    row._name = name.textContent.trim();
    return row;
  }
  function rbkLabel(text) {
    return String(text || "")
      .replace(/ingredients?/i, "")
      .replace(/^[\s:—–-]+|[\s:—–-]+$/g, "")
      .trim();
  }
  const RBK_WET = /(water|milk|oil|syrup|starter|vanilla|juice|yogurt|butter|applesauce|apple sauce|puree|vinegar|extract|cream|agave|molasses|coffee|espresso|banana|aquafaba|kombucha|date paste|lecithin)/i;
  const RBK_NOTWET = /(powder|cream of tartar|flour|starch|sugar|chips?|chunks?)/i;
  const RBK_FLOUR = /(flour|starch|gf blend)/i;

  function wireRecipeBuilderCard() {
    const card = document.querySelector(".recipe-card");
    if (!card || card.classList.contains("rbk-on")) return;
    try {
      rbkBuild(card);
    } catch (err) {
      card.classList.remove("rbk-on");
      card.querySelectorAll(".rbk").forEach(function (n) { n.remove(); });
      card.querySelectorAll(".rbk-src").forEach(function (n) { n.classList.remove("rbk-src"); });
      if (window.console) console.warn("recipe card", err);
    }
  }

  function rbkBuild(card) {
    // 1. Find the ingredient groups: every list or table between the
    //    ingredients and the steps. Equipment lists are left alone.
    const groups = [];
    let h3 = null, h3Used = false, label = null, done = false, sawH3 = false;
    Array.prototype.slice.call(card.children).forEach(function (el) {
      if (done) return;
      const tag = el.tagName;
      const text = el.textContent.trim();
      if (tag === "H3") {
        if (/^(steps?|instructions?|directions?|method|make it)\b/i.test(text)) { done = true; return; }
        h3 = el; h3Used = false; label = null; sawH3 = true;
        return;
      }
      if (tag === "H4" || (tag === "P" && text.length <= 44 && !/[.!?]$/.test(text) && !el.querySelector("a"))) {
        label = el;
        return;
      }
      if (tag !== "UL" && tag !== "TABLE") return;
      if (!sawH3 || !h3 || /equipment|tools/i.test(h3.textContent)) return;
      const src = [];
      let name = "";
      if (label) { name = rbkLabel(label.textContent); src.push(label); label = null; }
      else if (!h3Used) name = rbkLabel(h3.textContent);
      if (!h3Used) { src.push(h3); h3Used = true; }
      src.push(el);
      groups.push({ name: name, el: el, src: src, rows: [] });
    });
    if (!groups.length) return;

    // 2. Turn each group into rows.
    groups.forEach(function (g) {
      if (g.el.tagName === "UL") {
        Array.prototype.slice.call(g.el.children).forEach(function (li) {
          if (li.tagName !== "LI") return;
          g.rows.push(rbkRow(rbkParse(li.innerHTML)));
        });
        return;
      }
      const trs = Array.prototype.slice.call(g.el.querySelectorAll("tr"));
      const head = trs.length ? Array.prototype.slice.call(trs[0].children).map(function (c) { return c.textContent.trim(); }) : [];
      const body = trs.filter(function (tr) { return tr.querySelector("td"); });
      let wCol = -1, pCol = -1, aCol = -1;
      head.forEach(function (h, i) {
        if (i === 0) return;
        if (/%/.test(h)) { if (pCol < 0) pCol = i; }
        else if (/weight|grams/i.test(h)) { if (wCol < 0) wCol = i; }
        else if (/amount|volume|measure/i.test(h)) { if (aCol < 0) aCol = i; }
      });
      if (wCol < 0) {
        for (let i = 1; i < head.length && wCol < 0; i++) if (i !== pCol && i !== aCol) wCol = i;
      }
      if (wCol < 0) wCol = aCol > 0 ? aCol : 1;
      body.forEach(function (tr) {
        const td = tr.children;
        if (!td.length || /^total/i.test(td[0].textContent.trim())) return;
        const cell = function (i) { return i >= 0 && td[i] ? td[i].innerHTML.trim() : ""; };
        let qty = cell(wCol), amount = aCol >= 0 && aCol !== wCol ? cell(aCol) : "";
        if (!qty || /^[—–-]$/.test(qty)) { qty = amount; amount = ""; }
        const q = rbkParse(qty);
        const nm = rbkParse(cell(0));
        const parsed = { main: q.main || (q.name && !/^[—–-]$/.test(q.name) ? q.name : ""), name: cell(0), notes: [] };
        if (nm.main && !parsed.main) { parsed.main = nm.main; parsed.name = nm.name; }
        if (amount && !/^[—–-]$/.test(amount)) parsed.notes.push(amount);
        if (q.main && q.name) parsed.notes.push(q.name);
        q.notes.forEach(function (t) { parsed.notes.push(t); });
        const row = rbkRow(parsed);
        if (!row.querySelector(".rbk-a .rbk-q") && parsed.main) {
          // Words like "a few drops": show as is, in the light style.
          row.querySelector(".rbk-a").classList.add("rbk-words");
        }
        if (pCol >= 0 && td[pCol]) {
          const p = parseFloat(td[pCol].textContent);
          if (isFinite(p)) row._pct = p;
        }
        g.rows.push(row);
      });
    });
    const total = groups.reduce(function (n, g) { return n + g.rows.length; }, 0);
    if (!total) return;

    // 3. One plain list with no sections: split it into Wet and Dry,
    //    as the app does.
    let sections = [];
    if (groups.length === 1 && !groups[0].name && groups[0].rows.length >= 6) {
      const wet = [], dry = [];
      groups[0].rows.forEach(function (r) {
        const base = r._name.split(/[(,]/)[0];
        (RBK_WET.test(base) && !RBK_NOTWET.test(base) ? wet : dry).push(r);
      });
      if (wet.length && dry.length) sections = [{ name: "Wet", rows: wet }, { name: "Dry", rows: dry }];
    }
    const split = sections.length > 0;
    if (!split) sections = groups.map(function (g) { return { name: g.name || "Ingredients", rows: g.rows }; });

    // 4. Build the panel.
    const box = document.createElement("div");
    box.className = "rbk";
    const all = [];
    groups.forEach(function (g) { g.rows.forEach(function (r) { all.push(r); }); });

    // Ratios: per group, from the post's own % column when it has one.
    const ratio = document.createElement("div");
    ratio.className = "rbk-pane";
    ratio.hidden = true;
    let anyRatio = false;
    groups.forEach(function (g) {
      const rows = g.rows.filter(function (r) { return r._g || r._pct != null; });
      if (rows.length < 3) return;
      const own = rows.every(function (r) { return r._pct != null; });
      const sum = rows.reduce(function (n, r) { return n + (r._g || 0); }, 0);
      const flour = rows.reduce(function (n, r) { return n + (RBK_FLOUR.test(r._name) && !/corn\s?starch/i.test(r._name) ? r._g || 0 : 0); }, 0);
      const baker = !own && flour / sum >= 0.25;
      const vals = rows.map(function (r) { return own ? r._pct : (r._g || 0) * 100 / (baker ? flour : sum); });
      const max = baker ? 100 : Math.max.apply(null, vals);
      anyRatio = true;
      const lab = document.createElement("p");
      lab.className = "rbk-s";
      lab.innerHTML = "<span></span>";
      lab.firstChild.textContent = g.name || "Ratios";
      ratio.appendChild(lab);
      rows.forEach(function (r, i) {
        const line = document.createElement("div");
        line.className = "rbk-rat";
        const v = vals[i];
        line.innerHTML = "<b></b><div><i></i></div><em></em>";
        line.children[0].textContent = r._name.split(/[(,]/)[0].trim();
        line.querySelector("i").style.width = Math.max(2, Math.min(100, v * 100 / max)) + "%";
        line.children[2].textContent = (v >= 10 ? v.toFixed(0) : v.toFixed(1)) + "%";
        ratio.appendChild(line);
      });
      const note = document.createElement("p");
      note.className = "rbk-note";
      note.textContent = baker
        ? "Baker's %: each ingredient against the flours together (flours = 100%)."
        : "% of the batch by weight.";
      ratio.appendChild(note);
    });

    const rec = document.createElement("div");
    rec.className = "rbk-pane";
    const totals = [];
    function addTotal(rows, text) {
      const g = rows.filter(function (r) { return r._g; });
      if (g.length < 3) return;
      const p = document.createElement("p");
      p.className = "rbk-tot";
      p.innerHTML = text + "<b></b> g";
      rec.appendChild(p);
      totals.push({ el: p.querySelector("b"), rows: g });
    }
    const scale = document.createElement("div");
    scale.className = "rbk-scale";
    scale.innerHTML = '<span>Batch</span><button type="button" data-x="0.5" aria-pressed="false">½×</button><button type="button" data-x="1" aria-pressed="true">1×</button><button type="button" data-x="2" aria-pressed="false">2×</button>';
    rec.appendChild(scale);
    sections.forEach(function (s) {
      if (s.name) {
        const lab = document.createElement("p");
        lab.className = "rbk-s";
        lab.innerHTML = "<span></span>";
        lab.firstChild.textContent = s.name;
        rec.appendChild(lab);
      }
      s.rows.forEach(function (r) { rec.appendChild(r); });
      if (!split && groups.length > 1) addTotal(s.rows, "Total: ");
    });
    if (split || groups.length === 1) addTotal(all, "Batch total: ");
    const stepNote = document.createElement("p");
    stepNote.className = "rbk-note";
    stepNote.hidden = true;
    stepNote.textContent = "Amounts written in the steps below are for 1×.";
    rec.appendChild(stepNote);

    if (anyRatio) {
      const seg = document.createElement("div");
      seg.className = "rbk-seg";
      seg.innerHTML = '<button type="button" data-tab="rec" aria-pressed="true">Recipe</button><button type="button" data-tab="rat" aria-pressed="false">Ratios</button>';
      seg.addEventListener("click", function (e) {
        const b = e.target.closest("button");
        if (!b) return;
        const isRat = b.getAttribute("data-tab") === "rat";
        seg.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        rec.hidden = isRat;
        ratio.hidden = !isRat;
      });
      box.appendChild(seg);
    }
    box.appendChild(rec);
    box.appendChild(ratio);

    // The yellow button into the app. It replaces the older "Open in my app"
    // box, and keeps that box's link when the post has one.
    const old = card.querySelector(".recipe-app-cta");
    const oldLink = old && old.querySelector("a[href]");
    const slug = (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
    const inApp = !!oldLink;
    const go = document.createElement("a");
    go.className = "rbk-go";
    go.href = inApp ? oldLink.href : "https://kitchen.wassembakes.com/";
    go.target = "_blank";
    go.rel = "noopener";
    go.innerHTML = inApp
      ? "Open in my recipe builder &rarr;<small>Swap ingredients, see cost and nutrition</small>"
      : "Build your own in my recipe builder &rarr;<small>Ratios, cost and nutrition for any recipe</small>";
    go.addEventListener("click", function () {
      if (typeof window.gtag === "function") {
        window.gtag("event", "app_open_click", { recipe_slug: slug, link_url: go.href, placement: "recipe_builder_card" });
      }
    });
    box.appendChild(go);
    if (old) old.remove();

    function draw(x) {
      box.querySelectorAll(".rbk-q").forEach(function (s) { rbkDraw(s, x); });
      totals.forEach(function (t) {
        const sum = t.rows.reduce(function (n, r) { return n + r._g * x; }, 0);
        t.el.textContent = Math.round(sum).toLocaleString("en-US");
      });
      stepNote.hidden = x === 1;
    }
    scale.addEventListener("click", function (e) {
      const b = e.target.closest("button");
      if (!b) return;
      scale.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      draw(parseFloat(b.getAttribute("data-x")));
    });
    draw(1);

    // 5. Put it in the page and hide what it replaces.
    const firstSrc = groups[0].src[0];
    card.insertBefore(box, firstSrc);
    groups.forEach(function (g) { g.src.forEach(function (n) { n.classList.add("rbk-src"); }); });

    // Photo to the top, then title, tiles and the save row, as in the app.
    const hero = card.querySelector(".recipe-card-hero");
    const heroEl = hero ? hero.closest("picture") || hero : null;
    if (heroEl && heroEl.parentNode === card) {
      heroEl.classList.add("rbk-hero");
      card.insertBefore(heroEl, card.firstChild);
    }
    const meta = card.querySelector(".recipe-card-meta");
    const save = card.querySelector("[data-recipe-save]");
    if (meta && save && meta.parentNode === card) meta.insertAdjacentElement("afterend", save);
    if (meta) meta.setAttribute("data-n", String(meta.children.length));
    card.classList.add("rbk-on");
  }

  // Pinterest "Save" button on every post's hero photo (recipe or not), so any
  // post can be pinned straight from the top of the page.
  function wireHeroPin() {
    if (!CURRENT_SLUG) return;
    const img = document.querySelector("article.post img.post-hero");
    if (!img) return;
    const holder = img.closest("picture") || img;
    if (holder.parentElement.classList.contains("post-hero-wrap")) return;
    const wrap = document.createElement("div");
    wrap.className = "post-hero-wrap";
    holder.parentNode.insertBefore(wrap, holder);
    wrap.appendChild(holder);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hero-pin-btn";
    btn.setAttribute("aria-label", "Save to Pinterest");
    btn.innerHTML = PINTEREST_ICON + "<span>Save</span>";
    btn.addEventListener("click", function () {
      // The <img> src is always the JPEG (currentSrc may be AVIF/WebP, which Pinterest rejects).
      const src = (img.getAttribute("src") || "").replace(/-(480|800)w\./, "-1200w.");
      const title = (document.querySelector(".post-header h1") || {}).textContent || document.title;
      const pinUrl =
        "https://www.pinterest.com/pin/create/button/?url=" +
        encodeURIComponent(location.href.split("#")[0]) +
        "&media=" + encodeURIComponent(new URL(src, location.href).href) +
        "&description=" + encodeURIComponent(title.trim());
      window.open(pinUrl, "_blank", "noopener,noreferrer,width=750,height=600");
    });
    wrap.appendChild(btn);
  }

  // A search box in the top nav on every blog page, so a reader can jump to any
  // post from anywhere on the site — not just the blog index. Matches the
  // homepage nav search: all query words, any order; Enter goes to the top hit.
  function renderNavSearch(posts) {
    const nav = document.querySelector("nav");
    if (!nav || nav.querySelector(".nav-search")) return;
    const links = nav.querySelector(".nav-links");
    const right = document.createElement("div");
    right.className = "nav-right";
    const form = document.createElement("form");
    form.className = "nav-search";
    form.setAttribute("role", "search");
    form.setAttribute("autocomplete", "off");
    form.innerHTML =
      '<svg class="nav-search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M21 21l-4.3-4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input type="search" class="nav-search-input" placeholder="Search recipes, tips…" aria-label="Search the blog">' +
      '<div class="nav-search-results" hidden></div>';
    nav.appendChild(right);
    right.appendChild(form);
    if (links) right.appendChild(links);
    const input = form.querySelector(".nav-search-input");
    const box = form.querySelector(".nav-search-results");
    function run(q) {
      q = (q || "").trim().toLowerCase();
      if (!q) { box.hidden = true; box.innerHTML = ""; return; }
      const terms = q.split(/\s+/).filter(Boolean);
      const res = posts.filter((p) => {
        const hay = [p.title, p.excerpt, ...(p.tags || []), ...(p.recipeTags || [])].join(" ").toLowerCase();
        return terms.every((t) => hay.includes(t));
      }).slice(0, 6);
      box.innerHTML = res.length
        ? res.map((p) => '<a href="' + encodeURIComponent(p.slug) + '.html">' + escapeHtml(p.title) + "</a>").join("")
        : '<div class="nav-search-empty">No posts match “' + escapeHtml(q) + '”.</div>';
      box.hidden = false;
    }
    input.addEventListener("input", () => run(input.value));
    input.addEventListener("focus", () => { if (input.value.trim()) run(input.value); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) location.href = "/blog/?q=" + encodeURIComponent(q);
    });
    document.addEventListener("click", (e) => { if (!form.contains(e.target)) box.hidden = true; });
  }

  // In-post promos (Wassem, 2026-12-24): every post points readers to the
  // Baking School, the Recipe Builder and Sensible Bakery, spread through
  // the post. Small strips only, never inside the recipe card.
  function promoStrip(kind, label, text, href, linkText) {
    const el = document.createElement("aside");
    el.className = "post-promo post-promo-" + kind;
    el.innerHTML =
      '<span class="post-promo-label">' + label + "</span>" +
      '<p class="post-promo-text">' + text + "</p>" +
      '<a class="post-promo-link" href="' + href + '">' + linkText + " &rarr;</a>";
    el.querySelector("a").addEventListener("click", function () {
      if (typeof window.gtag === "function") {
        window.gtag("event", "post_promo_click", { promo: kind, link_url: href });
      }
    });
    return el;
  }

  function renderPostPromos() {
    const body = document.querySelector(".post .post-body");
    if (!body || body.querySelector(".post-promo")) return;
    const slug = (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
    const hasAppButton = APP_RECIPES.indexOf(slug) !== -1 || !!body.querySelector(".app-open");

    // Spots: section headings (h2, else h3) that sit directly in the body,
    // skipping the first one, plus the recipe card itself.
    let heads = Array.from(body.querySelectorAll(":scope > h2"));
    if (heads.length < 2) heads = Array.from(body.querySelectorAll(":scope > h2, :scope > h3"));
    let spots = heads.slice(1);
    const card = body.querySelector(":scope > .recipe-card");
    if (card && card.previousElementSibling) spots.push(card);
    spots = spots.filter((el, i, a) => a.indexOf(el) === i)
      .sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1));

    const school = promoStrip("school", "Baking School",
      "Learn why recipes work, one short lesson at a time.",
      "/guides/", "See the lessons");
    const app = hasAppButton ? null : promoStrip("app", "Free App",
      "Build your own recipe. See the ratios, scale any batch.",
      "/recipe-builder/", "Get the app");

    if (!spots.length) {
      // No headings: put them after the 2nd paragraph and near the end.
      const ps = Array.from(body.querySelectorAll(":scope > p"));
      if (ps.length >= 2) ps[1].insertAdjacentElement("afterend", school);
      else body.appendChild(school);
      if (app) body.appendChild(app);
    } else if (!app) {
      const at = spots[Math.floor((spots.length - 1) / 2)];
      at.insertAdjacentElement("beforebegin", school);
    } else if (spots.length === 1) {
      spots[0].insertAdjacentElement("beforebegin", school);
      body.appendChild(app);
    } else {
      spots[Math.floor((spots.length - 1) / 3)].insertAdjacentElement("beforebegin", school);
      let j = Math.floor((2 * (spots.length - 1)) / 3) || 1;
      if (j >= spots.length) j = spots.length - 1;
      spots[j].insertAdjacentElement("beforebegin", app);
    }

    // Sensible Bakery card at the end for posts that don't have one.
    const article = document.querySelector("article.post");
    if (article && !article.querySelector(".product-cta")) {
      let footer = article.querySelector(".post-footer");
      if (!footer) {
        footer = document.createElement("div");
        footer.className = "post-footer";
        article.appendChild(footer);
      }
      const cta = document.createElement("div");
      cta.className = "product-cta";
      cta.innerHTML =
        "<h3>Taste it in Action</h3>" +
        "<p>Wholesome vegan and gluten-free bakes, fresh from my bakery.</p>" +
        '<a class="btn" href="https://sensiblebakery.com/shop/?utm_source=wassembakes&amp;utm_medium=referral&amp;utm_campaign=blog-' +
        encodeURIComponent(slug) + '" target="_blank" rel="noopener">Shop my bakery &rarr;</a>';
      footer.insertAdjacentElement("afterbegin", cta);
    }
  }

  // The fixed nav wraps to 2-3 rows on phones (links + search box), so its
  // height varies. Publish it as --nav-h so page tops can clear it instead of
  // hiding under it.
  function syncNavHeight() {
    const nav = document.querySelector("nav");
    if (!nav) return;
    const set = () =>
      document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px");
    set();
    window.addEventListener("resize", set);
    if (window.ResizeObserver) new ResizeObserver(set).observe(nav);
  }

  async function init() {
    syncNavHeight();
    const posts = await loadPosts();
    renderNavSearch(posts);
    renderIndexList(posts);
    renderRecipesList(posts);
    renderSidebarLatest(posts);
    renderSidebarPromos();
    renderPostTags(posts);
    renderKeepReading(posts);
    wireNewsletterForm();
    wireRecipeMetaIcons();
    wireRecipeSave();
    wireRecipeBuilderCard();
    renderPostPromos();
    wireHeroPin();
    wireComments();
    embedYouTube();
    alignSidebarToTitle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
