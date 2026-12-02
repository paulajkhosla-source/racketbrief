#!/usr/bin/env python3
"""Real product photos, stored locally. Resumable, robots-checked, polite (1 s per image host request, 3 s for brand HTML sites).
Order: brand's own image -> retailer image. Each image gets a credit + source record in data/images/manifest.json.
White-background photos are cut out (background -> transparent), trimmed and centred on a square canvas; WebP 800 + 400.

Takedown / swap:
  data/images/takedown.json  {"rackets": ["<racket-id>", ...], "sources": ["<source-id>", ...]}  -> removed on next run
  data/images/overrides.json {"<racket-id>": {"url": "https://...", "credit": "...", "page": "https://..."}}  -> used first
Balls (--balls): same rules, catalogue data/catalogue/balls.json -> app/public/ball-images/, manifest data/images/balls-manifest.json,
  takedown.json {"balls": ["<ball-id>", ...]} (sources list applies too), overrides data/images/balls-overrides.json.
Usage: python3 pipeline/images.py [--balls] [--limit N] [--force ID]"""
import os, io, json, sys, time, datetime, hashlib, urllib.request, urllib.robotparser, urllib.parse, argparse
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "RacketBriefResearchBot/0.1 (+personal research; low rate)"
RAW = os.path.join(ROOT, "data", "cache", "images"); OUT = os.path.join(ROOT, "app", "public", "racket-images")
MAN = os.path.join(ROOT, "data", "images", "manifest.json")
KIND = "balls" if "--balls" in sys.argv else "rackets"
if KIND == "balls":
    OUT = os.path.join(ROOT, "app", "public", "ball-images"); MAN = os.path.join(ROOT, "data", "images", "balls-manifest.json")
SOURCES = {s["id"]: s for s in json.load(open(os.path.join(ROOT, "pipeline", "sources.json")))}
def jload(p, d):
    try: return json.load(open(p))
    except Exception: return d
robots = {}; last = {}
def allowed(u):
    pu = urllib.parse.urlsplit(u); host = f"{pu.scheme}://{pu.netloc}"
    if host not in robots:
        rp = urllib.robotparser.RobotFileParser()
        try: rp.parse(urllib.request.urlopen(urllib.request.Request(host + "/robots.txt", headers={"User-Agent": UA}), timeout=20).read().decode("utf-8", "replace").splitlines())
        except Exception: rp = None   # no robots file -> allowed
        robots[host] = rp
    rp = robots[host]
    return rp is None or rp.can_fetch(UA, u)
import threading
LOCK = threading.Lock()
def fetch(u):
    host = urllib.parse.urlsplit(u).netloc; gap = 3 if "bullpadel" in host else 0.4   # CDN hosts: <=2.5 req/s overall
    with LOCK:
        w = last.get(host, 0) + gap - time.time()
        last[host] = max(time.time(), last.get(host, 0) + gap)
    if w > 0: time.sleep(w)
    for attempt in (1, 2):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=30).read()
        except Exception:
            if attempt == 2: raise
            time.sleep(2)
def sized(u):
    if "/cdn/shop/" in u or "cdn.shopify.com" in u:
        return u + ("&" if "?" in u else "?") + "width=800"
    return u

