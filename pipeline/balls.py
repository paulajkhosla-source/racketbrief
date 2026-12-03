#!/usr/bin/env python3
"""Padel balls: normalise cached feeds (+ Bullpadel's own ball pages) into a sourced ball catalogue.
Input : data/cache/raw/<source>/page-*.json (fetch.py already caches every product in each terms-OK feed)
        data/cache/brandpages/bullpadel-balls/*.html (fetched here: robots-checked, 3 s/request, cached; --refresh to refetch)
        data/balls/evidence.json (independent tests, entered by hand from the cited source)
Output: data/catalogue/balls.json, data/catalogue/balls-report.json
Rules : same as extract.py. A value is set only when a source's own words state it; each keeps source, url, date,
        confidence and the raw words; disagreeing sources are kept as `conflict`; unknown stays null.
        Pack sizes come from the listing's own title/option words; if title and URL disagree the option is dropped.
Usage : python3 pipeline/balls.py [--refresh]"""
import json, glob, os, re, html, collections, datetime, time, sys, urllib.request, urllib.robotparser
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import extract as X
ROOT = X.ROOT; RAW = X.RAW; OUT = X.OUT; SOURCES = X.SOURCES; norm = X.norm
UA = "RacketBriefResearchBot/0.1 (+personal research; low rate)"
BP_DIR = os.path.join(ROOT, "data", "cache", "brandpages", "bullpadel-balls")
EVIDENCE = os.path.join(ROOT, "data", "balls", "evidence.json")
GBP = X.GBP_SOURCES
EXTRA_BRANDS = {"rs": "RS", "robin soderling": "RS", "lok": "Lok", "pallap": "Pallap", "oxdog": "Oxdog", "stiga": "Stiga"}

# ---------- which products are padel balls ----------
BALL_TYPES = re.compile(r"^(padel balls|pelotas|bolas|balls)$", re.I)
NOT_BALL = re.compile(r"beach|tennis|squash|pickleball|mini|bucket|pressuri[sz]er|tubo plus|collector|keyring|basket|cart|pick-?up|stage|bag|hopper|protector|tape", re.I)
def is_ball(src, p):
    t = p.get("title") or ""
    if len(t.strip()) < 4 or NOT_BALL.search(t): return False
    if BALL_TYPES.match((p.get("product_type") or "").strip()): return True
    if src == "wilson" and re.search(r"\bpadel (speed )?ball\b", t, re.I): return True
    if src == "cortapadel" and re.search(r"\bpadel balls\b", t, re.I): return True
    return False

def brand_of(p):
    v = norm(p.get("vendor") or "").strip()
    if v in EXTRA_BRANDS: return EXTRA_BRANDS[v]
    b = X.brand_of(p)
    return EXTRA_BRANDS.get(norm(b), b)

