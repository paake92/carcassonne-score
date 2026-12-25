const promptBox = document.getElementById("prompt");
function showPrompt(title, message, action, danger = false) {
    document.getElementById("promptTitle").textContent = title;
    document.getElementById("promptMessage").textContent = message;
    const accept = document.getElementById("accept");
    accept.textContent = action || "OK";
    accept.classList.toggle("danger", danger);
    document.getElementById("decline").hidden = !action;
    promptBox.returnValue = "";
    promptBox.showModal();
    return new Promise(resolve => {
        promptBox.addEventListener("close", () => resolve(promptBox.returnValue === "accept"), { once: true });
    });
}

let darkMode = false;
let boldScoreStyle = false;
// Keep scoring usable when browser storage is blocked or full.
let storageWarningShown = false;
function storage(key, value) {
    try {
        if (value === undefined) return localStorage.getItem(key);
        localStorage.setItem(key, value);
        return true;
    } catch {
        if (!storageWarningShown) {
            storageWarningShown = true;
            showPrompt("Storage unavailable", "Browser storage unavailable. Changes may be lost on reload.");
        }
        return null;
    }
}

let gameStarted = false;
let season = storage("season") === "winter" ? "winter" : "summer";

function applyBackground() {
    const isDark = document.body.dataset.theme === "dark";

    let img;

    if (season === "winter") {
        img = isDark
            ? "images/bg-dark-winter.png"
            : "images/bg-light-winter.png";
    } else {
        img = isDark
            ? "images/bg-dark.png"
            : "images/bg-light.png";
    }

    document.body.style.setProperty("--bg-image", `url("${img}")`);
}


function toggleSeason() {
    season = season === "summer" ? "winter" : "summer";

    document.getElementById("seasonState").textContent =
        season === "summer" ? "Summer" : "Winter";

    storage("season", season);
    applyBackground();
}


function toggleScoreStyle() {
    boldScoreStyle = !boldScoreStyle;

    document.body.dataset.scoreStyle = boldScoreStyle ? "bold" : "tile";
    document.getElementById("scoreStyleState").textContent =
        boldScoreStyle ? "Bold" : "Tile";

    storage("scoreStyle", boldScoreStyle ? "bold" : "tile");
}

const cardMap = new Map();


const savedScoreStyle = storage("scoreStyle");
if (savedScoreStyle === "bold") {
    boldScoreStyle = true;
    document.body.dataset.scoreStyle = "bold";
    document.getElementById("scoreStyleState").textContent = "Bold";
} else {
    document.body.dataset.scoreStyle = "tile";
}

let scrollTimer;
function scrollPlayerIntoView(id) {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
        if (selectedPlayer !== id) return;
        const card = document.querySelector(
            `.player-header[data-id="${id}"]`
        )?.closest(".player-card");

        if (!card) return;

        const rect = card.getBoundingClientRect();
        if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
        const y =
            rect.top +
            window.scrollY -
            16; // top padding offset

        window.scrollTo({
            top: y,
            behavior: reducedMotion.matches ? "instant" : "smooth"
        });
    }, 120);
}



// Load on startup
const savedTheme = storage("theme");
if (savedTheme === "dark") {
    darkMode = true;
    document.body.dataset.theme = "dark";
    document.getElementById("themeState").textContent = "Dark";
}

// Save on toggle
function toggleDarkMode() {
    darkMode = !darkMode;

    document.body.dataset.theme = darkMode ? "dark" : "light";
    document.getElementById("themeState").textContent =
        darkMode ? "Dark" : "Light";

    storage("theme", darkMode ? "dark" : "light");

    applyBackground();
}



/* ---- COLOR SET ---- */
const COLORS = [
    "#FFDD00", // Yellow
    "#D7263D", // Red
    "#0072BB", // Blue
    "#1A1A1A", // Black
    "#FFFFFF", // White
    "#d55eb2", // Pink
    "#2ECC71", // Green
    "#FF8C00", // Orange
    "#6A0DAD", // Purple
    "#716e73", // Grey
    "#64cae4" // Ice
];

