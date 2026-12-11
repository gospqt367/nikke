#!/usr/bin/env python3
"""Check data/*.json before committing. Exit 1 on errors, warnings are advice only.
Usage: python3 scripts/validate.py
"""
import json, re, sys, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
errors, warnings = [], []
def err(m): errors.append(m)
def warn(m): warnings.append(m)

def load(name, required=True):
    p = os.path.join(ROOT, "data", name)
    if not os.path.exists(p):
        (err if required else warn)(f"{name}: file missing"); return None
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception as e:
        err(f"{name}: invalid JSON ({e})"); return None

EL = {"Fire", "Water", "Wind", "Electric", "Iron"}
MFG = {"Pilgrim", "Elysion", "Missilis", "Tetra", "Abnormal"}
CLS = {"Attacker", "Defender", "Supporter"}
BURST = {"I", "II", "III"}
TIER = {"T7-8", "T9", "T9M", "OL"}
DOLL = {"None", "R", "SR", "Treasure"}
CAT = {"pve", "pvp", "tower", "raid"}
SKILL = re.compile(r"^\d+/\d+/\d+")

roster = load("roster.json"); squads = load("squads.json"); gear = load("gear.json")
wish = load("wishlist.json"); pri = load("priorities.json", required=False); prof = load("profile.json")
catalog = load("catalog.json"); cubes = load("cubes.json", required=False)

cat = {}
if isinstance(catalog, list):
    for c in catalog:
        n = c.get("name", "?")
        if n in cat: err(f"catalog: duplicate '{n}'")
        cat[n] = c
        if c.get("el") not in EL: err(f"catalog {n}: el '{c.get('el')}'")
        if c.get("mfg") not in MFG: (warn if c.get("mfg") is None else err)(f"catalog {n}: mfg '{c.get('mfg')}' unknown/missing")
        if c.get("cls") not in CLS: err(f"catalog {n}: cls '{c.get('cls')}'")
        if c.get("burst") not in BURST: err(f"catalog {n}: burst must be I, II or III")
        for k in ("skillBudget", "skillMax"):
            if c.get(k) is not None and not SKILL.match(str(c[k])): err(f"catalog {n}: {k} must look like 7/4/10")
        if c.get("skillSrc") not in ("prydwen", "estimate", "missing"): err(f"catalog {n}: skillSrc must be prydwen|estimate|missing")
        if c.get("skillSrc") != "prydwen": warn(f"catalog {n}: skill path is {c.get('skillSrc')} (not confirmed on Prydwen)")

owned = {}
if isinstance(roster, list):
    for i, u in enumerate(roster):
        n = u.get("name", f"#{i}")
        for k in ["name", "stars", "doll", "dollLv", "note"]:
            if k not in u: err(f"roster {n}: missing '{k}'")
        if n in owned: err(f"roster: duplicate name '{n}'")
        owned[n] = u
        if n not in cat: err(f"roster {n}: not in catalog.json (add static facts there; SSR only)")
        if not (isinstance(u.get("stars"), int) and 0 <= u["stars"] <= 3): err(f"roster {n}: stars must be an integer 0-3")
        if u.get("doll") not in DOLL: err(f"roster {n}: doll '{u.get('doll')}' not in {sorted(DOLL)}")
        if not (isinstance(u.get("dollLv"), int) and 0 <= u["dollLv"] <= 15): err(f"roster {n}: dollLv must be 0-15")
        for k in ("mfg", "el", "burst", "cls", "skillCur", "skillTarget", "cube"):
            if k in u: err(f"roster {n}: '{k}' belongs elsewhere (catalog.json or cubes.json)")

if isinstance(cubes, list):
    for c in cubes:
        if len(c.get("members", [])) > c.get("slots", 0): err(f"cubes {c.get('name')}: more members than slots")
        for m in c.get("members", []):
            if m not in owned: err(f"cubes {c.get('name')}: '{m}' not in roster")

if isinstance(squads, list):
    ids = set()
    for s in squads:
        sid = s.get("id", "?")
        if sid in ids: err(f"squads: duplicate id '{sid}'")
        ids.add(sid)
        if s.get("cat") not in CAT: err(f"squads {sid}: cat '{s.get('cat')}' not in {sorted(CAT)}")
        m = s.get("members", [])
        if len(m) != 5: err(f"squads {sid}: needs exactly 5 members (has {len(m)})")
        for x in m:
            if x not in owned and "(Target)" not in x: warn(f"squads {sid}: '{x}' is not in roster (add it or mark as '(Target)')")
        for w in s.get("swaps", []):
            if not (isinstance(w.get("pos"), int) and 1 <= w["pos"] <= 5) or not w.get("with"): err(f"squads {sid}: swap needs pos 1-5 and 'with'")
            elif w["with"] not in owned and "(Target)" not in w["with"]: warn(f"squads {sid}: swap '{w['with']}' is not in roster")

if isinstance(gear, list):
    seen = {}
    for g in gear:
        n = g.get("name", "?")
        if "cls" in g: err(f"gear {n}: remove 'cls' (derived from catalog.json)")
        sl = g.get("slots", [])
        if len(sl) != 4 or any(x not in TIER for x in sl): err(f"gear {n}: slots must be 4 of {sorted(TIER)}")
        gc = cat.get(n, {}).get("cls")
        key = (gc, g.get("rank"))
        if key in seen: err(f"gear {n}: rank {g.get('rank')} already used by {seen[key]} in {gc}")
        seen[key] = n
        if n not in owned: warn(f"gear {n}: not in roster")

if isinstance(wish, dict):
    if set(wish) != {"Pilgrim / Over-Spec", "Elysion", "Missilis", "Tetra"}: err(f"wishlist: keys must be Pilgrim / Over-Spec, Elysion, Missilis, Tetra (got {list(wish)})")
    for k, items in wish.items():
        if len(items) != 5: err(f"wishlist {k}: needs exactly 5 items (has {len(items)})")
        for it in items:
            if "name" not in it or "note" not in it: err(f"wishlist {k}: each item needs name and note")

if isinstance(pri, dict):
    for it in pri.get("treasure", []):
        if it.get("name") not in owned: warn(f"priorities treasure: '{it.get('name')}' not in roster")
        if not it.get("steps"): err(f"priorities treasure {it.get('name')}: needs steps")
        for st in it.get("steps", []):
            if "label" not in st or ("minStars" not in st and "done" not in st and "minDollLv" not in st): err(f"priorities treasure {it.get('name')}: each step needs label and minStars or done")

if isinstance(pri, dict):
    for g in pri.get("dolls", []):
        if not g.get("weapon"): err("priorities dolls: group needs weapon")
        for it in g.get("items", []):
            n = it.get("name", "?")
            if n not in owned: warn(f"priorities dolls: '{n}' not in roster")
            if it.get("doll") not in ("R", "SR") or not (isinstance(it.get("lv"), int) and 0 <= it["lv"] <= 15): err(f"priorities dolls {n}: needs doll R|SR and lv 0-15")

if isinstance(prof, dict) and not re.match(r"^\d{4}-\d{2}-\d{2}$", str(prof.get("lastUpdated", ""))): err("profile.json: lastUpdated must be YYYY-MM-DD")

for w in warnings: print("WARN ", w)
for e in errors: print("ERROR", e)
print(f"{len(errors)} error(s), {len(warnings)} warning(s)")
sys.exit(1 if errors else 0)