# ---------- model names ----------
PACK_WORDS = r"\b(pack|packs|can|cans|tube|tubes|tin|canister|pot|pott|bote|botes|pelotas?|bolas?|balls?|padel|padle|pádel|paddle|of|de|with|each|box|cajon|cajón|drawer|case|containers?|dozen|single|set|3pet|units?|x\d+|\d+x\d+|\d+|-ball|ball-|fip)\b"
ALIASES = {  # brand -> [(regex on cleaned name, canonical model)] most specific first
 "NOX": [(r"nerbo\s*(\+|plus)?\s*speed", "Nerbo+ Speed"), (r"nerbo", "Nerbo"), (r"pro titanium", "Pro Titanium")],
 "Siux": [(r"neo\s*(s|speed)\b", "Neo Speed"), (r"\bneo\b", "Neo")],
 "HEAD": [(r"pro\s*s\s*(\+|plus)?", "Pro S+"), (r"pro\s*(\+|plus)", "Pro+"), (r"\bone\b", "One"), (r"\bteam\b", "Team")],
 "Bullpadel": [(r"next\s*pro", "FIP Next Pro"), (r"\bnext\b", "FIP Next"), (r"premium\s*pro", "Premium Pro")],
 "Wilson": [(r"premier.*speed", "Premier Speed"), (r"\bpremier\b", "Premier"), (r"x3\s*speed", "X3 Speed"), (r"x3\s*performance", "X3 Performance"), (r"\bx3\b", "X3")],
 "Adidas": [(r"world cup\s*speed\s*rx", "World Cup Speed RX"), (r"speed\s*rx", "Speed RX")],
 "Dunlop": [(r"\bpro\b", "Pro"), (r"\bfort\b", "Fort"), (r"\bteam\b", "Team"), (r"\bmatch\b", "Match"), (r"\beco\b", "Eco")],
 "Babolat": [(r"\bcourt\b", "Court"), (r"\bace\b", "Ace")],
 "Tecnifibre": [(r"x\s*-?\s*one", "X-One"), (r"\bteam\b", "Team")],
 "Pallap": [(r"competition", "Competition")],
 "Oxdog": [(r"boost\s*(\+|plus)\s*speed", "Boost+ Speed"), (r"\bboost\b", "Boost")],
 "RS": [(r"champions?\s*choice", "Champions Choice"), (r"padel tour x|tour x", "Padel Tour X")],
 "The Padel Ball Co": [(r"", "Padel Balls")],  # own-brand single product, titled "Padel Balls X 3"
 "Stiga": [(r"\bace\b", "Ace")], "Lok": [(r"\bfresh\b", "Fresh")],
}
def model_of(brand, p):
    t = norm(p["title"]).replace("|", " ")
    t = re.sub(r"\(.*?\)", " ", t)
    for b in [norm(brand)] + [k for k, v in list(X.BRANDS.items()) + list(EXTRA_BRANDS.items()) if v == brand]:
        t = re.sub(r"\b" + re.escape(b) + r"\b", " ", t)
    t = re.sub(r"\brobin soderling\b|\bsoderling\b", " ", t)
    stripped = " ".join(re.sub(PACK_WORDS, " ", t).split())
    for rx, name in ALIASES.get(brand, []):
        if re.search(rx, stripped): return name
    rest = " ".join(w for w in re.sub(PACK_WORDS, " ", t).replace("+", " + ").split() if w not in ("the", "and", "a", "in", "this", "bundle", "-"))
    return rest.title().replace(" + ", "+ ").strip() or "Padel Balls"

# ---------- pack sizes ----------
def _count(s):
    """(cans, ballsPerCan, balls) stated by one string, or None. Spanish and English shop wording."""
    s = norm(s).replace("-", " ")
    w = {"one": 1, "two": 2, "three": 3, "four": 4, "single": 1}
    s = re.sub(r"\b(one|two|three|four)\b", lambda m: str(w[m.group(1)]), s)
    m = re.search(r"(\d+)\s*dozen", s)
    if m: return (None, None, 12 * int(m.group(1)))
    if re.search(r"\bdozen\b", s) and not re.search(r"\d+\s*tubes?\)", s): return (None, None, 12)
    m = re.search(r"(?:box|cajon|case|pack)\s*(?:of\s*)?(\d+)\s+(?:(?!balls\b|pelotas\b|bolas\b|of\b|de\b)[a-z+]+\s+){0,5}?(?:cans?|botes?|containers?|tubes?|tube of|ball tubes|x)\b.*?(?:with|of|de)?\s*(\d)\s*(?:padel\s*)?(?:balls?|pelotas?|bolas?)", s)
    if m: return (int(m.group(1)), int(m.group(2)), int(m.group(1)) * int(m.group(2)))
    m = re.search(r"pack\s*(\d+)\s*botes\s*(?:de\s*)?(\d)\s*(?:pelotas|bolas)", s)
    if m: return (int(m.group(1)), int(m.group(2)), int(m.group(1)) * int(m.group(2)))
    m = re.search(r"(?:box|case|cajon|drawer)\s*(?:of\s*)?(\d+)\b", s) or re.search(r"(\d+)\s+(?:(?!balls?\b|pelotas?\b|bolas?\b|of\b|de\b)[a-z+]+\s+){0,4}?(?:x\s*)?(?:cans?|botes?|tubes?|packs?|containers?)\b", s) or re.search(r"(\d+)\s*(?:x\s*)?(?:cans?|botes?|tubes?|packs?|containers?)\b", s)
    cans = int(m.group(1)) if m else None
    m2 = re.search(r"(?:of|de)\s*\b(\d)\s*(?:padel\s*)?(?:balls?|pelotas?|bolas?)|\b(\d)\s*(?:padel\s*)?(?:balls?|pelotas?|bolas?)\s*(?:can|tube|tin|canister|pot|bote)|\b(\d)\s*(?:padel\s*)?balls?\s*each|cans? with (\d)\b|(?:containers?|cans?|botes?|tubes?) (?:of|de) (\d)\b", s)
    per = int(next(g for g in m2.groups() if g)) if m2 else None
    if cans is None and re.search(r"\b(bote|can|tube|tin|canister|pot)\b", s) and not re.search(r"\b(pack|box|case|cajon|drawer)\b", s): cans = 1
    if re.search(r"\b(drawer|cajon)\b", s) and cans is None:
        m3 = re.search(r"x\s*(\d{2})\b", s); cans = int(m3.group(1)) if m3 else None
    if cans is None and per is None: return None
    return (cans, per, cans * per if cans and per else None)