/* ---- INLINE SVG ---- */
function meepleSVG(color) {
    return `
    <svg class="meeple" viewBox="0 0 512 512">
      <path fill="${color}"
d="M256 54.99c-27 0-46.418 14.287-57.633 32.23-10.03 16.047-14.203 34.66-15.017
50.962-30.608 15.135-64.515 30.394-91.815 45.994-14.32 8.183-26.805 16.414-36.203
25.26C45.934 218.28 39 228.24 39 239.99c0 5 2.44 9.075 5.19 12.065 2.754 2.99
6.054 5.312 9.812 7.48 7.515 4.336 16.99 7.95 27.412 11.076 15.483 4.646
32.823 8.1 47.9 9.577-14.996 25.84-34.953 49.574-52.447 72.315C56.65 378.785
39 403.99 39 431.99c0 4-.044 7.123.31 10.26.355 3.137 1.256 7.053 4.41
10.156 3.155 3.104 7.017 3.938 10.163 4.28 3.146.345 6.315.304
10.38.304h111.542c8.097 0 14.026.492 20.125-3.43 6.1-3.92
8.324-9.275 12.67-17.275l.088-.16.08-.166s9.723-19.77 21.324-39.388c5.8-9.808
12.097-19.576 17.574-26.498 2.74-3.46 5.304-6.204 7.15-7.754.564-.472.82-.56
1.184-.76.363.2.62.288 1.184.76 1.846 1.55 4.41 4.294 7.15 7.754 5.477
6.922 11.774 16.69 17.574 26.498 11.6 19.618 21.324 39.387 21.324
39.387l.08.165.088.16c4.346 8 6.55 13.323 12.61 17.254 6.058 3.93
11.974 3.45 19.957 3.45H448c4 0 7.12.043 10.244-.304
3.123-.347 6.998-1.21 10.12-4.332 3.12-3.122 3.984-6.997
4.33-10.12.348-3.122.306-6.244.306-10.244
0-28-17.65-53.205-37.867-79.488-17.493-22.74-37.45-46.474-52.447-72.315
15.077-1.478 32.417-4.93 47.9-9.576 10.422-3.125
19.897-6.74 27.412-11.075 3.758-2.168 7.058-4.49
9.81-7.48 2.753-2.99 5.192-7.065 5.192-12.065
0-11.75-6.934-21.71-16.332-30.554-9.398-8.846-21.883-17.077-36.203-25.26
-27.3-15.6-61.207-30.86-91.815-45.994-.814-16.3-4.988-34.915-15.017-50.96
C302.418 69.276 283 54.99 256 54.99z"/>
    </svg>`;
}

/* ---- SOUND ENGINE ---- */
const sounds = {
    click: new Audio("sounds/ui-pop-sound-316482.mp3"),
    score: new Audio("sounds/ui-pop-sound-316482.mp3"),
    confirm: new Audio("sounds/bell1-445873.mp3"),
    color: new Audio("sounds/minimalist-button-hover-sound-effect-399749.mp3"),
};

let soundEnabled = storage("sound") !== "off";

function toggleSound() {
    soundEnabled = !soundEnabled;
    storage("sound", soundEnabled ? "on" : "off");
    updateSoundUI();
    if (soundEnabled) playSound("click", 0.2);
}

updateSoundUI();
function updateSoundUI() {
    document.getElementById("soundState").textContent =
        soundEnabled ? "On" : "Off";

    document.getElementById("soundIcon").textContent =
        soundEnabled ? "🔊" : "🔇";

}

function playSound(name, volume = 0.4) {
    if (!soundEnabled) return;

    const s = sounds[name];
    if (!s) return;

    s.currentTime = 0;
    s.volume = volume;
    s.play().catch(() => { });
}




/* ---- STATE ---- */
let players = [];
let selectedPlayer = null;

/* ---- SCOREBOARD LAYOUT ---- */
const app = document.getElementById("app");
const layoutChoice = document.getElementById("layoutChoice");
const widthChoice = document.getElementById("widthChoice");
const scoreDialog = document.getElementById("scoreDialog");
const scoreContent = document.getElementById("scoreContent");
layoutChoice.value = storage("layout") || "list";
if (!layoutChoice.value) layoutChoice.value = "list";

function useScoreDialog() {
    return gameStarted && layoutChoice.value !== "list";
}

function applyLayout() {
    app.dataset.layout = gameStarted ? layoutChoice.value : "list";
    const tv = layoutChoice.value === "tv";
    widthChoice.value = storage(tv ? "tvWidth" : "uiWidth") || (tv ? "100%" : "900px");
    app.style.maxWidth = widthChoice.value;
}

layoutChoice.onchange = () => {
    storage("layout", layoutChoice.value);
    applyLayout();
    if (selectedPlayer && gameStarted) {
        setSettingsOpen(false);
        render(false);
    }
};

