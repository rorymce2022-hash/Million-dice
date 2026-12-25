const MAX_NUMBER = 1_000_000;
const STORAGE_KEY = "millionDiceSkillTreeV1";

const SKILLS = [
  {
    id: "luckyFloor",
    name: "Lucky Floor",
    maxRank: 4,
    baseCost: 3,
    costStep: 3,
    describe: (rank) =>
      `Raises minimum roll by +${((rank + 1) * 25_000).toLocaleString()} (currently +${(rank * 25_000).toLocaleString()}).`
  },
  {
    id: "highBias",
    name: "High Roller Bias",
    maxRank: 4,
    baseCost: 4,
    costStep: 4,
    describe: (rank) =>
      `Pulls rolls higher by taking the best of ${rank + 2} draws (currently ${rank + 1} draw${rank === 0 ? "" : "s"}).`
  },
  {
    id: "rareMagnet",
    name: "Rare Magnet",
    maxRank: 4,
    baseCost: 5,
    costStep: 5,
    describe: (rank) =>
      `Rare zone within ${(rank + 1) * 250} of 1 or 1,000,000 (currently ${rank * 250}).`
  },
  {
    id: "lpMultiplier",
    name: "Point Multiplier",
    maxRank: 3,
    baseCost: 6,
    costStep: 6,
    describe: (rank) =>
      `Earn +${rank + 2} Luck Points per roll instead of +${rank + 1}.`
  }
];