VARIANT_CANS = [(r"single tube|1 pack\b", 1), (r"dozen \((\d+) tubes?\)", None), (r"box \((\d+) tubes?\)", None), (r"(\d+) packs?\b", None)]
def pack_of(src, p, v):
    """Pack for one variant. Title words + option words; the URL handle is a cross-check."""
    vt = (v.get("title") or "").strip()
    vt = "" if vt.lower() in ("default title", "") or re.fullmatch(r"[A-Za-z /]+", vt) and not re.search(r"tube|pack|dozen|box", vt, re.I) else vt
    title = p["title"]
    cans = per = balls = None
    if vt:
        low = vt.lower()
        m = re.search(r"\((\d+) tubes?\)", low) or re.search(r"^(\d+) packs?\b", low)
        if re.search(r"single tube|^1 pack\b", low): cans = 1
        elif m: cans = int(m.group(1))
        if "dozen" in low: balls = 12
    if src == "thepadelballco":  # variants "1 Tube - £5.99", "3 for £15.75 (£5.25 per Tube)"; title "Padel Balls X 3" and handle "3-padel-balls" state 3 balls per tube
        m = re.match(r"(\d+)(?: tubes?\b| for\b)", vt.lower())
        if m and re.search(r"\bx 3$", title.lower()):
            return dict(cans=int(m.group(1)), ballsPerCan=3, balls=3 * int(m.group(1))), None
    t = _count(title)
    if t:
        tc, tp, tb = t
        if cans is None and not vt: cans = tc
        per = tp
        if balls is None and tb and not vt: balls = tb
    hd = _count(p.get("handle", "").replace("-", " "))
    if src == "everythingpadel" and re.search(r"-x(\d)$", p.get("handle", "")): per = per or int(re.search(r"-x(\d)$", p["handle"]).group(1))
    if t and hd and not vt:
        # cross-check: a title and a URL that state different counts -> unclear, drop
        if (t[0] and hd[0] and t[0] != hd[0]) or (t[1] and hd[1] and t[1] != hd[1]): return None, "title and URL disagree on pack size"
    if per is None and re.search(r"each can includes 3|each can includes three", X.text_of(p, src), re.I): per = 3
    if cans and per and balls is None: balls = cans * per
    if balls and per and cans is None and balls % per == 0: cans = balls // per
    if cans is None and balls is None: return None, "pack size not stated"
    return dict(cans=cans, ballsPerCan=per, balls=balls), None

# ---------- spec extractors: (value, raw words) or (None, None) ----------
def sentences(txt):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\s+\.\s+|\s*[•🎾🔥📦]\s*", txt) if s.strip()]