function setWidth(w) {
    app.style.maxWidth = w;
    storage(layoutChoice.value === "tv" ? "tvWidth" : "uiWidth", w);
}

scoreDialog.oncancel = event => {
    event.preventDefault();
    cancelScore();
};
document.getElementById("closeScore").onclick = cancelScore;

/* ---- KEEP SCREEN AWAKE ---- */
const wakeToggle = document.getElementById("wakeToggle");
const wakeStatus = document.getElementById("wakeStatus");
let keepAwake = storage("keepAwake") !== "off";
let wakeLock = null;
let requestingWake = false;

function wantsWakeLock() {
    return keepAwake && gameStarted && document.visibilityState === "visible";
}

async function syncWakeLock() {
    wakeToggle.disabled = !navigator.wakeLock;
    wakeToggle.setAttribute("aria-pressed", String(keepAwake && !wakeToggle.disabled));
    wakeToggle.textContent = "Keep screen awake · " + (keepAwake && !wakeToggle.disabled ? "On" : "Off");
    if (wakeToggle.disabled) {
        wakeStatus.textContent = "Unavailable in this browser";
        return;
    }
    if (!wantsWakeLock()) {
        wakeStatus.textContent = keepAwake ? "Waiting for active gameplay" : "";
        const oldLock = wakeLock;
        wakeLock = null;
        if (oldLock) await oldLock.release().catch(() => {});
        return;
    }
    if (wakeLock || requestingWake) return;
    requestingWake = true;
    wakeStatus.textContent = "Requesting…";
    try {
        const lock = await navigator.wakeLock.request("screen");
        if (!wantsWakeLock()) {
            await lock.release();
            return;
        }
        wakeLock = lock;
        wakeStatus.textContent = "Active";
        lock.addEventListener("release", () => {
            if (wakeLock !== lock) return;
            wakeLock = null;
            wakeStatus.textContent = "Paused by device · Toggle off and on to retry";
        }, { once: true });
    } catch {
        if (wantsWakeLock()) wakeStatus.textContent = "Unavailable · Toggle off and on to retry";
    } finally {
        requestingWake = false;
    }
}

wakeToggle.onclick = () => {
    keepAwake = !keepAwake;
    storage("keepAwake", keepAwake ? "on" : "off");
    syncWakeLock();
};
document.addEventListener("visibilitychange", syncWakeLock);

const playerScale = document.getElementById("playerScale");
function applyPlayerScale() {
    document.getElementById("app").style.setProperty("--player-scale", playerScale.value);
}
playerScale.value = storage("playerScale") || "1";
if (!playerScale.value) playerScale.value = "1";
applyPlayerScale();
playerScale.onchange = () => {
    applyPlayerScale();
    storage("playerScale", playerScale.value);
};

/* ---- SETTINGS BUTTON ---- */
const settingsBtn = document.getElementById("settingsBtn");
const settingsPanel = document.getElementById("settingsPanel");

applyLayout();

function setSettingsOpen(open) {
    settingsPanel.hidden = !open;
    settingsBtn.setAttribute("aria-expanded", String(open));
    if (open) {
        settingsPanel.scrollTop = 0;
        document.getElementById("closeSettings").focus({ preventScroll: true });
    } else if (settingsPanel.contains(document.activeElement)) {
        settingsBtn.focus({ preventScroll: true });
    }
}

settingsBtn.onclick = () => setSettingsOpen(settingsPanel.hidden);
document.getElementById("closeSettings").onclick = () => setSettingsOpen(false);
document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !promptBox.open) setSettingsOpen(false);
});

const fullscreenBtn = document.getElementById("fullscreenBtn");
const root = document.documentElement;
const isFullscreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
function updateFullscreen() {
    fullscreenBtn.textContent = isFullscreen() ? "Exit fullscreen" : "Enter fullscreen";
}
fullscreenBtn.hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
document.addEventListener("fullscreenchange", updateFullscreen);
document.addEventListener("webkitfullscreenchange", updateFullscreen);
fullscreenBtn.onclick = async () => {
    try {
        if (isFullscreen()) {
            await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        } else {
            await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
        }
        setSettingsOpen(false);
    } catch {
        showPrompt("Fullscreen unavailable", "This browser could not switch fullscreen mode.");
    }
};

