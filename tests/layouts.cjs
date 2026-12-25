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
                    return lock;
                }
            } });
        });
        const click = selector => page.click(selector);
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
        await click('#closeSettings');
        await page.locator('.player-header').first().click();
        await click('#scoreContent [data-action="mode"]');
        await click('#scoreContent .score-num[data-value="-5"]');
        await page.keyboard.press('Escape');
        assert.equal(await page.isVisible('#scoreDialog'), false);
        await page.setViewportSize({width: 320, height: 640});
        assert.equal(await columns(), 1);
        await page.locator('.player-header').first().click();
        assert.equal(await page.textContent('#scoreContent .pending-score'), '+0');
        assert.ok(await page.evaluate(() => {
            const panel = document.getElementById('scoreDialog');
            return panel.scrollWidth <= panel.clientWidth;
        }));
        await click('#closeScore');
        await click('#settingsBtn');
        await click('#backToSetup');
        assert.deepEqual(await counts(), [3, 2]);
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
