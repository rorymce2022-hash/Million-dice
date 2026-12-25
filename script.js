const DIE_MAX = 1_000_000;
const STORAGE_KEY = "millionDicePetsOverdriveV3";
const CRATE_COST = 25;
const MAX_EQUIPPED_PETS = 2;

const COLOR_TIERS = [
  { name: "Sky Blue", hex: "#38bdf8", glow: "rgba(56, 189, 248, 0.24)", mult: 1, cost: 0 },
  { name: "Emerald", hex: "#34d399", glow: "rgba(52, 211, 153, 0.24)", mult: 1.35, cost: 35 },
  { name: "Violet", hex: "#a78bfa", glow: "rgba(167, 139, 250, 0.24)", mult: 1.85, cost: 90 },
  { name: "Solar Gold", hex: "#facc15", glow: "rgba(250, 204, 21, 0.26)", mult: 2.6, cost: 200 },
  { name: "Crimson Nova", hex: "#fb7185", glow: "rgba(251, 113, 133, 0.26)", mult: 3.75, cost: 400 }
];

const PET_POOL = [
  { id: "sprout", emoji: "🌱", name: "Sproutling", rarity: "common", multBonus: 0.2, weight: 45 },
  { id: "gecko", emoji: "🦎", name: "Neon Gecko", rarity: "common", multBonus: 0.25, weight: 35 },
  { id: "owl", emoji: "🦉", name: "Night Owl", rarity: "rare", multBonus: 0.5, weight: 22 },
  { id: "fox", emoji: "🦊", name: "Ember Fox", rarity: "rare", multBonus: 0.65, weight: 18 },
  { id: "dragon", emoji: "🐉", name: "Rift Dragon", rarity: "epic", multBonus: 1.1, weight: 9 },
  { id: "phoenix", emoji: "🔥", name: "Sun Phoenix", rarity: "mythic", multBonus: 1.8, weight: 4 }
];

const SKILLS = [
  {
    id: "extraDice",
    name: "+1 Extra Die",
    maxRank: 4,
    baseCost: 30,
    costStep: 35,
    describe: (rank) =>
      `Rolls ${rank + 2} dice and sums them (currently ${rank + 1} die).`
  },
  {
    id: "luckyFloor",
    name: "Lucky Floor",
    maxRank: 4,
    baseCost: 15,
    costStep: 20,
    describe: (rank) =>
      `Raises minimum roll by +${((rank + 1) * 20_000).toLocaleString()} (currently +${(rank * 20_000).toLocaleString()}).`
  },
  {
    id: "highBias",
    name: "High Roller Bias",
    maxRank: 4,
    baseCost: 18,
    costStep: 22,
    describe: (rank) =>
      `Best of ${rank + 2} draws per die (currently ${rank + 1} draw${rank === 0 ? "" : "s"}).`
  },
  {
    id: "rareMagnet",
    name: "Rare Magnet",
    maxRank: 4,
    baseCost: 22,
    costStep: 25,
    describe: (rank) =>
      `Rare zone within ${(rank + 1) * 150} of 1 or 1,000,000 (currently ${rank * 150}).`
  },
  {
    id: "lpBonus",
    name: "Base LP Boost",
    maxRank: 3,
    baseCost: 25,
    costStep: 30,
    describe: (rank) =>
      `Adds +${rank + 2} base LP per roll (currently +${rank + 1}).`
  }
];