function createPlayer(index) {
    return {
        id: globalThis.crypto?.randomUUID?.() ?? String(index),
        name: `Player ${index}`,
        color: COLORS[(index - 1) % COLORS.length],
        score: 0,
        terms: [],
        sharedWith: [],
        history: [],
        mode: "add",
        createdAt: Math.max(Date.now(), ...players.map(p => p.createdAt + 1))
    };
}



/* ---- PLAYER ACTIONS ---- */
function addPlayer() {
    let index = 1;
    while (players.some(p => p.name === "Player " + index || p.id === String(index))) index++;
    const player = createPlayer(index);
    player.color = COLORS.find(c => !players.some(p => p.color === c)) || player.color;
    players.push(player);
    render();
}


function togglePlayer(id) {
    const opening = selectedPlayer !== id;
    selectedPlayer = opening ? id : null;

    render(false);

    if (opening && !useScoreDialog()) {
        scrollPlayerIntoView(id);
    }
}


const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function animateScore(card, from, to) {
    const number = card.querySelector(".score-value");
    const change = document.createElement("span");
    const delta = to - from;
    change.className = "score-change" + (delta < 0 ? " negative" : "");
    change.textContent = (delta > 0 ? "+" : "") + delta;
    number.parentElement.appendChild(change);
    change.addEventListener("animationend", () => change.remove(), { once: true });

    const start = performance.now();
    function tick(now) {
        if (!number.isConnected || !change.isConnected) return;
        const t = Math.min(1, Math.max(0, now - start) / 420);
        number.textContent = Math.round(to - delta * (1 - t) ** 3);
        if (t < 1) requestAnimationFrame(tick);
    }
    tick(start);
}

function renderScores() {
    const container = document.getElementById("playersContainer");
    const oldOrder = [...container.children];
    const previous = new Map(oldOrder.map(card => [card, Number(card.dataset.score)]));
    render();
    if (reducedMotion.matches) return;

    // Compare ranks using the new layout so a closing panel doesn't move every card.
    const cards = [...container.children];
    const slots = cards.map(card => ({ x: card.offsetLeft, y: card.offsetTop }));
    cards.forEach((card, index) => {
        const before = previous.get(card);
        const after = Number(card.dataset.score);
        const oldIndex = oldOrder.indexOf(card);
        if (oldIndex !== index) {
            const dx = slots[oldIndex].x - slots[index].x;
            const dy = slots[oldIndex].y - slots[index].y;
            const zIndex = oldIndex > index ? 2 : 1;
            card.animate([
                { transform: "translate(" + dx + "px," + dy + "px)", zIndex },
                { transform: "translate(0,0)", zIndex }
            ], { duration: 360, easing: "cubic-bezier(.22,.75,.3,1)" });
        }
        if (before !== after) animateScore(card, before, after);
    });
}

function updatePending(p) {
    const card = cardMap.get(p.id).querySelector(".details") || scoreContent;
    const total = pendingTotal(p);
    card.querySelector(".pending-score").textContent = (total >= 0 ? "+" : "") + total;
    const calculation = card.querySelector(".calculation");
    calculation.hidden = !p.terms.length;
    calculation.querySelector("span").textContent = breakdown(p) + " =";
}

function pendingTotal(p) {
    return p.terms.reduce((total, term) => total + term, 0);
}

function breakdown(p) {
    return p.terms.map((n, i) => i === 0 ? String(n) :
        (n < 0 ? " − " : " + ") + Math.abs(n)).join("");
}

// Entries with the same action number were confirmed together.
// Old saves only have per-player history, represented by action zero.
function latestAction() {
    return Math.max(0, ...players.map(p => p.history.at(-1)?.action || 0));
}

function applyScore(id) {
    const source = players.find(p => p.id === id);
    const points = pendingTotal(source);
    if (points !== 0) {
        const action = latestAction() + 1;
        for (const p of players) {
            if (p !== source && !source.sharedWith.includes(p.id)) continue;
            p.score += points;
            p.history.push({ points, action });
        }
        playSound("confirm", 0.25);
    }
    selectedPlayer = null;
    renderScores();
    if (points && navigator.vibrate) navigator.vibrate(20);
}

function updateUndoButton() {
    const action = latestAction();
    const bar = document.getElementById("lastAction");
    bar.hidden = !action || !gameStarted;
    if (bar.hidden) return;
    const group = players.filter(p => p.history.at(-1)?.action === action);
    const points = group[0].history.at(-1).points;
    const names = group.map(p => p.name || "Unnamed").join(", ");
    document.getElementById("undoAction").textContent =
        "↶ Undo last · " + (points > 0 ? "+" : "") + points + " · " + names;
}

