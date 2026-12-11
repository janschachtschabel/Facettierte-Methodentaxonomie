/**
 * Bildschirmfotos derselben Ansichten für einen Vorher/Nachher-Vergleich (1440 × 900, Hell).
 *
 *   node scripts/web/vergleich-fotos.mjs <ausgabeordner> [port]
 *
 * Startet `node apps/server/dist/index.js` (nach `npm run build`) und beendet ihn danach wieder.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AUS = path.resolve(process.argv[2] || 'vergleich');
const PORT = Number(process.argv[3] || 8788);
const BASIS = `http://localhost:${PORT}`;
const SZENARIO = 'Klasse 7, Mathematik, 45 Minuten, Einführung in Brüche';
fs.mkdirSync(AUS, { recursive: true });

const server = spawn('node', ['apps/server/dist/index.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), LLM_API_KEY: '' }, stdio: 'ignore' });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
async function bereit() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${BASIS}/api/meta`)).ok) return;
    } catch {
      /* startet noch */
    }
    await warte(300);
  }
  throw new Error('Server nicht erreichbar');
}

let browser;
try {
  await bereit();
  browser = await chromium.launch();
  const kontext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
  const seite = await kontext.newPage();
  const foto = async (name, ganz = false) => {
    await warte(350);
    await seite.screenshot({ path: path.join(AUS, `${name}.png`), fullPage: ganz });
  };

  await seite.goto(`${BASIS}/`);
  await seite.getByLabel('Unterrichtsvorhaben beschreiben').waitFor();
  await foto('01-baukasten-schritt-1');

  await seite.getByLabel('Unterrichtsvorhaben beschreiben').fill(SZENARIO);
  await seite.getByRole('button', { name: 'Ablauf vorschlagen', exact: true }).click();
  await seite.getByRole('heading', { level: 2 }).filter({ hasNotText: 'Noch kein Ablauf' }).first().waitFor({ timeout: 30000 });
  await seite.waitForLoadState('networkidle');
  await foto('02-baukasten-schritt-2');
  await seite.evaluate(() => window.scrollTo(0, 700));
  await foto('03-baukasten-schritt-2-unten');

  // Schritte 3 bis 5 über die Schrittleiste
  for (const [nr, name] of [[3, 'Teilgruppen'], [4, 'Material'], [5, 'Szenario']]) {
    const knopf = seite.locator('nav.bk-schritte').getByRole('button', { name: new RegExp(name) }).first();
    const link = seite.locator('nav.bk-schritte').getByRole('link', { name: new RegExp(name) }).first();
    if (await knopf.count()) await knopf.click();
    else if (await link.count()) await link.click();
    await seite.waitForLoadState('networkidle');
    await seite.evaluate(() => window.scrollTo(0, 0));
    await foto(`0${nr + 1}-baukasten-schritt-${nr}`);
  }
  await seite.evaluate(() => window.scrollTo(0, 650));
  await foto('07-baukasten-schritt-5-unten');

  for (const [name, adresse] of [['08-katalog', '/katalog'], ['09-katalog-methoden', '/katalog/methoden'], ['10-methode', '/methoden/gruppenpuzzle'], ['11-systematik', '/systematik'], ['12-differenzierung', '/katalog/differenzierung']]) {
    await seite.goto(`${BASIS}${adresse}`);
    await seite.waitForLoadState('networkidle');
    await foto(name);
  }
  await kontext.close();
} finally {
  if (browser) await browser.close();
  server.kill();
}
console.log(`Fotos in ${AUS}`);