const diceBox = document.getElementById("dice-box");
const diceTray = document.getElementById("dice-tray");
const rollBtn = document.getElementById("roll-btn");
const roll10Btn = document.getElementById("roll10-btn");
const crateBtn = document.getElementById("crate-btn");
const resetBtn = document.getElementById("reset-btn");
const tierPill = document.getElementById("tier-pill");
const feverLabel = document.getElementById("fever-label");
const feverPct = document.getElementById("fever-pct");
const feverFill = document.getElementById("fever-fill");
const resultDisplay = document.getElementById("result-display");
const breakdownDisplay = document.getElementById("breakdown-display");
const statusMsg = document.getElementById("status-msg");
const luckPointsEl = document.getElementById("luck-points");
const totalRollsEl = document.getElementById("total-rolls");
const bestRollEl = document.getElementById("best-roll");
const rareHitsEl = document.getElementById("rare-hits");
const multDisplayEl = document.getElementById("mult-display");
const petSlotsInfoEl = document.getElementById("pet-slots-info");
const petsGridEl = document.getElementById("pets-grid");
const colorLadderEl = document.getElementById("color-ladder");
const colorInfoEl = document.getElementById("color-info");
const skillsGridEl = document.getElementById("skills-grid");
const perksSummaryEl = document.getElementById("perks-summary");
const historyListEl = document.getElementById("history-list");

let state = loadState();
let isRolling = false;

renderAll();

function defaultState() {
  return {
    luckPoints: 0,
    totalRolls: 0,
    bestRoll: 0,
    rareHits: 0,
    colorTier: 0,
    fever: 0,
    overdriveRolls: 0,
    ownedPets: [],
    equippedPets: [],
    history: [],
    ranks: {
      extraDice: 0,
      luckyFloor: 0,
      highBias: 0,
      rareMagnet: 0,
      lpBonus: 0
    }
  };
}

function loadState() {
  const base = defaultState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") {
      const validIds = new Set(PET_POOL.map((p) => p.id));
      const ownedPets = Array.isArray(saved.ownedPets)
        ? saved.ownedPets.filter((id) => validIds.has(id))
        : [];
      const equippedPets = Array.isArray(saved.equippedPets)
        ? saved.equippedPets.filter((id) => ownedPets.includes(id)).slice(0, MAX_EQUIPPED_PETS)
        : [];

      return {
        luckPoints: Number(saved.luckPoints) || 0,
        totalRolls: Number(saved.totalRolls) || 0,
        bestRoll: Number(saved.bestRoll) || 0,
        rareHits: Number(saved.rareHits) || 0,
        colorTier: Math.min(COLOR_TIERS.length - 1, Math.max(0, Number(saved.colorTier) || 0)),
        fever: Math.min(100, Math.max(0, Number(saved.fever) || 0)),
        overdriveRolls: Math.max(0, Number(saved.overdriveRolls) || 0),
        ownedPets,
        equippedPets,
        history: Array.isArray(saved.history) ? saved.history.slice(0, 8) : [],
        ranks: {
          extraDice: Math.min(4, Math.max(0, Number(saved.ranks?.extraDice) || 0)),
          luckyFloor: Math.min(4, Math.max(0, Number(saved.ranks?.luckyFloor) || 0)),
          highBias: Math.min(4, Math.max(0, Number(saved.ranks?.highBias) || 0)),
          rareMagnet: Math.min(4, Math.max(0, Number(saved.ranks?.rareMagnet) || 0)),
          lpBonus: Math.min(3, Math.max(0, Number(saved.ranks?.lpBonus) || 0))
        }
      };
    }
  } catch (_) {
    // Ignore storage read errors.
  }
  return base;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // Ignore storage write errors.
  }
}

function getCurrentTier() {
  return COLOR_TIERS[state.colorTier] || COLOR_TIERS[0];
}

function getPetBonusMult() {
  return state.equippedPets.reduce((sum, petId) => {
    const pet = PET_POOL.find((p) => p.id === petId);
    return sum + (pet ? pet.multBonus : 0);
  }, 0);
}

function getTotalMultiplier() {
  const tierMult = getCurrentTier().mult;
  const petBonus = getPetBonusMult();
  const overdriveBonus = state.overdriveRolls > 0 ? 1.5 : 1;
  return Number(((tierMult + petBonus) * overdriveBonus).toFixed(2));
}

function getDiceCount() {
  return state.ranks.extraDice + 1;
}

