# NIKKE tracker: instructions for the AI maintaining this repo

Personal NIKKE account tracker served by GitHub Pages (https://gospqt367.github.io/nikke/).
The owner asks you in chat to update their account; you edit `data/*.json` and push.
Read `AI_PROMPT.md` first (it holds the data rules and schemas), then `data/profile.json` (account context).

## Files
| Path | Role | Shown on site |
|---|---|---|
| `data/roster.json` | Owned Nikkes: stars, skills, cube, doll, notes. Source of truth for current state | Roster, Squads, Priorities |
| `data/squads.json` | Team setups per mode (variants of 5 members) | Squads |
| `data/gear.json` | Gear priority per class + 4 slot tiers | Gear Priority |
| `data/wishlist.json` | 4 factions x 5 wishlist slots | Wishlist |
| `data/priorities.json` | Ordered treasure and limit-break targets (skill gaps are computed from roster) | Priorities |
| `data/profile.json` | Account context for the AI (progression, resources, cubes, dolls). Not displayed | no |
| `icons/` | Icons, filled by the "Fetch Nikke icons" workflow. Do not edit by hand | yes |
| `CHANGELOG.md` | One line per update so the next session knows what changed | no |

## Update routine (every time)
1. Read `AI_PROMPT.md`, `data/profile.json`, and the data files the change touches.
2. Edit only the data files that need it. Never touch `app.js`, `index.html`, `style.css` unless asked.
3. Keep the keys and shapes from `AI_PROMPT.md`. All text in English.
4. Run `python3 scripts/validate.py`. Fix every ERROR. Mention WARNs to the owner.
5. If `profile.json` changed, set `lastUpdated` to today (YYYY-MM-DD). Set `updated` in `priorities.json` if you changed it.
6. Add one line to `CHANGELOG.md` (newest first): `- YYYY-MM-DD: what changed and why`.
7. Commit with a `data:` prefix and push to `main`. If the push is refused, push a branch and merge a PR.
8. Tell the owner what changed in 3-5 lines. Say what you were unsure about.

## Rules
- A new Nikke in `roster.json` triggers the icon workflow on push. Check the run summary a minute later; a missing icon only shows initials until fixed.
- Screenshots: read only numbers you can see. Icons carry no names, so list what you matched and mark guesses. Never write "~" estimates. Show old -> new for each number and let the owner confirm anything uncertain before saving.
- The site clears browser-only edits whenever `data/*.json` changes, so repo data always wins.
- Meta advice (tiers, teams) comes from current Prydwen.gg / Nikke.gg pages. Search first, cite the page and its date in your answer, and only put owned Nikkes in squads (or mark `(Target)`).
- Do not delete data you were not asked to change.
