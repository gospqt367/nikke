// Read-only site: everything shown comes from data/*.json.
// Icons are downloaded into ./icons/ by .github/workflows/fetch-icons.yml.
let state = null;
let currentSquadCat = "pve";
let currentGearCls = "Attacker";

function joinUnits(data) {
  const cat = Object.fromEntries((data.catalog || []).map(c => [c.name, c]));
  data.roster = data.roster.map(u => {
    const c = cat[u.name] || {};
    return { mfg: "", el: "Iron", burst: "I", cls: "Attacker", skillBudget: null, skillMax: null, ...c, ...u, mfg: u.mfg ?? c.mfg ?? "" };
  });
  return data;
}

function skillText(u) {
  if (!u.skillBudget) return "—";
  return u.skillMax && u.skillMax !== u.skillBudget ? `${u.skillBudget} → ${u.skillMax}` : u.skillBudget;
}

async function initApp() {
  try {
    const opts = { cache: "no-store" };
    const files = ["roster", "squads", "gear", "wishlist", "priorities", "catalog", "cubes"];
    const responses = await Promise.all(files.map(f => fetch(`./data/${f}.json`, opts)));
    if (responses.some(r => !r.ok)) {
      throw new Error("Failed to load one or more JSON files in ./data/");
    }
    const texts = await Promise.all(responses.map(r => r.text()));

    const [roster, squads, gearPriority, wishlist, priorities, catalog, cubes] = texts.map(t => JSON.parse(t));
    state = joinUnits({ roster, squads, gearPriority, wishlist, priorities, catalog, cubes });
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
  const val = (b === "1" || b === "I") ? "I" : (b === "2" || b === "II") ? "II" : "III";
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
          return `<div class="nikke-card" style="opacity:.65">
            <div class="nc-top"><span class="pos-badge">P${idx+1}</span></div>
            <div class="nc-body">
              ${avatarHTML(mName, "Electric")}
              <div class="nc-info"><div class="nc-name">${mName}</div><div class="nc-meta">${mName.includes("(Target)") ? "Target" : "Not tracked"}</div></div>
            </div>
          </div>`;
        }
        return `<div class="nikke-card el-${u.el}">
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
            <span class="skill-tag">${skillText(u)}</span>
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

function filterGearClass(cls, btn) {
  currentGearCls = cls;
  document.querySelectorAll("#tab-gear .chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  renderGear();
}

const TIERS = ["T7-8", "T9", "T9M", "OL"];
const SLOT_NAMES = ["Head", "Chest", "Gloves", "Boots"];

function renderGear() {
  const allSlots = state.gearPriority.flatMap(g => g.slots);
  const count = t => allSlots.filter(x => x === t).length;
  document.getElementById("gearSummary").innerHTML = `
    <div class="stat-pill">Total Tracked: ${allSlots.length} slots</div>
    <div class="stat-pill" style="color:#e9d5ff">T9: ${count("T9")}</div>
    <div class="stat-pill" style="color:#fef08a">T9M: ${count("T9M")}</div>
    <div class="stat-pill" style="color:#fecaca">Overload (OL): ${count("OL")}</div>
  `;

  const wrap = document.getElementById("gearContainer");
  wrap.innerHTML = "";
  state.gearPriority
    .filter(g => (findUnit(g.name)?.cls || "") === currentGearCls)
    .sort((a, b) => a.rank - b.rank)
    .forEach(g => {
      const u = findUnit(g.name) || { mfg: "", el: "Iron", stars: 0 };
      const slotsHTML = g.slots.map((tier, idx) =>
        `<span class="gear-slot" data-tier="${tier}">${SLOT_NAMES[idx]}: ${tier}</span>`
      ).join("");

      wrap.insertAdjacentHTML("beforeend", `
        <div class="gear-row">
          <div class="rank-num">#${g.rank}</div>
          <div class="gear-unit">
            ${avatarHTML(g.name, u.el)}
            <div>
              <div style="font-weight:800;font-size:14px;">${g.name} <span class="mfg-dot mfg-${u.mfg}" style="font-size:11px;">(${u.mfg})</span></div>
              <div style="font-size:11px;color:var(--muted);">${u.cls || ""} • ${starsHTML(u.stars)}</div>
            </div>
          </div>
          <div class="gear-slots">${slotsHTML}</div>
          <div style="font-size:11px;color:var(--muted);">${escHTML(g.tip)}</div>
        </div>
      `);
    });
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
    (burst === "All" || u.burst === burst) &&
    (cls === "All" || u.cls === cls)
  );
  document.getElementById("rosterCount").textContent = state.roster.length;
  document.getElementById("rosterContainer").innerHTML = list.map(u => `
    <div class="nikke-card el-${u.el}">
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
        <span class="skill-tag">${skillText(u)}</span>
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
      ${c.note ? `<div class="pri-why">${escHTML(c.note)}</div>` : ""}
    </div>`;
  }).join("") + `</div>`;
}

function priUnit(name) {
  const u = findUnit(name);
  if (!u) {
    return `<div class="gear-unit">${avatarHTML(name, "Iron")}<div><div class="pri-name">${escHTML(name)}</div><div class="pri-sub">Not owned yet</div></div></div>`;
  }
  return `<div class="gear-unit">${avatarHTML(u.name, u.el)}
    <div><div class="pri-name">${escHTML(u.name)} <span class="pri-sub">(${escHTML(u.mfg)})</span></div>
    <div class="pri-sub">${escHTML(u.cls)} ${burstHTML(u.burst)}</div></div></div>`;
}

const DOLL_RANK = { None: 0, R: 1, SR: 2, Treasure: 3 };

function renderTreasures(list) {
  let rank = 0;
  return `<div class="pri-list">` + list.map(it => {
    const u = findUnit(it.name);
    const owned = !!u && u.doll === "Treasure";
    const steps = (it.steps || []).map(st => {
      const done = owned || (st.minStars !== undefined ? !!u && u.stars >= st.minStars
        : st.minDollLv !== undefined ? !!u && u.dollLv >= st.minDollLv && (!st.doll || u.doll === st.doll)
        : !!st.done);
      return { label: st.label, done };
    });
    const n = steps.filter(x => x.done).length;
    const ready = steps.length > 0 && n === steps.length;
    const starStep = (it.steps || []).find(st => st.minStars !== undefined);
    const waiting = it.interim && starStep && !owned && (!u || u.stars < starStep.minStars);
    return `<div class="pri-row">
      <div class="rank-num">${it.unranked ? "•" : "#" + ++rank}</div>${priUnit(it.name)}
      <div class="pri-mid">
        <div class="pri-steps">${steps.map(x => `<span class="pri-step ${x.done ? "done" : ""}">${x.done ? "✓" : "○"} ${escHTML(x.label)}</span>`).join("")}</div>
        <span class="pri-tag ${ready ? "ok" : ""}">${owned ? "Equipped" : ready ? "Ready" : `${n}/${steps.length}`}</span>
      </div>
      <div class="pri-why">${waiting ? `Until ${escHTML(starStep.label)}: ${escHTML(it.interim)}` : ""}</div>
    </div>`;
  }).join("") + `</div>`;
}

// One column per weapon. "Now" comes from the roster.
function renderDolls(groups) {
  return `<div class="doll-grid">` + groups.map(g => {
    const rows = g.items.map(it => {
      const u = findUnit(it.name);
      const cur = u ? u.doll || "None" : "None";
      const met = !!u && (DOLL_RANK[cur] > DOLL_RANK[it.doll] || (cur === it.doll && u.dollLv >= it.lv));
      const now = !u ? "" : cur === "None" ? "no doll" : cur === "Treasure" ? "Treasure" : `${cur} ${u.dollLv}`;
      return `<div class="doll-row${met ? " met" : ""}">
        ${avatarHTML(it.name, u ? u.el : "Iron")}
        <div class="doll-info"><div class="doll-name">${escHTML(it.name)}</div>
          <div class="pri-sub">${now ? `Now: ${escHTML(now)}` : "Not tracked"}</div>
          ${it.note ? `<div class="pri-sub">${escHTML(it.note)}</div>` : ""}</div>
        <span class="doll-tag doll-${it.doll}">${met ? "✓ " : ""}${it.doll} ${it.lv}</span>
      </div>`;
    }).join("");
    return `<div class="doll-col"><div class="doll-weapon">${escHTML(g.weapon)}</div>${rows}</div>`;
  }).join("") + `</div>`;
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
    group("Dolls", pr.dolls?.length ? renderDolls(pr.dolls) : "") +
    group("Cubes", renderCubes());
}

function renderAll() {
  renderSquads();
  renderGear();
  renderWishlist();
  renderRoster();
  renderPriorities();
}

initApp();