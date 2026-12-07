/**
 * FMT 4.0 – Messung der Erkennungs- und Planungsleistung auf den 300 Freitext-Szenarien.
 *
 * Erweitert den Prüfsatz aus apps/server/test/qualitaet300 um inhaltliche Erkennungsmaße:
 * - Stufe exakt, Fachbereich inhaltlich korrekt (nicht nur „irgendein Fach erkannt“), Zeit exakt,
 * - Fehlbesetzungen laut Gutachten, fachfremde und für die erwartete Stufe ungeeignete Methoden,
 * - Zeitdeckung des Plans, leere Pläne, Methodenvielfalt.
 *
 * Aufruf (nach `npm run build:data`):
 *   npx tsx scripts/fmt4/messung-300.mts <label>
 * Ergebnis: evaluation/fmt4/<label>.json (Kennzahlen + Fall-IDs je Fehlerklasse).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../../apps/server/src/app.js';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { ladeE5 } from '../../apps/server/src/embeddings/e5-laden.js';
import { ladeFaelle300, pruefe300 } from '../../apps/server/test/qualitaet300/pruefe.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const label = process.argv[2] || 'messung';

/** Erwartete Fachbereiche je Szenario-Fach; mehrere Werte = jeder davon gilt als korrekt. */
const FACHBEREICH: Record<string, string[]> = {
  Mathematik: ['mathe-informatik'], Informatik: ['mathe-informatik'],
  Deutsch: ['sprachen'], Englisch: ['sprachen'], Spanisch: ['sprachen'], Französisch: ['sprachen'], Latein: ['sprachen'],
  Biologie: ['nawi-technik'], Chemie: ['nawi-technik'], Physik: ['nawi-technik'],
  Technik: ['nawi-technik', 'beruf-praxis'], Elektrotechnik: ['nawi-technik', 'beruf-praxis'], Werken: ['nawi-technik', 'aesthetik', 'beruf-praxis'],
  Sachunterricht: ['nawi-technik', 'gesellschaft'],
  Geschichte: ['gesellschaft'], Politik: ['gesellschaft'], Geografie: ['gesellschaft', 'nawi-technik'], Religion: ['gesellschaft'],
  Ethik: ['gesellschaft'], Philosophie: ['gesellschaft'], Psychologie: ['gesellschaft'],
  Wirtschaft: ['gesellschaft', 'beruf-praxis'], Recht: ['gesellschaft', 'beruf-praxis'], Arbeitslehre: ['gesellschaft', 'beruf-praxis'],
  Pädagogik: ['gesellschaft', 'beruf-praxis'],
  Kunst: ['aesthetik'], Musik: ['aesthetik'], 'Darstellendes Spiel': ['aesthetik'],
  Sport: ['sport'],
  Medizin: ['beruf-praxis', 'nawi-technik'], Pflege: ['beruf-praxis'], Körperpflege: ['beruf-praxis'], Hauswirtschaft: ['beruf-praxis'],
  Ernährung: ['beruf-praxis', 'nawi-technik'], Gesundheit: ['beruf-praxis', 'nawi-technik']
  // Soziales Lernen, Methodentraining, Kommunikation: fachübergreifend → nicht bewertet
};
const STUFE: Record<string, string | null> = {
  primar: 'primar', sek1: 'sek1', sek2: 'sek2', hochschule: 'hochschule', beruf: 'berufsbildung', erwachsene: 'erwachsenenbildung', foerder: null
};

type Baustein = { kennung: string; fachbereich?: string[]; ungeeignetBeiStufe?: string[]; spezialisiert?: boolean };

const distDataDir = path.join(ROOT, 'dist-data');
const e5 =
  process.env.FMT_E5_MODEL_DIR === 'none'
    ? null
    : await (() => {
        const pre = loadCatalogStore(distDataDir);
        return ladeE5(distDataDir, pre.data, process.env, (z) => console.error(`[FMT] ${z}`), pre.fmt3.data);
      })();

const app = await buildApp({
  distDataDir,
  e5,
  config: {
    port: 0, host: '127.0.0.1', corsOrigin: '*', llmBaseUrl: '', llmModel: '', llmApiKey: '', llmAllowByok: false,
    llmRateLimitPerMin: 100000, llmTimeoutMs: 5000, llmCacheMax: 100, llmCacheTtlMs: 60000
  } as never
});
const faelle = ladeFaelle300();
const plaene: any[] = [];
const t0 = Date.now();
for (const f of faelle) {
  const r = await app.inject({ method: 'POST', url: '/api/v1/plan', payload: { text: f.text, umfang: 'kompakt' } });
  plaene.push(r.json());
}
const dauerS = (Date.now() - t0) / 1000;
await app.close();

const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as { bausteine: Baustein[] };
const B = new Map(bundle.bausteine.map((b) => [b.kennung, b]));
const basis = pruefe300(faelle, plaene, new Map(bundle.bausteine.map((b) => [b.kennung, b.ungeeignetBeiStufe || []])));

