/**
 * Bildschirmfotos der Oberfläche mit Seitenleiste und Prüfungen (Plan auf 1280 px, Leisten sichtbar, kein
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

    // Etappe 2: Quellen & Belege, Regeln, Systematik, Methodenseite mit Prüfstand
    await seite.goto(`${BASIS}/katalog/belege`);
    await seite.locator('ul.kacheln--liste li').first().waitFor();
    await seite.waitForLoadState('networkidle');
    await foto('katalog-belege');
    if (breite === 1440) {
      const liste = await seite.locator('ul.kacheln--liste').first().boundingBox();
      pruefung('Kachelliste auf /katalog/belege (1440 px) mindestens 1000 px breit', !!liste && liste.width >= 1000, liste ? `${liste.width} px` : 'nicht gefunden');
      const ys = [];
      for (let i = 0; i < 3; i++) ys.push((await seite.locator('ul.kacheln--liste li').nth(i).boundingBox())?.y);
      pruefung('Auf /katalog/belege (1440 px) stehen mindestens drei Kacheln nebeneinander', ys.every((y) => y !== undefined && y === ys[0]), JSON.stringify(ys));
    }

    await seite.goto(`${BASIS}/katalog/regeln`);
    await seite.locator('ul.kacheln--liste li').first().waitFor();
    await seite.waitForLoadState('networkidle');
    await foto('katalog-regeln');
    if (breite === 1440) {
      const liste = await seite.locator('ul.kacheln--liste').first().boundingBox();
      pruefung('Kachelliste auf /katalog/regeln (1440 px) mindestens 1000 px breit', !!liste && liste.width >= 1000, liste ? `${liste.width} px` : 'nicht gefunden');
    }

    await seite.goto(`${BASIS}/systematik`);
    await seite.locator('figure.suchkern-grafik').first().waitFor();
    await seite.waitForLoadState('networkidle');
    // Foto: Schaubild 1 liegt im Bild (oben am Rand des Fensters), nicht nur die Einleitung.
    await seite.locator('figure.suchkern-grafik').first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await warte(300);
    await foto('systematik');
    if (breite === 1440) {
      const bild = await seite.locator('figure.suchkern-grafik').first().boundingBox();
      pruefung('Schaubild 1 der Systematik (1440 px) mindestens 1000 px breit', !!bild && bild.width >= 1000, bild ? `${bild.width} px` : 'nicht gefunden');
    }

    await seite.goto(`${BASIS}/methoden/gruppenpuzzle`);
    const karte = seite.locator('section.methode-pruefstand');
    await karte.waitFor();
    await seite.waitForLoadState('networkidle');
    await karte.scrollIntoViewIfNeeded();
    await warte(300);
    await foto('methode');
    const aussagen = (await karte.innerText()).match(/Aussagen:?\s*(\d+)/);
    pruefung(`Karte „Prüfstand dieses Eintrags“ zeigt Aussagen mit Zahl (${breite} px)`, !!aussagen, aussagen ? aussagen[0] : 'keine Zahl');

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
      for (const adresse of ['/', '/katalog', '/katalog/methoden', '/katalog/belege', '/katalog/regeln', '/systematik', '/methoden/gruppenpuzzle']) {
        await seite.goto(`${BASIS}${adresse}`);
        await seite.waitForLoadState('networkidle');
        const breiteGesamt = await seite.evaluate(() => document.documentElement.scrollWidth);
        pruefung(`Kein waagerechter Bildlauf auf 390 px (${adresse})`, breiteGesamt <= 390, `scrollWidth ${breiteGesamt}`);
      }
    }
    if (breite === 1280) {
      // Katalog-Art Ablaufmuster: Ein Klick auf eine Kachel weit unten bleibt an Ort und Stelle; die Details sind zu sehen.
      await seite.goto(`${BASIS}/katalog/ablaufmuster`);
      const kachel = seite.locator('#muster .kachel').last();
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