function getMinDieRoll() {
  return Math.min(DIE_MAX, state.ranks.luckyFloor * 20_000 + 1);
}

function getRareRadius() {
  return state.ranks.rareMagnet * 150;
}

function isSingleDieRare(num) {
  const radius = getRareRadius();
  return num <= 1 + radius || num >= DIE_MAX - radius;
}

function rollSingleDie() {
  const minRoll = getMinDieRoll();
  const span = DIE_MAX - minRoll + 1;
  const draws = state.ranks.highBias + 1 + (state.overdriveRolls > 0 ? 1 : 0);

  let best = 0;
  for (let i = 0; i < draws; i += 1) {
    const candidate = Math.floor(Math.random() * span) + minRoll;
    if (candidate > best) {
      best = candidate;
    }
  }
  return best;
}

function rollAllDice() {
  const count = getDiceCount();
  const rolls = [];
  let total = 0;
  let rareCount = 0;

  for (let i = 0; i < count; i += 1) {
    const val = rollSingleDie();
    rolls.push(val);
    total += val;
    if (isSingleDieRare(val)) {
      rareCount += 1;
    }
  }

  return { total, rolls, rareCount };
}

function applySingleOutcome(outcome) {
  const rare = outcome.rareCount > 0;
  const mult = getTotalMultiplier();
  const baseLp = 1 + state.ranks.lpBonus + outcome.rareCount * 4;
  const earnedLp = Math.max(1, Math.round(baseLp * mult));

  state.totalRolls += 1;
  state.luckPoints += earnedLp;
  if (outcome.total > state.bestRoll) {
    state.bestRoll = outcome.total;
  }
  if (rare) {
    state.rareHits += outcome.rareCount;
  }

  if (state.overdriveRolls > 0) {
    state.overdriveRolls -= 1;
  } else {
    const feverGain = rare ? 45 : outcome.total >= 650_000 * getDiceCount() ? 22 : 12;
    state.fever = Math.min(100, state.fever + feverGain);
    if (state.fever >= 100) {
      state.fever = 0;
      state.overdriveRolls = 5;
    }
  }

  state.history.unshift({ total: outcome.total, rare });
  state.history = state.history.slice(0, 8);

  return { rare, earnedLp, mult };
}

function performRolls(count) {
  if (isRolling) return;
  isRolling = true;
  setButtonsDisabled(true);
  diceBox.classList.add("rolling");
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = count > 1 ? `Rolling ${count} times...` : "Rolling...";

  let ticks = 0;
  const spin = setInterval(() => {
    const preview = rollAllDice();
    resultDisplay.textContent = preview.total.toLocaleString();
    ticks += 1;

    if (ticks >= 8) {
      clearInterval(spin);
      let lastOutcome = null;
      let lastMeta = null;
      let batchLp = 0;
      let batchRares = 0;

      for (let i = 0; i < count; i += 1) {
        const outcome = rollAllDice();
        const meta = applySingleOutcome(outcome);
        lastOutcome = outcome;
        lastMeta = meta;
        batchLp += meta.earnedLp;
        batchRares += outcome.rareCount;
      }

      resultDisplay.textContent = lastOutcome.total.toLocaleString();
      if (lastOutcome.rareCount > 0) {
        resultDisplay.classList.add("rare");
      }

      if (lastOutcome.rolls.length > 1) {
        breakdownDisplay.textContent = `${lastOutcome.rolls.map((r) => r.toLocaleString()).join(" + ")} = ${lastOutcome.total.toLocaleString()}`;
      } else {
        breakdownDisplay.textContent = `1 die active · Max ${DIE_MAX.toLocaleString()}`;
      }

      if (count === 1) {
        statusMsg.textContent = state.overdriveRolls > 0
          ? `OVERDRIVE ACTIVE (${state.overdriveRolls} rolls left)! Earned +${lastMeta.earnedLp} LP.`
          : lastMeta.rare
            ? `Rare hit! Rolled ${lastOutcome.total.toLocaleString()} for +${lastMeta.earnedLp} LP!`
            : `Rolled ${lastOutcome.total.toLocaleString()} (+${lastMeta.earnedLp} LP).`;
      } else {
        statusMsg.textContent = `Completed ${count} rolls: earned +${batchLp} LP total${batchRares > 0 ? ` and ${batchRares} rare hit(s)` : ""}!`;
      }

      saveState();
      renderAll();

      diceBox.classList.remove("rolling");
      isRolling = false;
      setButtonsDisabled(false);
    }
  }, 45);
}