def process(data):
    im = Image.open(io.BytesIO(data)); im.load(); im = im.convert("RGBA")
    if max(im.size) > 1000: im.thumbnail((1000, 1000))
    w, h = im.size
    arr = np.asarray(im).astype(np.int16)
    edge = np.concatenate([arr[0, :, :], arr[-1, :, :], arr[:, 0, :], arr[:, -1, :]])
    opaque = edge[edge[:, 3] > 20][:, :3]
    transparent_share = float((edge[:, 3] <= 20).mean())
    cut = False; white = 0.0
    if transparent_share > 0.9:
        cut = True; white = 1.0                     # already a cut-out
    elif len(opaque):
        bgc = np.median(opaque, axis=0)
        near = (np.abs(opaque - bgc).max(axis=1) < 22).mean()
        white = float(near)
        if near > 0.8 and bgc.min() > 190:          # plain light studio background
            dist = np.abs(arr[..., :3] - bgc).max(axis=2)
            g = Image.fromarray(np.where((dist < 24) | (arr[..., 3] < 20), 255, 0).astype(np.uint8), "L").copy()  # copy: fromarray images are read-only views
            for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
                if g.getpixel(seed) == 255: ImageDraw.floodfill(g, seed, 128)
            bg = g.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
            alpha = Image.eval(bg, lambda v: 255 - v)
            a0 = im.getchannel("A"); im.putalpha(Image.composite(alpha, Image.new("L", (w, h), 0), a0))
            # sanity: the subject must keep a reasonable share of the frame, otherwise keep the original tile
            kept = float((np.asarray(im.getchannel("A")) > 24).mean())
            if 0.04 < kept < 0.92: cut = True
            else: im.putalpha(a0)
    bbox = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox() if cut else (Image.new("RGB", im.size, (255, 255, 255)).getbbox())
    if bbox: im = im.crop(bbox)
    side = int(max(im.size) / 0.86)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0) if cut else (246, 245, 242, 255))
    canvas.paste(im, ((side - im.size[0]) // 2, (side - im.size[1]) // 2), im)
    return canvas, cut, white

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--limit", type=int, default=10 ** 6); ap.add_argument("--force", action="append", default=[]); ap.add_argument("--reprocess", action="store_true", help="rebuild all files from the local cache"); ap.add_argument("--balls", action="store_true", help="ball photos instead of rackets"); a = ap.parse_args()
    os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True); os.makedirs(os.path.dirname(MAN), exist_ok=True)
    cat = json.load(open(os.path.join(ROOT, "data", "catalogue", f"{KIND}.json")))[KIND]
    man = jload(MAN, {"images": {}}); td = jload(os.path.join(ROOT, "data", "images", "takedown.json"), {"rackets": [], "sources": []})
    ov = jload(os.path.join(ROOT, "data", "images", "overrides.json" if KIND == "rackets" else "balls-overrides.json"), {})
    ids = {r["id"] for r in cat}; n = 0
    if a.reprocess: man["images"] = {}
    for rid in list(man["images"]):           # takedowns and rackets no longer in the catalogue
        e = man["images"][rid]
        if rid in td.get(KIND, []) or e.get("source") in td.get("sources", []) or rid not in ids:
            for f in e.get("files", {}).values():
                fp = os.path.join(ROOT, "app", "public", f.lstrip("/"))
                if os.path.exists(fp): os.remove(fp)
            del man["images"][rid]
    todo = [r for r in cat if not (r["id"] in td.get(KIND, []) or (r["id"] in man["images"] and r["id"] not in a.force and not (r["id"] in ov and man["images"][r["id"]].get("source") != "override")))][: a.limit]
    print("to fetch:", len(todo), flush=True)
    def work(r):
        rid = r["id"]
        cands = ([dict(src=ov[rid]["url"], source="override", kind="override", page=ov[rid].get("page"), credit=ov[rid].get("credit"))] if rid in ov else []) + \
                [c for c in r.get("imageCandidates", []) if c["source"] not in td.get("sources", [])]
        for c in cands:
            u = sized(c["src"])
            with LOCK: ok = allowed(u)
            if not ok: continue
            key = hashlib.sha1(u.encode()).hexdigest()[:16]; rawf = os.path.join(RAW, key)
            try:
                data = open(rawf, "rb").read() if os.path.exists(rawf) else fetch(u)
                if not os.path.exists(rawf): open(rawf, "wb").write(data)
                img, cut, white = process(data)
            except Exception as e:
                print("  fail", rid, c["source"], str(e)[:80], flush=True); continue
            files = {}
            for size in (800, 400):
                fn = f"{rid}-{size}.webp"; img.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, fn), "WEBP", quality=82, method=4)
                files[str(size)] = f"/{'racket' if KIND == 'rackets' else 'ball'}-images/{fn}"
            s = SOURCES.get(c["source"], {})
            entry = dict(files=files, cutout=cut, source=c["source"], sourceName=(s.get("name", c["source"]).replace(" (brand, UK store)", "").replace(" (brand)", "")),
                         kind=c["kind"], rightsHolder=r["brand"], credit=c.get("credit") or f"Image: {r['brand']}" + ("" if c["kind"] == "brand" else f", via {s.get('name', c['source'])}"),
                         imageUrl=c["src"], page=c.get("page"), fetched=datetime.date.today().isoformat(),
                         licence="not licensed for publication: local preview only; needs brand/retailer permission or an affiliate-feed licence before launch")
            with LOCK:
                man["images"][rid] = entry
                if len(man["images"]) % 25 == 0:
                    print("  images", len(man["images"]), flush=True); json.dump(man, open(MAN, "w"), indent=0)
            return
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(4) as ex: list(ex.map(work, todo))
    man["generated"] = datetime.datetime.now().isoformat(timespec="seconds")
    man["coverage"] = round(100 * len(man["images"]) / max(1, len(cat)), 1)
    json.dump(man, open(MAN, "w"), indent=0)
    print("done; images:", len(man["images"]), "of", len(cat), f"({man['coverage']}%)")

if __name__ == "__main__": main()
