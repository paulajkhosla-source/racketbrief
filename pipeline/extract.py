#!/usr/bin/env python3
"""Normalise cached feeds into a sourced racket catalogue.
Input : data/cache/raw/<source>/page-*.json  (from fetch.py)
Output: data/catalogue/rackets.json, data/catalogue/report.json
Rules : a spec is only set when a source's own words state it. Each value keeps source, url, date and the
        raw words. Disagreeing sources are kept as `conflict`. Unknown stays null. Brand sites outrank retailers.
"""
import json, glob, os, re, html, unicodedata, collections, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "cache", "raw")
OUT = os.path.join(ROOT, "data", "catalogue")
SOURCES = {s["id"]: s for s in json.load(open(os.path.join(ROOT, "pipeline", "sources.json"))) if s.get("terms_ok", True)}
GBP_SOURCES = {"pdhsports", "everythingpadel", "expresspadel", "padelmarket", "padelhq", "cortapadel", "wilson", "thepadelballco"}  # padelmarket: /en-gb market prices (spot-checked vs page)

BRANDS = {  # vendor/title token -> display brand
 "wilson sporting goods": "Wilson",
 "nox": "NOX", "siux": "Siux", "siux padel": "Siux", "siux pádel": "Siux", "head": "HEAD", "adidas": "Adidas", "bullpadel": "Bullpadel",
 "babolat": "Babolat", "starvie": "StarVie", "star vie": "StarVie", "wilson": "Wilson", "dunlop": "Dunlop", "tecnifibre": "Tecnifibre",
 "oxdog": "Oxdog", "royal padel": "Royal Padel", "black crown": "Black Crown", "vibor-a": "Vibor-A", "vibora": "Vibor-A", "kuikma": "Kuikma",
 "drop shot": "Drop Shot", "varlion": "Varlion", "joma": "Joma", "pallap": "Pallap", "lok": "Lok", "karakal": "Karakal", "stiga": "Stiga",
 "kombat": "Kombat", "y1": "Y1", "hirostar": "Hirostar", "teddy padel": "Teddy Padel", "volt": "Volt", "lacoste": "Lacoste",
 "padelized": "Padelized", "zylo": "Zylo", "macron": "Macron", "serve": "Serve", "padelsmith": "Padelsmith", "vibepadel": "Vibepadel",
 "enebe": "Enebe", "akkeron": "Akkeron", "orygen": "Orygen", "wingpadel": "Wingpadel", "slazenger": "Slazenger", "puma": "Puma", "asics": "Asics",
 "prince": "Prince", "mizuno": "Mizuno", "j'hayber": "J'hayber", "jhayber": "J'hayber", "sane": "Sane", "aero star": "Aero Star", "cartri": "Cartri",
}
PLAYERS = ["agustin tapia","juan lebron","ale galan","alejandro galan","paquito navarro","juan tello","fede chingotto","federico chingotto","franco stupaczuk",
 "stupa","coki nieto","ari sanchez","ariana sanchez","paula josemaria","arturo coello","coello","martin di nenno","di nenno","delfi brea","bea gonzalez",
 "tino libaak","libaak","leo augsburger","augsburger","sofia araujo","aranzazu osoro","miguel lamperti","lamperti","aimar goni","edu alonso","momo gonzalez",
 "alex ruiz","marta ortega","martita ortega","gemma triay","claudia fernandez","jon sanz","pablo cardona","maxi arce","alejandra salazar","ale salazar",
 "javi garrido","mike yanguas","fernando belasteguin","bela","sanyo gutierrez","tolito aguirre","lucas campagnolo","jessica castello","victoria iglesias",
 "augstin","agustin","tapia","lebron","galan","chingotto","navarro","tello","nieto","josemaria","brea","osoro","triay","araujo","sanz","yanguas","garrido"]
