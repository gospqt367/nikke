// Read-only site: everything shown comes from data/*.json.
// Icons are downloaded into ./icons/ by .github/workflows/fetch-icons.yml.
let state = null;
let currentSquadCat = "pve";

function joinUnits(data) {
  data.roster = data.nikkers;
  return data;
}

async function initApp() {
  try {
    const opts = { cache: "no-store" };
    const files = ["nikkers", "squads", "gear", "wishlist", "priorities", "cubes", "skills"];
    const responses = await Promise.all(files.map(f => fetch(`./data/${f}.json`, opts)));
    if (responses.some(r => !r.ok)) {
      throw new Error("Failed to load one or more JSON files in ./data/");
    }
    const texts = await Promise.all(responses.map(r => r.text()));

    const [nikkers, squads, gearPriority, wishlist, priorities, cubes, skills] = texts.map(t => JSON.parse(t));
    state = joinUnits({ nikkers, squads, gearPriority, wishlist, priorities, cubes, skills });
    renderAll();
  } catch (err) {
    document.getElementById("mainContainer").innerHTML = `
      <div class="error-box">
        <h3>Could not load <code>./data/*.json</code></h3>
        <p style="margin-top:8px;font-size:13px;">
          Open this page on <b>GitHub Pages</b> (<code>https://gospqt367.github.io/nikke/</code>) or VS Code <b>Live Server</b>!
        </p>
      </div>`;
  }
}

function findUnit(name) {
  return state.roster.find(u => u.name.toLowerCase() === name.toLowerCase());
}

function getIconUrl(name) {
  if (!name || name.includes("(Target)")) return "";
  const clean = name.replace(/\(.*?\)/g, "").replace(/:/g, "").trim().replace(/\s+/g, "_");
  return `./icons/${encodeURIComponent(clean + ".png")}`;
}

function getInitials(name) {
  const clean = name.replace(/\(.*?\)/g, "").trim();
  const parts = clean.split(/[\s:]+/).filter(Boolean);
  if (!parts.length) return "NK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function avatarHTML(name, el = "Iron", customImg = "") {
  const u = findUnit(name);
  const url = customImg || (u && u.img) || getIconUrl(name);
  const element = (u && u.el) || el || "Iron";
  const initials = getInitials(name);
  const fallback = `<div class="avatar-fallback el-bg-${element}">${initials}</div>`;
  if (!url) return `<div class="avatar-wrap">${fallback}</div>`;
  return `<div class="avatar-wrap"><img src="${url}" alt="${name}" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><div class="avatar-fallback el-bg-${element}" style="display:none">${initials}</div></div>`;
}

function burstHTML(b) {
  const val = b === "All" ? "All" : (b === "1" || b === "I") ? "I" : (b === "2" || b === "II") ? "II" : "III";
  return `<span class="burst-hex burst-${val}">${val}</span>`;
}

function starsHTML(n) {
  let s = "";
  for (let i = 0; i < 3; i++) s += i < n ? "★" : '<span class="off">☆</span>';
  return `<span class="stars">${s}</span>`;
}

function dollHTML(doll) {
  if (!doll || doll === "None") return "";
  return `<span class="doll-tag doll-${doll}">${doll}</span>`;
}

function switchTab(tab, btn) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("tab-" + tab).classList.add("active");
}