function openMysteryCrate() {
  if (isRolling || state.luckPoints < CRATE_COST) return;
  state.luckPoints -= CRATE_COST;

  const roll = Math.random();
  if (roll < 0.65) {
    const totalWeight = PET_POOL.reduce((acc, p) => acc + p.weight, 0);
    let pick = Math.random() * totalWeight;
    let chosen = PET_POOL[0];
    for (const pet of PET_POOL) {
      pick -= pet.weight;
      if (pick <= 0) {
        chosen = pet;
        break;
      }
    }

    if (!state.ownedPets.includes(chosen.id)) {
      state.ownedPets.push(chosen.id);
      if (state.equippedPets.length < MAX_EQUIPPED_PETS) {
        state.equippedPets.push(chosen.id);
      }
      statusMsg.textContent = `New Pet Hatched: ${chosen.emoji} ${chosen.name} (+${chosen.multBonus.toFixed(2)}x)!`;
    } else {
      const refund = 10;
      state.luckPoints += refund;
      statusMsg.textContent = `Duplicate ${chosen.emoji} ${chosen.name}—converted into +${refund} LP!`;
    }
  } else if (roll < 0.88) {
    const bonusLp = 40;
    state.luckPoints += bonusLp;
    statusMsg.textContent = `Crate Jackpot! Found a stash of +${bonusLp} LP!`;
  } else {
    statusMsg.textContent = "Empty crate... just a little dust inside.";
  }

  saveState();
  renderAll();
}

function toggleEquipPet(petId) {
  if (isRolling || !state.ownedPets.includes(petId)) return;
  const idx = state.equippedPets.indexOf(petId);
  if (idx >= 0) {
    state.equippedPets.splice(idx, 1);
  } else {
    if (state.equippedPets.length >= MAX_EQUIPPED_PETS) {
      state.equippedPets.shift();
    }
    state.equippedPets.push(petId);
  }
  saveState();
  renderAll();
}

function unlockNextColor() {
  if (isRolling) return;
  const nextIndex = state.colorTier + 1;
  if (nextIndex >= COLOR_TIERS.length) return;
  const nextTier = COLOR_TIERS[nextIndex];
  if (state.luckPoints < nextTier.cost) return;

  state.luckPoints -= nextTier.cost;
  state.colorTier = nextIndex;
  statusMsg.textContent = `Unlocked ${nextTier.name} (${nextTier.mult}x tier)!`;
  saveState();
  renderAll();
}

function buySkill(skillId) {
  if (isRolling) return;
  const skill = SKILLS.find((s) => s.id === skillId);
  if (!skill) return;
  const rank = state.ranks[skillId] || 0;
  if (rank >= skill.maxRank) return;
  const cost = skill.baseCost + rank * skill.costStep;
  if (state.luckPoints < cost) return;

  state.luckPoints -= cost;
  state.ranks[skillId] = rank + 1;
  statusMsg.textContent = `Upgraded ${skill.name} to Rank ${state.ranks[skillId]}!`;
  saveState();
  renderAll();
}

function setButtonsDisabled(disabled) {
  rollBtn.disabled = disabled;
  roll10Btn.disabled = disabled || state.totalRolls < 10;
  crateBtn.disabled = disabled || state.luckPoints < CRATE_COST;
}

