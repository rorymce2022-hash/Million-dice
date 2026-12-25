const DIE_MAX = 1_000_000;
const STORAGE_KEY = "millionDiceProgressiveV2";

const COLOR_TIERS = [
  { name: "Sky Blue", hex: "#38bdf8", glow: "rgba(56, 189, 248, 0.24)", mult: 1, cost: 0 },
  { name: "Emerald", hex: "#34d399", glow: "rgba(52, 211, 153, 0.24)", mult: 1.5, cost: 12 },
  { name: "Violet", hex: "#a78bfa", glow: "rgba(167, 139, 250, 0.24)", mult: 2.25, cost: 30 },
  { name: "Solar Gold", hex: "#facc15", glow: "rgba(250, 204, 21, 0.26)", mult: 3.5, cost: 65 },
  { name: "Crimson Nova", hex: "#fb7185", glow: "rgba(251, 113, 133, 0.26)", mult: 5, cost: 120 }
];

const SKILLS = [
  {
    id: "extraDice",
    name: "+1 Extra Die",
    maxRank: 4,
    baseCost: 10,
    costStep: 12,
    describe: (rank) =>
      `Rolls ${rank + 2} dice and adds them together (currently ${rank + 1} die).`
  },
  {
    id: "luckyFloor",
    name: "Lucky Floor",
    maxRank: 4,
    baseCost: 5,
    costStep: 6,
    describe: (rank) =>
      `Raises each die's minimum roll by +${((rank + 1) * 25_000).toLocaleString()} (currently +${(rank * 25_000).toLocaleString()}).`
  },
  {
    id: "highBias",
    name: "High Roller Bias",
    maxRank: 4,
    baseCost: 6,
    costStep: 7,
    describe: (rank) =>
      `Each die picks the best of ${rank + 2} draws (currently ${rank + 1} draw${rank === 0 ? "" : "s"}).`
  },
  {
    id: "rareMagnet",
    name: "Rare Magnet",
    maxRank: 4,
    baseCost: 8,
    costStep: 8,
    describe: (rank) =>
      `Rare zone within ${(rank + 1) * 250} of 1 or 1,000,000 (currently ${rank * 250}).`
  },
  {
    id: "lpBonus",
    name: "Base LP Boost",
    maxRank: 3,
    baseCost: 9,
    costStep: 9,
    describe: (rank) =>
      `Adds +${rank + 2} base LP per roll before multiplier (currently +${rank + 1}).`
  }
];

const diceBox = document.getElementById("dice-box");
const diceTray = document.getElementById("dice-tray");
const rollBtn = document.getElementById("roll-btn");
const resetBtn = document.getElementById("reset-btn");
const tierPill = document.getElementById("tier-pill");
const resultDisplay = document.getElementById("result-display");
const breakdownDisplay = document.getElementById("breakdown-display");
const statusMsg = document.getElementById("status-msg");
const luckPointsEl = document.getElementById("luck-points");
const totalRollsEl = document.getElementById("total-rolls");
const bestRollEl = document.getElementById("best-roll");
const rareHitsEl = document.getElementById("rare-hits");
const multDisplayEl = document.getElementById("mult-display");
const colorLadderEl = document.getElementById("color-ladder");
const colorInfoEl = document.getElementById("color-info");
const skillsGridEl = document.getElementById("skills-grid");
const perksSummaryEl = document.getElementById("perks-summary");
const historyListEl = document.getElementById("history-list");

let state = loadState();
let isRolling = false;

applyTheme();
renderAll();

