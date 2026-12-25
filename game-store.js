// The original save was an array with a separate gameStarted flag.
// Version 1 stores the complete committed game in one write.
const GameStore = (() => {
    const VERSION = 1;
    const MAIN = "carcassonneState";
    const COPY = "carcassonneRecovery";
    const PREVIOUS = "carcassonnePrevious";

    const ROSTER = "carcassonneRoster";
    function encode(players, gameStarted, round) {
        return JSON.stringify({
            version: VERSION,
            savedAt: Date.now(),
            round,
            gameStarted,
            players: players.map(({ id, name, color, score, history, createdAt }) =>
                ({ id, name, color, score, history, createdAt }))
        });
    }

    function decode(raw, legacyStarted, defaults) {
        if (raw === null) return null;
        const data = JSON.parse(raw);
        const legacy = Array.isArray(data);
        if (!legacy && (data?.version !== VERSION || !Array.isArray(data.players) ||
            typeof data.gameStarted !== "boolean" || !Number.isFinite(data.savedAt))) {
            throw Error("Unsupported or damaged game");
        }

        const ids = new Set();
        const actions = new Map();
        const players = (legacy ? data : data.players).map((p, index) => {
            if (typeof p?.name !== "string" || !Number.isSafeInteger(p.score)) {
                throw Error("Invalid player");
            }
            const player = defaults(index + 1);
            if (typeof p.id === "string" && /^[a-zA-Z0-9_-]+$/.test(p.id) && !ids.has(p.id)) {
                player.id = p.id;
            } else if (!legacy) throw Error("Invalid player ID");
            while (ids.has(player.id)) player.id += "_";
            ids.add(player.id);
            player.name = p.name;
            player.score = p.score;
            if (typeof p.color === "string" && /^#[0-9a-f]{6}$/i.test(p.color)) player.color = p.color;
            else if (!legacy) throw Error("Invalid color");
            if (Number.isFinite(p.createdAt)) player.createdAt = p.createdAt;
            else if (legacy) player.createdAt = index;
            else throw Error("Invalid player order");

            let previous = 0;
            const history = legacy ? p.history ?? [] : p.history;
            if (!Array.isArray(history)) throw Error("Invalid history");
            player.history = history.map(item => {
                const entry = legacy && Number.isSafeInteger(item) ? { points: item, action: 0 } : item;
                if (!Number.isSafeInteger(entry?.points) || !Number.isSafeInteger(entry.action) ||
                    entry.action < 0 || (previous && entry.action <= previous)) throw Error("Invalid action");
                const { points, action } = entry;
                if (action) {
                    if (actions.has(action) && actions.get(action) !== points) throw Error("Invalid shared score");
                    actions.set(action, points);
                }
                previous = action;
                return { points, action };
            });
            return player;
        });
        return {
            players,
            gameStarted: players.length >= 2 && (legacy ? legacyStarted : data.gameStarted),
            round: typeof data.round === "string" ? data.round : "",
            savedAt: data.savedAt
        };
    }

    // Last resort when no complete copy survives. Never guess a missing score.
    function salvage(data, defaults) {
        const rows = Array.isArray(data) ? data : data?.players;
        if (!Array.isArray(rows)) return null;
        const players = [];
        const ids = new Set();
        for (const row of rows) {
            if (typeof row?.name !== "string" || !Number.isSafeInteger(row.score)) continue;
            const makePlayer = () => defaults(players.length + 1);
            let player;
            try {
                player = decode(JSON.stringify([row]), false, makePlayer).players[0];
            } catch {
                player = decode(JSON.stringify([{ ...row, history: [] }]), false, makePlayer).players[0];
            }
            // Incomplete rosters cannot establish a reliable global undo order.
            for (const entry of player.history) entry.action = 0;
            while (ids.has(player.id)) player.id += "_";
            ids.add(player.id);
            players.push(player);
        }
        return players.length ? { players, gameStarted: false } : null;
    }

    function open(storage, defaults) {
        let readOnly = false;
        let expected = storage(MAIN);
        let round = "";
        const changed = () => storage(MAIN) !== expected;
        function newRound() {
            round = globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random();
        }
        function read(key) {
            try {
                return decode(storage(key), storage("gameStarted") === "true", defaults);
            } catch {
                return null;
            }
        }

        function load() {
            const raw = storage(MAIN);
            expected = raw;
            let data;
            if (raw !== null) {
                try {
                    data = JSON.parse(raw);
                    if (data?.version > VERSION) {
                        readOnly = true;
                        return { message: "This save needs a newer app. Reload the latest version. Your save is protected and changes in this session will not be saved." };
                    }
                    const game = decode(raw, storage("gameStarted") === "true", defaults);
                    round = game.round;
                    return { game, migrate: Array.isArray(data) };
                } catch {
                    // Preserve the damaged original separately from both usable backups.
                    storage("carcassonneStateBackup", raw);
                }
            }
            const fallback = [read(PREVIOUS), read(ROSTER)].filter(Boolean).sort((a,b) => b.savedAt - a.savedAt);
            const game = read(COPY) || fallback[0];
            if (game) round = game.round;
            if (game) return { game, message: "The main save was unavailable. Your game was recovered from a local backup." };
            const partial = salvage(data, defaults);
            if (partial) return { game: partial, message: "Only part of this save could be recovered. Check players and scores in setup before resuming." };
            if (raw !== null) return { message: "The saved game was damaged and no readable backup was found. Starting a new setup." };
            return {};
        }

        function save(players, started) {
            if (readOnly || changed()) return false;
            const raw = encode(players, started, round);
            if (!storage(MAIN, raw)) return false;
            expected = raw;
            storage(COPY, raw);
            return true;
        }

        function checkpoint(players, started, roster = false) {
            if (readOnly || changed()) return false;
            const key = roster ? ROSTER : PREVIOUS;
            const raw = encode(players, started, round);
            return !!storage(key, raw, true) && storage(key) === raw && !!read(key);
        }

        return {
            load, save, checkpoint, changed, newRound,
            currentRound: () => round,
            previous: (roster = false) => readOnly ? null : read(roster ? ROSTER : PREVIOUS)
        };
    }

    return { open };
})();

if (typeof module !== "undefined") module.exports = GameStore;
