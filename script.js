const MAX_NUMBER = 1_000_000;
const STORAGE_KEY = "millionDiceStatsV1";

const rollBtn = document.getElementById("roll-btn");
const resetBtn = document.getElementById("reset-btn");
const resultDisplay = document.getElementById("result-display");
const statusMsg = document.getElementById("status-msg");
const totalRollsEl = document.getElementById("total-rolls");
const bestRollEl = document.getElementById("best-roll");
const rareHitsEl = document.getElementById("rare-hits");

let stats = loadStats();
let isRolling = false;

renderStats();

function loadStats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") {
      return {
        totalRolls: Number(saved.totalRolls) || 0,
        bestRoll: Number(saved.bestRoll) || 0,
        rareHits: Number(saved.rareHits) || 0
      };
    }
  } catch (_) {
    // Ignore storage read errors in restricted browser contexts.
  }
  return { totalRolls: 0, bestRoll: 0, rareHits: 0 };
}

function saveStats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (_) {
    // Ignore storage write errors.
  }
}

function renderStats() {
  totalRollsEl.textContent = stats.totalRolls.toLocaleString();
  bestRollEl.textContent = stats.bestRoll.toLocaleString();
  rareHitsEl.textContent = stats.rareHits.toLocaleString();
}

function randomMillion() {
  return Math.floor(Math.random() * MAX_NUMBER) + 1;
}

function rollDie() {
  if (isRolling) return;
  isRolling = true;
  rollBtn.disabled = true;
  rollBtn.classList.add("rolling");
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = "Rolling out of 1,000,000...";

  let ticks = 0;
  const spinInterval = setInterval(() => {
    resultDisplay.textContent = randomMillion().toLocaleString();
    ticks += 1;

    if (ticks >= 10) {
      clearInterval(spinInterval);
      const finalNumber = randomMillion();
      const isRare = finalNumber === 1 || finalNumber === MAX_NUMBER;

      resultDisplay.textContent = finalNumber.toLocaleString();
      if (isRare) {
        resultDisplay.classList.add("rare");
      }

      stats.totalRolls += 1;
      if (finalNumber > stats.bestRoll) {
        stats.bestRoll = finalNumber;
      }
      if (isRare) {
        stats.rareHits += 1;
        statusMsg.textContent = `Rare hit! You rolled ${finalNumber.toLocaleString()}.`;
      } else {
        statusMsg.textContent = `You rolled ${finalNumber.toLocaleString()} out of 1,000,000.`;
      }

      saveStats();
      renderStats();

      rollBtn.classList.remove("rolling");
      rollBtn.disabled = false;
      isRolling = false;
    }
  }, 45);
}

function resetStats() {
  stats = { totalRolls: 0, bestRoll: 0, rareHits: 0 };
  saveStats();
  renderStats();
  resultDisplay.textContent = "---";
  resultDisplay.classList.remove("rare");
  statusMsg.textContent = "Stats reset. Ready for a new roll.";
}

rollBtn.addEventListener("click", rollDie);
resetBtn.addEventListener("click", resetStats);