STOP = {"padel","racket","racquet","raquette","pala","paddle","by","the","de","and","with","y","new","bat","edition"}
RACKET_RE = re.compile(r"pala|racket|racquet|paddle", re.I)
EXCLUDE_RE = re.compile(r"\b(bag|paletero|cover|funda|protector|grip|overgrip|pickleball|beach|tennis|squash|mochila|backpack|t-?shirt|camiseta|tester|demo|second[- ]hand|used|pack|bundle|set of|sleeve|ball|shoe|zapatilla|string|keyring|llavero|mini|replica|gift card|voucher|frame protector|wristband|cap|visor|towel|bottle|kit)\b", re.I)

def norm(s): return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
PAGES = os.path.join(ROOT, "data", "cache", "pages")
CUR_SRC = [None]
def text_of(p, src=None):
    b = html.unescape(re.sub(r"<[^>]+>", "\n", p.get("body_html") or ""))
    body = " ".join(b.split())
    src = src or CUR_SRC[0]
    fn = os.path.join(PAGES, src or "-", p.get("handle", "") + ".txt")
    if src and os.path.exists(fn):
        lines = [l.strip() for l in open(fn) if l.strip() and not l.startswith("#")]
        if lines: body = " . ".join(lines) + " . " + body
    return body

def is_racket(src, p):
    t = p["title"] + " " + (p.get("product_type") or "")
    if not RACKET_RE.search(t) and src not in ("nox", "starvie"): return False
    if src == "nox" and p.get("product_type") != "Palas": return False
    if src == "starvie" and p.get("product_type") != "Pala de pádel": return False
    if src == "siux" and p.get("product_type") not in ("PADDLE RACKETS", "PADEL RACKETS"): return False
    if src == "pdhsports" and p.get("product_type") != "Padel Rackets": return False
    if src == "everythingpadel" and p.get("product_type") not in ("Padel Rackets",): return False
    if src == "padelmarket" and p.get("product_type") != "Palas": return False
    if src == "padelhq" and p.get("product_type") != "Rackets": return False
    if src == "bullpadel" and not re.match(r"(racket|pala) bullpadel\b", p["title"], re.I): return False
    if src == "wilson" and not re.search(r"padel racket", p["title"], re.I): return False
    if EXCLUDE_RE.search(norm(p["title"])): return False
    return True

def brand_of(p):
    v = norm(p.get("vendor") or "").strip()
    if v in BRANDS: return BRANDS[v]
    t = norm(p["title"])
    for k in sorted(BRANDS, key=len, reverse=True):
        if re.search(r"\b" + re.escape(k) + r"\b", t): return BRANDS[k]
    return (p.get("vendor") or "Unknown").strip().title()

def year_of(p, txt):
    t = norm(p["title"])
    m = re.search(r"\b(20(1[8-9]|2[0-9]))\b", t)
    if m: return int(m.group(1)), "title"
    m = re.search(r"\b(2[3-8])\b\s*(\(|$|padel|racket|woman|women|w\b|pala)", t)
    if m: return 2000 + int(m.group(1)), "title"
    for tg in p.get("tags") or []:
        m = re.search(r"(coleccion|collection|year)[:_ -]?(20(2[0-9]))", norm(tg))
        if m: return int(m.group(2)), "tag"
        if re.fullmatch(r"20(2[3-8])", tg.strip()): return int(tg.strip()), "tag"
    return None, None

COLOURS = set("black white blue red green yellow pink orange lime purple grey gray silver gold bronze navy turquoise coral fuchsia violet beige mint teal crest".split())
def r_score(disp):
    # prefer names carrying the canonical prefix/material words, then the shorter (fewer shop extras)
    return sum(w in disp.split() for w in ("AT10", "Alum", "EA10", "ML10"))