document.getElementById("undoAction").onclick = e => {
    e.stopPropagation();
    const action = latestAction();
    if (!action) return;
    for (const p of players) {
        if (p.history.at(-1)?.action === action) p.score -= p.history.pop().points;
    }
    renderScores();
};

async function rematch() {
    if (players.length < 2) return;
    if (!await showPrompt("Start a rematch?", "Keep player names and colors and clear all scores and history.", "Start rematch")) return;
    checkpoint();
    for (const p of players) {
        p.score = 0;
        p.history = [];
    }
    selectedPlayer = null;
    gameStarted = true;
    setSettingsOpen(false);
    render();
}

let previousMode;
function applyGameModeUI() {
    app.dataset.count = players.length;
    if (previousMode !== gameStarted) {
        previousMode = gameStarted;
        app.dataset.layout = gameStarted ? layoutChoice.value : "list";
        syncWakeLock();
    }
    document.body.classList.toggle("setup", !gameStarted);
    document.getElementById("controls").style.display = gameStarted ? "none" : "flex";
    const subtitle = document.querySelector(".subtitle");
    subtitle.hidden = gameStarted;
    subtitle.textContent = players.length < 2
        ? "Game setup · Add at least 2 players"
        : "Game setup · " + players.length + " players";
    const start = document.getElementById("startGameBtn");
    start.disabled = players.length < 2;
    start.textContent = players.some(p => p.score || p.history.length)
        ? "▶ Resume Game" : "▶ Start Game";
    document.getElementById("editNames").hidden = !gameStarted;
    document.getElementById("backToSetup").hidden = !gameStarted;
    document.getElementById("rematchOption").hidden = players.length < 2;
}

function cancelScore() {
    selectedPlayer = null;

    render(false);
}


async function resetGame() {
    if (!await showPrompt("Reset game?", "Remove all players, scores and history and return to setup with two new players.", "Reset game", true)) return;

    checkpoint();
    players = [];
    selectedPlayer = null;

    gameStarted = false;
    setSettingsOpen(false);
    players.push(createPlayer(1));
    players.push(createPlayer(2));
    render();
}

function changeColor(id, col) {
    const p = players.find(p => p.id === id);
    if (!p) return;
    p.color = col;
    render(false, true);
}

const nameEditor = document.getElementById("nameEditor");
const nameFields = document.getElementById("nameFields");
document.getElementById("editNames").onclick = () => {
    setSettingsOpen(false);
    nameFields.replaceChildren();
    players.forEach((p, index) => {
        const row = document.createElement("label");
        row.innerHTML = meepleSVG(p.color);
        const input = document.createElement("input");
        input.setAttribute("aria-label", "Player " + (index + 1) + " name");
        input.name = p.id;
        input.value = p.name;
        row.appendChild(input);
        nameFields.appendChild(row);
    });
    nameEditor.showModal();
    nameFields.scrollTop = 0;
};

document.getElementById("cancelNames").onclick = () => nameEditor.close();
document.getElementById("nameForm").onsubmit = event => {
    event.preventDefault();
    const names = new FormData(event.currentTarget);
    for (const p of players) p.name = names.get(p.id).trim() || p.name;
    nameEditor.close();
    render(false, true);
};

function changeName(id, name) {
    const p = players.find(pl => pl.id === id);
    if (!p) return;

    p.name = name;

    // Update the visible player header text without full render when possible
    const nameEl = document.querySelector(`.player-header[data-id="${id}"] .player-name`);
    if (nameEl) nameEl.textContent = name;

    saveState();
}


function undoLast(id) {
    const p = players.find(pl => pl.id === id);
    if (!p || !p.history.length) return;
    const last = p.history.pop();
    p.score -= last.points;
    renderScores();
}

const games = GameStore.open(storage, createPlayer);
const restoreOption = document.getElementById("restoreOption");

function saveState() {
    games.save(players, gameStarted);
}

function checkpoint() {
    games.checkpoint(players, gameStarted);
    restoreOption.hidden = !games.previous();
}

