#!/usr/bin/env python3
"""Brand product pages that are not Shopify feeds (currently Bullpadel). robots-checked, 3 s/request, cached, resumable.
Writes a feed-shaped file data/cache/raw/<brand>/page-001.json whose body_html holds ONLY the brand's 'Label: value'
spec lines (facts, with the page URL), so extract.py treats it like any other brand source.
Usage: python3 pipeline/brandpages.py [--refresh-sitemap]"""
import os, re, json, html, time, datetime, urllib.request, urllib.robotparser, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "RacketBriefResearchBot/0.1 (+personal research; low rate)"
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=40).read().decode("utf-8", "replace")
LABELS = ["Release", "Player level", "Playing style", "Shape", "Weight", "Profile", "Balance", "Touch", "Stiffness", "Inner composition", "Outer composition", "Rough finish", "Segment"]

def bullpadel():
    base = "https://www.bullpadel.com"; d = os.path.join(ROOT, "data", "cache", "brandpages", "bullpadel"); os.makedirs(d, exist_ok=True)
    rp = urllib.robotparser.RobotFileParser(); rp.parse(get(base + "/robots.txt").splitlines())
    sm = os.path.join(d, "sitemap-gb.xml")
    if not os.path.exists(sm) or "--refresh-sitemap" in sys.argv: open(sm, "w").write(get(base + "/1_gb_0_sitemap.xml"))
    urls = [u for u in re.findall(r"<loc><!\[CDATA\[([^\]]+)", open(sm).read()) if re.search(r"/gb/\d+-(pala|racket)-", u)]
    prods = []
    for u in urls:
        fn = os.path.join(d, re.sub(r"\W+", "_", u.split("/gb/")[1]) + ".html")
        if not os.path.exists(fn):
            if not rp.can_fetch(UA, u): continue
            try: open(fn, "w").write(get(u))
            except Exception as e: print("err", u, e); time.sleep(3); continue
            time.sleep(3)
        t = open(fn).read()
        h1 = re.findall(r"<h1[^>]*>(.*?)</h1>", t, re.S)
        if not h1: continue
        title = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", h1[0])).split())
        lines = [l.strip() for l in html.unescape(re.sub(r"<[^>]+>", "\n", re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", t, flags=re.S))).split("\n") if l.strip()]
        try: start = lines.index("Specifications")
        except ValueError: start = 0
        spec = {}
        for i in range(start, min(len(lines) - 1, start + 120)):
            if lines[i] in LABELS and lines[i] not in spec: spec[lines[i]] = lines[i + 1]
        body = []
        if "Shape" in spec: body.append(f"Shape: {spec['Shape']}")
        if "Weight" in spec: body.append(f"Weight: {spec['Weight'].replace('grs.', 'g')}")
        if "Profile" in spec: body.append(f"Thickness: {spec['Profile']} mm")
        if "Balance" in spec:
            m = re.search(r"(\d+(?:[.,]\d+)?)\s*cm", spec["Balance"])
            if m: body.append(f"Balance: {round(float(m.group(1).replace(',', '.')) * 10)} mm")
        if "Touch" in spec: body.append(f"Touch: {spec['Touch']}")
        if "Inner composition" in spec: body.append(f"Core: {spec['Inner composition']}")
        if "Outer composition" in spec: body.append(f"Face: {spec['Outer composition']}")
        if "Rough finish" in spec: body.append(f"Surface: rough {spec['Rough finish']}")
        if "Player level" in spec: body.append(f"Level: {spec['Player level']}")
        rel = spec.get("Release", "")
        if re.fullmatch(r"20\d\d", rel) and not re.search(r"\b20\d\d\b|\b\d\d$", title): title = f"{title} {rel}"
        img = re.findall(r'og:image" content="([^"]+)', t)
        prods.append({"title": title, "handle": u.split("/gb/")[1].replace(".html", ""), "vendor": "Bullpadel", "product_type": "Racket",
                      "tags": [f"year:{rel}"] if rel else [], "body_html": "<p>" + "</p><p>".join(html.escape(b) for b in body) + "</p>",
                      "variants": [], "images": [{"src": img[0]}] if img else [], "_url": u})
    out = os.path.join(ROOT, "data", "cache", "raw", "bullpadel"); os.makedirs(out, exist_ok=True)
    json.dump({"products": prods, "fetched_at": datetime.datetime.now().isoformat(timespec="seconds")}, open(os.path.join(out, "page-001.json"), "w"))
    print("bullpadel pages:", len(urls), "parsed products:", len(prods), "with shape:", sum("Shape:" in p["body_html"] for p in prods))

if __name__ == "__main__": bullpadel()