def model_key(brand, p, year):
    t = norm(p["title"])
    t = re.sub(r"\(.*?\)", " ", t)
    for b in [norm(brand)] + [k for k, v in BRANDS.items() if v == brand]: t = re.sub(r"\b" + re.escape(b) + r"\b", " ", t)
    t = re.sub(r"\b(20[12][0-9])\b", " ", t)
    t = re.sub(r"\bby\b.*$", " ", t)
    for pl in sorted(PLAYERS, key=len, reverse=True): t = re.sub(r"\b" + re.escape(pl) + r"\b", " ", t)
    t = re.sub(r"(?<!\d)\.|\.(?!\d)", " ", t)
    t = re.sub(r"[^a-z0-9+. ]", " ", t)
    t = re.sub(r"\b([a-z]{1,3}) (\d{3})\b", r"\1\2", t)
    t = re.sub(r"\b(\d+)k\b", r"\1k", t)
    SYN = {"xtreme": "xtrem", "extrem": "xtrem", "extreme": "xtrem", "ultralight": "ultra light", "jr": "junior", "lite": "light", "hybird": "hybrid", "ctrl": "control", "attk": "attack", "hyb": "hybrid", "cmf": "comfort", "ctr": "control", "pwr": "power", "w": "woman", "women": "woman", "womens": "woman"}
    t = " ".join(SYN.get(w, w) for w in t.split())
    toks = [w for w in t.split() if w not in STOP and w not in ("luxury", "exclusive", "edition", "ed", "limited", "ltd", "unisex") and w not in COLOURS]
    if toks and toks[0] == "x": toks = toks[1:]   # "Babolat x Lamborghini" collab marker
    disp_toks = list(toks)
    # documented synonyms only (same racket named two ways by different shops)
    toks = ["mexico" if w == "mx" and brand == "Bullpadel" else w for w in toks]
    if brand == "NOX":
        if "genius" in toks: toks = [w for w in toks if w != "at10"]       # 2027 shops drop the AT10 prefix
        if "ventus" in toks: toks = [w for w in toks if w != "ea10"]
        if "cup" in toks and "pro" in toks: toks = [w for w in toks if w != "ml10"]
        toks = [w for w in toks if w != "alum"]                              # "18K" vs "18K Alum": NOX's own name includes Alum
    toks = [w for w in toks if w != "zinedine"]
    seen_ = set(); toks = [w for w in toks if not (w in seen_ or seen_.add(w))]
    if year and toks and toks[-1] == str(year)[2:]: toks = toks[:-1]
    toks = [w for w in toks if not (re.fullmatch(r"2[3-8]", w) and year and w == str(year)[2:])]
    display = " ".join(w for w in disp_toks if not (year and w == str(year)[2:])).upper().replace("ALUM", "Alum")
    return " ".join(sorted(toks)), display

def audience_of(p, txt):
    t = norm(p["title"] + " " + " ".join(p.get("tags") or []))
    if re.search(r"\b(junior|jr|kids?|nino|nina|infantil|boy|girl)\b", t): return "junior"
    if re.search(r"\b(women'?s?|woman|womens|mujer|w)\b|\bwomen\b", norm(p["title"])): return "women"
    return "unisex"

def windows(txt, words, width=90):
    out = []
    for m in re.finditer(words, txt, re.I):
        out.append(txt[max(0, m.start() - width): m.end() + width])
    return out

# ---------- field extractors: return (value, raw) or (None, None)
def x_shape(p, txt):
    tags = [norm(t) for t in p.get("tags") or []]
    T = norm(txt)
    m = re.search(r"(?:head shape|racket shape|shape|forma|format)\s*[:\-]\s*(round|teardrop|tear drop|drop|diamond|hybrid|redonda|lagrima|diamante|hibrida)", T)
    cand = m.group(1) if m else None
    raw = m.group(0) if m else None
    if not cand:
        for t in tags:
            mm = re.fullmatch(r"(?:forma:|shape[_:]?)?(round|teardrop|diamond|hybrid|redonda|lagrima|diamante|hibrida)", t)
            if mm: cand, raw = mm.group(1), "tag:" + t; break
    if not cand:
        mm = re.search(r"\b(round|teardrop|tear-drop|diamond|hybrid|redonda|lagrima|diamante|hibrida)[- ](?:shape|shaped|format|head|mould|frame|racket)|(?:forma|formato) (redonda|lagrima|diamante|hibrida)|shape[^.]{0,20}?\b(round|teardrop|diamond|hybrid)\b", T)
        if mm: cand = next(g for g in mm.groups() if g); raw = mm.group(0)
    if not cand: return None, None
    c = cand.replace(" ", "").replace("-", "")
    v = {"round": "round", "redonda": "round", "teardrop": "teardrop", "drop": "teardrop", "lagrima": "teardrop", "diamond": "diamond", "diamante": "diamond", "hybrid": "hybrid", "hibrida": "hybrid"}[c]
    return v, raw

