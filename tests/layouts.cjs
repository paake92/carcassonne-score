const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

async function run() {
    const browser = await chromium.launch({ channel: 'msedge' });
    try {
        const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.setDefaultTimeout(4000);
        await page.addInitScript(() => {
            window.requests = 0;
            window.releases = 0;
            Object.defineProperty(navigator, 'wakeLock', { value: {
                async request(type) {
                    if (type !== 'screen') throw Error('Wrong lock');
                    window.requests++;
                    if (window.deny) throw Error('Denied');
                    const lock = new EventTarget();
                    lock.release = async () => {
                        window.releases++;
                        lock.dispatchEvent(new Event('release'));
                    };
                    window.currentLock = lock;
                    return lock;
                }
            } });
        });
        const click = async selector => {
            await page.click(selector);
            await page.evaluate(() => navigator.locks.request('carcassonne-score:save', () => {}));
        };
        const counts = () => page.evaluate(() => [window.requests, window.releases]);
        const columns = () => page.evaluate(() =>
            getComputedStyle(document.getElementById('playersContainer')).gridTemplateColumns.split(' ').length);
        await page.goto(pathToFileURL(path.resolve('index.html')).href);
        for (let i = 2; i < 6; i++) await click('#addPlayerBtn');
        assert.equal(await page.inputValue('#layoutChoice'), 'list');
        await click('#settingsBtn');
        await page.selectOption('#layoutChoice', 'tv');
        await page.selectOption('#playerScale', '1.5');
        await click('#closeSettings');
        assert.deepEqual(await counts(), [0, 0]);
        await click('#startGameBtn');
        assert.deepEqual(await counts(), [1, 0]);
        assert.equal(await columns(), 3);
        await page.locator('.player-header').last().click();
        await click('#scoreContent .score-num[data-value="9"]');
        await click('#scoreContent [data-action="share"]');
        await click('#scoreContent [data-action="apply"]');
        assert.equal(await page.isVisible('#scoreDialog'), false);
        await page.waitForFunction(() => document.querySelector('.score-value').textContent === '9');
        assert.deepEqual(await page.locator('.score-value').allTextContents(), ['9','9','0','0','0','0']);
        assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), 768);
        await page.reload();
        assert.equal(await page.inputValue('#layoutChoice'), 'tv');
        await page.setViewportSize({width: 768, height: 1024});
        assert.equal(await columns(), 2);
        await page.setViewportSize({width: 1024, height: 768});
        assert.equal(await columns(), 3);
        await click('#settingsBtn');
        await page.selectOption('#layoutChoice', 'columns');
        assert.equal(await columns(), 2);
        await click('#wakeToggle');
        assert.deepEqual(await counts(), [1, 1]);
        await page.reload();
        assert.deepEqual(await counts(), [0, 0]);
        await click('#settingsBtn');
        await page.evaluate(() => window.deny = true);
        await click('#wakeToggle');
        assert.match(await page.textContent('#wakeStatus'), /Unavailable/);
        await click('#wakeToggle');
        await page.evaluate(() => window.deny = false);
        await click('#wakeToggle');
        assert.equal(await page.textContent('#wakeStatus'), 'Active');
        for (const state of ['hidden', 'visible']) {
            await page.evaluate(value => {
                Object.defineProperty(document, 'visibilityState', { configurable: true, value });
                document.dispatchEvent(new Event('visibilitychange'));
            }, state);
        }
        assert.deepEqual(await counts(), [3, 1]);
        await page.clock.install();
        const release = () => page.evaluate(() => window.currentLock.release());
        for (const delay of [1000, 4000, 12000]) {
            await release();
            assert.match(await page.textContent('#wakeStatus'), /Retrying/);
            await page.clock.fastForward(delay);
            assert.equal(await page.textContent('#wakeStatus'), 'Active');
        }
        await release();
        await page.clock.fastForward(20000);
        assert.deepEqual(await counts(), [6, 5]);
        assert.ok(await page.isVisible('#wakeRetry'));
        await click('#closeSettings');
        await click('#wakeRetry');
        assert.equal(await page.textContent('#wakeStatus'), 'Active');
        assert.equal(await page.isVisible('#wakeRetry'), false);
        await release();
        await click('#settingsBtn');
        await click('#wakeToggle');
        await page.clock.fastForward(3000);
        assert.deepEqual(await counts(), [7, 6]);
        await click('#wakeToggle');
        await click('#closeSettings');
        await page.locator('.player-header').first().click();
        await click('#scoreContent [data-action="mode"]');
        await click('#scoreContent .score-num[data-value="-5"]');
        await page.keyboard.press('Escape');
        assert.equal(await page.isVisible('#scoreDialog'), false);
        await page.setViewportSize({width: 320, height: 640});
        assert.equal(await columns(), 1);
        await page.locator('.player-header').first().click();
        assert.equal(await page.textContent('#scoreContent .pending-score'), '-5');
        assert.ok(await page.evaluate(() => {
            const panel = document.getElementById('scoreDialog');
            return panel.scrollWidth <= panel.clientWidth;
        }));
        await click('#closeScore');
        await click('#settingsBtn');
        await click('#backToSetup');
        assert.deepEqual(await counts(), [8, 7]);
        // Use the narrowest scoreboard with bold three-digit scores and extra-large text.
        await page.evaluate(() => {
            const save = JSON.parse(localStorage.carcassonneState);
            save.gameStarted = true;
            save.players[0].name = 'Elizabeth-Marie Anderson';
            save.players[0].score = 119;
            save.players[1].name = 'Jo';
            save.players[1].score = 118;
            localStorage.carcassonneState = JSON.stringify(save);
            localStorage.layout = 'list';
            localStorage.scoreStyle = 'bold';
        });
        await page.reload();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => {
            const label = document.querySelector('.player-name');
            return label.classList.contains('wrap-name') &&
                label.scrollHeight <= label.clientHeight + 2 && label.scrollWidth <= label.clientWidth;
        });
        const sizes = () => page.evaluate(() => [...document.querySelectorAll('.player-name')]
            .map(label => parseFloat(getComputedStyle(label).fontSize)));
        const narrow = await sizes();
        assert.ok(narrow[0] >= 16 && narrow[0] < narrow[1]);
        assert.equal(await page.locator('.player-name').first().getAttribute('title'), 'Elizabeth-Marie Anderson');
        await page.setViewportSize({width: 1366, height: 768});
        await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.player-name')).fontSize) > 30);
        assert.equal((await sizes())[1], 69);
        assert.deepEqual(errors, []);
        console.log('TV, tablet, phone, shared scoring and simulated wake lock checks passed');
    } finally {
        await browser.close();
    }
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
