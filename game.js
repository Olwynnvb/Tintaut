// --- RADIÁN MENÜ ELEMEK (később könnyen bővíthető) ---
const RADIAL_MENU_ITEMS = [
  {
    id: "typing_quest",
    icon: "📜",
    label: "Gyorsírás",
    badge: "5 szavas próba",
    enabled: true,
    action: () => openTypingQuest()
  },
  {
    id: "duel_arena",
    icon: "⚔️",
    label: "Párbaj",
    badge: "Hamarosan",
    enabled: false,
    soonText: "A Párbaj és boss-harc modul a következő lépésekben érkezik."
  },
  {
    id: "daily_market",
    icon: "🪙",
    label: "Piac",
    badge: "Hamarosan",
    enabled: false,
    soonText: "A napi piac és az elixírek hamarosan megnyitják kapuikat."
  },
  {
    id: "skill_tree",
    icon: "✨",
    label: "Képességek",
    badge: "Hamarosan",
    enabled: false,
    soonText: "A csillagképes képességfa a későbbi frissítésekben lesz elérhető."
  }
];

let currentPlayer = null;
let roundWords = [];
let currentIndex = 0;
let startTime = 0;
let totalChars = 0;

// --- ELEMEK ---
const loginView = document.getElementById("login-view");
const gameView = document.getElementById("game-view");
const radialMenuView = document.getElementById("radial-menu-view");
const typingQuestView = document.getElementById("typing-quest-view");
const radialStage = document.getElementById("radial-stage");
const radialCenterSub = document.getElementById("radial-center-sub");
const radialStatus = document.getElementById("radial-status");

const loginStatus = document.getElementById("login-status");
const gameStatus = document.getElementById("game-status");
const targetWordEl = document.getElementById("target-word");
const typingInput = document.getElementById("typing-input");
const progressText = document.getElementById("progress-text");

// --- RADIÁN MENÜ FELÉPÍTÉSE ---
const radialBackdrop = document.getElementById("radial-modal-backdrop");
const openRadialBtn = document.getElementById("open-radial-btn");
const closeRadialBtn = document.getElementById("close-radial-btn");
const radialModalHint = document.getElementById("radial-modal-hint");

function buildRadialMenu() {
  radialStage.querySelectorAll(".radial-node").forEach((el) => el.remove());

  const isNarrow = window.innerWidth <= 540;
  const radius = isNarrow ? 108 : 148;
  const total = RADIAL_MENU_ITEMS.length;

  RADIAL_MENU_ITEMS.forEach((item, index) => {
    const angleRad = ((-90 + (360 / total) * index) * Math.PI) / 180;
    const rx = Math.round(Math.cos(angleRad) * radius);
    const ry = Math.round(Math.sin(angleRad) * radius);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `radial-node${item.enabled ? "" : " locked"}`;
    btn.style.setProperty("--rx", `${rx}px`);
    btn.style.setProperty("--ry", `${ry}px`);
    btn.innerHTML = `
      <span class="radial-icon">${item.icon}</span>
      <span class="radial-label">${item.label}</span>
      <span class="radial-badge">${item.badge}</span>
    `;

    btn.addEventListener("mouseenter", () => {
      radialCenterSub.textContent = item.enabled ? `${item.label} indítása` : item.badge;
    });

    btn.addEventListener("mouseleave", () => {
      radialCenterSub.textContent = "Válassz célt";
    });

    btn.addEventListener("click", () => {
      if (item.enabled && typeof item.action === "function") {
        radialStatus.textContent = "";
        closeRadialPanel();
        item.action();
      } else {
        const msg = item.soonText || "Ez a menüpont még fejlesztés alatt áll.";
        radialStatus.textContent = msg;
        radialModalHint.textContent = msg;
      }
    });

    radialStage.appendChild(btn);
  });
}

function openRadialPanel() {
  if (gameView.classList.contains("hidden")) return;
  radialModalHint.innerHTML = 'Kattints egy menüpontra • Bezárás: <strong>ESC</strong> vagy <strong>✕</strong>';
  radialCenterSub.textContent = "Válassz célt";
  radialBackdrop.classList.remove("hidden");
  buildRadialMenu();
}

function closeRadialPanel() {
  radialBackdrop.classList.add("hidden");
}

openRadialBtn.addEventListener("click", openRadialPanel);
closeRadialBtn.addEventListener("click", closeRadialPanel);

radialBackdrop.addEventListener("click", (e) => {
  if (e.target === radialBackdrop) {
    closeRadialPanel();
  }
});

