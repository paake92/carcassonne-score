const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function run() {
    const browser = await chromium.launch({ channel: 'msedge' });
    try {
        const context = await browser.newContext({ reducedMotion: 'reduce' });
        const errors = [];
        context.on('page', tab => tab.on('pageerror', e => errors.push(e.message)));
        context.setDefaultTimeout(5000);
        const url = pathToFileURL(path.resolve('index.html')).href;
        const page = await context.newPage();
        await page.goto(url);
        const flush = tab => tab.evaluate(() => navigator.locks.request('carcassonne-score:save', () => {}));
        const click = async (selector, tab = page) => {
            await tab.locator(selector).first().click();
            await flush(tab);
        };
        const score = n => click('.score-num[data-value="' + n + '"]');
        const scores = async tab => tab.locator('.score-value').allTextContents();
        const header = '.player-header';
        await click(header);
        assert.equal(await page.locator('.color-swatch:disabled').count(), 1);
        await page.fill('.open input', '   ');
        await flush(page);
        assert.equal(await page.textContent('.player-name'), 'Player 1');
        await page.fill('.open input', '   player 2 ');
        await page.waitForSelector('#setupWarning');
        assert.equal(await page.textContent('.player-name'), 'player 2');
        await page.fill('.open input', ' Ada ');
        await flush(page);
        assert.equal(await page.isVisible('#setupWarning'), false);
        await click(header);
        for (let n = 2; n < 11; n++) await click('#addPlayerBtn');
        assert.ok(await page.isDisabled('#addPlayerBtn'));
        await click(header);
        assert.equal(await page.locator('.color-swatch:disabled').count(), 10);
        assert.equal(await page.locator('.player-card').count(), 11);
        const colors = () => page.locator('.player-header path').evaluateAll(nodes => nodes.map(n => n.getAttribute('fill')));
        assert.equal(new Set(await colors()).size, 11);
        await click('.player-card:last-child [data-action="remove"]');
        assert.ok(await page.isEnabled('#addPlayerBtn'));
        await click('#addPlayerBtn');
        assert.equal(new Set(await colors()).size, 11);
        await click('#startGameBtn');
        await click(header);
        await score(9);
        await score(4);
        await click('[data-action="share"]');
        await click('.player-card:nth-child(2) .player-header');
        assert.equal(await page.getAttribute('.player-card', 'data-draft'), 'Pending +13');
        await click(header);
        assert.equal(await page.textContent('.pending-score'), '+13');
        assert.deepEqual(await page.locator('.recipients span').allTextContents(), ['Ada', 'Player 2']);
        assert.match(await page.textContent('[data-action="apply"]'), /13 each/);
        await click('[data-action="apply"]');
        await click(header);
        await score(3);
        await click('[data-action="apply"]');
        await page.evaluate(() => {
            document.getElementById('undoAction').click();
            document.getElementById('undoAction').click();
        });
        await flush(page);
        assert.deepEqual((await scores(page)).slice(0, 2), ['13', '13']);

        const other = await context.newPage();
        await other.goto(url);
        await click(header, other);
        await click('.score-num[data-value="5"]', other);
        await page.bringToFront();
        await click(header);
        await score(2);
        await click('[data-action="apply"]');
        await other.bringToFront();
        await other.waitForFunction(() => document.querySelector('.score-value').textContent === '15');
        assert.equal(await other.textContent('.pending-score'), '+5');
        await click('[data-action="apply"]', other);
        await other.close();
        await page.bringToFront();
        await page.waitForFunction(() => document.querySelector('.score-value').textContent === '20');
        await page.reload();
        assert.equal(await page.textContent('.score-value'), '20');

        await page.evaluate(() => {
            const set = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === 'carcassonnePrevious') throw new DOMException('Full', 'QuotaExceededError');
                return set.call(this, key, value);
            };
        });
        await click('#settingsBtn');
        await click('#resetOption');
        await click('#accept');
        await page.waitForFunction(() => document.getElementById('promptTitle').textContent === 'Backup failed');
        await click('#decline');
        assert.equal(await page.textContent('.score-value'), '20');
        await page.reload();
        await click('#settingsBtn');
        await click('#resetOption');
        await click('#accept');
        await page.waitForSelector('#controls');
        await click('#addPlayerBtn');
        await click('.player-card:last-child [data-action="remove"]');
        await click('#settingsBtn');
        await click('#restoreRoster');
        await click('#accept');
        await page.waitForSelector('.player-card:nth-child(3)');
        await click('#settingsBtn');
        await click('#restoreOption');
        await click('#accept');
        await page.waitForSelector('.score-value');
        assert.equal(await page.textContent('.score-value'), '20');
        assert.deepEqual(errors, []);
        console.log('Colors, names, drafts, shared scores, double undo, tab sync and backup safeguards passed');
    } finally {
        await browser.close();
    }
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