const ids: Record<string, number[]> = {};
const merke = (art: string, id: number) => (ids[art] ||= []).push(id);
let fbN = 0, fbOk = 0, fremd = 0, methodenGesamt = 0, alterN = 0, leer = 0;
const deckung: number[] = [];
const haeufig = new Map<string, number>();
faelle.forEach((f, i) => {
  const p = plaene[i] || {};
  const k = p.erkannteKriterien || {};
  const ms: string[] = (p.methodenDetails || []).map((m: { kennung: string }) => m.kennung);
  if (!ms.length) { leer++; merke('leer', f.id); }
  for (const m of ms) haeufig.set(m, (haeufig.get(m) || 0) + 1);
  methodenGesamt += ms.length;
  const erwartet = f.fach ? FACHBEREICH[f.fach] : undefined;
  if (erwartet) {
    fbN++;
    const erkannt = k.fachbereich || p.fachErkannt?.fachbereich;
    if (erkannt && erwartet.includes(erkannt)) fbOk++;
    else merke(erkannt ? 'fachbereich_falsch' : 'fachbereich_fehlt', f.id);
    const fremde = ms.filter((m) => {
      const fb = B.get(m)?.fachbereich || [];
      return fb.length > 0 && !fb.includes('uebergreifend') && !fb.some((x) => erwartet.includes(x));
    });
    fremd += fremde.length;
    if (fremde.length) merke('fachfremd', f.id);
  }
  const st = f.stufe ? STUFE[f.stufe] : null;
  if (st) {
    const zuJung = ms.filter((m) => (B.get(m)?.ungeeignetBeiStufe || []).includes(st));
    alterN += zuJung.length;
    if (zuJung.length) merke('stufe_ungeeignet_erwartet', f.id);
  }
  if (f.zeit) {
    const geplant = (p.methodenDetails || []).reduce((s: number, m: { dauerMinGeplant?: number }) => s + (m.dauerMinGeplant || 0), 0);
    deckung.push(geplant / f.zeit);
    if (geplant / f.zeit < 0.85) merke('zeit_unter_85', f.id);
  }
});
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

const ergebnis = {
  label,
  stand: new Date().toISOString(),
  dauer_s: dauerS,
  kennzahlen: {
    stufe_exakt: `${basis.stufe.ok}/${basis.stufe.n} (${pct(basis.stufe.ok, basis.stufe.n)} %)`,
    fach_erkannt: `${basis.fach.ok}/${basis.fach.n}`,
    fachbereich_korrekt: `${fbOk}/${fbN} (${pct(fbOk, fbN)} %)`,
    zeit_exakt: `${basis.zeit.ok}/${basis.zeit.n}`,
    fehlbesetzt_bleiben: `${basis.fehlbesetzt.bleiben}/${basis.fehlbesetzt.gesamt}`,
    fachfremde_methoden: `${fremd}/${methodenGesamt} (${pct(fremd, methodenGesamt)} %)`,
    stufe_ungeeignet_erwartet: alterN,
    stufenverstoesse_erkannt: basis.stufenverstoesse,
    experiment: `${basis.experiment.ok}/${basis.experiment.n}`,
    sprechen: `${basis.sprechen.ok}/${basis.sprechen.n}`,
    sicherheit: `${basis.sicherheit.ok}/${basis.sicherheit.n}`,
    ohne_schrift: `${basis.ohneSchrift.ok}/${basis.ohneSchrift.n}`,
    zeitdeckung_median: Math.round(median(deckung) * 100) / 100,
    plaene_unter_85_prozent_zeit: (ids.zeit_unter_85 || []).length,
    leere_plaene: leer,
    methoden_verschieden: haeufig.size
  },
  roh: {
    stufe: basis.stufe, fach: basis.fach, zeit: basis.zeit, fehlbesetzt: basis.fehlbesetzt, fachbereich: { ok: fbOk, n: fbN },
    fachfremd: fremd, methoden: methodenGesamt, stufe_ungeeignet_erwartet: alterN, experiment: basis.experiment,
    sprechen: basis.sprechen, sicherheit: basis.sicherheit, ohneSchrift: basis.ohneSchrift, stufenverstoesse: basis.stufenverstoesse
  },
  haeufigste_methoden: [...haeufig.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15),
  faelle: { ...basis.faelle, ...ids },
  plaene: Object.fromEntries(faelle.map((f, i) => [f.id, (plaene[i]?.methodenDetails || []).map((m: { kennung: string; dauerMinGeplant?: number }) => `${m.kennung}:${m.dauerMinGeplant ?? ''}`)]))
};
const ziel = path.join(ROOT, 'evaluation', 'fmt4');
fs.mkdirSync(ziel, { recursive: true });
fs.writeFileSync(path.join(ziel, `${label}.json`), JSON.stringify(ergebnis, null, 2) + '\n');
console.log(JSON.stringify(ergebnis.kennzahlen, null, 2));
