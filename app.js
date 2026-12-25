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
function storage(key, value, quiet = false) {
    try {
        if (value === undefined) return localStorage.getItem(key);
        localStorage.setItem(key, value);
        return true;
    } catch {
        if (!quiet && !storageWarningShown) {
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
    fitNames();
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
    dismissScore();
};
document.getElementById("closeScore").onclick = dismissScore;

/* ---- KEEP SCREEN AWAKE ---- */
const wakeToggle = document.getElementById("wakeToggle");
const wakeStatus = document.getElementById("wakeStatus");
let keepAwake = storage("keepAwake") !== "off";
let wakeLock = null;
let requestingWake = false;

const wakeRetry = document.getElementById("wakeRetry");
const wakeDelays = [1000, 4000, 12000];
let wakeAttempts = 0;
let retryTimer;
let wakeGeneration = 0;

function wantsWakeLock() {
    return keepAwake && gameStarted && document.visibilityState === "visible";
}

function wakeFailed() {
    if (!wantsWakeLock()) return;
    wakeStatus.textContent = "Unavailable · Screen may sleep";
    wakeRetry.hidden = false;
}

function scheduleWakeRetry() {
    if (!wantsWakeLock()) return;
    if (wakeAttempts >= wakeDelays.length) return wakeFailed();
    const delay = wakeDelays[wakeAttempts++];
    wakeStatus.textContent = "Paused by device · Retrying in " + delay / 1000 + "s";
    retryTimer = setTimeout(() => {
        retryTimer = null;
        syncWakeLock();
    }, delay);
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
        wakeGeneration++;
        clearTimeout(retryTimer);
        retryTimer = null;
        wakeAttempts = 0;
        wakeRetry.hidden = true;
        wakeStatus.textContent = keepAwake ? "Waiting for active gameplay" : "";
        const oldLock = wakeLock;
        wakeLock = null;
        if (oldLock) await oldLock.release().catch(() => {});
        return;
    }
    if (wakeLock || requestingWake || retryTimer) return;
    const generation = wakeGeneration;
    requestingWake = true;
    wakeRetry.hidden = true;
    wakeStatus.textContent = "Requesting…";
    try {
        const lock = await navigator.wakeLock.request("screen");
        if (generation !== wakeGeneration || !wantsWakeLock()) {
            await lock.release();
            return;
        }
        if (lock.released) return scheduleWakeRetry();
        wakeLock = lock;
        const acquired = performance.now();
        wakeStatus.textContent = "Active";
        lock.addEventListener("release", () => {
            if (wakeLock !== lock) return;
            wakeLock = null;
            // Repeated immediate releases must not cause an endless request loop.
            if (performance.now() - acquired >= 30000) wakeAttempts = 0;
            scheduleWakeRetry();
        }, { once: true });
    } catch (error) {
        if (generation === wakeGeneration) {
            if (wakeAttempts && error.name !== "NotAllowedError") scheduleWakeRetry();
            else wakeFailed();
        }
    } finally {
        requestingWake = false;
        if (generation !== wakeGeneration && wantsWakeLock()) syncWakeLock();
    }
}

wakeRetry.onclick = event => {
    event.stopPropagation();
    wakeAttempts = 0;
    syncWakeLock();
};

wakeToggle.onclick = () => {
    keepAwake = !keepAwake;
    storage("keepAwake", keepAwake ? "on" : "off");
    syncWakeLock();
};
document.addEventListener("visibilitychange", syncWakeLock);

// Measure against the selected layout and text size, never the last fitted size.
const nameWidths = new WeakMap();
const nameObserver = new ResizeObserver(entries => {
    const changed = [];
    for (const { target, contentRect } of entries) {
        if (nameWidths.get(target) === contentRect.width) continue;
        nameWidths.set(target, contentRect.width);
        changed.push(target);
    }
    fitNames(changed);
});

function fitNames(labels = document.querySelectorAll(".player-name")) {
    const visible = [...labels].filter(label => label.isConnected);
    for (const label of visible) {
        label.style.removeProperty("font-size");
        label.classList.remove("wrap-name");
    }
    const adjustments = [];
    for (const label of visible) {
        if (label.scrollWidth <= label.clientWidth) continue;
        const style = getComputedStyle(label);
        const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const size = parseFloat(style.fontSize);
        const available = label.clientWidth - padding;
        const ratio = (available - 1) / (label.scrollWidth - padding);
        const minimum = Math.min(size, Math.max(16, size * 0.6));
        adjustments.push([label, Math.max(minimum, Math.floor(size * ratio))]);
    }
    for (const [label, size] of adjustments) {
        label.style.fontSize = size + "px";
        label.classList.add("wrap-name");
    }
    // A long surname may need a little more room after wrapping.
    for (const [label, size] of adjustments) {
        if (size <= 16 || label.scrollHeight <= label.clientHeight + 2) continue;
        let low = 16;
        let high = Math.floor(size);
        while (low < high) {
            const middle = Math.ceil((low + high) / 2);
            label.style.fontSize = middle + "px";
            if (label.scrollHeight > label.clientHeight + 2) high = middle - 1;
            else low = middle;
        }
        label.style.fontSize = low + "px";
    }
}

function setPlayerName(label, name) {
    if (label.textContent === name && label.title === name) return;
    label.textContent = name;
    label.title = name;
    nameObserver.observe(label);
    if (label.isConnected) fitNames([label]);
}

window.addEventListener("resize", () => fitNames());
document.fonts.ready.then(() => fitNames());
document.fonts.addEventListener("loadingdone", () => fitNames());

const playerScale = document.getElementById("playerScale");
function applyPlayerScale() {
    document.getElementById("app").style.setProperty("--player-scale", playerScale.value);
}
playerScale.value = storage("playerScale") || "1";
if (!playerScale.value) playerScale.value = "1";
applyPlayerScale();
playerScale.onchange = () => {
    applyPlayerScale();
    fitNames();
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
        checkOfflineFiles();
        if (navigator.onLine && registration && !registration.waiting) registration.update().catch(() => {});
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
function colorTaken(color, except) {
    return players.some(p => p !== except && p.color.toLowerCase() === color.toLowerCase());
}

function normalizedName(name, player) {
    if (name.trim()) return name.trim();
    let number = players.indexOf(player) + 1;
    while (players.some(p => p !== player && p.name.toLowerCase() === "player " + number)) number++;
    return "Player " + number;
}

function duplicates(names) {
    const keys = names.map(name => name.trim().toLowerCase()).filter(Boolean);
    return new Set(keys).size !== keys.length;
}

function checkNames() {
    document.getElementById("setupWarning").hidden = gameStarted || !duplicates(players.map(p => p.name));
}

function addPlayer() {
    if (gameStarted || players.length >= COLORS.length) return;
    let index = 1;
    while (players.some(p => p.name.toLowerCase() === "player " + index || p.id === String(index))) index++;
    const player = createPlayer(index);
    player.color = COLORS.find(c => !colorTaken(c));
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

function signed(value) {
    return (value >= 0 ? "+" : "") + value;
}

function updatePending(p) {
    const card = cardMap.get(p.id).querySelector(".details") || scoreContent;
    const total = pendingTotal(p);
    card.querySelector(".pending-score").textContent = signed(total);
    const recipients = [p, ...players.filter(other => p.sharedWith.includes(other.id))];
    const summary = card.querySelector(".recipients");
    summary.hidden = recipients.length === 1;
    if (!summary.hidden && !summary.childElementCount) {
        for (const other of recipients) {
            const row = document.createElement("span");
            row.style.setProperty("--color", other.color);
            row.textContent = other.name;
            summary.appendChild(row);
        }
    }
    card.querySelector('[data-action="apply"]').textContent = recipients.length > 1
        ? "Confirm " + signed(total) + " each · " + recipients.length + " players"
        : "✅ Confirm";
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
    clearDraft(source);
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
    if (!allowUndo("global")) return;
    commit(() => {
        for (const p of players) {
            if (p.history.at(-1)?.action === action) p.score -= p.history.pop().points;
        }
        renderScores();
    });
};

async function rematch() {
    if (players.length < 2) return;
    if (!await showPrompt("Start a rematch?", "Keep player names and colors and clear all scores and history.", "Start rematch")) return;
    await commit(() => {
        games.newRound();
        for (const p of players) {
            p.score = 0;
            p.history = [];
            clearDraft(p);
        }
        selectedPlayer = null;
        gameStarted = true;
        setSettingsOpen(false);
        render();
    }, "game");
}

let previousMode;
function applyGameModeUI() {
    app.dataset.count = players.length;
    const add = document.getElementById("addPlayerBtn");
    add.disabled = players.length >= COLORS.length;
    add.textContent = add.disabled ? "11-player limit reached" : "+ Add Player";
    checkNames();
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

function clearDraft(p) {
    p.terms = [];
    p.sharedWith = [];
    p.mode = "add";
}

function dismissScore() {
    selectedPlayer = null;
    render(false);
}

function cancelScore() {
    const p = players.find(p => p.id === selectedPlayer);
    if (p) clearDraft(p);
    dismissScore();
}


async function resetGame() {
    if (!await showPrompt("Reset game?", "Remove all players, scores and history and return to setup with two new players.", "Reset game", true)) return;

    await commit(() => {
        games.newRound();
        players = [];
        selectedPlayer = null;

        gameStarted = false;
        setSettingsOpen(false);
        players.push(createPlayer(1));
        players.push(createPlayer(2));
        render();
    }, "game");
}

function changeColor(id, col) {
    const p = players.find(p => p.id === id);
    if (!p || !COLORS.includes(col) || colorTaken(col, p)) return;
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
    nameFields.oninput();
    nameEditor.showModal();
    nameFields.scrollTop = 0;
};

nameFields.oninput = () => {
    const names = [...nameFields.querySelectorAll("input")].map(input => input.value);
    document.getElementById("duplicateWarning").hidden = !duplicates(names);
};
document.getElementById("cancelNames").onclick = () => nameEditor.close();
document.getElementById("nameForm").onsubmit = event => {
    event.preventDefault();
    const names = new FormData(event.currentTarget);
    nameEditor.close();
    commit(() => {
        for (const p of players) p.name = normalizedName(names.get(p.id), p);
        render(false, true);
    });
};

function changeName(id, name) {
    const p = players.find(pl => pl.id === id);
    if (!p) return;

    p.name = normalizedName(name, p);
    checkNames();

    // Update the visible player header text without full render when possible
    const nameEl = document.querySelector(`.player-header[data-id="${id}"] .player-name`);
    if (nameEl) setPlayerName(nameEl, p.name);

    saveState();
}


const lastUndo = new Map();
function allowUndo(key) {
    const now = performance.now();
    if (now - (lastUndo.get(key) ?? -Infinity) < 400) return false;
    lastUndo.set(key, now);
    return true;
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
const restoreRoster = document.getElementById("restoreRoster");
let noticeTimer;

function notifyGame(message) {
    const notice = document.getElementById("syncNotice");
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.hidden = false;
    noticeTimer = setTimeout(() => notice.hidden = true, 5000);
}

function showRestoreOptions() {
    restoreOption.hidden = !games.previous();
    restoreRoster.hidden = !games.previous(true);
}

// An incoming committed game replaces scores, never another tab's unfinished taps.
function syncGame() {
    if (!games.changed()) return;
    const round = games.currentRound();
    const loaded = games.load();
    if (!loaded.game) {
        location.reload();
        return;
    }
    gameRevision++;
    const next = loaded.game;
    if (round === next.round && next.gameStarted && gameStarted) {
        for (const p of next.players) {
            const old = players.find(other => other.id === p.id);
            if (!old) continue;
            p.terms = old.terms;
            p.mode = old.mode;
            p.sharedWith = old.sharedWith.filter(id => next.players.some(other => other.id === id));
        }
    } else {
        selectedPlayer = null;
    }
    if (!next.players.some(p => p.id === selectedPlayer)) selectedPlayer = null;
    if (promptBox.open) promptBox.close("cancel");
    if (nameEditor.open) nameEditor.close();
    players = next.players;
    for (const p of players) p.name = normalizedName(p.name, p);
    gameStarted = next.gameStarted;
    showRestoreOptions();
    render(true, false);
    notifyGame(loaded.message || "Game updated in another tab. Check scores before continuing.");
}

// Hold the lock only for synchronous reads and writes, never while a dialog is open.
function withGameLock(work) {
    if (navigator.locks) return navigator.locks.request("carcassonne-score:save", work);
    return work();
}

let gameRevision = 0;
let queuedChanges = 0;
window.addEventListener("beforeunload", event => {
    if (queuedChanges > 0) {
        event.preventDefault();
        event.returnValue = true;
    }
});

async function commit(change, backup = null) {
    const revision = gameRevision;
    function run(skipBackup) {
        if (revision !== gameRevision || games.changed()) {
            syncGame();
            notifyGame("Another tab changed the game. Your last change was not applied.");
            return false;
        }
        if (backup && !skipBackup && !games.checkpoint(players, gameStarted, backup === "roster")) {
            return true;
        }
        change();
        if (backup) showRestoreOptions();
        return false;
    }
    async function attempt(skipBackup) {
        queuedChanges++;
        try {
            return await withGameLock(() => run(skipBackup));
        } finally {
            queuedChanges--;
        }
    }
    const failed = await attempt(false);
    if (failed && await showPrompt("Backup failed", "The current game could not be backed up. Continuing may permanently lose scores.", "Continue without backup", true)) {
        await attempt(true);
    }
}

window.addEventListener("storage", event => {
    if (event.key === "carcassonneState" || event.key === null) withGameLock(syncGame);
});
window.addEventListener("pageshow", () => withGameLock(syncGame));

function saveState() {
    if (!games.save(players, gameStarted)) notifyGame("Changes could not be saved.");
}

async function restore(roster) {
    const previous = games.previous(roster);
    if (!previous) return;
    const time = new Date(previous.savedAt).toLocaleString();
    const names = previous.players.map(p => (p.name || "Unnamed") + " — " + p.score).join("\n");
    const message = time + "\n\n" + (names || "Empty setup") +
        "\n\nThis replaces all players and scores. The current game will take this backup’s place.";
    if (!await showPrompt(roster ? "Restore previous roster?" : "Restore previous game?", message, "Restore game")) return;
    await commit(() => {
        games.newRound();
        players = previous.players;
        for (const p of players) p.name = normalizedName(p.name, p);
        gameStarted = previous.gameStarted;
        selectedPlayer = null;
        setSettingsOpen(false);
        render();
    }, roster ? "roster" : "game");
}

restoreOption.onclick = () => restore(false);
restoreRoster.onclick = () => restore(true);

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

    await commit(() => {
        players = players.filter(pl => pl.id !== id);
        selectedPlayer = null;
        render();
    }, "roster");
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
            nameObserver.unobserve(card.querySelector(".player-name"));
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
        if (!gameStarted) clearDraft(p);
        const isBlackMeeple =
            p.color.toLowerCase() === "#1a1a1a" ||
            p.color.toLowerCase() === "#000000";

        card.style.setProperty("--wood-base", shadeColor(p.color, -40));
        card.style.setProperty("--wood-dark", shadeColor(p.color, -45));

        card.classList.toggle("open", isOpen);
        if (!isOpen && p.terms.length) {
            card.dataset.draft = "Pending " + signed(pendingTotal(p));
        } else {
            delete card.dataset.draft;
        }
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
            const previousName = card.querySelector(".player-name");
            if (previousName) nameObserver.unobserve(previousName);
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
                                <button class="color-swatch ${c.toLowerCase() === p.color.toLowerCase() ? "active" : ""}"
                                        ${colorTaken(c, p) ? "disabled" : ""}
                                        title="${colorTaken(c, p) ? "Color already in use" : "Choose color"}"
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
                        <div class="recipients" hidden></div>

                        <button class="score-btn"
                                data-action="apply"
                                data-id="${p.id}">
                            ✅ Confirm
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
        setPlayerName(card.querySelector(".player-name"), p.name);
        if (isOpen && !gameStarted) {
            const input = card.querySelector("input");
            input.value = p.name;
            input.oninput = () => {
                const name = input.value;
                commit(() => changeName(p.id, name));
            };
            input.onblur = () => input.value = normalizedName(input.value, p);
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
            commit(() => applyScore(id));
            break;

        case "cancel":
            cancelScore();
            break;

        case "remove":
            removePlayer(id);
            break;

        case "undo":
            if (allowUndo("player:" + id)) commit(() => undoLast(id));
            break;

        case "color":
            playSound("color", 0.25);
            commit(() => changeColor(id, el.dataset.value));
            break;
    }
}


document.getElementById("widthChoice").onchange = e => setWidth(e.target.value);
document.getElementById("toggleDarkModeBtn").onclick = toggleDarkMode;
document.getElementById("toggleSeasonBtn").onclick = toggleSeason;
document.getElementById("toggleScoreStyleBtn").onclick = toggleScoreStyle;
document.getElementById("toggleSoundBtn").onclick = toggleSound;
document.getElementById("backToSetup").onclick = () => commit(resumeSetup);
document.getElementById("rematchOption").onclick = rematch;
document.getElementById("resetOption").onclick = resetGame;

/* INITIAL */
const loaded = games.load();
if (loaded.game) {
    players = loaded.game.players;
    for (const p of players) p.name = normalizedName(p.name, p);
    gameStarted = loaded.game.gameStarted;
} else {
    players.push(createPlayer(1));
    players.push(createPlayer(2));
}
showRestoreOptions();
render(true, false);
if (!loaded.game || loaded.migrate || loaded.message) commit(saveState);
if (loaded.message && !promptBox.open) showPrompt("Saved game", loaded.message);

document.getElementById("addPlayerBtn").onclick = () => commit(addPlayer);
document.getElementById("resetBtn").onclick = resetGame;

document.getElementById("startGameBtn").onclick = () => commit(() => {
    if (players.length < 2) {
        showPrompt("Game setup", "At least 2 players required");
        return;
    }

    gameStarted = true;
    selectedPlayer = null;

    render();
});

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
        dismissScore();
    }
});

const updateNotice = document.getElementById("updateNotice");
const updateOption = document.getElementById("updateOption");
const offlineStatus = document.getElementById("offlineStatus");
let registration;
let waitingUpdate;
let requestedUpdate = false;

function checkOfflineFiles() {
    const active = registration?.active;
    if (!active) return;
    offlineStatus.textContent = "Checking offline files…";
    active.postMessage({ type: "verify" });
}

function offerUpdate(worker) {
    if (!worker || worker === waitingUpdate) return;
    waitingUpdate = worker;
    updateNotice.hidden = false;
    updateOption.hidden = false;
}

function watchInstall(worker) {
    if (!worker) return;
    worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) offerUpdate(worker);
        if (worker.state === "redundant" && !registration.active) {
            offlineStatus.textContent = "Offline files unavailable. Reconnect and reload.";
        }
    });
}

