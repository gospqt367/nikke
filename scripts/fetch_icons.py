#!/usr/bin/env python3
"""Download Nikke icons into ./icons/ so the site serves them itself.

Runs on GitHub's servers (.github/workflows/fetch-icons.yml), so a company
firewall never touches the download. File names match getIconUrl() in app.js:
"Laplace: Ultimate Hero" -> icons/Laplace_Ultimate_Hero.png

Source 1: Nikke-db sprites (name -> id from its l2d.json, image si_<id>_00_s.png)
Source 2: Fandom wiki API (fallback for names Nikke-db does not have yet)
"""
import json, os, re, sys, time, urllib.parse, urllib.request

L2D_URL = os.environ.get("L2D_URL", "https://raw.githubusercontent.com/Nikke-db/nikke-db-vue/main/src/utils/json/l2d.json")
SPRITES = os.environ.get("SPRITE_BASES", "https://nikke-db.github.io/images/sprite/,https://nikke-db-legacy.pages.dev/images/sprite/").split(",")
FANDOM_API = os.environ.get("FANDOM_API", "https://nikke-goddess-of-victory-international.fandom.com/api.php")
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
FORCE = "--force" in sys.argv

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()

def image(url):
    data = get(url)
    if not (data[:8] == b"\x89PNG\r\n\x1a\n" or data[:3] == b"\xff\xd8\xff" or data[:4] == b"RIFF"):
        raise ValueError("not an image")
    return data

def clean(name):                       # identical to the rule in app.js
    n = re.sub(r"\(.*?\)", "", name).replace(":", "").strip()
    return re.sub(r"\s+", "_", n)

def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())

def collect():
    names = set()
    def add(x):
        if isinstance(x, str) and x.strip() and "(Target)" not in x:
            names.add(x.strip())
    for u in json.load(open("data/roster.json")): add(u["name"])
    for g in json.load(open("data/gear.json")): add(g["name"])
    for s in json.load(open("data/squads.json")):
        for m in s["members"]: add(m)
        for w in s.get("swaps", []): add(w["with"])
    for items in json.load(open("data/wishlist.json")).values():
        for it in items: add(it["name"])
    return sorted(names)

def id_map():
    ids = {}
    try:
        for e in json.loads(get(L2D_URL).decode()):
            if re.fullmatch(r"c\d+", str(e.get("id", ""))):
                ids.setdefault(norm(e["name"]), e["id"])
    except Exception as e:
        print("could not load Nikke-db name list:", e)
    return ids

def from_sprites(name, ids):
    cid = ids.get(norm(re.sub(r"\(.*?\)", "", name)))
    if not cid: raise LookupError("not in Nikke-db list")
    last = None
    for base in SPRITES:
        try: return image(f"{base}si_{cid}_00_s.png")
        except Exception as e: last = e
    raise last

def from_fandom(name):
    base = re.sub(r"\(.*?\)", "", name).strip()
    last = None
    for b in dict.fromkeys([base.replace(":", ""), base]):
        title = "File:" + re.sub(r"\s+", "_", b) + "_MI.png"
        try:
            q = FANDOM_API + "?" + urllib.parse.urlencode({"action": "query", "titles": title, "prop": "imageinfo", "iiprop": "url", "format": "json"})
            page = next(iter(json.loads(get(q).decode())["query"]["pages"].values()))
            return image(page["imageinfo"][0]["url"])
        except Exception as e: last = e
    raise last

os.makedirs("icons", exist_ok=True)
ids = id_map()
got, have, missing = {"nikke-db": [], "fandom": []}, [], []
for name in collect():
    out = os.path.join("icons", clean(name) + ".png")
    if os.path.exists(out) and not FORCE:
        have.append(name); continue
    try:
        data, src = from_sprites(name, ids), "nikke-db"
    except Exception as e1:
        try: data, src = from_fandom(name), "fandom"
        except Exception as e2:
            missing.append(f"{name}  (nikke-db: {e1}; fandom: {e2})"); continue
    open(out, "wb").write(data); got[src].append(name)
    time.sleep(0.2)

n = len(got["nikke-db"]) + len(got["fandom"])
print(f"downloaded {n} (nikke-db {len(got['nikke-db'])}, fandom {len(got['fandom'])}), already had {len(have)}, missing {len(missing)}")
for m in missing: print("  MISSING:", m)
summary = os.environ.get("GITHUB_STEP_SUMMARY")
if summary:
    with open(summary, "a") as f:
        f.write(f"### Icons\nDownloaded **{n}**, already had {len(have)}, missing **{len(missing)}**\n")
        for m in missing: f.write(f"- {m}\n")
        if missing: f.write("\nFor missing ones, upload `icons/<Name>.png` by hand (underscores for spaces, no colon).\n")