restoreOption.onclick = async () => {
    const previous = games.previous();
    if (!previous) return;
    const time = new Date(previous.savedAt).toLocaleString();
    const roster = previous.players.map(p => (p.name || "Unnamed") + " — " + p.score).join("\n");
    const message = time + "\n\n" + (roster || "Empty setup") +
        "\n\nYour current game will become the previous game.";
    if (!await showPrompt("Restore previous game?", message, "Restore game")) return;
    checkpoint();
    players = previous.players;
    gameStarted = previous.gameStarted;
    selectedPlayer = null;
    setSettingsOpen(false);
    render();
};

function toggleMode(id) {
    const p = players.find(pl => pl.id === id);
    p.mode = (p.mode === "add" ? "sub" : "add");
    render(false);
}

function resumeSetup() {
    gameStarted = false;
    selectedPlayer = null;
    setSettingsOpen(false);
    render(false, true);
}


async function removePlayer(id) {
    if (gameStarted) return;

    const p = players.find(pl => pl.id === id);
    if (!p) return;

    const hasScoringData = p.score !== 0 || p.history.length > 0;
    if (hasScoringData && !await showPrompt("Remove player?",
        'Remove "' + p.name + '" and delete their score and history?', "Remove", true)) return;

    checkpoint();
    players = players.filter(pl => pl.id !== id);
    selectedPlayer = null;
    render();
}


function shadeColor(hex, percent) {
    let f = parseInt(hex.slice(1), 16),
        t = percent < 0 ? 0 : 255,
        p = Math.abs(percent) / 100,
        R = f >> 16,
        G = (f >> 8) & 0x00FF,
        B = f & 0x0000FF;

    return "#" + (
        0x1000000 +
        (Math.round((t - R) * p) + R) * 0x10000 +
        (Math.round((t - G) * p) + G) * 0x100 +
        (Math.round((t - B) * p) + B)
    ).toString(16).slice(1);
}