def x_weight(p, txt):
    T = norm(txt + " " + p["title"])
    m = re.search(r"\b(3[0-9]{2})\s*(?:g|gr|grams)?\s*(?:-|–|to|/|a)\s*(3[0-9]{2})\s*(?:g|gr|grams|gramos)\b", T)
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        if 300 <= a <= b <= 400 and b - a <= 30: return (a, b), m.group(0)
    m = re.search(r"(?:weight|peso)\s*[:\-]?\s*(?:approx\.?|approximately|around|aprox\.?)?\s*(3[0-9]{2})\s*(?:g|gr|grams|gramos)\b|\b(3[0-9]{2})\s*(?:g|gr|grams|gramos)\b", T)
    if m:
        w = int(m.group(1) or m.group(2))
        if 300 <= w <= 400: return (w, w), m.group(0)
    return None, None

def x_balance(p, txt):
    T = norm(txt)
    tags = [norm(t) for t in p.get("tags") or []]
    m = re.search(r"balance\s*[:\-]?\s*(?:approx\.?|approximately|around|aprox\.?)?\s*(2[4-9][0-9]|2[4-9](?:[.,][0-9])?)\s*(mm|cm)", T)
    if m:
        n = float(m.group(1).replace(",", ".")); mm_ = n * 10 if m.group(2) == "cm" else n
        if 240 <= mm_ <= 290:
            band = "low" if mm_ < 255 else "medium" if mm_ <= 264 else "mid_high" if mm_ <= 269 else "high"
            return band, m.group(0)
    pats = [(r"(medium[- ]high|mid[- ]high|medio[- ]alto|media[- ]alta|medium to high)\s*balance|balance\s*[:\-]?\s*(medium[- ]high|mid[- ]high|medio[- ]alto|media[- ]alta)", "mid_high"),
            (r"(high|head[- ]heavy|alto|elevated|top)[- ]balance|balance\s*[:\-]?\s*(high|alto|head[- ]heavy)|head[- ]heavy|balance alto", "high"),
            (r"(low|handle[- ]heavy|bajo|head[- ]light)[- ]balance|balance\s*[:\-]?\s*(low|bajo|head[- ]light|handle)|head[- ]light|balance bajo", "low"),
            (r"(medium|mid|even|balanced|neutral|medio|neutro|intermediate|centred|centered)[- ]balance|balance\s*[:\-]?\s*(medium|mid|even|neutral|medio|neutro|balanced)|balance medio", "medium")]
    for rx, band in pats:
        m = re.search(rx, T)
        if m: return band, m.group(0)
    for t in tags:
        if re.search(r"(high|alto)[ -]?balance", t): return "high", "tag:" + t
        if re.search(r"(even|medium|medio)[ -]?balance", t): return "medium", "tag:" + t
        if re.search(r"(low|bajo)[ -]?balance", t): return "low", "tag:" + t
    return None, None

