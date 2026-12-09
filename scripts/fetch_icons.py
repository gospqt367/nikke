#!/usr/bin/env python3
"""Download square Nikke icons into ./icons/ so the site serves them itself.

Runs on GitHub's servers (see .github/workflows/fetch-icons.yml), so a company
firewall never touches the download. File names match getIconUrl() in app.js:
"Laplace: Ultimate Hero" -> icons/Laplace_Ultimate_Hero.png
"""
import json, os, re, sys, time, urllib.parse, urllib.request

WIKI = os.environ.get("ICON_BASE",
    "https://nikke-goddess-of-victory-international.fandom.com/wiki/Special:FilePath/")
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
# local name (lowercase) -> name used on the wiki
ALIASES = {"asuka": "Asuka Shikinami Langley"}
FORCE = "--force" in sys.argv

def clean(name):                      # identical to the rule in app.js
    n = re.sub(r"\(.*?\)", "", name).replace(":", "").strip()
    return re.sub(r"\s+", "_", n)

def collect():
    names = set()
    def add(x):
        if isinstance(x, str) and x.strip() and "(Target)" not in x:
            names.add(x.strip())
    for u in json.load(open("data/roster.json")): add(u["name"])
    for g in json.load(open("data/gear.json")): add(g["name"])
    for s in json.load(open("data/squads.json")):
        for v in s["variants"]:
            for m in v["members"]: add(m)
    for items in json.load(open("data/wishlist.json")).values():
        for it in items: add(it["name"])
    return sorted(names)

def candidates(name):
    base = ALIASES.get(re.sub(r"\(.*?\)", "", name).strip().lower(), re.sub(r"\(.*?\)", "", name).strip())
    nocolon = base.replace(":", "")
    seen = []
    for b in (nocolon, base, nocolon.replace("-", " ")):
        f = re.sub(r"\s+", "_", b.strip()) + "_MI.png"
        if f not in seen: seen.append(f)
    return seen

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
        ctype = r.headers.get("Content-Type", "")
    if not (data[:8] == b"\x89PNG\r\n\x1a\n" or data[:3] == b"\xff\xd8\xff" or data[:4] == b"RIFF"):
        raise ValueError("not an image (" + ctype + ")")
    return data

os.makedirs("icons", exist_ok=True)
ok, skipped, missing = [], [], []
for name in collect():
    out = os.path.join("icons", clean(name) + ".png")
    if os.path.exists(out) and not FORCE:
        skipped.append(name); continue
    for fname in candidates(name):
        try:
            data = fetch(WIKI + urllib.parse.quote(fname))
            open(out, "wb").write(data); ok.append(name); break
        except Exception as e:
            err = str(e)
    else:
        missing.append(f"{name}  ({err})")
    time.sleep(0.4)

print(f"downloaded {len(ok)}, already had {len(skipped)}, missing {len(missing)}")
for m in missing: print("  MISSING:", m)
summary = os.environ.get("GITHUB_STEP_SUMMARY")
if summary:
    with open(summary, "a") as f:
        f.write(f"### Icons\nDownloaded **{len(ok)}**, already had {len(skipped)}, missing **{len(missing)}**\n")
        for m in missing: f.write(f"- {m}\n")
        if missing: f.write("\nFor missing ones, upload `icons/<Name>.png` by hand (see file naming above).\n")