def label(txt, name):
    """Value after a 'Label:' in flattened shop text, up to the next 'Label:' or sentence end."""
    m = re.search(r"\b" + name + r"\s*:\s*(.{2,120}?)(?=\s+[A-Z][A-Za-z]+(?: [a-z]+){0,4}\s*:|\s\.\s|\.\s|$)", txt)
    return m.group(1).strip() if m else None

NEG = re.compile(r"\b(no|not|ni|sin|ninguna|isn'?t|aren'?t|never|nunca|any|all|every)\b", re.I)
def x_type(p, txt):
    cv = label(txt, "Core")
    if cv and re.search(r"pressuri[sz]ed", cv, re.I) and not NEG.search(cv): return "pressurised", "Core: " + cv
    for s in sentences(txt):
        if NEG.search(s): continue
        m = re.search(r"pressureless|non-pressuri[sz]ed|sin presi[oó]n", s, re.I)
        if m: return "pressureless", s[:160]
        m = re.search(r"pressuri[sz]ed (?:rubber )?core|core[^.]{0,25}pressuri[sz]ed|n[uú]cleo de goma presurizad|^pressuri[sz]ed\b|Type:\s*pressuri[sz]ed", s, re.I)
        if m: return "pressurised", s[:160]
    return None, None

def x_pressure(p, txt):
    v = label(txt, "Internal pressure")
    return (v, "Internal pressure: " + v) if v else (None, None)

SPEED_RULES = [  # (regex, tier) on description text
 (r"^(fast) padel ball", "fast"), (r"^(medium-speed) padel ball", "medium"), (r"^(slow) padel ball", "slow"),
 (r"fast but not too fast", "medium"),
 (r"optimi[sz]ed for slower conditions|designed to accelerate the play|juego m[aá]s r[aá]pido|maximum[- ]speed", "fast"),
 (r"optimi[sz]ed for faster conditions|designed to slow down the play", "slow"),
]
def x_speed(p, txt):
    t = txt.strip()
    for rx, tier in SPEED_RULES:
        m = re.search(r"[^.]{0,50}" + rx + r"[^.]{0,50}" if not rx.startswith("^") else rx + r"[^.🎾]{0,30}", t, re.I)
        if m: return tier, m.group(0).strip()
    if re.search(r"\bspeed\b", p["title"], re.I) and not re.search(r"speed\s*rx", p["title"], re.I):
        return "fast", f"model name: {p['title']}"
    if re.search(r"\bcontrol\b", p["title"], re.I): return "slow", f"model name: {p['title']}"
    return None, None

def x_rating(label):
    def f(p, txt):
        m = re.search(label + r":\s*(\d{1,2})\b", txt)
        return (int(m.group(1)), m.group(0)) if m and int(m.group(1)) <= 10 else (None, None)
    return f

APPROVALS = [
 (r"\bFIP\b|International Padel Federation|Federaci[oó]n Internacional de P[aá]del", "FIP"),
 (r"Premier Padel", "Premier Padel"),
 (r"A1 Padel", "A1 Padel"),
 (r"Spanish Padel Federation|Federaci[oó]n Espa[nñ]ola de P[aá]del", "FEP (Spanish federation)"),
 (r"\bFFT\b|F[ée]d[ée]ration Fran[cç]aise de Tennis", "FFT (French federation)"),
 (r"World Padel Tour", "World Padel Tour (historic)"),
]
APPROVE_WORD = re.compile(r"approv|homolog|official|oficial|certif", re.I)
OTHER_MODELS = re.compile(r"FIP Next|Next Pro|Nerbo|Pro Titanium|Premier Padel (?:Speed )?Ball", re.I)
def x_approvals(p, txt, model=""):
    """Approval named in the model title, a brand 'Official product:' line, or a shop sentence that says approved/official
    for THIS ball (no negation, no other model named)."""
    found, raws = [], []
    def add(name, raw):
        if name not in found: found.append(name); raws.append(raw[:120])
    if re.search(r"\bFIP\b", p["title"]): add("FIP", "title: " + p["title"])
    op = label(txt, "Official product")
    if op:
        for rx, name in APPROVALS:
            if re.search(rx, op): add(name, "Official product: " + op)
    cert = label(txt, "Certifications")
    for s in ([cert] if cert else []) + sentences(txt):
        if not APPROVE_WORD.search(s) or NEG.search(s): continue
        for rx, name in APPROVALS:
            m = re.search(rx, s, 0 if name == "FIP" else re.I)
            if not m: continue
            if name == "Premier Padel" and not re.search(r"official balls? of (?:many events on )?(?:the )?Premier Padel|official ball of Premier Padel|Premier Padel\s+circuit", s, re.I): continue
            if name == "World Padel Tour (historic)" and not re.search(r"official ball of (?:the )?World Padel Tour|oficial (?:de la FIP y )?del World Padel Tour", s, re.I): continue
            om = OTHER_MODELS.search(s)
            if om and om.group(0).lower() not in (model.lower() + " " + p["title"].lower()): continue
            add(name, s)
    return (sorted(found), " | ".join(raws)[:240]) if found else (None, None)

