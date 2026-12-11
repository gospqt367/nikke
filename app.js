const OV_KEY = "nikke_gospqt_overrides_v2";
const L2D_URL = "https://raw.githubusercontent.com/Nikke-db/Nikke-db.github.io/main/src/utils/json/l2d.ts";
const ICON_BASE = "https://nikke-db-legacy.pages.dev/images/sprite/si_";
const NAME_ALIASES = {
  "anis (sr)": "anis",
  "n102 (sr)": "n102",
  "neon (sr)": "neon",
  "asuka": "asuka shikinami langley"
};

// Icons are downloaded into ./icons/ by .github/workflows/fetch-icons.yml (same origin, never blocked)
const USE_LOCAL_ICONS = true;

let repoData = null;
let state = null;
let nikkeIdMap = {};
let overrides = loadOverrides();
let currentSquadCat = "pve";
let currentGearCls = "Attacker";
let editingUnitName = null;

function emptyOverrides() {
  return { base: "", squadSwap: {}, gearSlots: {}, rosterEdits: {}, customRoster: [], wishlistEdits: {} };
}

function loadOverrides() {
  try {
    const raw = localStorage.getItem(OV_KEY);
    if (raw) return { ...emptyOverrides(), ...JSON.parse(raw) };
  } catch (e) {}
  return emptyOverrides();
}

function saveOverrides(msg = "Saved!") {
  try { localStorage.setItem(OV_KEY, JSON.stringify(overrides)); } catch (e) {}
  showToast(msg);
}

function countLocalEdits() {
  const o = overrides;
  return Object.keys(o.rosterEdits || {}).length + (o.customRoster || []).length +
    Object.keys(o.gearSlots || {}).length + Object.keys(o.squadSwap || {}).length +
    Object.keys(o.wishlistEdits || {}).length;
}

function hashText(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return String(h);
}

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

function applyOverrides(base, ov) {
  const data = structuredClone(base);
  data.roster = data.roster.map(u => {
    const ed = ov.rosterEdits?.[u.name];
    return ed ? { ...u, ...ed } : u;
  });
  (ov.customRoster || []).forEach(cu => {
    if (!data.roster.some(u => u.name.toLowerCase() === cu.name.toLowerCase())) {
      data.roster.unshift(cu);
    }
  });
  joinUnits(data);
  data.gearPriority.forEach(g => {
    if (ov.gearSlots?.[g.name]) g.slots = [...ov.gearSlots[g.name]];
  });
  Object.entries(data.wishlist).forEach(([grp, items]) => {
    items.forEach((it, idx) => {
      const customName = ov.wishlistEdits?.[grp]?.[idx];
      if (customName !== undefined) it.name = customName;
    });
  });
  return data;
}