def x_face(p, txt):
    T = norm(txt + " " + p["title"])
    ctx = " ".join(windows(T, r"\b(face|faces|surface|hitting|caras|cara|plano|planos|fibers?|fibres?)\b", 70)) or T
    k = re.search(r"\b(3|6|12|15|16|18|24)\s?k\b", T)
    kval = int(k.group(1)) if k else None
    alu = re.search(r"alumini[sz]ed|aluminium|aluminum|\balum\b|aluminizado", T)
    glass = re.search(r"fibre ?glass|fiber ?glass|glass ?fib|fibra de vidrio|\bglass\b|vidrio|soft fiber|fibrix", ctx)
    carbon = re.search(r"carbon|carbono|graphene|grafeno|textreme|tricarbon", ctx)
    if glass and carbon and re.search(r"hybrid|combination|combina|mix|carbon/glass|carbon and (fibre|fiber)glass|glass and carbon", ctx): return ("hybrid", kval), "carbon + fibreglass"
    if carbon or kval:
        if glass and not kval and not re.search(r"carbon (face|faces|surface)|(face|faces|surface)s? (in|of|made of|with)? ?[0-9a-z ]{0,12}carbon", ctx): return ("fibreglass", None), glass.group(0) + " (carbon frame)"
        return ("aluminised_carbon" if alu else "carbon", kval), (alu.group(0) + " " if alu else "") + (k.group(0) if k else carbon.group(0))
    if glass: return ("fibreglass", None), glass.group(0)
    return None, None

def x_core(p, txt):
    T = norm(txt)
    pats = [
     (r"multi[- ]?eva|multilayer|multi[- ]layer|multicapa|\bmld\b|dual[- ]density|dual foam|two densities|double density|tri[- ]layer|three layers of eva|combines? (two|2) (types of )?(eva|rubber)", "eva_multi"),
     (r"(soft|low[- ]density|blanda|soft performance|hr3 soft|eva soft|supersoft|super soft|comfort)\s*(eva|rubber|goma|core)|eva\s*(soft|blanda)|soft eva|black eva soft|eva soft", "eva_soft"),
     (r"(hard|high[- ]density|dura|high memory|firm|rigid)\s*(eva|rubber|goma)|eva\s*(hard|dura|high density)|hard eva|media[- ]dura|medium[- ]hard", "eva_firm"),
     (r"(medium|mid|intermediate|media)[- ]?(density|densiry)?\s*(eva|rubber|goma)|eva\s*(medium|media)|soft energy|m-?eva balance|densidad media", "eva_medium"),
     (r"soft (pe |polyethylene )?foam|foam soft|espuma (blanda|suave)|low[- ]density foam", "foam_soft"),
     (r"\bfoam\b|espuma|infinergy", "foam"),
     (r"\beva\b|\bgoma\b|rubber core", "eva")]
    for rx, v in pats:
        m = re.search(rx, T)
        if m:
            raw = m.group(0)
            if v == "eva_firm" and re.search(r"media[- ]dura|medium[- ]hard", raw): v = "eva_firm"
            return v, raw
    return None, None

def x_surface(p, txt):
    T = norm(txt + " " + " ".join(p.get("tags") or []))
    ctx = " ".join(windows(T, r"\b(surface|finish|face|faces|texture|textured|acabado|superficie|rough|rugos\w*|sand\w*|grit|grain|3d|spin)\b", 60))
    if re.search(r"sand|silica|arena|grit|sandblast|abrasive", ctx): return "rough_sand", "sand/grit finish"
    m = re.search(r"\b3d\b|rough|rugos\w*|textur\w*|relief|relieve|grain|spin blade|top ?spin|spin surface|tacky", ctx)
    if m: return "rough_3d", m.group(0)
    m = re.search(r"smooth (surface|face|finish)|(surface|face|finish)\s*[:\-]?\s*smooth|\blisa\b|\bsmooth\b", T)
    if m: return "smooth", m.group(0)
    return None, None

