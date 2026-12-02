#!/usr/bin/env python3
"""Check robots.txt (for our UA) and look for anti-scraping clauses in a site's terms/legal pages. Saves terms text to data/cache/terms/."""
import sys, re, html, time, urllib.request, urllib.robotparser, urllib.parse, os
UA = "RacketBriefResearchBot/0.1 (+personal research; low rate)"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "cache", "terms")
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA, "Accept-Language": "en-GB,en"}), timeout=25).read().decode("utf-8", "replace")
for base, sample in [a.split("|") for a in sys.argv[1:]]:
    rp = urllib.robotparser.RobotFileParser()
    try: rp.parse(get(base + "/robots.txt").splitlines()); rob = "allowed" if rp.can_fetch(UA, base + sample) else "DISALLOWED"
    except Exception as e: rob = "robots err " + str(e)[:40]
    try: home = get(base + "/")
    except Exception as e: print(base, rob, "home err", str(e)[:60]); continue
    links = sorted({urllib.parse.urljoin(base + "/", m) for m in re.findall(r'href="([^"]+)"', home) if re.search(r"term|condic|legal|aviso|cgv|conditions", m, re.I)})[:6]
    hits = []; seen = []
    for l in links:
        try: t = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", get(l), flags=re.S))).split())
        except Exception: continue
        seen.append(l); open(os.path.join(OUT, re.sub(r"\W+", "_", l)[:120] + ".txt"), "w").write(l + "\n" + t)
        for m in re.finditer(r"scrap|crawl|spider|robot|automated|automatic(o|a)? |data mining|extracci[oó]n|extraer|reutiliza|harvest|text and data", t, re.I):
            hits.append(t[max(0, m.start() - 140): m.end() + 140])
        time.sleep(2)
    print("==", base, "| robots for", sample, ":", rob, "| terms pages:", seen)
    for h in hits[:4]: print("   >>", h)
    time.sleep(2)