/* ---- RENDER ---- */
function render(sort = true, persist = sort) {
    const container = document.getElementById("playersContainer");

    applyGameModeUI();
    const modalPlayer = useScoreDialog() && players.find(p => p.id === selectedPlayer);
    if (!modalPlayer && scoreDialog.open) scoreDialog.close();
    scoreContent.replaceChildren();

    const ids = new Set(players.map(p => p.id));
    for (const [id, card] of cardMap) {
        if (!ids.has(id)) {
            card.remove();
            cardMap.delete(id);
        }
    }

    if (sort) players.sort((a, b) => {
        if (b.score !== a.score) {
            return b.score - a.score;
        }
        return a.createdAt - b.createdAt; // 🔑 stable
    });


    players.forEach((p, index) => {
        let card = cardMap.get(p.id);

        if (!card) {
            card = document.createElement("div");
            card.className = "player-card";
            cardMap.set(p.id, card);
        }

        const isOpen = selectedPlayer === p.id;
        if (!isOpen || !gameStarted) {
            p.terms = [];
            p.sharedWith = [];
            p.mode = "add";
        }
        const isBlackMeeple =
            p.color.toLowerCase() === "#1a1a1a" ||
            p.color.toLowerCase() === "#000000";

        card.style.setProperty("--wood-base", shadeColor(p.color, -40));
        card.style.setProperty("--wood-dark", shadeColor(p.color, -45));

        card.classList.toggle("open", isOpen);
        card.classList.toggle("black-meeple", isBlackMeeple);

        const history = isOpen && gameStarted && p.history.length
            ? p.history.map(({ points: v }) => `<span>${v > 0 ? "+" : ""}${v}</span>`).join(" ")
            : "<i>No history</i>";

        // Keep the scoreboard header mounted across taps and rank changes.
        if (gameStarted && card.querySelector(".score-value")) {
            if (Number(card.dataset.score) !== p.score) {
                card.querySelector(".score-value").textContent = p.score;
                card.querySelector(".score-change")?.remove();
            }
            card.querySelector(".meeple path").setAttribute("fill", p.color);
            card.querySelector(".details")?.remove();
        } else {
            card.innerHTML = `
    <div class="player-header" data-action="toggle" data-id="${p.id}">
        ${!gameStarted ? meepleSVG(p.color) : ""}
        <div class="player-name"></div>
        ${!gameStarted ? `
            <button data-action="toggle" data-id="${p.id}" aria-expanded="${isOpen}">
                ${isOpen ? "Done" : "Edit"}
            </button>
            <button data-action="remove" data-id="${p.id}">Remove</button>
        ` : `
        <div class="score-panel">
            ${meepleSVG(p.color)}
            <div class="score-value">${p.score}</div>
        </div>
        ` }
    </div>

            `;
        }
        if (isOpen) card.insertAdjacentHTML("beforeend", `
        <div class="details">

            ${!gameStarted ? `
                <!-- ========== EDIT MODE ONLY ========== -->
                <div class="row">
                    <div class="chip">
                        Name:
                        <input aria-label="Player name">
                    </div>

                    <div class="chip">
                        Color:
                        <div class="color-picker">
                            ${COLORS.map(c => `
                                <button class="color-swatch ${c === p.color ? "active" : ""}"
                                        data-action="color"
                                        data-id="${p.id}"
                                        data-value="${c}"
                                        style="background:${c}">
                                </button>
                            `).join("")}
                        </div>
                    </div>

                </div>
            ` : `

                <!-- ========== PLAY MODE ONLY ========== -->
                    <div class="share-row"></div>
                    <div class="scoring-grid">

                    <!-- LEFT: scoring input -->
                    <div class="scoring-left">

                        <div class="row">
                            <button class="score-btn"
                                    data-action="mode"
                                    data-id="${p.id}">
                                ${p.mode === "add" ? "➕ Add" : "➖ Sub"}
                            </button>
                        </div>

                        <div class="row">
                            ${Array.from({ length: 10 }, (_, i) => i + 1).map(v => `
                                <button class="score-btn score-num"
                                        data-action="score"
                                        data-id="${p.id}"
                                        data-value="${p.mode === "add" ? v : -v}">
                                    ${v}
                                </button>
                            `).join("")}
                        </div>

                        <div class="row">
                            <button class="score-btn score-icon"
                                    data-action="score"
                                    data-id="${p.id}"
                                    data-value="${p.mode === 'add' ? 9 : -9}">
                                <img src="images/monastery.png" class="icon-img">
                            </button>
                            <button class="score-btn score-icon"
                                    data-action="score"
                                    data-id="${p.id}"
                                    data-value="${p.mode === 'add' ? 2 : -2}">
                                <img src="images/city_2.png" class="icon-img">
                            </button>
                            <button class="score-btn score-icon"
                                    data-action="score"
                                    data-id="${p.id}"
                                    data-value="${p.mode === 'add' ? 2 : -2}">
                                <img src="images/inn_3.jpg" class="icon-img">
                            </button>
                            <button class="score-btn score-icon"
                                    data-action="score"
                                    data-id="${p.id}"
                                    data-value="${p.mode === 'add' ? 3 : -3}">
                                <img src="images/cathedral_2.jpg" class="icon-img">
                            </button>
                        </div>

                    </div>

                    <!-- RIGHT: pending + commit -->
                    <div class="scoring-right">

                        <div class="calculation" hidden>
                            <span></span>
                            <button data-action="backspace" data-id="${p.id}" aria-label="Remove last term">⌫</button>
                        </div>
                        <div class="pending-score" aria-live="polite"></div>

                        <button class="score-btn"
                                data-action="apply"
                                data-id="${p.id}">
                            ✅ Confirm${p.sharedWith.length ? " for " + (1 + p.sharedWith.length) + " players" : ""}
                        </button>

                        <button class="score-btn"
                                data-action="cancel"
                                data-id="${p.id}">
                            ✖ Cancel
                        </button>

                    </div>
                </div>

                <!-- HISTORY -->
                <div class="details-divider"></div>
                <div class="history-title">History</div>
                <div class="row history">
                    ${history}
                </div>

                <button class="score-btn" ${p.history.length ? "" : "disabled"}
                        data-action="undo"
                        data-id="${p.id}">
                    ↩ Undo for this player
                </button>

            `}
        </div>

    `);
        card.querySelector(".player-name").textContent = p.name;
        if (isOpen && !gameStarted) {
            const input = card.querySelector("input");
            input.value = p.name;
            input.oninput = () => changeName(p.id, input.value);
        }
        if (isOpen && gameStarted) updatePending(p);
        if (isOpen && gameStarted && players.length > 1) {
            const row = card.querySelector(".share-row");
            row.textContent = "Also award to";
            for (const other of players) {
                if (other === p) continue;
                const button = document.createElement("button");
                const included = p.sharedWith.includes(other.id);
                button.dataset.action = "share";
                button.dataset.id = p.id;
                button.dataset.value = other.id;
                button.style.setProperty("--color", other.color);
                button.setAttribute("aria-pressed", String(included));
                button.textContent = (included ? "✓ " : "") + (other.name || "Unnamed");
                row.appendChild(button);
            }
        }
        if (isOpen && modalPlayer) {
            document.getElementById("scoreTitle").textContent = (p.name || "Unnamed") + " · " + p.score;
            scoreDialog.style.setProperty("--player-color", p.color);
            scoreContent.appendChild(card.querySelector(".details"));
        }
        card.getAnimations().forEach(animation => animation.cancel());
        card.dataset.score = p.score;
        if (container.children[index] !== card) {
            container.insertBefore(card, container.children[index] || null);
        }
    });

    if (modalPlayer && !scoreDialog.open) scoreDialog.showModal();
    updateUndoButton();
    if (persist) saveState();
}


