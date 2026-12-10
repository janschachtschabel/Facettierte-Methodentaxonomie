/**
 * Bildschirmfotos der Oberfläche mit Seitenleiste und vier Prüfungen (Plan auf 1280 px, Leisten sichtbar, kein
 * waagerechter Bildlauf auf 390 px, Kachel-Klick bei den Ablaufmustern ohne Sprung nach oben).
 *
 * Aufruf (nach `npm run build`):
 *   node scripts/web/bildschirmfotos.mjs
 * Startet `node apps/server/dist/index.js` mit PORT=8787 und beendet ihn danach wieder. Ausgabe:
 * evaluation/oberflaeche/2026-12-10/. Endet mit Code 1, wenn eine Prüfung scheitert.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// Playwright ist nicht Teil der Abhängigkeiten, sondern liegt global (NODE_PATH); `require` findet es dort.
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AUS = path.join(ROOT, 'evaluation', 'oberflaeche', '2026-12-10');
const PORT = 8787;
const BASIS = `http://localhost:${PORT}`;
const SZENARIO = 'Klasse 7, Mathematik, 45 Minuten, Einführung in Brüche';
const BREITEN = [1440, 1280, 390];
const HOEHEN = { 1440: 900, 1280: 800, 390: 844 };

fs.mkdirSync(AUS, { recursive: true });

const server = spawn('node', ['apps/server/dist/index.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
async function bereit() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${BASIS}/api/profiles/version`)).ok) return;
    } catch {
      /* Server startet noch */
    }
    await warte(300);
  }
  throw new Error('Server nicht erreichbar');
}

const ergebnisse = [];
const pruefung = (name, ok, wert) => {
  ergebnisse.push({ name, ok });
  console.log(`${ok ? 'OK    ' : 'FEHLER'} ${name}: ${wert}`);
};

let browser;
try {
  await bereit();
  browser = await chromium.launch();
  for (const breite of BREITEN) {
    const kontext = await browser.newContext({ viewport: { width: breite, height: HOEHEN[breite] }, deviceScaleFactor: 1 });
    const seite = await kontext.newPage();
    const foto = (name) => seite.screenshot({ path: path.join(AUS, `${name}-${breite}.png`) });

    await seite.goto(`${BASIS}/`);
    await seite.getByLabel('Unterrichtsvorhaben beschreiben').waitFor();
    await foto('baukasten-schritt-1');

    await seite.goto(`${BASIS}/katalog`);
    await seite.getByRole('heading', { level: 1 }).first().waitFor();
    await seite.waitForLoadState('networkidle');
    await foto('katalog');

    await seite.goto(`${BASIS}/katalog/methoden`);
    await seite.waitForLoadState('networkidle');
    await foto('katalog-methoden');

    // Baukasten Schritt 2: Szenario eintippen und den Ablauf vorschlagen lassen
    await seite.goto(`${BASIS}/`);
    await seite.getByLabel('Unterrichtsvorhaben beschreiben').fill(SZENARIO);
    await seite.getByRole('button', { name: 'Ablauf vorschlagen', exact: true }).click();
    await seite.getByRole('heading', { level: 2 }).filter({ hasNotText: 'Noch kein Ablauf' }).first().waitFor({ timeout: 30000 });
    await seite.waitForLoadState('networkidle');
    await seite.evaluate(() => window.scrollTo(0, 600));
    await warte(400);
    await foto('baukasten-schritt-2');

    if (breite === 1280) {
      const plan = await seite.locator('section[aria-labelledby="bk-ablauf-titel"]').boundingBox();
      pruefung('Plan (Arbeitsfläche von Schritt 2) auf 1280 px mindestens 1100 px breit', !!plan && plan.width >= 1100, plan ? `${plan.width} px` : 'nicht gefunden');
    }
    if (breite !== 390) {
      const schritte = await seite.locator('nav.bk-schritte').boundingBox();
      const weiter = await seite.locator('.bk-weiter').boundingBox();
      const h = HOEHEN[breite];
      const sichtbar = (b) => !!b && b.y >= -1 && b.y + b.height <= h + 1 && b.height > 0;
      pruefung(`Schrittleiste nach dem Scrollen sichtbar (${breite} px)`, sichtbar(schritte), JSON.stringify(schritte));
      pruefung(`Weiter-Leiste nach dem Scrollen sichtbar (${breite} px)`, sichtbar(weiter), JSON.stringify(weiter));
    } else {
      const schritte = await seite.locator('nav.bk-schritte').boundingBox();
      const weiter = await seite.locator('.bk-weiter').boundingBox();
      const sichtbar = (b) => !!b && b.y >= -1 && b.y + b.height <= HOEHEN[390] + 1 && b.height > 0;
      pruefung('Schrittleiste nach dem Scrollen sichtbar (390 px)', sichtbar(schritte), JSON.stringify(schritte));
      pruefung('Weiter-Leiste nach dem Scrollen sichtbar (390 px)', sichtbar(weiter), JSON.stringify(weiter));
      const schritt2 = await seite.evaluate(() => document.documentElement.scrollWidth);
      pruefung('Kein waagerechter Bildlauf auf 390 px (Baukasten Schritt 2)', schritt2 <= 390, `scrollWidth ${schritt2}`);
      for (const adresse of ['/', '/katalog', '/katalog/methoden']) {
        await seite.goto(`${BASIS}${adresse}`);
        await seite.waitForLoadState('networkidle');
        const breiteGesamt = await seite.evaluate(() => document.documentElement.scrollWidth);
        pruefung(`Kein waagerechter Bildlauf auf 390 px (${adresse})`, breiteGesamt <= 390, `scrollWidth ${breiteGesamt}`);
      }
    }
    if (breite === 1280) {
      // Katalog-Art Ablaufmuster: Ein Klick auf eine Kachel weit unten bleibt an Ort und Stelle; die Details sind zu sehen.
      await seite.goto(`${BASIS}/katalog/ablaufmuster`);
      const kachel = seite.locator('#muster .am-kachel').last();
      await kachel.waitFor();
      await kachel.scrollIntoViewIfNeeded();
      const vorher = await seite.evaluate(() => window.scrollY);
      await kachel.click();
      await seite.locator('#am-muster-details').waitFor();
      await warte(400);
      const nachher = await seite.evaluate(() => window.scrollY);
      const details = await seite.locator('#am-muster-details').boundingBox();
      pruefung(
        'Kachel-Klick bei den Ablaufmustern rollt nicht nach oben, die Details sind im Bild',
        vorher > 0 && nachher > 0 && !!details && details.y < HOEHEN[1280] && details.y + Math.min(details.height, 200) > 0,
        `scrollY ${vorher} → ${nachher}, Details y ${details?.y}`
      );
      await foto('katalog-ablaufmuster-offen');
    }
    await kontext.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
const fehler = ergebnisse.filter((e) => !e.ok);
console.log(fehler.length ? `${fehler.length} Prüfung(en) gescheitert` : 'Alle Prüfungen bestanden');
process.exit(fehler.length ? 1 : 0);