async function initApp() {
  try {
    const opts = { cache: "no-store" };
    const files = ["roster", "squads", "gear", "wishlist", "priorities", "catalog", "cubes"];
    const responses = await Promise.all(files.map(f => fetch(`./data/${f}.json`, opts)));
    if (responses.some(r => !r.ok)) {
      throw new Error("Failed to load one or more JSON files in ./data/");
    }
    const texts = await Promise.all(responses.map(r => (r.ok ? r.text() : Promise.resolve("{}"))));

    // Load Nikke-db ID index for icons (fail-safe so app still loads if offline)
    if (!USE_LOCAL_ICONS) try {
      const l2dRes = await fetch(L2D_URL);
      if (l2dRes.ok) {
        const text = await l2dRes.text();
        const blockRe = /\{[^{}]*\}/g;
        let m;
        while ((m = blockRe.exec(text)) !== null) {
          const block = m[0];
          const idMatch = block.match(/["']?id["']?\s*:\s*['"]([^'"]+)['"]/);
          const nameMatch = block.match(/["']?name["']?\s*:\s*['"]([^'"]+)['"]/);
          if (idMatch && nameMatch) {
            nikkeIdMap[nameMatch[1].toLowerCase().trim()] = idMatch[1].trim();
          }
        }
      }
    } catch (e) {}

    repoData = {
      roster: JSON.parse(texts[0]),
      squads: JSON.parse(texts[1]),
      gearPriority: JSON.parse(texts[2]),
      wishlist: JSON.parse(texts[3]),
      priorities: JSON.parse(texts[4]),
      catalog: JSON.parse(texts[5]),
      cubes: JSON.parse(texts[6])
    };

    // The repo is the source of truth. If data/*.json changed since the last visit,
    // drop browser-only edits so they can never hide an update made in the repo.
    const stamp = hashText(texts.join("|"));
    if (overrides.base !== stamp) {
      const hadEdits = countLocalEdits() > 0;
      overrides = { ...emptyOverrides(), base: stamp };
      if (hadEdits) saveOverrides("Repo data updated. Browser-only edits were cleared.");
      else { try { localStorage.setItem(OV_KEY, JSON.stringify(overrides)); } catch (e) {} }
    }
    state = applyOverrides(repoData, overrides);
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

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

function findUnit(name) {
  return state.roster.find(u => u.name.toLowerCase() === name.toLowerCase());
}

function getIconUrl(name) {
  if (!name || name.includes("(Target)")) return "";
  if (USE_LOCAL_ICONS) {
    const clean = name.replace(/\(.*?\)/g, "").replace(/:/g, "").trim().replace(/\s+/g, "_");
    return `./icons/${encodeURIComponent(clean + ".png")}`;
  }
  const key = name.toLowerCase().trim();
  const id = nikkeIdMap[key] || nikkeIdMap[NAME_ALIASES[key]];
  if (!id) return "";
  const fullId = String(id).startsWith("c") ? id : `c${id}`;
    return `${ICON_BASE}${fullId}_00_s.png`;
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

function slotName(sq, idx) {
  const picked = overrides.squadSwap?.[`${sq.id}:${idx + 1}`];
  const ok = picked && (sq.swaps || []).some(w => w.pos === idx + 1 && w.with === picked);
  return ok ? picked : sq.members[idx];
}

function setSwap(sqId, pos, name) {
  const sq = state.squads.find(x => x.id === sqId);
  if (!sq) return;
  overrides.squadSwap = overrides.squadSwap || {};
  const key = `${sqId}:${pos}`;
  if (name === sq.members[pos - 1]) delete overrides.squadSwap[key]; else overrides.squadSwap[key] = name;
  saveOverrides("Swap saved in this browser");
  renderSquads();
  updateEditBadge();
}

function swapSelectHTML(sq, idx) {
  const opts = (sq.swaps || []).filter(w => w.pos === idx + 1);
  if (!opts.length) return `<div class="swap-spacer"></div>`;
  const cur = slotName(sq, idx), main = sq.members[idx];
  const o = (val, label) => `<option value="${escHTML(val)}" ${val === cur ? "selected" : ""}>${escHTML(label)}</option>`;
  return `<select class="swap-select ${cur !== main ? "swapped" : ""}" aria-label="Swap P${idx + 1}" onchange="setSwap('${sq.id}', ${idx + 1}, this.value)">
    ${o(main, `⇄ ${main} (main)`)}
    ${opts.map(w => o(w.with, `${w.with}${w.why ? " — " + w.why : ""}`)).join("")}
  </select>`;
}

function renderSquads() {
  const wrap = document.getElementById("squadContainer");
  wrap.innerHTML = "";
  state.squads
    .filter(s => s.cat === currentSquadCat)
    .forEach(sq => {
      const cards = sq.members.map((_, idx) => {
        const mName = slotName(sq, idx);
        const u = findUnit(mName);
        if (!u) {
          return `<div class="slot"><div class="nikke-card" style="opacity:.65;cursor:default">
            <div class="nc-top"><span class="pos-badge">P${idx+1}</span></div>
            <div class="nc-body">
              ${avatarHTML(mName, "Electric")}
              <div class="nc-info"><div class="nc-name">${mName}</div><div class="nc-meta">${mName.includes("(Target)") ? "Target" : "Not tracked"}</div></div>
            </div>
          </div>${swapSelectHTML(sq, idx)}</div>`;
        }
        return `<div class="slot"><div class="nikke-card el-${u.el}" onclick="openUnitModal('${u.name.replace(/'/g, "\\'")}')">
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
        </div>${swapSelectHTML(sq, idx)}</div>`;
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

function cycleGearSlot(name, slotIdx) {
  const item = state.gearPriority.find(g => g.name === name);
  if (!item) return;
  const cur = item.slots[slotIdx];
  const next = TIERS[(TIERS.indexOf(cur) + 1) % TIERS.length];
  item.slots[slotIdx] = next;
  overrides.gearSlots[name] = [...item.slots];
  saveOverrides(`${name} (${SLOT_NAMES[slotIdx]}): ${next}`);
  renderGear();
}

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
        `<button class="gear-slot" data-tier="${tier}" onclick="cycleGearSlot('${g.name.replace(/'/g, "\\'")}', ${idx})">${SLOT_NAMES[idx]}: ${tier}</button>`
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

function updateWishlistSlot(group, idx, val) {
  if (!overrides.wishlistEdits[group]) overrides.wishlistEdits[group] = {};
  overrides.wishlistEdits[group][idx] = val;
  saveOverrides("Wishlist updated");
  state = applyOverrides(repoData, overrides);
  renderWishlist();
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
        <input type="text" value="${it.name.replace(/"/g, '&quot;')}" onchange="updateWishlistSlot('${group}', ${idx}, this.value)" />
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
    <div class="nikke-card el-${u.el}" onclick="openUnitModal('${u.name.replace(/'/g, "\\'")}')">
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
const jsq = x => String(x).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

// One card per cube. The member grid wraps, so any number of slots fits without layout changes.
function renderCubes() {
  const cubes = state.cubes || [];
  if (!cubes.length) return "";
  return `<div class="cube-grid">` + cubes.map(c => {
    const free = Math.max(0, c.slots - c.members.length);
    const members = c.members.map(name => {
      const u = findUnit(name);
      const click = u ? ` onclick="openUnitModal('${jsq(u.name)}')"` : "";
      return `<div class="cube-slot${u ? " pri-click" : ""}" title="${escHTML(name)}"${click}>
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
  return `<div class="gear-unit pri-click" onclick="openUnitModal('${jsq(u.name)}')">${avatarHTML(u.name, u.el)}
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

// One column per weapon. "now" comes from the roster, so it updates when the owner edits a doll.
function renderDolls(groups) {
  return `<div class="doll-grid">` + groups.map(g => {
    const rows = g.items.map(it => {
      const u = findUnit(it.name);
      const cur = u ? u.doll || "None" : "None";
      const met = !!u && (DOLL_RANK[cur] > DOLL_RANK[it.doll] || (cur === it.doll && u.dollLv >= it.lv));
      const now = !u ? "" : cur === "None" ? "no doll" : cur === "Treasure" ? "Treasure" : `${cur} ${u.dollLv}`;
      const click = u ? ` onclick="openUnitModal('${jsq(u.name)}')"` : "";
      return `<div class="doll-row${u ? " pri-click" : ""}${met ? " met" : ""}"${click}>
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

function openUnitModal(name) {
  const u = findUnit(name);
  if (!u) return;
  editingUnitName = u.name;
  document.getElementById("umAvatar").innerHTML = avatarHTML(u.name, u.el);
  document.getElementById("umTitle").textContent = u.name;
  document.getElementById("umMeta").textContent = `${u.mfg} • ${u.el} • Burst ${u.burst} • ${u.cls}`;
  document.getElementById("umStars").value = u.stars;
  document.getElementById("umDoll").value = u.doll || "None";
  document.getElementById("umDollLv").value = u.dollLv || 0;
  document.getElementById("umImg").value = u.img || "";
  document.getElementById("umNote").value = u.note || "";
  document.getElementById("unitModal").classList.add("open");
}

function saveUnitEdit() {
  const u = findUnit(editingUnitName);
  if (!u) return;
  const patch = {
    stars: Number(document.getElementById("umStars").value),
    doll: document.getElementById("umDoll").value,
    dollLv: Number(document.getElementById("umDollLv").value) || 0,
    img: document.getElementById("umImg").value.trim(),
    note: document.getElementById("umNote").value.trim()
  };
  const customIdx = (overrides.customRoster || []).findIndex(c => c.name === u.name);
  if (customIdx >= 0) {
    overrides.customRoster[customIdx] = { ...overrides.customRoster[customIdx], ...patch };
  } else {
    overrides.rosterEdits[u.name] = patch;
  }
  saveOverrides(`Updated ${u.name}`);
  state = applyOverrides(repoData, overrides);
  closeModal("unitModal");
  renderAll();
}

function openAddModal() {
  document.getElementById("addName").value = "";
  document.getElementById("addImg").value = "";
  document.getElementById("addNote").value = "";
  document.getElementById("addModal").classList.add("open");
}

function confirmAddNikke() {
  const name = document.getElementById("addName").value.trim();
  if (!name) return alert("Please enter a Nikke name!");
  if (findUnit(name)) return alert("This Nikke is already in your roster!");
  overrides.customRoster.unshift({
    name,
    mfg: document.getElementById("addMfg").value,
    el: document.getElementById("addEl").value,
    burst: document.getElementById("addBurst").value,
    cls: document.getElementById("addClass").value,
    stars: Number(document.getElementById("addStars").value),
    skillBudget: document.getElementById("addSkill").value.trim() || null,
    skillMax: null,
    doll: "None",
    dollLv: 0,
    img: document.getElementById("addImg").value.trim(),
    note: document.getElementById("addNote").value.trim()
  });
  saveOverrides(`Added ${name}`);
  state = applyOverrides(repoData, overrides);
  closeModal("addModal");
  renderAll();
}

function resetLocalEdits() {
  if (confirm("Clear your browser-only edits and show exactly what is in ./data/*.json?")) {
    overrides = { ...emptyOverrides(), base: overrides.base };
    saveOverrides("Synced cleanly with repo data!");
    state = applyOverrides(repoData, overrides);
    renderAll();
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

function renderAll() {
  renderSquads();
  renderGear();
  renderWishlist();
  renderRoster();
  renderPriorities();
  updateEditBadge();
}

function updateEditBadge() {
  const btn = document.getElementById("resetBtn");
  const n = countLocalEdits();
  btn.textContent = n ? `Reset Local Edits (${n})` : "Reset Local Edits";
  btn.title = n ? "These edits exist only in this browser, not in the repo. Ask the AI to save them to data/*.json." : "Browser matches the repo.";
}

initApp();