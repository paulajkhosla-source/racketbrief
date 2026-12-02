#!/usr/bin/env python3
"""Polite, resumable fetcher for public Shopify product feeds (/products.json).
- Checks robots.txt for each host (urllib.robotparser) before fetching.
- One request every DELAY seconds per host, identifies itself.
- Caches every page under data/cache/raw/<host>/ with fetch date; re-runs reuse cache
  unless --refresh. Resumable: stops a host at the first empty page.
"""
import json, os, sys, time, urllib.request, urllib.robotparser, datetime, argparse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "data", "cache", "raw")
UA = "RacketBriefResearchBot/0.1 (+personal research; low rate; contact via site owner)"
DELAY = 3.0
SOURCES = [s for s in json.load(open(os.path.join(ROOT, "pipeline", "sources.json"))) if s.get("terms_ok", True)]

def robots_ok(base, path):
    rp = urllib.robotparser.RobotFileParser()
    rp.set_url(base + "/robots.txt")
    try:
        req = urllib.request.Request(base + "/robots.txt", headers={"User-Agent": UA})
        rp.parse(urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "replace").splitlines())
    except Exception as e:
        print("  robots.txt unreadable, skipping host:", e); return False
    return rp.can_fetch(UA, base + path) and rp.can_fetch("*", base + path)

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read()

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--refresh", action="store_true"); ap.add_argument("--only")
    a = ap.parse_args()
    for s in SOURCES:
        if a.only and s["id"] != a.only: continue
        if s.get("fetcher") == "brandpages": continue  # handled by pipeline/brandpages.py
        base = s["base"]; path = s["path"]
        hdir = os.path.join(CACHE, s["id"]); os.makedirs(hdir, exist_ok=True)
        print(f"== {s['id']} {base}{path}")
        if not robots_ok(base, path):
            print("  blocked by robots.txt -> skipped"); json.dump({"blocked": True}, open(os.path.join(hdir, "_robots_blocked.json"), "w")); continue
        page = 1
        while page < 60:
            fn = os.path.join(hdir, f"page-{page:03d}.json")
            if os.path.exists(fn) and not a.refresh:
                d = json.load(open(fn))
            else:
                url = f"{base}{path}?limit=250&page={page}"
                try: raw = get(url)
                except Exception as e: print("  error", url, e); break
                d = {"url": url, "fetched_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
                     "products": json.loads(raw).get("products", [])}
                json.dump(d, open(fn, "w")); time.sleep(DELAY)
            n = len(d["products"]); print(f"  page {page}: {n}")
            if n == 0: break
            page += 1

if __name__ == "__main__": main()