async function installUpdate() {
    if (players.some(p => p.terms.length) &&
        !await showPrompt("Unconfirmed points", "Updating reloads the scoreboard and clears pending calculations. Confirm scores first or discard the calculations.", "Discard and update", true)) return;
    await withGameLock(() => {
        requestedUpdate = true;
        if (waitingUpdate?.state === "installed") waitingUpdate.postMessage({ type: "activate" });
        else location.reload();
    });
}

document.getElementById("installUpdate").onclick = installUpdate;
updateOption.onclick = installUpdate;
document.getElementById("laterUpdate").onclick = () => updateNotice.hidden = true;

if ("serviceWorker" in navigator && location.protocol !== "file:") {
    offlineStatus.textContent = "Preparing offline files…";
    navigator.serviceWorker.addEventListener("message", event => {
        if (event.data?.type !== "verified" || event.source !== registration?.active) return;
        offlineStatus.textContent = event.data.ready
            ? "Ready for offline use"
            : "Offline files incomplete. Reconnect to repair.";
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (requestedUpdate) location.reload();
        else if (waitingUpdate) {
            updateOption.textContent = "Reload updated app";
            updateOption.hidden = false;
        }
    });
    navigator.serviceWorker.register("./sw.js").then(reg => {
        registration = reg;
        if (reg.waiting) offerUpdate(reg.waiting);
        watchInstall(reg.installing);
        reg.addEventListener("updatefound", () => watchInstall(reg.installing));
        return navigator.serviceWorker.ready;
    }).then(checkOfflineFiles).catch(() => {
        offlineStatus.textContent = "Offline files unavailable. Reconnect and reload.";
    });
    window.addEventListener("online", checkOfflineFiles);
}
