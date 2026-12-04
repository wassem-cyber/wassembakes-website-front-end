#!/usr/bin/env python3
"""Write the post list into blog/index.html and blog/recipes.html as plain HTML
(crawlers and visitors without JS see every post; blog.js replaces it on load),
and rebuild sitemap.xml. Run from the repo root after editing blog/posts.json:
    python3 .claude/skills/blog-post/prerender.py
"""
import json, re, html, os, datetime, glob
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
posts = json.load(open(os.path.join(ROOT, "blog/posts.json"), encoding="utf-8"))
esc = lambda s: html.escape(s or "", quote=True)

def card(p):
    img = ""
    if p.get("image"):
        im = p["image"]; dot = im.rfind(".")
        base = re.sub(r"-(480|800|1200)w$", "", im[:dot]); ext = im[dot:]
        srcset = ", ".join(f"images/{base}-{w}w{ext} {w}w" for w in (480, 800, 1200))
        img = (f'<div class="post-card-image"><img src="images/{base}-800w{ext}" srcset="{srcset}" '
               f'sizes="(max-width: 600px) 100vw, 400px" alt="{esc(p["title"])}" loading="lazy" decoding="async"></div>')
    return (f'<li class="post-card{"" if p.get("image") else " no-image"}"><a href="{esc(p["slug"])}">{img}'
            f'<div class="post-card-content"><div class="post-card-date">{esc(p.get("dateDisplay"))}</div>'
            f'<h2>{esc(p["title"])}</h2><p class="post-card-excerpt">{esc(p.get("excerpt"))}</p></div></a></li>')

def inject(path, items):
    f = os.path.join(ROOT, path); s = open(f, encoding="utf-8").read()
    block = ("<!-- static-posts:start -->\n<ul class=\"posts\">\n" + "\n".join(card(p) for p in items)
             + "\n</ul>\n<!-- static-posts:end -->")
    if "<!-- static-posts:start -->" in s:
        s = re.sub(r"<!-- static-posts:start -->[\s\S]*?<!-- static-posts:end -->", lambda m: block, s)
    else:
        s = s.replace('<ul class="posts"><li class="posts-empty">Loading…</li></ul>', block, 1)
    open(f, "w", encoding="utf-8").write(s)

inject("blog/index.html", posts)
inject("blog/recipes.html", [p for p in posts if "Recipes" in (p.get("tags") or [])])

# sitemap: every indexable page, minus noindex pages
today = datetime.date.today().isoformat()
dates = {p["slug"]: p.get("date", today) for p in posts}
urls = []
for f in sorted(glob.glob(os.path.join(ROOT, "**/*.html"), recursive=True)):
    rel = os.path.relpath(f, ROOT)
    if rel.startswith((".", "_")) or "/src/" in rel: continue
    s = open(f, encoding="utf-8").read()
    if re.search(r'<meta[^>]+name="robots"[^>]+noindex', s): continue
    path = "/" + re.sub(r"index\.html$", "", rel)
    path = re.sub(r"\.html$", "", path)
    slug = path.rsplit("/", 1)[-1]
    urls.append((path, dates.get(slug, datetime.date.fromtimestamp(os.path.getmtime(f)).isoformat())))
urls.sort(key=lambda u: (u[0].count("/"), u[0]))
xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
xml += [f"  <url>\n    <loc>https://wassembakes.com{u}</loc>\n    <lastmod>{d}</lastmod>\n  </url>" for u, d in urls]
xml.append("</urlset>")
open(os.path.join(ROOT, "sitemap.xml"), "w").write("\n".join(xml) + "\n")
print(f"{len(posts)} posts pre-rendered, {len(urls)} sitemap URLs")