def x_level(p, txt):
    order = ["beginner", "intermediate", "advanced", "pro"]
    found = []
    tags = [norm(t) for t in p.get("tags") or []]
    for t in tags:
        for w, v in [("beginner", "beginner"), ("iniciacion", "beginner"), ("intermediate", "intermediate"), ("intermedio", "intermediate"), ("advanced", "advanced"), ("avanzado", "advanced"), ("expert", "pro"), ("profesional", "pro"), ("professional", "pro"), ("competition", "advanced")]:
            if re.search(r"\b" + w + r"\b", t): found.append(v)
    T = norm(txt)
    m = re.search(r"(?:level|ability|nivel|player level)\s*[:\-]\s*(beginner|intermediate|advanced|expert|professional|pro|iniciacion|intermedio|avanzado|profesional)", T)
    if m:
        w = m.group(1); v = {"iniciacion": "beginner", "intermedio": "intermediate", "avanzado": "advanced", "profesional": "pro", "professional": "pro", "expert": "pro"}.get(w, w)
        return v, m.group(0)
    if found: return max(found, key=order.index), "tags:" + ",".join(sorted(set(found)))
    return None, None

def x_feel(p, txt):
    T = norm(txt)
    m = re.search(r"(?:feel|touch|hardness|tacto|dureza)\s*[:\-]\s*(intermediate\s*/\s*soft|intermediate\s*/\s*hard|soft\s*/\s*intermediate|hard\s*/\s*intermediate|intermediate|soft|medium[- ]soft|medium[- ]hard|medium|hard|firm|blando|medio|duro)", T)
    if m:
        w = m.group(1)
        v = "soft" if w in ("soft", "blando") else "hard" if w in ("hard", "firm", "duro") else "medium"
        return v, m.group(0)
    m = re.search(r"(\d{1,2})\s*/\s*10\s*(?:feel|touch|hardness|tacto)|(?:feel|touch|hardness|dureza|tacto)\s*[:\-]?\s*(?:of)?\s*\(?(\d{1,2})\s*/\s*10", T)
    if m:
        n = int(m.group(1) or m.group(2))
        if 1 <= n <= 10: return ("soft" if n <= 4 else "medium" if n <= 6 else "hard"), m.group(0)
    return None, None

def x_thick(p, txt):
    m = re.search(r"\b(3[6-9](?:[.,]5)?)\s?mm\b", norm(txt))
    return (float(m.group(1).replace(",", ".")), m.group(0)) if m else (None, None)

def x_adjust(p, txt):
    m = re.search(r"counter ?weights?|interchangeable weights?|adjustable weight|weight (and|&) balance system|weight system|removable weights?|weight balance|contrapesos|multiweight|power balance weights", norm(txt))
    return (True, m.group(0)) if m else (None, None)

FIELDS = {"shape": x_shape, "balance": x_balance, "face": x_face, "core": x_core, "surface": x_surface, "level": x_level, "statedFeel": x_feel, "thicknessMm": x_thick, "adjustableWeight": x_adjust}