document.getElementById("playersContainer").addEventListener("click", handlePlayerClick);
scoreContent.addEventListener("click", handlePlayerClick);

function handlePlayerClick(e) {
    const el = e.target.closest("[data-action]");
    if (!el) return;

    const id = el.dataset.id;
    const action = el.dataset.action;
    const player = players.find(p => p.id === id);
    if (!player) return;

    e.stopPropagation();

    switch (action) {
        case "toggle":
            togglePlayer(id);
            break;

        case "mode":
            toggleMode(id);
            break;

        case "score":
            playSound("score", 0.25);
            player.terms.push(Number(el.dataset.value));
            updatePending(player);
            break;

        case "backspace":
            player.terms.pop();
            updatePending(player);
            break;

        case "share": {
            const target = el.dataset.value;
            const index = player.sharedWith.indexOf(target);
            if (index < 0) player.sharedWith.push(target);
            else player.sharedWith.splice(index, 1);
            render(false);
            break;
        }

        case "apply":
            applyScore(id);
            break;

        case "cancel":
            cancelScore();
            break;

        case "remove":
            removePlayer(id);
            break;

        case "undo":
            undoLast(id);
            break;

        case "color":
            playSound("color", 0.25);
            changeColor(id, el.dataset.value);
            break;
    }
}


document.getElementById("widthChoice").onchange = e => setWidth(e.target.value);
document.getElementById("toggleDarkModeBtn").onclick = toggleDarkMode;
document.getElementById("toggleSeasonBtn").onclick = toggleSeason;
document.getElementById("toggleScoreStyleBtn").onclick = toggleScoreStyle;
document.getElementById("toggleSoundBtn").onclick = toggleSound;
document.getElementById("backToSetup").onclick = resumeSetup;
document.getElementById("rematchOption").onclick = rematch;
document.getElementById("resetOption").onclick = resetGame;

/* INITIAL */
const loaded = games.load();
if (loaded.game) {
    players = loaded.game.players;
    gameStarted = loaded.game.gameStarted;
} else {
    players.push(createPlayer(1));
    players.push(createPlayer(2));
}
restoreOption.hidden = !games.previous();
render();
if (loaded.message && !promptBox.open) showPrompt("Saved game", loaded.message);

document.getElementById("addPlayerBtn").onclick = addPlayer;
document.getElementById("resetBtn").onclick = resetGame;

document.getElementById("startGameBtn").onclick = () => {
    if (players.length < 2) {
        showPrompt("Game setup", "At least 2 players required");
        return;
    }

    gameStarted = true;
    selectedPlayer = null;

    render();
};

document.body.dataset.theme = darkMode ? "dark" : "light";
applyBackground();

document.getElementById("seasonState").textContent =
    season === "summer" ? "Summer" : "Winter";


document.addEventListener("click", e => {
    if (!settingsPanel.hidden && !e.target.closest("#settingsBtn, #settingsPanel, #prompt")) {
        setSettingsOpen(false);
    }
}, true);

document.body.addEventListener("click", e => {
    if (selectedPlayer !== null && !e.target.closest(".player-card, #settingsBtn, #settingsPanel, #controls, dialog")) {
        cancelScore();
    }
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const status = document.getElementById("offlineStatus");
    status.textContent = "Preparing offline files…";
    navigator.serviceWorker.register("./sw.js").then(registration => {
        const worker = registration.installing;
        if (worker) worker.addEventListener("statechange", () => {
            if (worker.state === "redundant" && !registration.active) {
                status.textContent = "Offline files unavailable. Reconnect and reload.";
            }
        });
        return navigator.serviceWorker.ready;
    }).then(() => {
        status.textContent = "Ready for offline use";
    }).catch(() => {
        status.textContent = "Offline files unavailable. Reconnect and reload.";
    });
}