function filterSquadCat(cat, btn) {
  currentSquadCat = cat;
  document.querySelectorAll("#squadFilterBar .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  renderSquads();
}

function renderSquads() {
  const wrap = document.getElementById("squadContainer");
  wrap.innerHTML = "";
  state.squads
    .filter(s => s.cat === currentSquadCat)
    .forEach(sq => {
      const cards = sq.members.map((mName, idx) => {
        const u = findUnit(mName);
        if (!u) {
          return `<div class="nikker-card" style="opacity:.65">
            <div class="nc-top"><span class="pos-badge">P${idx+1}</span></div>
            <div class="nc-body">
              ${avatarHTML(mName, "Electric")}
              <div class="nc-info"><div class="nc-name">${mName}</div><div class="nc-meta">${mName.includes("(Target)") ? "Target" : "Not tracked"}</div></div>
            </div>
          </div>`;
        }
        return `<div class="nikker-card el-${u.el}">
          <div class="nc-top">
            <span class="pos-badge">P${idx+1} • <span class="mfg-dot mfg-${u.mfg}">${u.mfg}</span></span>
            ${burstHTML(u.burst)}
          </div>
          <div class="nc-body">
            ${avatarHTML(u.name, u.el)}
            <div class="nc-info">
              <div class="nc-name">${u.name}</div>
              <div class="nc-meta">${starsHTML(u.stars)}<span>• ${u.cls}</span></div>
            </div>
          </div>
          <div class="nc-bottom">
            ${dollHTML(u.doll)}
          </div>
        </div>`;
      }).join("");

      wrap.insertAdjacentHTML("beforeend", `
        <div class="squad-card">
          <div class="squad-head">
            <div class="squad-title">${sq.title} <span class="tag-mode">${sq.badge}</span></div>
          </div>
          <div class="team-row">${cards}</div>
          ${sq.note ? `<div class="squad-note">${escHTML(sq.note)}</div>` : ""}
        </div>
      `);
    });
}

function renderGear() {
  const col = cls => {
    const rows = state.gearPriority
      .filter(g => (findUnit(g.name)?.cls || "") === cls)
      .sort((a, b) => a.rank - b.rank)
      .map(g => {
        const u = findUnit(g.name) || { mfg: "", el: "Iron", stars: 0 };
        return `<div class="gear-row">
          <div class="rank-num">#${g.rank}</div>
          <div class="gear-unit">
            ${avatarHTML(g.name, u.el)}
            <div>
              <div class="gear-name">${escHTML(g.name)} <span class="mfg-dot mfg-${u.mfg}">(${escHTML(u.mfg)})</span></div>
              ${g.tip ? `<div class="pri-sub">${escHTML(g.tip)}</div>` : ""}
            </div>
          </div>
        </div>`;
      }).join("");
    return `<div class="gear-col"><div class="doll-weapon">${cls}</div>${rows}</div>`;
  };
  document.getElementById("gearContainer").innerHTML = ["Attacker", "Defender", "Supporter"].map(col).join("");
}

function renderWishlist() {
  const wrap = document.getElementById("wishlistContainer");
  wrap.innerHTML = "";
  Object.entries(state.wishlist).forEach(([group, items]) => {
    const cards = items.map((it, idx) => `
      <div class="wl-card">
        <div class="wl-top">
          ${avatarHTML(it.name, "Electric")}
          <div style="font-size:11px;color:var(--muted);font-weight:800;">Slot #${idx+1}</div>
        </div>
        <div class="wl-name">${escHTML(it.name)}</div>
        ${it.note ? `<div class="wl-note">${escHTML(it.note)}</div>` : ""}
      </div>
    `).join("");
    wrap.insertAdjacentHTML("beforeend", `
      <div class="wl-group">
        <div class="wl-title"><span>${group}</span><span style="font-size:11px;color:var(--muted)">5 / 5 Slots</span></div>
        <div class="wl-slots">${cards}</div>
      </div>
    `);
  });
}

function renderRoster() {
  const q = document.getElementById("rosterSearch").value.trim().toLowerCase();
  const mfg = document.getElementById("filterMfg").value;
  const burst = document.getElementById("filterBurst").value;
  const cls = document.getElementById("filterClass").value;

  const list = state.roster.filter(u =>
    u.name.toLowerCase().includes(q) &&
    (mfg === "All" || u.mfg === mfg) &&
    (burst === "All" || u.burst === burst || u.burst === "All") &&
    (cls === "All" || u.cls === cls)
  );
  document.getElementById("rosterCount").textContent = state.roster.length;
  document.getElementById("rosterContainer").innerHTML = list.map(u => `
    <div class="nikker-card el-${u.el}">
      <div class="nc-top">
        <span class="pos-badge"><span class="mfg-dot mfg-${u.mfg}">${u.mfg}</span> • ${u.el}</span>
        ${burstHTML(u.burst)}
      </div>
      <div class="nc-body">
        ${avatarHTML(u.name, u.el)}
        <div class="nc-info">
          <div class="nc-name">${u.name}</div>
          <div class="nc-meta">${starsHTML(u.stars)}<span>• ${u.cls}</span></div>
        </div>
      </div>
      <div class="nc-bottom">
        ${dollHTML(u.doll)}
      </div>
    </div>
  `).join("");
}

const escHTML = x => String(x ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// One card per cube. The member grid wraps, so any number of slots fits without layout changes.
function renderCubes() {
  const cubes = state.cubes || [];
  if (!cubes.length) return "";
  const modes = [...new Set(cubes.map(c => c.mode || "PvE"))];
  return modes.map(mode => (modes.length > 1 ? `<div class="cube-mode">${escHTML(mode)}</div>` : "") + renderCubeGrid(cubes.filter(c => (c.mode || "PvE") === mode))).join("");
}

function renderCubeGrid(cubes) {
  return `<div class="cube-grid">` + cubes.map(c => {
    const free = Math.max(0, c.slots - c.members.length);
    const members = c.members.map(name => {
      const u = findUnit(name);
      return `<div class="cube-slot" title="${escHTML(name)}">
        ${avatarHTML(name, u ? u.el : "Iron")}<div class="cube-slot-name">${escHTML(name)}</div></div>`;
    }).join("");
    const empty = `<div class="cube-slot empty"><div class="cube-plus">+</div><div class="cube-slot-name">Free</div></div>`.repeat(free);
    return `<div class="cube-card">
      <div class="cube-head"><span class="pri-name">${escHTML(c.name)}</span>
        <span class="pri-tag ${free ? "warn" : ""}">${c.level ? `Lv.${c.level} · ` : ""}${c.members.length}/${c.slots}</span></div>
      <div class="cube-members">${members}${empty}</div>
    </div>`;
  }).join("") + `</div>`;
}

const DOLL_RANK = { None: 0, R: 1, SR: 2, Treasure: 3 };

const dollText = (doll, lv) => !doll || doll === "None" ? "no doll" : doll === "Treasure" ? "Treasure" : `${doll} ${lv}`;
const dollMet = (u, doll, lv) => !!u && (DOLL_RANK[u.doll || "None"] > DOLL_RANK[doll] || (u.doll === doll && u.dollLv >= lv));

function unitCell(name) {
  const u = findUnit(name);
  return `<div class="gear-unit">${avatarHTML(name, u ? u.el : "Iron")}<div>
    <div class="pri-name">${escHTML(name)}${u ? ` <span class="pri-sub">(${escHTML(u.mfg)})</span>` : ""}</div>
    ${u ? "" : `<div class="pri-sub">Not tracked</div>`}</div></div>`;
}

function renderTreasures(list) {
  let rank = 0;
  const rows = list.map(it => {
    const u = findUnit(it.name);
    const equipped = !!u && u.doll === "Treasure";
    const starsOk = !!u && u.stars >= it.stars;
    const dollOk = dollMet(u, it.doll, it.lv);
    const need = [!starsOk && `${it.stars}★`, !dollOk && `${it.doll} ${it.lv}`].filter(Boolean).join(" + ");
    return { it, u, equipped, starsOk, dollOk, need, n: it.unranked ? "•" : "#" + ++rank };
  }).sort((a, b) => a.equipped - b.equipped);
  const tr = rows.map(r => `<tr class="${r.equipped ? "done" : ""}">
    <td class="num">${r.n}</td>
    <td>${unitCell(r.it.name)}</td>
    <td>${r.u ? `${starsHTML(r.u.stars)} <span class="doll-tag doll-${r.u.doll}">${escHTML(dollText(r.u.doll, r.u.dollLv))}</span>` : "—"}</td>
    <td>${r.it.stars}★ + <span class="doll-tag doll-${r.it.doll}">${r.it.doll} ${r.it.lv}</span>${r.it.interim && !r.starsOk && !r.equipped ? `<div class="pri-sub">Until ${r.it.stars}★: ${escHTML(r.it.interim)}</div>` : ""}</td>
    <td><span class="pri-tag ${r.equipped || !r.need ? "ok" : ""}">${r.equipped ? "Equipped" : r.need ? `Needs ${escHTML(r.need)}` : "Ready"}</span></td>
  </tr>`).join("");
  return `<div class="tbl-scroll"><table class="tbl"><thead><tr><th>#</th><th>Nikker</th><th>Equipped</th><th>Goal</th><th>Status</th></tr></thead><tbody>${tr}</tbody></table></div>`;
}

let currentDollWeapon = null;
let currentSkillGroup = 0;

function tabBar(labels, active, fn) {
  return `<div class="filter-bar sub-tabs">${labels.map((l, i) =>
    `<button class="chip ${i === active ? "active" : ""}" onclick="${fn}(${i})">${escHTML(l)}</button>`).join("")}</div>`;
}

function pickDollWeapon(i) {
  currentDollWeapon = state.priorities.dolls[i].weapon;
  renderPriorities();
}

function pickSkillGroup(i) {
  currentSkillGroup = i;
  renderSkills();
}

function renderDolls(groups) {
  let idx = groups.findIndex(g => g.weapon === currentDollWeapon);
  if (idx < 0) idx = 0;
  const bar = tabBar(groups.map(g => g.weapon), idx, "pickDollWeapon");
  groups = [groups[idx]];
  const tr = groups.map(g => g.items.map(it => {
    const u = findUnit(it.name);
    const met = dollMet(u, it.doll, it.lv);
    return `<tr class="${met ? "done" : ""}">
      <td>${unitCell(it.name)}</td>
      <td>${u ? `<span class="doll-tag doll-${u.doll}">${escHTML(dollText(u.doll, u.dollLv))}</span>` : "—"}</td>
      <td><span class="doll-tag doll-${it.doll}">${it.doll} ${it.lv}</span>${it.note ? `<div class="pri-sub">${escHTML(it.note)}</div>` : ""}</td>
      <td><span class="pri-tag ${met ? "ok" : ""}">${met ? "Done" : "To do"}</span></td>
    </tr>`;
  }).join("")).join("");
  return bar + `<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Nikker</th><th>Equipped</th><th>Goal</th><th>Status</th></tr></thead><tbody>${tr}</tbody></table></div>`;
}

function renderPriorities() {
  const wrap = document.getElementById("prioritiesContainer");
  const pr = state.priorities || {};
  const empty = `<div class="pri-empty">Nothing here yet.</div>`;
  const group = (title, body) => `
    <div class="wl-group">
      <div class="wl-title"><span>${title}</span></div>
      ${body || empty}
    </div>`;

  wrap.innerHTML =
    group("Treasures", pr.treasure?.length ? renderTreasures(pr.treasure) : "") +
    group("Dolls", pr.dolls?.length ? renderDolls(pr.dolls) : "");
  document.getElementById("cubesContainer").innerHTML = renderCubes() || empty;
}

// Skills tab: recommended upgrade paths from data/skills.json (group order, then item order = priority).
// Path text such as "4/4/4 → 7/7/7 → 10/7/10 (→ 10/10/10)": the last step before the parentheses is the budget.
function pathHTML(p) {
  if (!p) return "—";
  const m = /^(.*?)(?:\s*\((→\s*[^)]*)\))?$/.exec(p);
  const steps = m[1].split("→").map(x => x.trim()).filter(Boolean);
  const last = steps.pop();
  const head = steps.length ? `<span class="path-pre">${escHTML(steps.join(" → "))} →</span> ` : "";
  const max = m[2] ? ` <span class="path-max">(${escHTML(m[2])})</span>` : "";
  return `${head}<b class="path-last">${escHTML(last)}</b>${max}`;
}

function pathCell(side) {
  if (!side) return "—";
  return `<div>${pathHTML(side.base)}</div>` +
    (side.treasure ? `<div class="path-tr"><span class="pri-tag ok">Treasure</span> ${pathHTML(side.treasure)}</div>` : "");
}

function renderSkills() {
  const wrap = document.getElementById("skillsContainer");
  const groups = state.skills?.groups || [];
  if (!groups.length) { wrap.innerHTML = ""; return; }
  if (currentSkillGroup >= groups.length) currentSkillGroup = 0;
  // Ranks run across all non-compact groups, so a tab keeps the same #numbers as the full list.
  let rank = 0;
  const start = groups.map(g => { const s = rank; if (!g.compact) rank += g.items.length; return s; });
  const g = groups[currentSkillGroup];
  let body;
  if (g.compact) {
    body = `<div class="skill-chips">${g.items.map(it => `
      <div class="skill-chip" title="${escHTML(it.note || "")}">${avatarHTML(it.name, (findUnit(it.name) || {}).el)}
        <div><div class="pri-name">${escHTML(it.name)}</div>${it.note ? `<div class="pri-sub">${escHTML(it.note)}</div>` : ""}</div></div>`).join("")}</div>`;
  } else {
    const rows = g.items.map((it, i) => `<tr>
      <td class="num">#${start[currentSkillGroup] + i + 1}</td>
      <td>${unitCell(it.name)}</td>
      <td class="path">${pathCell(it.pve)}</td>
      <td class="path">${pathCell(it.pvp)}</td>
      <td class="pri-sub">${escHTML(it.note || "")}</td>
    </tr>`).join("");
    body = `<div class="tbl-scroll"><table class="tbl"><thead><tr><th>#</th><th>Nikker</th><th>PvE (budget → max)</th><th>PvP (budget → max)</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  wrap.innerHTML = tabBar(groups.map(x => x.title), currentSkillGroup, "pickSkillGroup") +
    `<div class="wl-group">
      ${g.note ? `<div class="pri-sub" style="margin-bottom:8px">${escHTML(g.note)}</div>` : ""}
      ${body}
    </div>`;
}

function renderAll() {
  renderSquads();
  renderGear();
  renderWishlist();
  renderRoster();
  renderPriorities();
  renderSkills();
}

initApp();