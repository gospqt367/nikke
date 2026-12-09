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
let currentSquadCat = "all";
let currentGearCls = "All";
let editingUnitName = null;

function loadOverrides() {
  try {
    const raw = localStorage.getItem(OV_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { squadActive: {}, gearSlots: {}, rosterEdits: {}, customRoster: [], wishlistEdits: {} };
}

function saveOverrides(msg = "Saved!") {
  localStorage.setItem(OV_KEY, JSON.stringify(overrides));
  showToast(msg);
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
  data.squads.forEach(sq => {
    const idx = ov.squadActive?.[sq.id];
    if (typeof idx === "number" && sq.variants[idx]) sq.activeIdx = idx;
  });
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
    const [profileRes, rosterRes, squadsRes, gearRes, wishlistRes] = await Promise.all([
      fetch("./data/profile.json", opts),
      fetch("./data/roster.json", opts),
      fetch("./data/squads.json", opts),
      fetch("./data/gear.json", opts),
      fetch("./data/wishlist.json", opts)
    ]);
    if (!profileRes.ok || !rosterRes.ok || !squadsRes.ok || !gearRes.ok || !wishlistRes.ok) {
      throw new Error("Failed to load one or more JSON files in ./data/");
    }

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
      profile: await profileRes.json(),
      roster: await rosterRes.json(),
      squads: await squadsRes.json(),
      gearPriority: await gearRes.json(),
      wishlist: await wishlistRes.json()
    };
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

function setSquadVariant(squadId, idx) {
  overrides.squadActive[squadId] = idx;
  saveOverrides("Switched squad variant");
  state = applyOverrides(repoData, overrides);
  renderSquads();
}

function renderSquads() {
  const wrap = document.getElementById("squadContainer");
  wrap.innerHTML = "";
  state.squads
    .filter(s => currentSquadCat === "all" || s.cat === currentSquadCat)
    .forEach(sq => {
      const v = sq.variants[sq.activeIdx] || sq.variants[0];
      const btns = sq.variants.length > 1
        ? `<div class="scenario-group">${sq.variants.map((vr, i) =>
            `<button class="scenario-btn ${i === sq.activeIdx ? 'active' : ''}" onclick="setSquadVariant('${sq.id}', ${i})">${vr.label}</button>`
          ).join("")}</div>`
        : "";
      const cards = v.members.map((mName, idx) => {
        const u = findUnit(mName);
        if (!u) {
          return `<div class="nikke-card" style="opacity:.65;cursor:default">
            <div class="nc-top"><span class="pos-badge">P${idx+1}</span>${burstHTML("I")}</div>
            <div class="nc-body">
              ${avatarHTML(mName, "Electric")}
              <div class="nc-info"><div class="nc-name">${mName}</div><div class="nc-meta">Target</div></div>
            </div>
          </div>`;
        }
        return `<div class="nikke-card el-${u.el}" onclick="openUnitModal('${u.name.replace(/'/g, "\\'")}')">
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
            <span class="skill-tag">${u.skillCur}</span>
            ${dollHTML(u.doll)}
          </div>
        </div>`;
      }).join("");

      wrap.insertAdjacentHTML("beforeend", `
        <div class="squad-card">
          <div class="squad-head">
            <div class="squad-title">${sq.title} <span class="tag-mode">${sq.badge}</span></div>
            ${btns}
          </div>
          <div class="team-row">${cards}</div>
          <div class="squad-note">${v.note}</div>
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
    .filter(g => currentGearCls === "All" || g.cls === currentGearCls)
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
              <div style="font-size:11px;color:var(--muted);">${g.cls} • ${starsHTML(u.stars)}</div>
            </div>
          </div>
          <div class="gear-slots">${slotsHTML}</div>
          <div style="font-size:11px;color:var(--muted);">${g.tip}</div>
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
        <div class="wl-note">${it.note}</div>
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
        <span class="skill-tag">${u.skillCur} → ${u.skillTarget}</span>
        ${dollHTML(u.doll)}
      </div>
      <div style="font-size:10px;color:var(--muted);">Cube: ${u.cube}</div>
    </div>
  `).join("");
}

function renderOverview() {
  const p = state.profile;
  if (!p) return;
  const wrap = document.getElementById("overviewContainer");
  wrap.innerHTML = `
    <div class="ov-card">
      <h3>🧭 Progression & Playstyle</h3>
      <div class="ov-item"><span class="ov-label">Normal Campaign:</span> ${p.progression.normalCampaign}</div>
      <div class="ov-item"><span class="ov-label">Hard Campaign:</span> ${p.progression.hardCampaign}</div>
      <div class="ov-item"><span class="ov-label">160 Wall:</span> ${p.progression.wall160}</div>
      <div class="ov-item"><span class="ov-label">Synchro Level:</span> Lv. ${p.progression.synchroLevel}</div>
      <div class="ov-item"><span class="ov-label">Lost Sector:</span> ${p.progression.lostSector}</div>
      <div class="ov-item"><span class="ov-label">Liberation:</span> ${p.progression.liberation}</div>
      <div class="ov-item"><span class="ov-label">Playstyle:</span> ${p.preferences.playstyle}</div>
    </div>

    <div class="ov-card">
      <h3>💎 Resources & Pull Plan</h3>
      <div class="ov-item"><span class="ov-label">Gems:</span> ${p.resources.gems}</div>
      <div class="ov-item"><span class="ov-label">Gold Mileage:</span> ${p.resources.goldMileage}</div>
      <div class="ov-item"><span class="ov-label">Silver Mileage:</span> ${p.resources.silverMileage}</div>
      <div class="ov-item"><span class="ov-label">Union Chips:</span> ${p.resources.unionChips}</div>
      <div class="ov-item"><span class="ov-label">Bonus Recruit:</span> ${p.resources.bonusRecruit}</div>
      <div class="ov-item"><span class="ov-label">Main Goal:</span> ${p.preferences.priority}</div>
    </div>

    <div class="ov-card">
      <h3>🧊 Harmony Cubes</h3>
      <ul class="ov-list">
        ${p.cubes.map(c => `<li><b>${c.name}</b> (${c.slots} slots) → ${c.assigned.join(", ")} <span style="color:var(--muted)">• ${c.priority}</span></li>`).join("")}
      </ul>
    </div>

    <div class="ov-card">
      <h3>🧸 Dolls & Treasure Roadmap</h3>
      <ul class="ov-list">
        ${p.dollsAndTreasures.equipped.map(x => `<li>✅ <b>Equipped:</b> ${x}</li>`).join("")}
        ${p.dollsAndTreasures.bagSpares.map(x => `<li>🎒 <b>Bag Spare:</b> ${x}</li>`).join("")}
        ${p.dollsAndTreasures.treasureTargets.map(x => `<li>⭐ <b>Treasure Target:</b> ${x}</li>`).join("")}
      </ul>
    </div>
  `;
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
  document.getElementById("umSkillCur").value = u.skillCur;
  document.getElementById("umSkillTarget").value = u.skillTarget;
  document.getElementById("umCube").value = u.cube;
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
    skillCur: document.getElementById("umSkillCur").value.trim() || "1/1/1",
    skillTarget: document.getElementById("umSkillTarget").value.trim() || "4/4/4",
    cube: document.getElementById("umCube").value.trim() || "None",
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
    skillCur: document.getElementById("addSkill").value.trim() || "4/4/4",
    skillTarget: "7/7/7",
    cube: "Resilience",
    doll: "None",
    img: document.getElementById("addImg").value.trim(),
    note: document.getElementById("addNote").value.trim()
  });
  saveOverrides(`Added ${name}`);
  state = applyOverrides(repoData, overrides);
  closeModal("addModal");
  renderAll();
}

function resetLocalEdits() {
  if (confirm("Clear your local browser edits and sync cleanly with ./data/*.json?")) {
    overrides = { squadActive: {}, gearSlots: {}, rosterEdits: {}, customRoster: [], wishlistEdits: {} };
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
  renderOverview();
}

initApp();