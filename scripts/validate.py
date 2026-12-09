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

owned = {}
if isinstance(roster, list):
    for i, u in enumerate(roster):
        n = u.get("name", f"#{i}")
        for k in ["name", "mfg", "el", "burst", "cls", "stars", "skillCur", "skillTarget", "cube", "doll", "img", "note"]:
            if k not in u: err(f"roster {n}: missing '{k}'")
        if n in owned: err(f"roster: duplicate name '{n}'")
        owned[n] = u
        if u.get("el") not in EL: err(f"roster {n}: el '{u.get('el')}' not in {sorted(EL)}")
        if u.get("mfg") not in MFG: err(f"roster {n}: mfg '{u.get('mfg')}' not in {sorted(MFG)}")
        if u.get("cls") not in CLS: err(f"roster {n}: cls '{u.get('cls')}'")
        if u.get("burst") not in BURST: err(f"roster {n}: burst must be I, II or III (got '{u.get('burst')}')")
        if not (isinstance(u.get("stars"), int) and 0 <= u["stars"] <= 3): err(f"roster {n}: stars must be an integer 0-3")
        for k in ["skillCur", "skillTarget"]:
            if not SKILL.match(str(u.get(k, ""))): err(f"roster {n}: {k} must start like 7/5/7 (got '{u.get(k)}')")
        if u.get("doll") not in DOLL: err(f"roster {n}: doll '{u.get('doll')}' not in {sorted(DOLL)}")

if isinstance(squads, list):
    ids = set()
    for s in squads:
        sid = s.get("id", "?")
        if sid in ids: err(f"squads: duplicate id '{sid}'")
        ids.add(sid)
        if s.get("cat") not in CAT: err(f"squads {sid}: cat '{s.get('cat')}' not in {sorted(CAT)}")
        v = s.get("variants") or []
        if not v: err(f"squads {sid}: no variants")
        if not (isinstance(s.get("activeIdx"), int) and 0 <= s["activeIdx"] < max(len(v), 1)): err(f"squads {sid}: activeIdx out of range")
        for var in v:
            m = var.get("members", [])
            if len(m) != 5: err(f"squads {sid}/{var.get('label')}: needs exactly 5 members (has {len(m)})")
            for x in m:
                if x not in owned and "(Target)" not in x: warn(f"squads {sid}: '{x}' is not in roster (add it or mark as '(Target)')")

if isinstance(gear, list):
    seen = {}
    for g in gear:
        n = g.get("name", "?")
        if g.get("cls") not in CLS: err(f"gear {n}: cls '{g.get('cls')}'")
        sl = g.get("slots", [])
        if len(sl) != 4 or any(x not in TIER for x in sl): err(f"gear {n}: slots must be 4 of {sorted(TIER)}")
        key = (g.get("cls"), g.get("rank"))
        if key in seen: err(f"gear {n}: rank {g.get('rank')} already used by {seen[key]} in {g.get('cls')}")
        seen[key] = n
        if n not in owned: warn(f"gear {n}: not in roster")
        elif owned[n]["cls"] != g.get("cls"): warn(f"gear {n}: class {g.get('cls')} differs from roster class {owned[n]['cls']}")

if isinstance(wish, dict):
    if set(wish) != {"Pilgrim / Over-Spec", "Elysion", "Missilis", "Tetra"}: err(f"wishlist: keys must be Pilgrim / Over-Spec, Elysion, Missilis, Tetra (got {list(wish)})")
    for k, items in wish.items():
        if len(items) != 5: err(f"wishlist {k}: needs exactly 5 items (has {len(items)})")
        for it in items:
            if "name" not in it or "note" not in it: err(f"wishlist {k}: each item needs name and note")

if isinstance(pri, dict):
    for it in pri.get("limitBreak", []):
        if it.get("name") not in owned: warn(f"priorities limitBreak: '{it.get('name')}' not in roster")
        if not (isinstance(it.get("toStars"), int) and 1 <= it["toStars"] <= 3): err(f"priorities limitBreak {it.get('name')}: toStars must be 1-3")
    for it in pri.get("treasure", []):
        if it.get("name") not in owned: warn(f"priorities treasure: '{it.get('name')}' not in roster")
        if not it.get("steps"): err(f"priorities treasure {it.get('name')}: needs steps")
        for st in it.get("steps", []):
            if "label" not in st or ("minStars" not in st and "done" not in st): err(f"priorities treasure {it.get('name')}: each step needs label and minStars or done")

if isinstance(prof, dict) and not re.match(r"^\d{4}-\d{2}-\d{2}$", str(prof.get("lastUpdated", ""))): err("profile.json: lastUpdated must be YYYY-MM-DD")

for w in warnings: print("WARN ", w)
for e in errors: print("ERROR", e)
print(f"{len(errors)} error(s), {len(warnings)} warning(s)")
sys.exit(1 if errors else 0)
