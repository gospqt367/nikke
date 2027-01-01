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
BURST = {"I", "II", "III", "All"}
DOLL = {"None", "R", "SR", "Treasure"}
CAT = {"pve", "pvp", "tower", "interception"}
PATH = re.compile(r"^\d+/\d+/\d+( → \d+/\d+/\d+)*( \(→ \d+/\d+/\d+\))?$")

nikkers = load("nikkers.json"); squads = load("squads.json"); gear = load("gear.json")
wish = load("wishlist.json"); pri = load("priorities.json", required=False)
cubes = load("cubes.json", required=False)
skills = load("skills.json")

cat = {}
if isinstance(nikkers, list):
    for i, c in enumerate(nikkers):
        n = c.get("name", f"#{i}")
        if n in cat: err(f"nikkers: duplicate '{n}'")
        cat[n] = c
        for k in ("name", "mfg", "el", "burst", "cls", "stars", "doll", "dollLv"):
            if k not in c: err(f"nikkers {n}: missing '{k}'")
        if c.get("el") not in EL: err(f"nikkers {n}: el '{c.get('el')}'")
        if c.get("mfg") not in MFG: (warn if c.get("mfg") is None else err)(f"nikkers {n}: mfg '{c.get('mfg')}' unknown/missing")
        if c.get("cls") not in CLS: err(f"nikkers {n}: cls '{c.get('cls')}'")
        if c.get("burst") not in BURST: err(f"nikkers {n}: burst must be I, II, III or All")
        for k in ("skillBudget", "skillMax", "skillSrc"):
            if k in c: err(f"nikkers {n}: remove '{k}' (skills live in skills.json)")
        if not (isinstance(c.get("stars"), int) and 0 <= c["stars"] <= 3): err(f"nikkers {n}: stars must be an integer 0-3")
        if c.get("doll") not in DOLL: err(f"nikkers {n}: doll '{c.get('doll')}' not in {sorted(DOLL)}")
        if not (isinstance(c.get("dollLv"), int) and 0 <= c["dollLv"] <= 15): err(f"nikkers {n}: dollLv must be 0-15")
owned = cat

if isinstance(skills, dict):
    seen = set()
    for g in skills.get("groups", []):
        for it in g.get("items", []):
            n = it.get("name")
            if n not in owned: err(f"skills {n}: not in nikkers.json")
            if n in seen: err(f"skills: duplicate '{n}'")
            seen.add(n)
            if g.get("compact"): continue
            for side in ("pve", "pvp"):
                s = it.get(side) or {}
                for k in ("base", "treasure"):
                    if k in s and not PATH.match(s[k]): err(f"skills {n}: {side}.{k} '{s[k]}' must look like 4/4/4 → 7/7/7 (→ 10/10/10)")
                if "base" not in s: err(f"skills {n}: {side}.base missing")
    for n in owned:
        if n not in seen: warn(f"skills: '{n}' is not listed (add it to a group)")

if isinstance(cubes, list):
    for c in cubes:
        if len(c.get("members", [])) > c.get("slots", 0): err(f"cubes {c.get('name')}: more members than slots")
        for m in c.get("members", []):
            if m not in owned: err(f"cubes {c.get('name')}: '{m}' not in nikkers.json")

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
            if x not in owned and "(Target)" not in x: warn(f"squads {sid}: '{x}' is not in nikkers.json (add it or mark as '(Target)')")

if isinstance(gear, list):
    seen = {}
    for g in gear:
        n = g.get("name", "?")
        if "cls" in g: err(f"gear {n}: remove 'cls' (derived from nikkers.json)")
        gc = cat.get(n, {}).get("cls")
        key = (gc, g.get("rank"))
        if key in seen: err(f"gear {n}: rank {g.get('rank')} already used by {seen[key]} in {gc}")
        seen[key] = n
        if n not in owned: warn(f"gear {n}: not in nikkers.json")

if isinstance(wish, dict):
    if set(wish) != {"Pilgrim / Over-Spec", "Elysion", "Missilis", "Tetra"}: err(f"wishlist: keys must be Pilgrim / Over-Spec, Elysion, Missilis, Tetra (got {list(wish)})")
    for k, items in wish.items():
        if len(items) != 5: err(f"wishlist {k}: needs exactly 5 items (has {len(items)})")
        for it in items:
            if "name" not in it or "note" not in it: err(f"wishlist {k}: each item needs name and note")

if isinstance(pri, dict):
    for it in pri.get("treasure", []):
        if it.get("name") not in owned: warn(f"priorities treasure: '{it.get('name')}' not in nikkers.json")
        if it.get("doll") not in ("R", "SR") or not (isinstance(it.get("lv"), int) and 0 <= it["lv"] <= 15) or it.get("stars") not in (1, 2, 3): err(f"priorities treasure {it.get('name')}: needs stars 1-3, doll R|SR, lv 0-15")

if isinstance(pri, dict):
    for g in pri.get("dolls", []):
        if not g.get("weapon"): err("priorities dolls: group needs weapon")
        for it in g.get("items", []):
            n = it.get("name", "?")
            if n not in owned: warn(f"priorities dolls: '{n}' not in nikkers.json")
            if it.get("doll") not in ("R", "SR") or not (isinstance(it.get("lv"), int) and 0 <= it["lv"] <= 15): err(f"priorities dolls {n}: needs doll R|SR and lv 0-15")

for w in warnings: print("WARN ", w)
for e in errors: print("ERROR", e)
print(f"{len(errors)} error(s), {len(warnings)} warning(s)")
sys.exit(1 if errors else 0)