function applyTheme() {
  const tier = getCurrentTier();
  const root = document.documentElement;
  root.style.setProperty("--theme", tier.hex);
  root.style.setProperty("--theme-glow", tier.glow);
  tierPill.textContent = `Tier ${state.colorTier + 1} · ${tier.name} (${tier.mult}x)`;
  multDisplayEl.textContent = `${getTotalMultiplier().toFixed(2)}x`;
}

function renderFever() {
  const active = state.overdriveRolls > 0;
  feverLabel.textContent = active
    ? `OVERDRIVE (${state.overdriveRolls} rolls left · 1.5x mult & extra draw)`
    : "Fever Meter (High/rare rolls charge Overdrive)";
  feverPct.textContent = active ? "MAX" : `${state.fever}%`;
  feverFill.style.width = active ? "100%" : `${state.fever}%`;
  feverLabel.parentElement.classList.toggle("overdrive", active);
  diceBox.classList.toggle("overdrive", active);
}

function renderDiceTray() {
  const count = getDiceCount();
  diceTray.innerHTML = "";
  for (let i = 0; i < count; i += 1) {
    const icon = document.createElement("span");
    icon.className = "die-icon";
    icon.textContent = "🎲";
    diceTray.appendChild(icon);
  }
  const maxPossible = (DIE_MAX * count).toLocaleString();
  breakdownDisplay.textContent = `${count} ${count === 1 ? "die" : "dice"} active · Max total: ${maxPossible}`;
}

function renderPets() {
  petSlotsInfoEl.textContent = `Equipped: ${state.equippedPets.length} / ${MAX_EQUIPPED_PETS} · Pet Bonus: +${getPetBonusMult().toFixed(2)}x`;
  petsGridEl.innerHTML = "";

  if (state.ownedPets.length === 0) {
    const msg = document.createElement("p");
    msg.className = "empty-msg";
    msg.textContent = "No pets hatched yet. Open a Mystery Crate to get your first pet!";
    petsGridEl.appendChild(msg);
    return;
  }

  state.ownedPets.forEach((petId) => {
    const pet = PET_POOL.find((p) => p.id === petId);
    if (!pet) return;
    const isEquipped = state.equippedPets.includes(pet.id);

    const card = document.createElement("div");
    card.className = `pet-card${isEquipped ? " equipped" : ""}`;

    const top = document.createElement("div");
    top.className = "pet-header";

    const name = document.createElement("span");
    name.className = "pet-name";
    name.textContent = `${pet.emoji} ${pet.name}`;

    const rarity = document.createElement("span");
    rarity.className = `pet-rarity rarity-${pet.rarity}`;
    rarity.textContent = pet.rarity;

    top.append(name, rarity);

    const perk = document.createElement("div");
    perk.className = "pet-perk";
    perk.textContent = `+${pet.multBonus.toFixed(2)}x Multiplier`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `pet-btn${isEquipped ? " active" : ""}`;
    btn.textContent = isEquipped ? "Equipped (Click to Unequip)" : "Equip Pet";
    btn.addEventListener("click", () => toggleEquipPet(pet.id));

    card.append(top, perk, btn);
    petsGridEl.appendChild(card);
  });
}

