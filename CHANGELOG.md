# Changelog (newest first)

- 2026-12-11: Replaced the single Special Interception squad with 5 Anomaly Interception teams (Kraken, Ultra, Mirror Container, Harvester, Indivilia) built from owned units and each boss's weakness/QTE rules (Prydwen guides, Dec 2026). Campaign squad now also covers Special Interception.
- 2026-12-10: Squads reworked: one main team per mode plus single-slot swap lines (no variant buttons, Test teams removed). Arena Team 1 now Jackal/Blanc/Centi/Anne/Privaty; Tetra tower uses Blanc; Elysion tower uses Privaty: Unkind Maid; Quiry removed from campaign/raid1 (Prydwen rates it low for PvE). Sources: Prydwen tower/campaign guides (2026-11-02), Nikke.gg tower and arena guides (undated).
- 2026-12-10: UI: removed the All Modes / All Classes filters and the '#1 Priority' label, redesigned the Cubes section to fit any number of slots, removed the cube line from roster cards.
- 2026-12-10: Gear priority: added Quiry (Attacker #3), moved Helm below Sin and Alice until her Treasure is reachable, corrected Privaty and Trina tips.
- 2026-12-10: Refreshed skill paths from Prydwen (character pages plus a CloudFront copy of Prydwen's skill table dated 2026-02-20); filled 5 manufacturers; fixed Bready/Blanc gear class tips and the Rupee note.
- 2026-12-10: Added Quiry: Blind Rudolph; updated Elysion Tower, Campaign, Arena and Solo Raid squads for Quiry and Trina; corrected Trina's buff note.
- 2026-12-10: Single source of truth: catalog.json (static facts) + roster.json (account state, SSR only, 53 Nikkes). Skills shown as budget -> max. Roles/elements/bursts re-read from in-game screenshots. Added cubes.json and Cubes section, removed Limit Break and skill-gap sections, slimmed profile.json, merged AI_PROMPT.md into CLAUDE.md.
- 2026-12-09: Replaced the Overview tab with Priorities (treasure and limit-break targets from `data/priorities.json`, skill gaps computed from roster). Seeded priorities from `profile.json` treasure targets; Bond and Doll steps are unverified.
- 2026-12-09: Icons now served from `icons/` (fetched by GitHub Action from Nikke-db sprites).
