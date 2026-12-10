# Changelog (newest first)

- 2026-12-10: UI: removed the All Modes / All Classes filters and the '#1 Priority' label, redesigned the Cubes section to fit any number of slots, removed the cube line from roster cards.
- 2026-12-10: Gear priority: added Quiry (Attacker #3), moved Helm below Sin and Alice until her Treasure is reachable, corrected Privaty and Trina tips.
- 2026-12-10: Refreshed skill paths from Prydwen (character pages plus a CloudFront copy of Prydwen's skill table dated 2026-02-20); filled 5 manufacturers; fixed Bready/Blanc gear class tips and the Rupee note.
- 2026-12-10: Added Quiry: Blind Rudolph; updated Elysion Tower, Campaign, Arena and Solo Raid squads for Quiry and Trina; corrected Trina's buff note.
- 2026-12-10: Single source of truth: catalog.json (static facts) + roster.json (account state, SSR only, 53 Nikkes). Skills shown as budget -> max. Roles/elements/bursts re-read from in-game screenshots. Added cubes.json and Cubes section, removed Limit Break and skill-gap sections, slimmed profile.json, merged AI_PROMPT.md into CLAUDE.md.
- 2026-12-09: Replaced the Overview tab with Priorities (treasure and limit-break targets from `data/priorities.json`, skill gaps computed from roster). Seeded priorities from `profile.json` treasure targets; Bond and Doll steps are unverified.
- 2026-12-09: Icons now served from `icons/` (fetched by GitHub Action from Nikke-db sprites).