def main():
    rows = []
    for sid, s in SOURCES.items():
        pages = sorted(glob.glob(os.path.join(RAW, sid, "page-*.json")))
        for f in pages:
            d = json.load(open(f)); date = d.get("fetched_at", "")[:10]
            for p in d.get("products", []):
                if not is_racket(sid, p): continue
                txt = text_of(p, sid)
                brand = brand_of(p); year, ysrc = year_of(p, txt)
                key, disp = model_key(brand, p, year)
                if not key: continue
                prefix = "/en-gb" if sid in ("padelmarket", "wilson") else "/en" if sid in ("nox", "siux") else ""
                url = p.get("_url") or f"{s['base']}{prefix}/products/{p['handle']}"
                rows.append(dict(src=sid, kind=s["kind"], p=p, txt=txt, brand=brand, year=year, key=key, disp=disp, url=url, date=date, aud=audience_of(p, txt)))
    groups = collections.defaultdict(list)
    for r in rows: groups[(r["brand"], r["key"], r["year"], r["aud"])].append(r)
    # undated listings join the single dated group with the same model key, if exactly one exists
    for k in [k for k in list(groups) if k[2] is None]:
        dated = [g for g in groups if g[0] == k[0] and g[1] == k[1] and g[3] == k[3] and g[2] is not None]
        if len(dated) == 1:
            for r in groups[k]: r["year_inferred"] = True
            groups[dated[0]].extend(groups.pop(k))
    rackets = []
    for (brand, key, year, aud), rs in groups.items():
        rs.sort(key=lambda r: (r["kind"] != "brand", r["src"]))
        specs = {}
        for fld, fn in list(FIELDS.items()) + [("weight", x_weight)]:
            vals = []
            for r in rs:
                v, raw = fn(r["p"], r["txt"])
                if v is not None: vals.append((v, raw, r))
            if fld == "face":
                face_vals = [(v[0], raw, r) for v, raw, r in vals]; k_vals = [(v[1], raw, r) for v, raw, r in vals if v[1]]
                specs["face"] = merge(face_vals); specs["carbonK"] = merge(k_vals)
            elif fld == "weight":
                specs["weightMin"] = merge([(v[0], raw, r) for v, raw, r in vals], tol=5)
                specs["weightMax"] = merge([(v[1], raw, r) for v, raw, r in vals], tol=5)
            else:
                specs[fld] = merge(vals)
        prices = []
        for r in rs:
            if r["src"] not in GBP_SOURCES and SOURCES[r["src"]]["kind"] != "brand": continue
            vs = r["p"].get("variants") or []
            if not vs: continue
            avail = [v for v in vs if v.get("available")]
            pool = avail or vs
            price = min(float(v["price"]) for v in pool)
            gbp = r["src"] in GBP_SOURCES
            prices.append(dict(retailer=SOURCES[r["src"]]["name"].replace(" (brand)", ""), retailerId=r["src"], priceGbp=price if gbp else None, priceRaw=price,
                               currency="GBP" if gbp else SOURCES[r["src"]].get("currency", "EUR"), inStock=bool(avail), url=r["url"], checked=r["date"],
                               shipsFrom=SOURCES[r["src"]].get("ships_from", "unknown") if gbp else "unknown"))
        # dedupe one price per retailer (cheapest in-stock)
        best = {}
        for pr in sorted(prices, key=lambda x: (not x["inStock"], x["priceRaw"])):
            best.setdefault(pr["retailerId"], pr)
        # candidate photos: brand's own images first, then retailers (source order); each keeps its product-page URL
        IMG_ORDER = ["nox", "siux", "wilson", "bullpadel", "pdhsports", "everythingpadel", "cortapadel", "padelmarket"]
        cands = []
        for r in sorted(rs, key=lambda r: IMG_ORDER.index(r["src"]) if r["src"] in IMG_ORDER else 99):
            for im in (r["p"].get("images") or [])[:1]:
                src_ = im.get("src") if isinstance(im, dict) else im
                if src_: cands.append(dict(src=("https:" + src_) if src_.startswith("//") else src_, source=r["src"], kind=r["kind"], page=r["url"], checked=r["date"]))
        img = cands[0]["src"] if cands else None
        disp = max((r["disp"] for r in rs), key=lambda x: (r_score(x), -len(x), x))
        slug = re.sub(r"[^a-z0-9]+", "-", f"{norm(brand)} {disp.lower()} {year or ''} {'' if aud == 'unisex' else aud}").strip("-")
        rackets.append(dict(id=slug, brand=brand, model=pretty(disp), year=year, audience=aud, titleSeen=sorted({r["p"]["title"] for r in rs}),
                            imageUrl=img, imageCandidates=cands, specs=specs, prices=sorted(best.values(), key=lambda x: (x["priceGbp"] is None, x["priceGbp"] or 0)),
                            sources=sorted({r["src"] for r in rs})))
    # unique ids
    seen = collections.Counter()
    for r in rackets:
        seen[r["id"]] += 1
        if seen[r["id"]] > 1: r["id"] += f"-{seen[r['id']]}"
    rackets.sort(key=lambda r: (r["brand"], r["model"], r["year"] or 0))
    os.makedirs(OUT, exist_ok=True)
    gen = datetime.date.today().isoformat()
    json.dump({"generatedAt": gen, "sample": False, "rackets": rackets}, open(os.path.join(OUT, "rackets.json"), "w"), ensure_ascii=False)
    report(rackets, rows)