def x_felt(p, txt):
    lv = label(txt, "Felt material") or label(txt, "Felt")
    srcs = ([lv] if lv else [])
    for s in srcs + [m.group(0) for m in re.finditer(r"[^.]{0,60}\b(felt|fieltro|cloth)\b", txt, re.I)]:
        low = s.lower()
        nat, syn = bool(re.search(r"natural|wool|lana", low)), bool(re.search(r"synthetic|sint[eé]tic|nylon", low))
        if "dura" in low and "weave" in low: return "Dura-Weave", s.strip()
        if nat and syn: return "natural + synthetic blend", s.strip()
        if nat: return "natural", s.strip()
        if syn: return "synthetic", s.strip()
    return None, None

def x_core(p, txt):
    lv = label(txt, "Core")
    if lv and re.search(r"rubber|caucho|goma", lv, re.I): return lv.lower().rstrip(". "), "Core: " + lv
    m = re.search(r"[^.]{0,30}\b((?:high[- ]density |natural )?rubber core|core (?:made )?(?:of|from) [^.]{0,30}rubber)[^.]{0,10}", txt, re.I)
    if m: return m.group(1).strip().lower(), m.group(0).strip()
    return None, None

def x_altitude(p, txt):
    m = re.search(r"Playing condition:\s*(High and low altitude|High altitude|Low altitude)", txt)
    if m: return {"High and low altitude": "high and low", "High altitude": "high", "Low altitude": "low"}[m.group(1)], m.group(0)
    m = re.search(r"[^.]{0,60}\b(high(?:er)?|low(?:er)?)\s+altitudes?\b[^.]{0,30}", txt, re.I)
    if m: return ("high" if m.group(1).lower().startswith("high") else "low"), m.group(0).strip()
    return None, None

def x_conditions(p, txt):
    m = re.search(r"[^.]{0,90}\b(cold|hot|humid|damp|dry climates|slower court|faster court|faster conditions|slower conditions|high temperatures|colder courts)\b[^.]{0,90}", txt, re.I)
    return (m.group(0).strip()[:200], m.group(0).strip()[:200]) if m else (None, None)

def x_per_can(p, txt):
    c = _count(p["title"])
    if c and c[1]: return c[1], p["title"]
    m = re.search(r"each can includes (three|3) balls", txt, re.I)
    if m: return 3, m.group(0)
    if re.search(r"-x(\d)$", p.get("handle", "")): return int(p["handle"][-1]), "listing URL: " + p["handle"]
    return None, None

DUR = re.compile(r"durab|long[- ]lasting|last(?:s|ing)? longer|pressure for longer|pressure loss|hard[- ]wearing|lifespan|resistencia|durabilidad|high resistance|maintain(?:s|ing)? (?:its|their) performance|match after match", re.I)
def claims(r):
    out = []
    for s in sentences(r["txt"]):
        if DUR.search(s) and 12 < len(s) < 260 and not re.search(r"^(Speed|Control|Durability):", s):
            out.append(s)
    return out[:3]

