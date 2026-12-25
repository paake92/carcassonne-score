const { test } = require('node:test');
const assert = require('node:assert/strict');
const GameStore = require('../game-store.js');

const defaults = index => ({
    id: String(index), name: 'Player ' + index, color: '#123456', score: 0,
    createdAt: index, history: [], terms: [], mode: 'add', sharedWith: []
});

function fixture(initial = {}) {
    const data = { ...initial };
    const storage = (key, value) => {
        if (value === undefined) return data[key] ?? null;
        data[key] = value;
        return true;
    };
    return { data, games: GameStore.open(storage, defaults) };
}

test('migrates the published array format and keeps both kinds of history', () => {
    const roster = [defaults(1), defaults(2)];
    roster[0].history = [9, -1, { points: 2, action: 1 }];
    roster[0].score = 10;
    roster[1].history = [{ points: 2, action: 1 }];
    roster[1].score = 2;
    const { games, data } = fixture({carcassonneState: JSON.stringify(roster), gameStarted: 'true'});
    const { game } = games.load();
    assert.equal(game.gameStarted, true);
    assert.deepEqual(game.players[0].history, [
        { points: 9, action: 0 }, { points: -1, action: 0 }, { points: 2, action: 1 }
    ]);
    games.save(game.players, true);
    const saved = JSON.parse(data.carcassonneState);
    assert.equal(saved.version, 1);
    data.gameStarted = 'false';
    assert.deepEqual(games.load().game.players, game.players);
    assert.equal(games.load().game.gameStarted, true);
});

test('serializes only committed state and preserves an intentionally empty setup', () => {
    const { games } = fixture();
    games.save([{ ...defaults(1), terms: [8], sharedWith: ['2'], mode: 'sub' }, defaults(2)], true);
    assert.deepEqual(games.load().game.players, [defaults(1), defaults(2)]);
    games.save([], false);
    assert.deepEqual(games.load().game.players, []);
});

test('a later save does not replace the previous game; recovery uses the latest copy first', () => {
    const { data, games } = fixture();
    const roster = [defaults(1), defaults(2)];
    games.checkpoint(roster, false);
    roster[0].score = 17;
    games.save(roster, true);
    data.carcassonneState = '{bad';
    assert.deepEqual(games.load().game.players, roster);
    assert.equal(data.carcassonneStateBackup, '{bad');
    assert.equal(games.previous().players[0].score, 0);
    delete data.carcassonneState;
    assert.equal(games.load().game.players[0].score, 17);
    data.carcassonneRecovery = 'null';
    assert.equal(games.load().game.players[0].score, 0);
    data.carcassonnePrevious = 'bad';
    assert.equal(games.previous(), null);
});

test('rejects invalid IDs, colors, points, and incomplete actions before rendering', () => {
    const { games, data } = fixture();
    games.save([defaults(1), defaults(2)], true);
    for (const patch of [{id: "'"}, {id: '2'}, {color: '<svg>'}, {score: '10'}, {history: [{points: 3}]}]) {
        const bad = JSON.parse(data.carcassonneRecovery);
        Object.assign(bad.players[0], patch);
        data.carcassonneState = JSON.stringify(bad);
        assert.match(games.load().message, /recovered/);
    }
});

test('a newer save is never replaced by an older app', () => {
    const initial = {carcassonneState: '{"version":99}', carcassonneRecovery: 'newer'};
    const { games, data } = fixture(initial);
    assert.match(games.load().message, /newer app/);
    games.save([], false);
    games.checkpoint([], false);
    assert.deepEqual(data, initial);
});

test('rescues readable scores from damaged old saves without a recovery copy', () => {
    const raw = JSON.stringify([null, { name: 'Jo', score: 9, history: [9] },
        {name: 'Ali', score: 6, history: [null]}, {name: 'Missing score'}]);
    const { data, games } = fixture({carcassonneState: raw, gameStarted: 'true'});
    const { game, message } = games.load();
    assert.match(message, /part/);
    assert.deepEqual(game.players.map(p => p.score), [9, 6]);
    assert.deepEqual(game.players[1].history, []);
    assert.equal(game.gameStarted, false);
    assert.equal(data.carcassonneStateBackup, raw);
});

test('stale save and checkpoint writes cannot replace a newer game', () => {
    const { games, data } = fixture();
    games.save([defaults(1), defaults(2)], true);
    const second = GameStore.open((key, value) => {
        if (value === undefined) return data[key] ?? null;
        data[key] = value;
        return true;
    }, defaults);
    const stale = second.load().game.players;
    games.save([{ ...defaults(1), score: 9 }, defaults(2)], true);
    assert.equal(second.changed(), true);
    assert.equal(second.save(stale, true), false);
    assert.equal(second.checkpoint(stale, true), false);
    assert.equal(second.load().game.players[0].score, 9);
    assert.equal(second.changed(), false);
});

test('backup verification rejects silently dropped writes', () => {
    const games = GameStore.open((key, value) => value === undefined ? null : true, defaults);
    assert.equal(games.checkpoint([defaults(1)], false), false);
    assert.equal(games.checkpoint([defaults(1)], false, true), false);
});