gameView.addEventListener("contextmenu", (e) => {
  if (!typingQuestView.classList.contains("hidden")) return;
  e.preventDefault();
  openRadialPanel();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !radialBackdrop.classList.contains("hidden")) {
    closeRadialPanel();
  }
});
// --- BEJELENTKEZÉS / REGISZTRÁCIÓ ---
document.getElementById("login-btn").addEventListener("click", async () => {
  const name = document.getElementById("player-name").value.trim();
  const pin = document.getElementById("player-pin").value.trim();

  if (!name || !pin) {
    loginStatus.textContent = "Add meg a neved és a PIN-kódot is!";
    return;
  }

  loginStatus.textContent = "Kapcsolódás a levéltárhoz...";

  try {
    const result = await TintautApi.loginOrRegister(name, pin);
    if (result.error) {
      loginStatus.textContent = result.error;
      return;
    }

    currentPlayer = result.player;
    loginStatus.textContent = "";
    updateStatsUI();
    loginView.classList.add("hidden");
    gameView.classList.remove("hidden");
    showRadialMenu();
    loadLeaderboard();
  } catch (err) {
    loginStatus.textContent = "Hiba: " + err.message;
  }
});

document.getElementById("logout-btn").addEventListener("click", () => {
  currentPlayer = null;
  gameView.classList.add("hidden");
  loginView.classList.remove("hidden");
  resetQuestPrompt();
});

document.getElementById("back-to-menu-btn").addEventListener("click", () => {
  showRadialMenu();
});

function updateStatsUI() {
  document.getElementById("stat-name").textContent = currentPlayer.player_name;
  document.getElementById("stat-xp").textContent = currentPlayer.xp;
  document.getElementById("stat-gold").textContent = currentPlayer.gold;
  document.getElementById("stat-wpm").textContent = currentPlayer.best_wpm;
}

// --- GÉPELÉS LOGIKA ---
document.getElementById("start-btn").addEventListener("click", () => {
  roundWords = drawRandomWords(5);
  currentIndex = 0;
  totalChars = roundWords.reduce((sum, w) => sum + w.length, 0);
  startTime = Date.now();

  gameStatus.textContent = "";
  typingInput.disabled = false;
  typingInput.value = "";
  showCurrentWord();
  typingInput.focus();
});

function showCurrentWord() {
  progressText.textContent = `Szó: ${currentIndex + 1} / ${roundWords.length}`;
  targetWordEl.textContent = roundWords[currentIndex];
}

typingInput.addEventListener("input", async () => {
  const expected = roundWords[currentIndex];
  const typed = typingInput.value;

  if (typed === expected) {
    currentIndex++;
    typingInput.value = "";

    if (currentIndex < roundWords.length) {
      showCurrentWord();
    } else {
      await finishRound();
    }
  }
});

async function finishRound() {
  typingInput.disabled = true;
  const elapsedMinutes = (Date.now() - startTime) / 60000;
  const wpm = Math.max(1, Math.round((totalChars / 5) / elapsedMinutes));
  const earnedXp = 25 + Math.round(wpm * 0.5);
  const earnedGold = 5 + Math.floor(wpm / 10);

  const newXp = currentPlayer.xp + earnedXp;
  const newGold = currentPlayer.gold + earnedGold;
  const newBestWpm = Math.max(currentPlayer.best_wpm, wpm);

  targetWordEl.textContent = "Küldetés teljesítve!";
  progressText.textContent = "Kész!";
  gameStatus.textContent = `Sebesség: ${wpm} WPM | Jutalom: +${earnedXp} XP, +${earnedGold} arany. Mentés...`;

  try {
    currentPlayer = await TintautApi.updatePlayerStats(currentPlayer.id, {
      xp: newXp,
      gold: newGold,
      best_wpm: newBestWpm
    });

    updateStatsUI();
    gameStatus.textContent = `✅ Mentve! Sebesség: ${wpm} WPM (+${earnedXp} XP, +${earnedGold} arany)`;
    loadLeaderboard();
  } catch (err) {
    gameStatus.textContent = "Hiba a mentésnél: " + err.message;
  }
}

// --- RANGLISTA ---
async function loadLeaderboard() {
  const tbody = document.getElementById("leaderboard-body");
  try {
    const data = await TintautApi.fetchLeaderboard(15);

    if (!Array.isArray(data) || data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Még nincs krónikás a listán.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.map((p, idx) => `
      <tr>
        <td>${idx + 1}.</td>
        <td><strong>${escapeHtml(p.player_name)}</strong></td>
        <td>${p.xp}</td>
        <td>${p.gold}</td>
        <td>${p.best_wpm} WPM</td>
      </tr>
    `).join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5">Hiba: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

document.getElementById("refresh-lb-btn").addEventListener("click", loadLeaderboard);