FIELDS = {"type": x_type, "pressure": x_pressure, "speedCategory": x_speed, "speedRating": x_rating("Speed"), "durabilityRating": x_rating("Durability"),
          "controlRating": x_rating("Control"), "approvals": x_approvals, "felt": x_felt, "core": x_core, "altitude": x_altitude,
          "conditions": x_conditions, "ballsPerCan": x_per_can}

# ---------- Bullpadel's own ball pages (brand facts) ----------
def bullpadel_rows():
    os.makedirs(BP_DIR, exist_ok=True)
    sm = os.path.join(ROOT, "data", "cache", "brandpages", "bullpadel", "sitemap-gb.xml")
    if not os.path.exists(sm): return []
    urls = [u for u in re.findall(r"<loc><!\[CDATA\[([^\]]+)", open(sm).read()) if re.search(r"/gb/\d+-(pelotas|balls-pot)-bullpadel", u)]
    rp = None; prods = []
    for u in urls:
        fn = os.path.join(BP_DIR, u.split("/gb/")[1])
        if not os.path.exists(fn) or "--refresh" in sys.argv:
            if rp is None:
                rp = urllib.robotparser.RobotFileParser()
                rp.parse(urllib.request.urlopen(urllib.request.Request("https://www.bullpadel.com/robots.txt", headers={"User-Agent": UA}), timeout=20).read().decode("utf-8", "replace").splitlines())
            if not rp.can_fetch(UA, u): continue
            try: open(fn, "w").write(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=40).read().decode("utf-8", "replace"))
            except Exception as e: print("  bullpadel ball page error", u, e); continue
            time.sleep(3)
        raw = open(fn).read()
        t = re.sub(r"<(script|style|noscript)[^>]*>.*?</\1>", " ", raw, flags=re.S | re.I)
        t = re.sub(r"<br\s*/?>|</(p|li|div|tr|td|th|h\d|span|dt|dd)>", "\n", t, flags=re.I)
        lines = [" ".join(l.split()) for l in html.unescape(re.sub(r"<[^>]+>", " ", t)).split("\n") if l.strip()]
        try: i = lines.index("Specifications")
        except ValueError: continue
        j = lines.index("Product Details", i) if "Product Details" in lines[i:] else i + 40
        block = lines[i:j]
        keep = [l for l in block if re.match(r"(Control|Speed|Durability): \d+$", l)]
        if "Playing condition" in block: keep.append("Playing condition: " + block[block.index("Playing condition") + 1])
        if "Official product" in block: keep.append("Official product: " + block[block.index("Official product") + 1])
        desc = block[block.index("Description") + 1:] if "Description" in block else []
        h1 = re.findall(r"<h1[^>]*>(.*?)</h1>", raw, re.S)
        title = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", h1[0])).split()) if h1 else u
        img = re.findall(r'og:image" content="([^"]+)', raw)
        body = " . ".join(keep) + " . " + " ".join(desc)
        prods.append({"title": title, "handle": u.split("/gb/")[1].replace(".html", ""), "vendor": "Bullpadel", "product_type": "Balls",
                      "body_html": html.escape(body), "variants": [], "images": [{"src": img[0]}] if img else [], "_url": u,
                      "_date": datetime.date.fromtimestamp(os.path.getmtime(fn)).isoformat()})
    return prods

