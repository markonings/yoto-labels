// Test de echte pagina in Chromium. Draaien: npm install && npx playwright install chromium && npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..'), K = 72 / 25.4;
const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
let server, browser, url;

before(async () => {
  server = http.createServer((q, r) => {
    const p = q.url === '/' ? '/index.html' : q.url;
    if (!/^\/(fonts\/)?[\w.-]+$/.test(p) || !fs.existsSync(ROOT + p)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', TYPES[path.extname(p)] || 'text/plain');
    r.end(fs.readFileSync(ROOT + p));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function open(t, { locale = 'nl-NL', timezoneId = 'Europe/Amsterdam', init } = {}) {
  const ctx = await browser.newContext({ locale, timezoneId, acceptDownloads: true });
  t.after(() => ctx.close());
  const p = await ctx.newPage(), fouten = [];
  p.on('pageerror', e => fouten.push(e.message));
  t.after(() => assert.deepEqual(fouten, [], 'geen JavaScript-fouten'));
  if (init) await p.addInitScript(init);
  await p.goto(url);
  return p;
}
async function voegToe(p, n = 1) {
  const b64 = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 850;
    const g = c.getContext('2d'); g.fillStyle = '#c00'; g.fillRect(0, 0, 600, 850);
    return c.toDataURL('image/jpeg').split(',')[1];
  });
  await p.setInputFiles('#file', Array.from({ length: n }, (_, i) => ({ name: `${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') })));
  await p.waitForFunction(() => /toegevoegd/.test(document.getElementById('msg').textContent));
}
const instellingen = async p => { if (!await p.isVisible('#instel')) await p.click('#inst'); };
const kies = async (p, vel) => { await instellingen(p); await p.click(`[data-v=${vel}]`); };
const vakken = p => p.$$eval('.slot', a => a.map(e => e.dataset.l ? 'X' : e.classList.contains('skip') ? 'S' : '-').join(''));
const bewaard = p => p.evaluate(() => new Promise(r => {
  const q = indexedDB.open('yoto-labels', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('s');
  q.onsuccess = () => { const g = q.result.transaction('s').objectStore('s').get('all'); g.onsuccess = () => { q.result.close(); r(g.result ? g.result.L.length : 0); }; };
}));
const wachtBewaard = async (p, n) => {
  for (let i = 0; i < 50; i++) { if (await bewaard(p) === n) return; await p.waitForTimeout(100); }
  assert.equal(await bewaard(p), n);
};
const vul = async (p, id, v) => { await p.fill('#' + id, String(v)); await p.dispatchEvent('#' + id, 'change'); };
const teruggezet = p => p.waitForFunction(() => /staat weer klaar/.test(document.getElementById('msg').textContent));
async function pdf(p, knop) {
  const [d] = await Promise.all([p.waitForEvent('download'), p.click(knop)]);
  return fs.readFileSync(await d.path()).toString('latin1');
}
// laat het teruglezen van afbeeldingen traag verlopen zolang sessionStorage.traag aanstaat
const TRAAG = () => {
  const echt = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = async function () { if (sessionStorage.traag) await new Promise(r => setTimeout(r, 1200)); return echt.call(this); };
};

test('instellingen staan achter een knop en zijn standaard dicht', async t => {
  const p = await open(t), koppen = ['Welk stickervel heb je?', 'Beeld en Yoto-kaart', 'Precies passend maken'];
  const zichtbaar = async () => { const u = []; for (const k of koppen) u.push(await p.getByRole('heading', { name: k }).isVisible()); return u; };
  const knop = p.getByRole('button', { name: 'Instellingen', exact: true });
  assert.deepEqual(await zichtbaar(), [false, false, false]);
  assert.equal(await knop.getAttribute('aria-expanded'), 'false');
  await knop.click();
  assert.deepEqual(await zichtbaar(), [true, true, true]);
  assert.equal(await knop.getAttribute('aria-expanded'), 'true');
  await knop.click();
  assert.deepEqual(await zichtbaar(), [false, false, false]);
});

test('past het eigen vel niet, dan staan de instellingen na herladen open met de reden', async t => {
  const p = await open(t);
  await kies(p, 'eigen'); await vul(p, 'lw', 200);
  await p.reload();
  assert.equal(await p.isVisible('#past'), true);
});

test('ander vel kiezen tijdens het laden wist de bewaarde afbeeldingen niet', async t => {
  const p = await open(t, { init: TRAAG });
  await voegToe(p, 2); await wachtBewaard(p, 2);
  await p.evaluate(() => sessionStorage.traag = 1);
  await p.reload(); await kies(p, 'a8'); await teruggezet(p);
  await p.waitForTimeout(700);
  assert.equal(await bewaard(p), 2);
  await p.reload(); await teruggezet(p);
  assert.equal(await vakken(p), 'XX------');
});

test('afbeelding toevoegen tijdens het laden bewaart oud en nieuw', async t => {
  const p = await open(t, { init: TRAAG });
  await voegToe(p, 2); await wachtBewaard(p, 2);
  await p.evaluate(() => sessionStorage.traag = 1);
  await p.reload();
  await p.evaluate(() => delete sessionStorage.traag);
  await voegToe(p, 1);
  await p.waitForFunction(() => document.querySelectorAll('.slot[data-l]').length === 3);
  await wachtBewaard(p, 3);
});

test('een afbeelding die niet teruggelezen kan worden, blijft bewaard', async t => {
  const p = await open(t, { init: () => {
    const echt = HTMLImageElement.prototype.decode; let n = 0;
    HTMLImageElement.prototype.decode = function () { return sessionStorage.stuk && !n++ ? Promise.reject(new Error('stuk')) : echt.call(this); };
  } });
  await voegToe(p, 2); await wachtBewaard(p, 2);
  await p.evaluate(() => sessionStorage.stuk = 1);
  await p.reload();
  await p.waitForFunction(() => document.querySelectorAll('.slot[data-l]').length === 1);
  assert.match(await p.textContent('#msg'), /1 afbeelding kon niet worden geladen/);
  await kies(p, 'a8'); await p.waitForTimeout(700);
  assert.equal(await bewaard(p), 2);
});

test('mislukt opslaan geeft een blijvende waarschuwing, die verdwijnt als het weer lukt', async t => {
  const p = await open(t, { init: () => {
    const echt = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a) { const r = echt.apply(this, a); if (window.vol) this.transaction.abort(); return r; };
  } });
  assert.equal(await p.isVisible('#opslag'), false);
  await p.evaluate(() => { window.vol = true; });
  await voegToe(p);
  await p.waitForSelector('#opslag', { state: 'visible', timeout: 3000 });
  await p.evaluate(() => { window.vol = false; });
  await kies(p, 'a8');
  await p.waitForSelector('#opslag', { state: 'hidden', timeout: 3000 });
});

test('zonder browseropslag komt er ook een waarschuwing', async t => {
  const p = await open(t, { init: () => { IDBFactory.prototype.open = () => { throw new Error('uit'); }; } });
  await voegToe(p);
  await p.waitForSelector('#opslag', { state: 'visible', timeout: 3000 });
});

test('als de opslag niet te lezen is, komt er een waarschuwing en wordt er niets overschreven', async t => {
  const p = await open(t, { init: () => {
    const echt = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (...a) { const r = echt.apply(this, a); if (sessionStorage.leesfout) this.transaction.abort(); return r; };
  } });
  await voegToe(p, 2); await wachtBewaard(p, 2);
  await p.evaluate(() => sessionStorage.leesfout = 1);
  await p.reload(); await voegToe(p, 1);
  await p.waitForSelector('#opslag', { state: 'visible', timeout: 3000 });
  await p.waitForTimeout(500);
  await p.evaluate(() => sessionStorage.removeItem('leesfout'));
  assert.equal(await bewaard(p), 2);
});

test('gebruikte stickers horen bij hun eigen vel, ook na herladen', async t => {
  const p = await open(t);
  await voegToe(p);
  await p.click('#skip'); await p.click('.slot >> nth=0'); await p.click('.slot >> nth=4'); await p.click('#skip');
  assert.equal(await vakken(p), 'SX--S----');
  await kies(p, 'a8');
  assert.equal(await vakken(p), 'X-------');
  await p.waitForTimeout(700); await p.reload(); await teruggezet(p);
  assert.equal(await vakken(p), 'X-------');
  await kies(p, 'ag');
  assert.equal(await vakken(p), 'SX--S----');
});

test('markeringen uit de vorige versie van de app blijven bestaan', async t => {
  const p = await open(t);
  await voegToe(p); await wachtBewaard(p, 1);
  await p.evaluate(() => new Promise(r => {
    const q = indexedDB.open('yoto-labels', 1);
    q.onsuccess = () => {
      const s = q.result.transaction('s', 'readwrite').objectStore('s'), g = s.get('all');
      g.onsuccess = () => { s.put({ L: g.result.L, skip: [0, 1] }, 'all').onsuccess = () => { q.result.close(); r(); }; };
    };
  }));
  await p.reload(); await teruggezet(p);
  assert.equal(await vakken(p), 'SSX------');
});

for (const [locale, timezoneId, winkel] of [
  ['nl-NL', 'Europe/Amsterdam', 'amazon.de'], ['en-US', 'Europe/Madrid', 'amazon.de'], ['fr-FR', 'Europe/Madrid', 'amazon.fr'],
  ['en-US', 'America/New_York', 'amazon.com'], ['en-CA', 'America/Toronto', 'amazon.com'],
]) test(`winkel voor ${locale} in ${timezoneId}: ${winkel}`, async t => {
  const p = await open(t, { locale, timezoneId });
  assert.equal(await p.textContent('#koop a'), `Apostrophe Games A4 op ${winkel}`);
});

// papier en eerste en laatste sticker in mm, inclusief uitloop: [links, boven, breed, hoog]
for (const [vel, papier, eerste, laatste] of [
  ['ag', [210, 297], [9, 15, 62, 87], [139, 195, 62, 87]],
  ['a8', [210, 297], [4.7, 13.1, 99.1, 67.7], [106.3, 216.2, 99.1, 67.7]],
  ['us6', [215.9, 279.4], [3.97, 12.7, 101.6, 84.67], [110.33, 182.04, 101.6, 84.67]],
  ['blanco', [210, 297], [17, 13.1, 56, 87.6], [137, 196.3, 56, 87.6]],
]) test(`pdf op ware grootte: ${vel}`, async t => {
  const p = await open(t);
  await kies(p, vel); await voegToe(p); await vul(p, 'count', 9);
  const d = await pdf(p, '#pdf'), n = vel === 'a8' ? 8 : vel === 'us6' ? 6 : 9;
  const dicht = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < .01, `${a} hoort ${b} te zijn`));
  dicht(d.match(/MediaBox\[0 0 ([\d.]+) ([\d.]+)/).slice(1).map(v => v / K), papier);
  const pos = [...d.matchAll(/q (\S+) 0 0 (\S+) (\S+) (\S+) cm \/I0 Do Q/g)].map(m => { const [w, h, x, y] = m.slice(1).map(Number); return [x, y + h, w, -h]; });
  assert.equal(pos.length, 9);
  dicht(pos[0], eerste); dicht(pos[n - 1], laatste);
});

test('printercorrectie schaalt rond het midden en schuift op', async t => {
  const p = await open(t);
  await instellingen(p);
  await vul(p, 'mx', 178); await vul(p, 'ox', 2); await vul(p, 'oy', 3);
  const [a, d, e, f] = (await pdf(p, '#test')).match(/(\S+) 0 0 (\S+) (\S+) (\S+) cm/).slice(1).map(Number);
  assert.ok(Math.abs(a / K - 180 / 178) < 1e-4);
  assert.ok(Math.abs((a * 105 + e) / K - 107) < .01, 'midden 2 mm naar rechts');
  assert.ok(Math.abs((d * 148.5 + f) / K - 145.5) < .01, 'midden 3 mm naar beneden');
});