const rollBtn = document.getElementById("roll-btn");
const resetBtn = document.getElementById("reset-btn");
const resultDisplay = document.getElementById("result-display");
const statusMsg = document.getElementById("status-msg");
const luckPointsEl = document.getElementById("luck-points");
const totalRollsEl = document.getElementById("total-rolls");
const bestRollEl = document.getElementById("best-roll");
const rareHitsEl = document.getElementById("rare-hits");
const skillsGridEl = document.getElementById("skills-grid");
const activePerksEl = document.getElementById("active-perks");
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
    history: [],
    ranks: {
      luckyFloor: 0,
      highBias: 0,
      rareMagnet: 0,
      lpMultiplier: 0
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
        history: Array.isArray(saved.history) ? saved.history.slice(0, 8) : [],
        ranks: {
          luckyFloor: Math.min(4, Math.max(0, Number(saved.ranks?.luckyFloor) || 0)),
          highBias: Math.min(4, Math.max(0, Number(saved.ranks?.highBias) || 0)),
          rareMagnet: Math.min(4, Math.max(0, Number(saved.ranks?.rareMagnet) || 0)),
          lpMultiplier: Math.min(3, Math.max(0, Number(saved.ranks?.lpMultiplier) || 0))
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

function getUpgradeCost(skill, rank) {
  return skill.baseCost + rank * skill.costStep;
}

function getMinRoll() {
  return state.ranks.luckyFloor * 25_000 + 1;
}

function getRareRadius() {
  return state.ranks.rareMagnet * 250;
}

function isRareRoll(num) {
  const radius = getRareRadius();
  return num <= 1 + radius || num >= MAX_NUMBER - radius;
}

function generateRoll() {
  const minRoll = Math.min(MAX_NUMBER, getMinRoll());
  const span = MAX_NUMBER - minRoll + 1;
  const draws = state.ranks.highBias + 1;

  let bestOfDraws = 0;
  for (let i = 0; i < draws; i += 1) {
    const candidate = Math.floor(Math.random() * span) + minRoll;
    if (candidate > bestOfDraws) {
      bestOfDraws = candidate;
    }
  }
  return bestOfDraws;
}

function buySkill(skillId) {
  if (isRolling) return;
  const skill = SKILLS.find((item) => item.id === skillId);
  if (!skill) return;

  const currentRank = state.ranks[skillId] || 0;
  if (currentRank >= skill.maxRank) return;

  const cost = getUpgradeCost(skill, currentRank);
  if (state.luckPoints < cost) return;

  state.luckPoints -= cost;
  state.ranks[skillId] = currentRank + 1;
  statusMsg.textContent = `Upgraded ${skill.name} to Rank ${state.ranks[skillId]}!`;
  saveState();
  renderAll();
}

function renderSkills() {
  skillsGridEl.innerHTML = "";

  SKILLS.forEach((skill) => {
    const rank = state.ranks[skill.id] || 0;
    const isMaxed = rank >= skill.maxRank;
    const cost = getUpgradeCost(skill, rank);
    const canAfford = !isMaxed && state.luckPoints >= cost;

    const card = document.createElement("div");
    card.className = "skill-card";

    const top = document.createElement("div");
    top.className = "skill-top";

    const title = document.createElement("span");
    title.className = "skill-name";
    title.textContent = skill.name;

    const badge = document.createElement("span");
    badge.className = "skill-rank";
    badge.textContent = `Rank ${rank}/${skill.maxRank}`;

    top.append(title, badge);

    const desc = document.createElement("p");
    desc.className = "skill-desc";
    desc.textContent = skill.describe(rank);

    const infoGroup = document.createElement("div");
    infoGroup.append(top, desc);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "upgrade-btn";
    btn.disabled = !canAfford;
    btn.textContent = isMaxed ? "Max Rank" : `Upgrade (${cost} LP)`;
    btn.addEventListener("click", () => buySkill(skill.id));

    card.append(infoGroup, btn);
    skillsGridEl.appendChild(card);
  });

  const minRoll = getMinRoll();
  const radius = getRareRadius();
  activePerksEl.textContent = `Floor: ${minRoll.toLocaleString()} · Rare ±${radius}`;
}

function renderHistory() {
  historyListEl.innerHTML = "";
  if (state.history.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-history";
    empty.textContent = "No rolls recorded yet.";
    historyListEl.appendChild(empty);
    return;
  }

  state.history.forEach((entry) => {
    const li = document.createElement("li");
    li.className = `history-pill${entry.rare ? " rare" : ""}`;
    li.textContent = Number(entry.value).toLocaleString();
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
  renderStats();
  renderSkills();
  renderHistory();
}

function rollDie() {
  if (isRolling) return;
  isRolling = true;
  rollBtn.disabled = true;
  rollBtn.classList.add("rolling");
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = "Rolling with your RNG perks...";

  let ticks = 0;
  const spinInterval = setInterval(() => {
    resultDisplay.textContent = generateRoll().toLocaleString();
    ticks += 1;

    if (ticks >= 10) {
      clearInterval(spinInterval);
      const finalNumber = generateRoll();
      const rare = isRareRoll(finalNumber);
      const earnedLp = 1 + state.ranks.lpMultiplier + (rare ? 3 : 0);

      resultDisplay.textContent = finalNumber.toLocaleString();
      if (rare) {
        resultDisplay.classList.add("rare");
      }

      state.totalRolls += 1;
      state.luckPoints += earnedLp;
      if (finalNumber > state.bestRoll) {
        state.bestRoll = finalNumber;
      }
      if (rare) {
        state.rareHits += 1;
      }

      state.history.unshift({ value: finalNumber, rare });
      state.history = state.history.slice(0, 8);

      statusMsg.textContent = rare
        ? `Rare hit! You rolled ${finalNumber.toLocaleString()} and earned +${earnedLp} LP!`
        : `Rolled ${finalNumber.toLocaleString()} (+${earnedLp} LP).`;

      saveState();
      renderAll();

      rollBtn.classList.remove("rolling");
      rollBtn.disabled = false;
      isRolling = false;
    }
  }, 45);
}

function resetEverything() {
  state = defaultState();
  saveState();
  resultDisplay.textContent = "---";
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = "Reset complete. Start rolling to earn Luck Points!";
  renderAll();
}

rollBtn.addEventListener("click", rollDie);
resetBtn.addEventListener("click", resetEverything);