# ---------- build ----------
def main():
    rows, dropped = [], []
    feeds = []
    for sid, s in SOURCES.items():
        for f in sorted(glob.glob(os.path.join(RAW, sid, "page-*.json"))):
            d = json.load(open(f)); date = d.get("fetched_at", "")[:10]
            for p in d.get("products", []): feeds.append((sid, s, p, date))
    if "bullpadel" in SOURCES:
        for p in bullpadel_rows(): feeds.append(("bullpadel", SOURCES["bullpadel"], p, p["_date"]))
    for sid, s, p, date in feeds:
        if not is_ball(sid, p): continue
        X.CUR_SRC[0] = sid
        txt = X.text_of(p, sid)
        if p.get("_url"): txt = html.unescape(txt)
        brand = brand_of(p); model = model_of(brand, p)
        if model == "Padel Balls" and re.search(r"\bbox\b|\(\d+x\d\)", p["title"], re.I):
            dropped.append(dict(source=sid, title=p["title"], reason="model not named")); continue
        prefix = "/en-gb" if sid in ("padelmarket", "wilson") else "/en" if sid in ("nox", "siux") else ""
        url = p.get("_url") or f"{s['base']}{prefix}/products/{p['handle']}"
        rows.append(dict(src=sid, kind=s["kind"], p=p, txt=txt, brand=brand, model=model, url=url, date=date))
    groups = collections.defaultdict(list)
    for r in rows: groups[(r["brand"], r["model"])].append(r)
    tests = json.load(open(EVIDENCE))["tests"] if os.path.exists(EVIDENCE) else []
    balls = []
    for (brand, model), rs in groups.items():
        rs.sort(key=lambda r: (r["kind"] != "brand", r["src"]))
        specs = {}
        for fld, fn in FIELDS.items():
            vals = []
            for r in rs:
                v, raw = fn(r["p"], r["txt"], model) if fld == "approvals" else fn(r["p"], r["txt"])
                if v is not None: vals.append((v, raw, r))
            if fld == "approvals":   # union across sources; keep the first source per approval
                allv = sorted({a for v, _, _ in vals for a in v})
                m = X.merge(vals[:1]) if vals else X.merge([])
                if vals: m["value"] = allv; m["raw"] = " | ".join(raw for _, raw, _ in vals)[:240]; m.pop("conflict", None)
                specs[fld] = m
            else:
                specs[fld] = X.merge(vals)
        specs["rebound"] = X.merge([]); specs["composition"] = X.merge([])  # not published by any source read so far
        clm, seenc = [], set()
        for r in rs:
            for c in claims(r):
                k = c.lower()[:80]
                if k in seenc: continue
                seenc.add(k); clm.append(dict(text=c, source=r["src"], url=r["url"], checked=r["date"], confidence="published" if r["kind"] == "brand" else "retailer"))
        prices = []
        for r in rs:
            gbp = r["src"] in GBP
            for v in r["p"].get("variants") or []:
                pk, why = pack_of(r["src"], r["p"], v)
                price = float(v["price"])
                if pk is None:
                    dropped.append(dict(source=r["src"], title=r["p"]["title"], option=v.get("title"), reason=why))
                    pk = dict(cans=None, ballsPerCan=None, balls=None, note=why)
                prices.append(dict(retailer=SOURCES[r["src"]]["name"].replace(" (brand)", ""), retailerId=r["src"], priceGbp=price if gbp else None, priceRaw=price,
                                   currency="GBP" if gbp else SOURCES[r["src"]].get("currency", "EUR"), inStock=bool(v.get("available")), url=r["url"], checked=r["date"],
                                   shipsFrom=SOURCES[r["src"]].get("ships_from", "unknown") if gbp else "unknown", pack=(v.get("title") if (v.get("title") or "").lower() != "default title" else None),
                                   cans=pk["cans"], ballsPerCan=pk["ballsPerCan"], balls=pk["balls"], packNote=pk.get("note"),
                                   perCanGbp=round(price / pk["cans"], 2) if gbp and pk["cans"] else None,
                                   perBallGbp=round(price / pk["balls"], 3) if gbp and pk["balls"] else None))
        prices.sort(key=lambda x: (x["priceGbp"] is None, not x["inStock"], x["perBallGbp"] if x["perBallGbp"] is not None else 99, x["priceRaw"]))
        IMG_ORDER = ["nox", "siux", "wilson", "bullpadel", "pdhsports", "everythingpadel", "cortapadel", "padelmarket"]
        cands = []
        for r in sorted(rs, key=lambda r: IMG_ORDER.index(r["src"]) if r["src"] in IMG_ORDER else 99):
            for im in (r["p"].get("images") or [])[:1]:
                u = im.get("src") if isinstance(im, dict) else im
                if u: cands.append(dict(src=("https:" + u) if u.startswith("//") else u, source=r["src"], kind=r["kind"], page=r["url"], checked=r["date"]))
        bid = re.sub(r"[^a-z0-9]+", "-", f"{norm(brand)} {norm(model)}").strip("-")
        if model.endswith("+"): bid += "-plus"
        lab = []
        for t in tests:
            for tested, mid in t.get("matches", {}).items():
                if mid == bid:
                    lab.append(dict(testId=t["id"], publisher=t["publisher"], lab=t["lab"], url=t["url"], tableUrl=t.get("tableUrl"), published=t["published"],
                                    accessed=t["accessed"], testedAs=tested, caveat=t.get("caveat"), method=t.get("method"), **t["results"][tested]))
        years = sorted({int(m.group(1)) for r in rs for m in [re.search(r"\b(20(1[8-9]|2[0-9]))\b", r["p"]["title"] + " " + r["p"].get("handle", ""))] if m})
        balls.append(dict(id=bid, brand=brand, model=model, year=years[-1] if len(years) == 1 else None, titleSeen=sorted({r["p"]["title"] for r in rs}),
                          imageUrl=cands[0]["src"] if cands else None, imageCandidates=cands, specs=specs, durabilityClaims=clm, lab=lab,
                          prices=prices, sources=sorted({r["src"] for r in rs})))
    balls.sort(key=lambda b: (b["brand"], b["model"]))
    assert len({b["id"] for b in balls}) == len(balls), "duplicate ball ids"
    gen = datetime.date.today().isoformat()
    json.dump({"generatedAt": gen, "sample": False, "balls": balls}, open(os.path.join(OUT, "balls.json"), "w"), ensure_ascii=False, indent=0)
    report(balls, rows, dropped, gen)