function renderColorLadder() {
  colorLadderEl.innerHTML = "";
  COLOR_TIERS.forEach((tier, index) => {
    const unlocked = index <= state.colorTier;
    const isNext = index === state.colorTier + 1;
    const isActive = index === state.colorTier;

    const card = document.createElement("div");
    card.className = `color-step${unlocked ? " unlocked" : ""}${isActive ? " active" : ""}`;
    card.style.setProperty("--step-color", tier.hex);

    const row = document.createElement("div");
    row.className = "color-swatch-row";

    const dot = document.createElement("span");
    dot.className = "swatch";

    const label = document.createElement("span");
    label.textContent = tier.name;

    row.append(dot, label);

    const mult = document.createElement("span");
    mult.className = "color-mult";
    mult.textContent = `${tier.mult}x Base Tier`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-action-btn";

    if (unlocked) {
      btn.disabled = true;
      btn.textContent = isActive ? "Active" : "Unlocked";
    } else if (isNext) {
      btn.disabled = isRolling || state.luckPoints < tier.cost;
      btn.textContent = `Unlock (${tier.cost} LP)`;
      btn.addEventListener("click", unlockNextColor);
    } else {
      btn.disabled = true;
      btn.textContent = `${tier.cost} LP`;
    }

    card.append(row, mult, btn);
    colorLadderEl.appendChild(card);
  });

  const nextTier = COLOR_TIERS[state.colorTier + 1];
  colorInfoEl.textContent = nextTier
    ? `Next: ${nextTier.name} (${nextTier.mult}x) — ${nextTier.cost} LP`
    : "Max color tier unlocked!";
}

function renderSkills() {
  skillsGridEl.innerHTML = "";
  SKILLS.forEach((skill) => {
    const rank = state.ranks[skill.id] || 0;
    const maxed = rank >= skill.maxRank;
    const cost = skill.baseCost + rank * skill.costStep;
    const affordable = !maxed && !isRolling && state.luckPoints >= cost;

    const card = document.createElement("div");
    card.className = "skill-card";

    const top = document.createElement("div");
    top.className = "skill-top";

    const nameEl = document.createElement("span");
    nameEl.className = "skill-name";
    nameEl.textContent = skill.name;

    const rankEl = document.createElement("span");
    rankEl.className = "skill-rank";
    rankEl.textContent = `Rank ${rank}/${skill.maxRank}`;

    top.append(nameEl, rankEl);

    const descEl = document.createElement("p");
    descEl.className = "skill-desc";
    descEl.textContent = skill.describe(rank);

    const info = document.createElement("div");
    info.append(top, descEl);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "upgrade-btn";
    btn.disabled = !affordable;
    btn.textContent = maxed ? "Maxed" : `Upgrade (${cost} LP)`;
    btn.addEventListener("click", () => buySkill(skill.id));

    card.append(info, btn);
    skillsGridEl.appendChild(card);
  });

  perksSummaryEl.textContent = `Dice: ${getDiceCount()} · Floor: ${getMinDieRoll().toLocaleString()} · Rare ±${getRareRadius()}`;
}

function renderHistory() {
  historyListEl.innerHTML = "";
  if (state.history.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-msg";
    empty.textContent = "No rolls yet.";
    historyListEl.appendChild(empty);
    return;
  }

  state.history.forEach((entry) => {
    const li = document.createElement("li");
    li.className = `history-pill${entry.rare ? " rare" : ""}`;
    li.textContent = Number(entry.total).toLocaleString();
    historyListEl.appendChild(li);
  });
}

function renderStats() {
  luckPointsEl.textContent = `${state.luckPoints.toLocaleString()} LP`;
  totalRollsEl.textContent = state.totalRolls.toLocaleString();
  bestRollEl.textContent = state.bestRoll.toLocaleString();
  rareHitsEl.textContent = state.rareHits.toLocaleString();
  roll10Btn.disabled = isRolling || state.totalRolls < 10;
  crateBtn.disabled = isRolling || state.luckPoints < CRATE_COST;
}

function renderAll() {
  applyTheme();
  renderFever();
  renderDiceTray();
  renderStats();
  renderPets();
  renderColorLadder();
  renderSkills();
  renderHistory();
}

function resetProgress() {
  state = defaultState();
  saveState();
  resultDisplay.textContent = "---";
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = "Progress reset. Good luck grinding!";
  renderAll();
}

rollBtn.addEventListener("click", () => performRolls(1));
roll10Btn.addEventListener("click", () => performRolls(10));
crateBtn.addEventListener("click", openMysteryCrate);
diceBox.addEventListener("click", () => performRolls(1));
diceBox.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    performRolls(1);
  }
});
resetBtn.addEventListener("click", resetProgress);