def pretty(d):
    out = []
    for w in d.split():
        if re.fullmatch(r"\d+K", w) or w in ("Alum",): out.append(w)
        elif len(w) <= 3 and re.search(r"\d", w): out.append(w)
        elif w in ("HRD", "CTRL", "ATTK", "MX", "SE", "LTD", "ST3", "ST4", "ST5", "W", "JR", "EVO", "LS", "LT", "V1", "V2", "V3", "V4", "AT10", "ML10", "EA10", "VK10", "LA10", "X", "GX", "DX", "HYB", "SL", "PRO"): out.append(w if w not in ("EVO", "PRO", "HYB") else w.title())
        else: out.append(w.title())
    return " ".join(out).replace("+", " +").replace("  ", " ").strip()

def merge(vals, tol=0):
    if not vals: return dict(value=None, source=None, url=None, checked=None, confidence=None)
    v0, raw0, r0 = vals[0]
    out = dict(value=v0, source=r0["src"], url=r0["url"], checked=r0["date"], confidence="published" if r0["kind"] == "brand" else "retailer", raw=(raw0 or "")[:160])
    conf = []
    for v, raw, r in vals[1:]:
        differ = (abs(v - v0) > tol) if isinstance(v, (int, float)) and not isinstance(v, bool) else v != v0
        if differ and not any(c["value"] == v and c["source"] == r["src"] for c in conf):
            conf.append(dict(value=v, source=r["src"], url=r["url"]))
    # majority vote among retailers when no brand source: if a strict majority disagrees with the first value, swap
    if r0["kind"] != "brand" and conf:
        cnt = collections.Counter([v for v, _, _ in vals])
        top, n = cnt.most_common(1)[0]
        if top != v0 and n > cnt[v0]:
            alt = next(x for x in vals if x[0] == top)
            return merge([alt] + [x for x in vals if x is not alt], tol)
    if conf: out["conflict"] = conf
    return out

KEYS = ["shape", "balance", "weightMin", "face", "core", "surface", "level"]
def report(rackets, rows):
    by_brand = collections.Counter(r["brand"] for r in rackets)
    by_year = collections.Counter(str(r["year"]) for r in rackets)
    known = {k: round(100 * sum(1 for r in rackets if r["specs"][k]["value"] is not None) / len(rackets), 1) for k in KEYS + ["carbonK", "statedFeel", "thicknessMm"]}
    core_hard = round(100 * sum(1 for r in rackets if r["specs"]["core"]["value"] not in (None, "eva")) / len(rackets), 1)
    conflicts = collections.Counter(k for r in rackets for k, v in r["specs"].items() if v.get("conflict"))
    gbp = sum(1 for r in rackets if any(p["priceGbp"] and p["inStock"] for p in r["prices"]))
    rep = dict(rackets=len(rackets), sourceListings=len(rows), byBrand=dict(by_brand.most_common()), byYear=dict(sorted(by_year.items())), knownPct=known,
               coreHardnessKnownPct=core_hard, allKeyFieldsKnownPct=round(100 * sum(1 for r in rackets if all(r["specs"][k]["value"] is not None for k in KEYS)) / len(rackets), 1),
               conflictsByField=dict(conflicts), withUkInStockPrice=gbp, multiSource=sum(1 for r in rackets if len(r["sources"]) > 1))
    json.dump(rep, open(os.path.join(OUT, "report.json"), "w"), indent=1)
    print(json.dumps(rep, indent=1))

if __name__ == "__main__": main()
