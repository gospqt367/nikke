# NIKKE tracker: instructions for the AI maintaining this repo

Personal NIKKE account tracker served by GitHub Pages (https://gospqt367.github.io/nikke/).
The owner asks you in chat to update their account; you edit `data/*.json` and push.
Read `data/profile.json` (account context) before changing anything. All JSON text is English.

## Owner's workflow
The owner has Gemini maintain `nikke.md` (Vietnamese plan: squads, dolls/treasure, wishlist, gear order, cubes), then sends you `nikke.md` and `change.md`. Commit the new `nikke.md` and bring `data/*.json` in line with both files. Point out conflicts between them and `data/` instead of guessing.

## Single source of truth
Facts live in exactly one place. Every other file refers to a Nikke by its exact `name` only.
- `data/catalog.json` = static facts (never changes with the account).
- `data/roster.json` = account state only (what the owner changes).
- The site joins them by `name`. `scripts/validate.py` fails if a name is missing from the catalog.

## Files
| Path | Role | Shown |
|---|---|---|
| `data/catalog.json` | Static facts per **SSR** Nikke: `name, mfg, el, burst, cls, skillBudget, skillMax, skillSrc` | via join |
| `data/roster.json` | Owned **SSR** Nikkes only: `name, stars (0-3), doll (None/R/SR/Treasure), dollLv (0-15), note, img?` | Roster, Squads, Priorities |
| `data/cubes.json` | Harmony Cubes: `name, level?, slots, members[], note` | Priorities |
| `data/squads.json` | `{id, cat (pve/pvp/tower/raid), title, badge, members[5], note, swaps:[{pos 1-5, with, why}]}`. One main team per squad, alternatives only as single-slot swaps (no test teams). Unowned targets end with `(Target)` | Squads |
| `data/gear.json` | `{name, rank, slots[4 of T7-8/T9/T9M/OL], tip}`. Class is derived from the catalog; rank is unique per class | Gear Priority |
| `data/wishlist.json` | Keys `Pilgrim / Over-Spec`, `Elysion`, `Missilis`, `Tetra`, 5 `{name, note}` each | Wishlist |
| `data/priorities.json` | `{updated, treasure:[{name, interim, unranked?, steps:[{label, minStars} / {label, minDollLv, doll} / {label, done}]}], dolls:[{weapon, items:[{name, doll (R/SR), lv, note}]}]}`. Treasure order = priority. Treasure units are not repeated under dolls | Priorities |
| `data/profile.json` | Context for the AI only: commander, preferences, spare dolls, `lastUpdated` | no |
| `icons/` | Filled by the "Fetch Nikke icons" workflow. Do not edit by hand | yes |
| `CHANGELOG.md` | One line per update | no |

## Skills: "budget -> max"
The owner tracks no current skill levels. Cards show `skillBudget -> skillMax`: invest up to budget first, max is the optional final step.
From Prydwen's PvE path, e.g. `4/4/4 -> 7/4/7 -> 7/4/10 (-> 10/4/10)`: budget = last step not in parentheses (`7/4/10`), max = parenthesized final step (`10/4/10`). No parenthesized step: `skillMax` null.
`skillSrc`: `prydwen` (read from the character page), `estimate` (carried over from older notes, not confirmed) or `missing`. Replace estimates when you can read Prydwen, then set `prydwen`.

## Update routine
1. Read `data/profile.json` and the files the change touches.
2. New Nikke: add it to `catalog.json` (facts from the Prydwen character page, SSR only) and to `roster.json`. Static facts never go into `roster.json`.
3. Edit only what changed. Do not touch `app.js`, `index.html`, `style.css` unless asked.
4. Run `python3 scripts/validate.py`. Fix every ERROR, mention WARNs to the owner.
5. Set `lastUpdated` in `profile.json` and `updated` in `priorities.json` if you changed them (YYYY-MM-DD).
6. Add a line to `CHANGELOG.md` (newest first): `- YYYY-MM-DD: what changed and why`.
7. Commit with a `data:` prefix, push to `main` (if refused: push a branch and merge a PR).
8. Tell the owner what changed in 3-5 lines and what you were unsure about.

## Rules
- Keep notes minimal: leave `note`/`tip` empty unless it changes what the owner does.
- Roster is SSR only. SR/R units are not tracked.
- A new catalog/roster name triggers the icon workflow on push. Check the run a minute later.
- Screenshots: read only numbers you can see; icons carry no names, so list what you matched and mark guesses. Never write "~" estimates. Show old -> new and let the owner confirm anything uncertain before saving.
- Treasure steps: `minStars` and `minDollLv` are checked automatically from the roster; Bond level uses `done`.
- The site clears browser-only edits whenever `data/*.json` changes, so repo data wins.
- Meta advice comes from current Prydwen.gg / Nikke.gg pages: search first, cite page and date.
- Do not delete data you were not asked to change.