function defaultState() {
  return {
    luckPoints: 0,
    totalRolls: 0,
    bestRoll: 0,
    rareHits: 0,
    colorTier: 0,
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
      return {
        luckPoints: Number(saved.luckPoints) || 0,
        totalRolls: Number(saved.totalRolls) || 0,
        bestRoll: Number(saved.bestRoll) || 0,
        rareHits: Number(saved.rareHits) || 0,
        colorTier: Math.min(COLOR_TIERS.length - 1, Math.max(0, Number(saved.colorTier) || 0)),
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

function applyTheme() {
  const tier = getCurrentTier();
  const root = document.documentElement;
  root.style.setProperty("--theme", tier.hex);
  root.style.setProperty("--theme-glow", tier.glow);
  tierPill.textContent = `Tier ${state.colorTier + 1} · ${tier.name} (${tier.mult}x)`;
  multDisplayEl.textContent = `${tier.mult}x`;
}

function getDiceCount() {
  return state.ranks.extraDice + 1;
}

function getMinDieRoll() {
  return Math.min(DIE_MAX, state.ranks.luckyFloor * 25_000 + 1);
}

function getRareRadius() {
  return state.ranks.rareMagnet * 250;
}

function isSingleDieRare(num) {
  const radius = getRareRadius();
  return num <= 1 + radius || num >= DIE_MAX - radius;
}

function rollSingleDie() {
  const minRoll = getMinDieRoll();
  const span = DIE_MAX - minRoll + 1;
  const draws = state.ranks.highBias + 1;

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

function unlockNextColor() {
  if (isRolling) return;
  const nextIndex = state.colorTier + 1;
  if (nextIndex >= COLOR_TIERS.length) return;

  const nextTier = COLOR_TIERS[nextIndex];
  if (state.luckPoints < nextTier.cost) return;

  state.luckPoints -= nextTier.cost;
  state.colorTier = nextIndex;
  applyTheme();
  statusMsg.textContent = `Unlocked ${nextTier.name}! Multiplier is now ${nextTier.mult}x.`;
  saveState();
  renderAll();
}

function getSkillCost(skill, rank) {
  return skill.baseCost + rank * skill.costStep;
}

function buySkill(skillId) {
  if (isRolling) return;
  const skill = SKILLS.find((s) => s.id === skillId);
  if (!skill) return;

  const rank = state.ranks[skillId] || 0;
  if (rank >= skill.maxRank) return;

  const cost = getSkillCost(skill, rank);
  if (state.luckPoints < cost) return;

  state.luckPoints -= cost;
  state.ranks[skillId] = rank + 1;
  statusMsg.textContent = `Upgraded ${skill.name} to Rank ${state.ranks[skillId]}!`;
  saveState();
  renderAll();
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

function renderColorLadder() {
  colorLadderEl.innerHTML = "";

  COLOR_TIERS.forEach((tier, index) => {
    const unlocked = index <= state.colorTier;
    const isNext = index === state.colorTier + 1;
    const isActive = index === state.colorTier;

    const card = document.createElement("div");
    card.className = `color-step${unlocked ? " unlocked" : ""}${isActive ? " active" : ""}`;
    card.style.setProperty("--step-color", tier.hex);

    const swatchRow = document.createElement("div");
    swatchRow.className = "color-swatch-row";

    const dot = document.createElement("span");
    dot.className = "swatch";

    const nameEl = document.createElement("span");
    nameEl.textContent = tier.name;

    swatchRow.append(dot, nameEl);

    const multEl = document.createElement("span");
    multEl.className = "color-mult";
    multEl.textContent = `${tier.mult}x LP & Rare Bonus`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-action-btn";

    if (unlocked) {
      btn.disabled = true;
      btn.textContent = isActive ? "Active" : "Unlocked";
    } else if (isNext) {
      btn.disabled = state.luckPoints < tier.cost;
      btn.textContent = `Unlock (${tier.cost} LP)`;
      btn.addEventListener("click", unlockNextColor);
    } else {
      btn.disabled = true;
      btn.textContent = `${tier.cost} LP`;
    }

    card.append(swatchRow, multEl, btn);
    colorLadderEl.appendChild(card);
  });

  const nextTier = COLOR_TIERS[state.colorTier + 1];
  colorInfoEl.textContent = nextTier
    ? `Next: ${nextTier.name} (${nextTier.mult}x) for ${nextTier.cost} LP`
    : "Max color tier reached (5x)!";
}

function renderSkills() {
  skillsGridEl.innerHTML = "";

  SKILLS.forEach((skill) => {
    const rank = state.ranks[skill.id] || 0;
    const maxed = rank >= skill.maxRank;
    const cost = getSkillCost(skill, rank);
    const affordable = !maxed && state.luckPoints >= cost;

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
}

function renderAll() {
  applyTheme();
  renderDiceTray();
  renderStats();
  renderColorLadder();
  renderSkills();
  renderHistory();
}

function rollDie() {
  if (isRolling) return;
  isRolling = true;
  rollBtn.disabled = true;
  diceBox.classList.add("rolling");
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = "Rolling...";

  let ticks = 0;
  const spin = setInterval(() => {
    const preview = rollAllDice();
    resultDisplay.textContent = preview.total.toLocaleString();
    if (preview.rolls.length > 1) {
      breakdownDisplay.textContent = preview.rolls.map((r) => r.toLocaleString()).join(" + ");
    }
    ticks += 1;

    if (ticks >= 10) {
      clearInterval(spin);
      const outcome = rollAllDice();
      const rare = outcome.rareCount > 0;
      const tier = getCurrentTier();
      const baseLp = 1 + state.ranks.lpBonus + outcome.rareCount * 3;
      const earnedLp = Math.max(1, Math.round(baseLp * tier.mult));

      resultDisplay.textContent = outcome.total.toLocaleString();
      if (rare) {
        resultDisplay.classList.add("rare");
      }

      if (outcome.rolls.length > 1) {
        breakdownDisplay.textContent = `${outcome.rolls.map((r) => r.toLocaleString()).join(" + ")} = ${outcome.total.toLocaleString()}`;
      } else {
        breakdownDisplay.textContent = `1 die active · out of ${DIE_MAX.toLocaleString()}`;
      }

      state.totalRolls += 1;
      state.luckPoints += earnedLp;
      if (outcome.total > state.bestRoll) {
        state.bestRoll = outcome.total;
      }
      if (rare) {
        state.rareHits += outcome.rareCount;
      }

      state.history.unshift({ total: outcome.total, rare });
      state.history = state.history.slice(0, 8);

      statusMsg.textContent = rare
        ? `Rare hit! Total ${outcome.total.toLocaleString()} earned +${earnedLp} LP (${tier.mult}x)!`
        : `Rolled ${outcome.total.toLocaleString()} and earned +${earnedLp} LP.`;

      saveState();
      renderStats();
      renderColorLadder();
      renderSkills();
      renderHistory();

      diceBox.classList.remove("rolling");
      rollBtn.disabled = false;
      isRolling = false;
    }
  }, 45);
}

function resetProgress() {
  state = defaultState();
  saveState();
  resultDisplay.textContent = "---";
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = "Progress reset. Back to Sky Blue (1x) and 1 die!";
  renderAll();
}

rollBtn.addEventListener("click", rollDie);
diceBox.addEventListener("click", rollDie);
diceBox.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    rollDie();
  }
});
resetBtn.addEventListener("click", resetProgress);
