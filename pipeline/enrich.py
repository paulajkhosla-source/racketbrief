#!/usr/bin/env python3
"""Resumable enrichment: fetch the public product page for racket listings whose feed text lacks a weight or
balance, keep ONLY 'Label: value' spec lines (no marketing copy, no images), cache them as .txt.
robots.txt is checked per host; one request every 3 s; already-cached pages are skipped.
Usage: python3 pipeline/enrich.py [--limit N] [--only SOURCE]"""
import json, os, sys, re, time, html, urllib.request, urllib.robotparser, argparse, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import extract as X
ROOT = X.ROOT; PAGES = os.path.join(ROOT, "data", "cache", "pages")
UA = "RacketBriefResearchBot/0.1 (+personal research; low rate)"
LABEL = re.compile(r"^(weight|peso|head shape|racket shape|shape|forma|balance|level|nivel|player level|core|rubber|goma|núcleo|nucleo|face|faces|surface|hitting surface|finish|acabado|caras|feel|touch|hardness|dureza|tacto|thickness|profile|perfil|frame|marco|material|composition)\s*[:\-–]\s*\S.{0,80}$", re.I)

def visible_lines(raw):
    t = re.sub(r"<(script|style|noscript)[^>]*>.*?</\1>", " ", raw, flags=re.S | re.I)
    t = re.sub(r"<br\s*/?>|</(p|li|div|tr|td|th|h\d|span|dt|dd)>", "\n", t, flags=re.I)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t))
    return [" ".join(l.split()) for l in t.split("\n") if l.strip()]

def spec_lines(raw):
    lines = visible_lines(raw); out = []
    for i, l in enumerate(lines):
        if LABEL.match(l): out.append(l)
        elif re.fullmatch(r"(weight|head shape|shape|balance|level|core|face|surface|feel|hardness|thickness)", l, re.I) and i + 1 < len(lines) and len(lines[i + 1]) < 60:
            out.append(f"{l}: {lines[i + 1]}")
    seen = []; [seen.append(x) for x in out if x not in seen]
    return seen[:40]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--limit", type=int, default=100000); ap.add_argument("--only"); ap.add_argument("--brands", action="store_true", help="fetch every brand-feed racket page (specs on the brand's own page)"); a = ap.parse_args()
    # Only rackets whose MERGED record still lacks weight or balance; one listing per racket, best spec-block source first.
    cat = json.load(open(os.path.join(ROOT, "data", "catalogue", "rackets.json")))["rackets"]
    need = {}
    # gaps worth a product-page visit; each run visits ONE not-yet-cached listing per racket (re-run to go deeper)
    PREF = [s for s in ["everythingpadel", "cortapadel", "padelmarket", "pdhsports", "nox", "siux", "wilson"] if s in X.SOURCES]
    for r in cat:
        sp = r["specs"]
        gaps = [sp["weightMin"]["value"] is None, sp["balance"]["value"] is None, sp["core"]["value"] in (None, "eva", "foam"),
                sp["statedFeel"]["value"] is None, sp["carbonK"]["value"] is None and sp["face"]["value"] != "fibreglass", sp["thicknessMm"]["value"] is None]
        if not any(gaps): continue
        urls = {pr["retailerId"]: pr["url"] for pr in r["prices"]}
        for sid in PREF:
            if sid not in urls: continue
            h = urls[sid].split("?")[0].rstrip("/").split("/products/")[-1]
            if os.path.exists(os.path.join(PAGES, sid, h + ".txt")): continue
            need[h + "|" + sid] = r["id"]; break
    todo = []
    for sid, s in X.SOURCES.items():
        if a.only and sid != a.only: continue
        import glob
        for f in sorted(glob.glob(os.path.join(X.RAW, sid, "page-*.json"))):
            for p in json.load(open(f)).get("products", []):
                if not X.is_racket(sid, p): continue
                txt = X.text_of(p, sid)
                if X.x_weight(p, txt)[0] and X.x_balance(p, txt)[0] and False: continue
                prefix = "/en-gb" if sid in ("padelmarket", "wilson") else "/en" if sid in ("nox", "siux") else ""
                if (a.brands and s["kind"] == "brand" and s.get("fetcher") != "brandpages") or p["handle"] + "|" + sid in need: todo.append((sid, s["base"], prefix + "/products/" + p["handle"], p["handle"]))
    print("to enrich:", len(todo), flush=True)
    robots = {}; done = 0
    for sid, base, path, handle in todo:
        fn = os.path.join(PAGES, sid, handle + ".txt")
        if os.path.exists(fn): continue
        if done >= a.limit: break
        if base not in robots:
            rp = urllib.robotparser.RobotFileParser()
            try:
                rp.parse(urllib.request.urlopen(urllib.request.Request(base + "/robots.txt", headers={"User-Agent": UA}), timeout=20).read().decode("utf-8", "replace").splitlines())
            except Exception: rp = None
            robots[base] = rp
        rp = robots[base]
        if rp is None or not (rp.can_fetch(UA, base + path) and rp.can_fetch("*", base + path)):
            continue
        try:
            raw = urllib.request.urlopen(urllib.request.Request(base + path, headers={"User-Agent": UA}), timeout=40).read().decode("utf-8", "replace")
            lines = spec_lines(raw)
        except Exception as e:
            print("  err", sid, handle, e, flush=True); time.sleep(3); continue
        os.makedirs(os.path.dirname(fn), exist_ok=True)
        open(fn, "w").write(f"# {base}{path}\n# fetched {datetime.date.today().isoformat()}\n" + "\n".join(lines) + "\n")
        done += 1
        if done % 25 == 0: print("  fetched", done, flush=True)
        time.sleep(3)
    print("done", done, flush=True)

if __name__ == "__main__": main()