def report(balls, rows, dropped, gen):
    n = len(balls) or 1
    pct = lambda f: round(100 * sum(1 for b in balls if f(b)) / n, 1)
    uk = [p for b in balls for p in b["prices"] if p["priceGbp"] is not None]
    rep = dict(generatedAt=gen, balls=len(balls), brands=len({b["brand"] for b in balls}), byBrand=dict(collections.Counter(b["brand"] for b in balls).most_common()),
               sourceListings=len(rows), ukListings=len({p["url"] for p in uk}), ukPriceOptions=len(uk),
               knownPct=dict(speedCategory=pct(lambda b: b["specs"]["speedCategory"]["value"] or b["specs"]["speedRating"]["value"] is not None or b["lab"]),
                             type=pct(lambda b: b["specs"]["type"]["value"]), approvals=pct(lambda b: b["specs"]["approvals"]["value"]),
                             durabilityEvidence=pct(lambda b: b["durabilityClaims"] or b["lab"] or b["specs"]["durabilityRating"]["value"] is not None),
                             independentTest=pct(lambda b: b["lab"]), felt=pct(lambda b: b["specs"]["felt"]["value"]), core=pct(lambda b: b["specs"]["core"]["value"]),
                             altitude=pct(lambda b: b["specs"]["altitude"]["value"]), ballsPerCan=pct(lambda b: b["specs"]["ballsPerCan"]["value"]),
                             ukInStockPrice=pct(lambda b: any(p["priceGbp"] and p["inStock"] for p in b["prices"])),
                             ukInStockPerBall=pct(lambda b: any(p["perBallGbp"] and p["inStock"] for p in b["prices"]))),
               withUkInStockPrice=sum(1 for b in balls if any(p["priceGbp"] and p["inStock"] for p in b["prices"])),
               droppedOptions=dropped)
    json.dump(rep, open(os.path.join(OUT, "balls-report.json"), "w"), indent=1, ensure_ascii=False)
    print(json.dumps({k: v for k, v in rep.items() if k != "droppedOptions"}, indent=1)); print("dropped options:", len(dropped))

if __name__ == "__main__": main()
