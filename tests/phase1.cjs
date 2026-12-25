// Run with Node, playwright-core and Microsoft Edge installed.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

async function run() {
    const browser = await chromium.launch({ channel: 'msedge' });
    try {
        const page = await browser.newPage({ viewport: { width: 320, height: 720 } });
        await page.route(/^https?:/, route => route.abort());
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.setDefaultTimeout(4000);
        const click = async selector => {
            await page.click(selector);
            await page.evaluate(() => navigator.locks.request('carcassonne-score:save', () => {}));
        };
        const tap = (action, value) => click('.open ' + (action === 'score' ? '.score-num' : '') + '[data-action="' + action + '"]' +
            (value === undefined ? '' : '[data-value="' + value + '"]'));
        const open = id => click('.player-header[data-id="' + id + '"]');
        const scores = async expected => {
            const actual = await page.evaluate(() => JSON.parse(localStorage.carcassonneState).players
                .sort((a,b) => a.id.localeCompare(b.id)).map(p => p.score));
            assert.deepEqual(actual, expected);
        };
        const rematch = async accept => {
            await click('#settingsBtn');
            await click('#rematchOption');
            await click(accept ? '#accept' : '#decline');
            if (accept) await page.waitForSelector('#settingsPanel', { state: 'hidden' });
        };
        await page.goto(pathToFileURL(path.resolve('index.html')).href);
        const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundImage);
        assert.match(await background(), /bg-setup/);
        const defaults = ['#FFDD00', '#D7263D', '#0072BB', '#1A1A1A', '#FFFFFF', '#d55eb2', '#2ECC71'];
        for (let i = 2; i < defaults.length; i++) await click('#addPlayerBtn');
        await page.reload();
        assert.deepEqual(await page.locator('.player-header path').evaluateAll(paths =>
            paths.map(p => p.getAttribute('fill'))), defaults);
        for (let i = defaults.length; i > 3; i--) {
            await click('.player-card:last-child [data-action="remove"]');
        }
        const remove = '.player-card:last-child [data-action="remove"]';
        await click(remove);
        assert.equal(await page.locator('.player-card').count(), 2);
        await click('#addPlayerBtn');
        await click('.player-card:last-child button[data-action="toggle"]');
        await page.fill('.open input', 'Extra');
        await click(remove);
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.carcassonneRoster).players.at(-1).name), 'Extra');
        await page.reload();
        assert.equal(await page.locator('.player-card').count(), 2);
        await click('.player-card:first-child button[data-action="toggle"]');
        await page.fill('.open input', 'Robin');
        await click('.open .color-swatch[data-value="#0072BB"]');
        await click('.open button[data-action="toggle"]');
        await click('#startGameBtn');
        await page.waitForFunction(() => getComputedStyle(document.body).backgroundImage.includes('bg-light.png'));
        assert.equal(await page.locator('[data-action="remove"]').count(), 0);
        await click('.player-card:first-child .player-header');
        await tap('score', 6);
        await tap('apply');
        await click('#settingsBtn');
        await click('#backToSetup');
        await click('.player-card:first-child [data-action="remove"]');
        assert.match(await page.textContent('#promptMessage'), /Robin/);
        await page.keyboard.press('Escape');
        assert.match(await background(), /bg-setup/);
        await click('#startGameBtn');
        assert.equal(await page.textContent('.player-card:first-child .player-name'), 'Robin');
        assert.equal(await page.textContent('.player-card:first-child .score-value'), '6');
        await page.evaluate(() => {
            localStorage.carcassonneState = JSON.stringify(['A', 'B <Red>', 'C'].map((name, i) => ({
                id: String(i), name, color: ['#FFDD00', '#D7263D', '#0072BB'][i],
                createdAt: i, score: i ? 0 : 7, history: i ? [] : [7]
            })));
            localStorage.gameStarted = 'true';
        });
        await page.reload();
        assert.equal(await page.isVisible('#undoAction'), false);
        await open(0);
        await tap('undo');
        await scores([0, 0, 0]);
        const header = await page.locator('.player-header').last().elementHandle();
        const keypad = await page.locator('.score-num').first().elementHandle();
        assert.equal(await page.locator('.scoring-grid').count(), 1);
        await tap('score', 9);
        assert.ok(await keypad.evaluate(el => el.isConnected));
        await tap('score', 4);
        await tap('mode');
        await tap('score', -1);
        assert.equal(await page.textContent('.open .calculation span'), '9 + 4 − 1 =');
        await tap('backspace');
        assert.equal((await page.textContent('.open .pending-score')).trim(), '+13');
        await tap('share', 1);
        await tap('share', 2);
        await tap('share', 2);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
        assert.match(await page.textContent('.open [data-action="apply"]'), /2 players/);
        await tap('apply');
        await scores([13, 13, 0]);
        assert.ok(await header.evaluate(el => el.isConnected));
        assert.equal(await page.locator('.scoring-grid').count(), 0);
        assert.deepEqual(await page.locator('.score-change').allTextContents(), ['+13', '+13']);
        assert.equal(await page.evaluate(() => document.querySelector('.player-card').getAnimations().length), 0);
        await page.waitForFunction(() => document.querySelector('.score-value').textContent === '13');
        await open(2);
        await tap('mode');
        await tap('score', -5);
        await tap('share', 0);
        const editNames = async () => {
            await click('#settingsBtn');
            await click('#editNames');
        };
        await editNames();
        const firstName = '#nameFields input[name="0"]';
        await page.fill(firstName, 'Discard');
        await click('#cancelNames');
        await editNames();
        assert.equal(await page.inputValue(firstName), 'A');
        await page.fill(firstName, 'Alex');
        await click('#saveNames');
        assert.equal(await page.textContent('.player-name'), 'Alex');
        assert.match(await page.textContent('#undoAction'), /Alex/);
        assert.match(await page.textContent('.open [aria-pressed="true"]'), /Alex/);
        assert.equal((await page.textContent('.open .pending-score')).trim(), '-5');
        await tap('share', 0);
        await tap('apply');
        assert.equal(await page.textContent('.player-card:last-child .score-change'), '-5');
        await page.reload();
        await scores([13, 13, -5]);
        await click('#undoAction');
        await scores([13, 13, 0]);
        assert.match(await page.textContent('#undoAction'), /Alex, B <Red>/);
        await page.waitForTimeout(420);
        await click('#undoAction');
        await scores([0, 0, 0]);
        assert.equal(await page.isVisible('#undoAction'), false);
        await page.setViewportSize({width: 1100, height: 840});
        await open(1);
        await tap('share', 0);
        await tap('score', 6);
        await tap('cancel');
        await open(1);
        await tap('score', 3);
        await tap('apply');
        await scores([0, 3, 0]);
        assert.equal(await page.textContent('.player-card:first-child .player-name'), 'B <Red>');
        assert.ok(await page.evaluate(() => document.querySelector('.player-card').getAnimations().length));
        await open(2);
        await tap('score', 7);
        await tap('share', 1);
        await tap('apply');
        await open(1);
        await tap('undo');
        await scores([0, 3, 7]);
        await click('#undoAction');
        await scores([0, 3, 0]);
        await rematch(false);
        await scores([0, 3, 0]);
        await click('#settingsBtn');
        await rematch(true);
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.carcassonnePrevious).players[0].score), 3);
        await page.reload();
        await scores([0, 0, 0]);
        assert.deepEqual(await page.locator('.player-name').allTextContents(), ['Alex', 'B <Red>', 'C']);
        assert.deepEqual(await page.locator('.player-header path').evaluateAll(paths =>
            paths.map(p => p.getAttribute('fill'))), ['#FFDD00', '#D7263D', '#0072BB']);
        assert.ok(await page.evaluate(() => JSON.parse(localStorage.carcassonneState).players
            .every(p => p.history.length === 0)));
        assert.equal(await page.isVisible('#controls'), false);
        assert.equal(await page.isVisible('#undoAction'), false);
        await open(0);
        await tap('share', 2);
        await tap('score', 5);
        await page.reload();
        await open(0);
        assert.equal(await page.locator('.open [aria-pressed="true"]').count(), 0);
        assert.equal((await page.textContent('.open .pending-score')).trim(), '+0');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await tap('score', 8);
        await tap('apply');
        await click('#settingsBtn');
        assert.equal(await page.locator('.score-change').count(), 0);
        assert.equal(await page.textContent('.score-value'), '8');
        assert.deepEqual(await page.locator('#settingsPanel h3').allTextContents(),
            ['Appearance', 'Sound', 'Game management']);
        const playerSizes = () => page.evaluate(() => {
            const icon = document.querySelector('.meeple').getBoundingClientRect();
            const font = selector => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize);
            return [font('.player-name'), font('.score-value'), icon.width, icon.height];
        });
        assert.deepEqual(await playerSizes(), [46, 82, 64, 64]);
        await page.selectOption('#playerScale', '1.25');
        assert.deepEqual(await playerSizes(), [57.5, 102.5, 80, 80]);
        await page.selectOption('#playerScale', '1.5');
        assert.deepEqual(await playerSizes(), [69, 123, 96, 96]);
        await page.reload();
        assert.deepEqual(await playerSizes(), [69, 123, 96, 96]);
        await click('#settingsBtn');
        assert.equal(await page.inputValue('#playerScale'), '1.5');
        await page.selectOption('#playerScale', '1');
        assert.deepEqual(await playerSizes(), [46, 82, 64, 64]);
        await click('#resetOption');
        await click('#decline');
        await scores([8, 0, 0]);
        await click('#resetOption');
        await click('#accept');
        await page.waitForSelector('#controls');
        await page.reload();
        await scores([0, 0]);
        await click('#settingsBtn');
        await click('#restoreOption');
        assert.match(await page.textContent('#promptMessage'), /Alex — 8/);
        await click('#decline');
        await scores([0, 0]);
        await click('#restoreOption');
        await click('#accept');
        await page.waitForSelector('#undoAction');
        await scores([8, 0, 0]);
        await page.evaluate(() => localStorage.carcassonneState = '{bad');
        await page.reload();
        assert.match(await page.textContent('#promptMessage'), /recovered/);
        await click('#accept');
        await scores([8, 0, 0]);
        await click('#settingsBtn');
        await click('#restoreOption');
        await click('#accept');
        await page.waitForSelector('#controls');
        await scores([0, 0]);
        assert.equal(await page.isVisible('#controls'), true);
        assert.equal(await page.isVisible('#undoAction'), false);
        assert.deepEqual(errors, []);
        await click('#settingsBtn');
        if (await page.evaluate(() => document.fullscreenEnabled)) {
            await click('#fullscreenBtn');
            await page.waitForFunction(() => !!document.fullscreenElement);
            await click('#settingsBtn');
            assert.equal(await page.textContent('#fullscreenBtn'), 'Exit fullscreen');
            await click('#fullscreenBtn');
            await page.waitForFunction(() => !document.fullscreenElement);
            console.log('Fullscreen passed');
        }
        assert.deepEqual(errors, []);
        console.log('Scoreboard checks passed');
    } finally {
        await browser.close();
    }
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
