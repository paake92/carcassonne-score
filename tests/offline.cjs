const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const mime = {
    '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
    '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg'
};
const prefix = '/carcassonne-score/';
let release = 1;
const server = http.createServer((req, res) => {
    const name = req.url.slice(prefix.length) || 'index.html';
    if (!req.url.startsWith(prefix) || !/^[\w.-]+(?:\/[\w.-]+)?$/.test(name) ||
        name.includes('..') || !mime[path.extname(name)] || !fs.existsSync(name)) {
        res.writeHead(404).end();
        return;
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(name)] });
    if (name === 'sw.js' && release === 2) {
        res.end(fs.readFileSync(name, 'utf8').replace('prefix + "4"', 'prefix + "test-update"'));
    } else {
        fs.createReadStream(name).pipe(res);
    }
});

async function run() {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({ channel: 'msedge' });
        const context = await browser.newContext();
        const base = 'http://127.0.0.1:' + server.address().port + prefix;
        const errors = [];
        context.on('request', req => {
            if (!req.url().startsWith(base)) errors.push(req.url());
        });
        context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
        const first = await context.newPage();
        await first.goto(base);
        await first.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout: 15000});
        const ready = p => p.waitForFunction(() =>
            document.getElementById('offlineStatus').textContent === 'Ready for offline use');
        await ready(first);
        await first.evaluate(async () => {
            const cache = await caches.open((await caches.keys())[0]);
            await cache.delete(new URL('app.js', location.href));
        });
        await first.reload();
        await ready(first);
        assert.ok(await first.evaluate(async () => !!await caches.match(new URL('app.js', location.href))));
        await first.click('#settingsBtn');
        await first.selectOption('#layoutChoice', 'tv');
        await first.click('#closeSettings');
        await first.click('#startGameBtn');
        await first.waitForSelector('.score-value');
        release = 2;
        await first.evaluate(async () => (await navigator.serviceWorker.ready).update());
        await first.waitForSelector('#updateNotice');
        await first.click('#laterUpdate');
        assert.equal(await first.isVisible('#updateNotice'), false);
        await first.click('#settingsBtn');
        await Promise.all([first.waitForEvent('load'), first.click('#updateOption')]);
        await ready(first);
        assert.ok(await first.evaluate(async () => (await caches.keys()).some(key => key.endsWith('test-update'))));
        await first.close();
        await new Promise(resolve => server.close(resolve));
        await context.setOffline(true);

        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        await page.goto(base + '?offline=1');
        await page.locator('.player-header').first().click();
        await page.click('#scoreContent .score-icon');
        await page.click('#scoreContent [data-action="apply"]');
        await page.waitForSelector('#undoAction');
        await page.reload();
        assert.equal(await page.textContent('.score-value'), '9');
        await page.click('#settingsBtn');
        assert.equal(await page.inputValue('#layoutChoice'), 'tv');
        await page.click('#resetOption');
        await page.click('#accept');
        await page.waitForSelector('#controls');
        await page.reload();
        await page.click('#settingsBtn');
        await page.click('#restoreOption');
        assert.match(await page.textContent('#promptMessage'), /Player 1 — 9/);
        await page.click('#accept');
        await page.waitForSelector('#undoAction');
        assert.equal(await page.textContent('.score-value'), '9');
        await page.click('#settingsBtn');
        await page.selectOption('#layoutChoice', 'columns');
        await page.click('#toggleDarkModeBtn');
        await page.click('#toggleSeasonBtn');
        await page.click('#closeSettings');
        await page.locator('.player-header').first().click();
        await page.evaluate(async () => {
            await Promise.all([...document.images].map(image => image.decode()));
            for (const font of document.fonts) await font.load();
            for (const url of ['images/bg-dark-winter.png', 'images/bg-setup.png', 'images/wood-pattern.png']) {
                const img = new Image();
                img.src = url;
                await img.decode();
            }
            const audio = await fetch('sounds/bell1-445873.mp3', {headers: {Range: 'bytes=0-9'}});
            if (audio.status !== 206 || (await audio.arrayBuffer()).byteLength !== 10) throw Error('Audio unavailable');
        });
        await page.goto(base + 'index.html');
        assert.equal(await page.inputValue('#layoutChoice'), 'columns');
        assert.equal(await page.textContent('.score-value'), '9');
        await ready(page);
        await page.evaluate(async () => {
            const cache = await caches.open((await caches.keys())[0]);
            await cache.delete(new URL('images/bg-dark.png', location.href));
        });
        await page.click('#settingsBtn');
        await page.waitForFunction(() => document.getElementById('offlineStatus').textContent.includes('incomplete'));
        assert.deepEqual(errors, []);
        console.log('Offline restart, scoring, images, fonts and audio passed');
    } finally {
        if (browser) await browser.close();
        if (server.listening) server.close();
    }
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
