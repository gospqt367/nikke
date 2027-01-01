# NIKKER tracker: how to update this repo

Read-only account tracker on GitHub Pages (https://gospqt367.github.io/nikke/). Your job is to keep it in sync with the owner's files. Do not give team or meta advice unless asked. Reply in Vietnamese.

## Workflow
1. The owner has Gemini maintain `nikker.md` (it is given `nikker.md` and `data/nikkers.json`).
2. The owner sends you `nikker.md` and `change.md` (what changed on the account).
3. Replace `nikker.md` in the repo, then bring `data/*.json` in line with both files. `change.md` is not committed.
4. Run `python3 scripts/validate.py` and fix every ERROR.
5. Commit with a `data:` prefix and push to `main`.
6. Report what changed in a few lines. If the two files contradict each other or something is unclear, ask instead of guessing.

## Where things go
All JSON text, `nikker.md` and the site are English (only chat replies are Vietnamese). Nikkers are referenced by exact `name`. Keep `note`/`tip` empty unless it changes what the owner does.

| In `nikker.md` / `change.md` | File |
|---|---|
| Squads | `data/squads.json`: `{id, cat (pve/pvp/tower/interception), title, badge, members[5], note}`, members in P1-P5 order. SR units are written `Name (SR)`, an empty slot `Empty slot (Target)` |
| Treasure | `data/priorities.json` `treasure[]`: `{name, stars, doll, lv, interim?, unranked?}` = goal to open the Treasure. Order = priority; `unranked` if not numbered; `interim` = doll to use before the goal stars. The site compares with the roster and shows Equipped when `doll` is Treasure |
| Dolls (targets) | `data/priorities.json` `dolls[]`: `{weapon, items:[{name, doll (R/SR), lv, note}]}`. Nikkers listed under Treasure are not repeated here. |
| Wishlist | `data/wishlist.json`: 4 groups of exactly 5 `{name, note}` |
| Gear order | `data/gear.json`: `{name, rank, tip}`; tip = Overload priority and stats from the "GEAR PRIO" bullets, in short English. Rank is unique per class |
| Cubes | `data/cubes.json`: `{name, level?, slots, members[], note}` |
| Skill priority (section 7) | `data/skills.json`: `{groups:[{title, note?, compact?, items:[{name, pve:{base, treasure?}, pvp:{base, treasure?}, note}]}]}`. Group order, then item order = priority. `nikker.md` section 7 only lists the order; the numbers live here. Path format `4/4/4 → 7/7/7 → 10/7/10 (→ 10/10/10)`: the last step before the parentheses is the budget, the parenthesized step is the max. `compact` groups (reserve, 1/1/1) have items `{name, note}` only. Notes are short English |
| Stars, current dolls, new pulls | `data/nikkers.json` (owned SSR only, one record per Nikker): `{name, mfg, el, burst, cls, stars 0-3, doll None/R/SR/Treasure, dollLv 0-15}`. No skill fields |

## New Nikker
Add a record to `data/nikkers.json` with the static facts (`name, mfg, el, burst, cls`) read from the Prydwen.gg character page, plus `stars, doll, dollLv` from `change.md`. Then add the Nikker to a group in `data/skills.json` (position from `nikker.md` section 7; paths from `change.md`/Prydwen, never guessed; reserve groups need no path).
Icons are fetched by a workflow after the push (never edit `icons/` by hand); check the run for MISSING names.

## Site
`index.html`, `app.js`, `style.css` only change when asked. Bump `?v=` in `index.html` when they do.
