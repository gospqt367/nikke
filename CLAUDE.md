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
All JSON text is English. Nikkers are referenced by exact `name`. Keep `note`/`tip` empty unless it changes what the owner does.

| In `nikker.md` / `change.md` | File |
|---|---|
| Squads | `data/squads.json`: `{id, cat (pve/pvp/tower/raid), title, badge, members[5], note}`, members in P1-P5 order. SR units are written `Name (SR)` ("tím"), an empty slot `Empty slot (Target)` |
| Treasure | `data/priorities.json` `treasure[]`: `{name, stars, doll, lv, interim?, unranked?}` = goal to open the Treasure. Order = priority; `unranked` if not numbered; `interim` = doll to use before the goal stars. The site compares with the roster and shows Equipped when `doll` is Treasure |
| Dolls (targets) | `data/priorities.json` `dolls[]`: `{weapon, items:[{name, doll (R/SR), lv, note}]}`. Nikkers listed under Treasure are not repeated here. |
| Wishlist | `data/wishlist.json`: 4 groups of exactly 5 `{name, note}` |
| Gear order | `data/gear.json`: `{name, rank, tip}`; tip = Overload priority and stats from the "GEAR PRIO" bullets, in short English. Rank is unique per class |
| Cubes | `data/cubes.json`: `{name, level?, slots, members[], note}` |
| Stars, current dolls, new pulls | `data/nikkers.json` (owned SSR only, one record per Nikker): `{name, mfg, el, burst, cls, skillBudget, skillMax, skillSrc, stars 0-3, doll None/R/SR/Treasure, dollLv 0-15}` |

## New Nikker
Add a record to `data/nikkers.json` with the static facts (`name, mfg, el, burst, cls, skillBudget, skillMax, skillSrc`) read from the Prydwen.gg character page, plus `stars, doll, dollLv` from `change.md`.
Skills come from Prydwen's PvE path, e.g. `4/4/4 -> 7/4/10 (-> 10/4/10)`: budget `7/4/10`, max `10/4/10` (null if there is no parenthesized step). `skillSrc` is `prydwen`, `estimate` or `missing`.
Icons are fetched by a workflow after the push (never edit `icons/` by hand); check the run for MISSING names.

## Site
`index.html`, `app.js`, `style.css` only change when asked. Bump `?v=` in `index.html` when they do.
