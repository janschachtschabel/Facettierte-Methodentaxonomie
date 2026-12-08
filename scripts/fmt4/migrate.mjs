#!/usr/bin/env node
/**
 * FMT 4.0 – Einmalige, verlustfreie Migration von FMT 2.1 (data/bausteine) und FMT 3 (fmt3/methoden,
 * fmt3/ergaenzungen/methoden aus dem Archiv) in kanonische Methodenprofile (data/fmt4/methoden/<kennung>.json).
 *
 * Regeln
 *  1. Jede 2.1-Angabe wird eine Aussage (oder ein Wert in ausfuehrung/beschreibung/komposition/darstellung).
 *     Einzige Ausnahme: Felder der STREICHLISTE (dqr) – mit Begründung im Migrationsbericht.
 *  2. FMT-3-Aussagen, die aus 2.1 migriert wurden (Quelle app-2.1 / app-ergaenzung / Status migriert|abgeleitet),
 *     sind Herkunftsnachweise: Sie werden der 4.0-Facette zugeordnet; Hinweise der Kuration bleiben erhalten.
 *  3. Neue FMT-3-Aussagen (KI-Kuration, Setzung, Vorschlag):
 *       - Facette in diesem Profil aus 2.1 belegt  → stand "vorschlag" (Freigabe nötig, wirkt nicht)
 *       - Facette nicht aus 2.1 belegt             → stand "aktiv" (review bleibt "unreviewed")
 *       - F51/F52 (andere Formulierung einer 2.1-Eigenschaft) → immer "vorschlag"
 *  4. Abgelöste FMT-3-Aussagen und Kurationsblöcke bleiben als Historie/Kuration erhalten.
 *
 * Aufruf:  node scripts/fmt4/migrate.mjs [--quelle <dir mit bausteine/ und fmt3/>]
 * Die Migration lief einmalig gegen Commit 3d3d7fc (feat/taxonomie-vollausnutzung). Danach ist
 * data/fmt4/methoden die Quelle; data/bausteine wird per scripts/fmt4/projektion.mjs erzeugt.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FACETTEN, AUSFUEHRUNG, BESCHREIBUNG, STREICHLISTE, SUCHKERN_NEU, SUCHKERN_IMMER_VORSCHLAG, SUCHKERN_ABGELEITET, SZENARIO_FACETTEN
} from './facetten.mjs';
import { archiv } from './archiv.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argQuelle = process.argv.indexOf('--quelle');
const QUELLE = argQuelle > 0 ? path.resolve(process.argv[argQuelle + 1]) : path.join(ROOT, 'data');
const ZIEL = path.join(ROOT, 'data', 'fmt4');
const QUELL_COMMIT = '3d3d7fc';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const leer = (v) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0) || (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);

const vocab = readJson(path.join(QUELLE, 'vocab.json'));
const schemes = new Map(vocab.schemes.map((s) => [s.id, s]));
/** Wert → Gruppe für gruppierte Schemata (feedback, adaptivitaet, aufgabenstruktur, …). */
const gruppeVon = (schema, wert) => {
  const s = schemes.get(schema);
  for (const g of s?.gruppen || []) if ((g.werte || []).some((w) => w.id === wert)) return g.id;
  return null;
};

/** 2.1-Feld → Facetten dieses Felds (bei gruppierten Feldern mehrere). */
const facettenJeFeld = new Map();
for (const f of FACETTEN) {
  const feld = f.legacy?.fmt21?.feld;
  if (feld) (facettenJeFeld.get(feld) || facettenJeFeld.set(feld, []).get(feld)).push(f);
  const ungeeignet = f.legacy?.fmt21?.ungeeignet;
  if (ungeeignet) facettenJeFeld.set(ungeeignet, [{ ...f, _eignung: 'not_recommended' }]);
}
const facetteFuerWert = (feld, wert) => {
  const fs_ = facettenJeFeld.get(feld) || [];
  if (fs_.length === 1) return fs_[0];
  const g = gruppeVon(fs_[0].vokabular.schema, wert);
  return fs_.find((f) => f.legacy.fmt21.gruppe === g) || null;
};

const bausteinDateien = fs.readdirSync(path.join(QUELLE, 'bausteine')).filter((f) => f.endsWith('.json')).sort();
const weiterleitungen = fs.existsSync(path.join(QUELLE, 'weiterleitungen.json')) ? readJson(path.join(QUELLE, 'weiterleitungen.json')) : {};
const fmt3 = new Map();
// FMT 3 aus dem Archiv (scripts/fmt4/archiv.mjs): mit --quelle aus dem Ordner, sonst aus Git am Commit 3d3d7fc.
const fmt3Archiv = archiv();
for (const dir of ['fmt3/methoden', 'fmt3/ergaenzungen/methoden']) {
  for (const f of fmt3Archiv.liste(dir).filter((x) => x.endsWith('.json'))) {
    const m = fmt3Archiv.liesJson(`${dir}/${f}`);
    fmt3.set(m.kennung, { ...m, _datei: `data/${dir}/${f}` });
  }
}

const bericht = {
  quelle: { commit: QUELL_COMMIT, bausteine: bausteinDateien.length, fmt3_datensaetze: fmt3.size },
  streichliste: Object.entries(STREICHLISTE).map(([feld, grund]) => ({ feld, grund, betroffene_methoden: 0 })),
  aussagen: { aus_2_1: 0, fmt3_aktiv: 0, fmt3_vorschlag: 0, fmt3_herkunftsnachweise: 0, fmt3_abgeloest: 0 },
  fmt3_nicht_zuordenbar: [],
  weiterleitungen_zusammengefuehrt: [],
  konflikte: []
};
const freigabe = [];

fs.mkdirSync(path.join(ZIEL, 'methoden'), { recursive: true });

for (const datei of bausteinDateien) {
  const b = readJson(path.join(QUELLE, 'bausteine', datei));
  const k = b.kennung;
  const reviewAus21 = b.status === 'kuratiert' ? 'kuratiert' : 'entwurf';
  const aussagen = [];
  const add = (a) => aussagen.push(a);

  // 1. Aussagen aus 2.1 (Feldreihenfolge der Quelle bleibt erhalten → Listen-Reihenfolge bleibt erhalten)
  const gruende = b.eignungsgrund || {};
  for (const [feld, wert] of Object.entries(b)) {
    if (feld === 'steuerung') {
      for (const [bereich, traeger] of Object.entries(wert)) add({ facette: 'decision.authority', wert: { bereich, traeger }, rolle: 'angebot', stand: 'aktiv', review: reviewAus21, quelle: 'fmt2.1' });
      continue;
    }
    if (!facettenJeFeld.has(feld)) continue;
    const werte = Array.isArray(wert) ? wert : [wert];
    for (const w of werte) {
      const f = facetteFuerWert(feld, w);
      if (!f) { bericht.konflikte.push({ kennung: k, feld, wert: w, problem: 'Wert keiner Facette zuordenbar' }); continue; }
      const a = { facette: f.id, wert: w, rolle: f.rolle, stand: 'aktiv', review: reviewAus21, quelle: 'fmt2.1' };
      if (f.kraft === 'hart') a.kraft = 'hart';
      const eignung = f._eignung || f.legacy.fmt21.eignung;
      if (eignung) a.eignung = eignung;
      const grundKey = f.legacy.fmt21.grund || (f._eignung ? 'fachbereich' : null);
      if (eignung && grundKey && gruende[grundKey]) a.grund = gruende[grundKey];
      add(a);
    }
  }
  bericht.aussagen.aus_2_1 += aussagen.length;
  for (const s of bericht.streichliste) if (!leer(b[s.feld])) s.betroffene_methoden++;

  // 2. Strukturblöcke
  const ausfuehrung = {};
  for (const [feld, pfad] of Object.entries(AUSFUEHRUNG)) {
    if (!(feld in b)) continue;
    let o = ausfuehrung;
    for (const p of pfad.slice(0, -1)) o = o[p] ||= {};
    o[pfad.at(-1)] = b[feld]; // null bleibt null (= ausdrücklich keine Obergrenze)
  }
  const beschreibung = {};
  for (const [feld, ziel] of Object.entries(BESCHREIBUNG)) if (feld in b) beschreibung[ziel] = b[feld];
  const komposition = { kernkomponenten: b.kernkomponente ?? [] };
  if ('slot' in b) komposition.plaetze = b.slot;
  if ('komposit' in b) komposition.komposit = b.komposit;

  // 3. FMT 3: eigener Datensatz + zusammengeführte (weitergeleitete) Datensätze
  const quellen3 = [...fmt3.values()].filter((m) => (weiterleitungen[m.kennung] || m.kennung) === k);
  const facettenAus21 = new Set(aussagen.map((a) => a.facette));
  const herkunft = [];
  const abgeloest = [];
  const kuration = {};
  const provenienz3 = [];
  let evidenz = structuredClone(b.evidenz || []);
  for (const m of quellen3) {
    const weitergeleitet = m.kennung !== k;
    provenienz3.push({ kennung: m.kennung, datei: m._datei, ...(weitergeleitet ? { zusammengefuehrt_in: k } : {}) });
    if (weitergeleitet) bericht.weiterleitungen_zusammengefuehrt.push({ von: m.kennung, nach: k, aussagen: m.merkmale.length });
    const zusammengefuehrtAbgeleitet = [];
    for (const a of m.merkmale) {
      const q = a.quelle || '';
      const abgeleitet = q.startsWith('app-2.1') || q.startsWith('app-ergaenzung') || a.status === 'migriert' || a.status === 'abgeleitet';
      if (abgeleitet && weitergeleitet) {
        // Werte der aufgegangenen 2.1-Methode: als Historie behalten, nicht aktiv
        zusammengefuehrtAbgeleitet.push(a);
        bericht.aussagen.fmt3_herkunftsnachweise++;
        continue;
      }
      if (abgeleitet) {
        const feld = q.includes('#') ? q.split('#')[1] : null;
        const ziel = a.merkmal === 'F47' && feld ? (facettenJeFeld.get(feld)?.[0]?.id ?? `fmt21.${feld}`) : SUCHKERN_ABGELEITET[a.merkmal] || null;
        if (!ziel) { bericht.fmt3_nicht_zuordenbar.push({ kennung: k, merkmal: a.merkmal, quelle: q }); continue; }
        bericht.aussagen.fmt3_herkunftsnachweise++;
        if (a.hinweis) herkunft.push({ merkmal: a.merkmal, facette: ziel, hinweis: a.hinweis, status: a.status });
        continue;
      }
      const facette = SUCHKERN_NEU[a.merkmal];
      if (!facette) { bericht.fmt3_nicht_zuordenbar.push({ kennung: k, merkmal: a.merkmal, quelle: q }); continue; }
      let stand;
      if (weitergeleitet) stand = 'vorschlag';
      else if (SUCHKERN_IMMER_VORSCHLAG.has(a.merkmal)) stand = 'vorschlag';
      else if (a.status === 'vorschlag') stand = 'vorschlag';
      else if (a.merkmal === 'F39') stand = b.termineMin !== undefined && b.termineMin === a.wert?.termine_min ? 'bestaetigt' : 'vorschlag';
      else stand = facettenAus21.has(facette) ? 'vorschlag' : 'aktiv';
      if (stand === 'bestaetigt') { bericht.aussagen.fmt3_herkunftsnachweise++; continue; }
      const neu = { facette, wert: a.wert, rolle: a.rolle || 'angebot', stand, review: a.review || 'unreviewed', quelle: `fmt3:${q.split('@')[0] || a.status}` };
      if (a.kraft === 'hart') neu.kraft = 'hart';
      if (a.hinweis) neu.hinweis = a.hinweis;
      neu.fmt3 = { merkmal: a.merkmal, status: a.status, ...(weitergeleitet ? { aus: m.kennung } : {}) };
      add(neu);
      if (stand === 'aktiv') bericht.aussagen.fmt3_aktiv++;
      else { bericht.aussagen.fmt3_vorschlag++; freigabe.push({ kennung: k, facette, wert: a.wert, quelle: neu.quelle, fmt3: neu.fmt3, grund: weitergeleitet ? `aus zusammengeführter Methode ${m.kennung}` : SUCHKERN_IMMER_VORSCHLAG.has(a.merkmal) ? 'andere Formulierung einer 2.1-Eigenschaft' : a.status === 'vorschlag' ? 'in FMT 3 als Vorschlag geführt' : 'weicht von belegtem 2.1-Wert ab bzw. ergänzt ihn' }); }
    }
    for (const a of m.abgeloeste_merkmale || []) { abgeloest.push({ ...a, ...(weitergeleitet ? { aus: m.kennung } : {}) }); bericht.aussagen.fmt3_abgeloest++; }
    // Evidenz: zusätzliche FMT-3-Felder an gleichlautende Einträge hängen, fehlende Einträge ergänzen
    for (const e3 of m.evidenz || []) {
      const ziel = evidenz.find((e) => e.quelle === e3.quelle && e.befund === e3.befund);
      const extra = Object.fromEntries(Object.entries(e3).filter(([kk]) => !['grad', 'evidenzBezug', 'befund', 'quelle', 'geltung', 'umstritten'].includes(kk)));
      if (ziel) Object.assign(ziel, Object.keys(extra).length ? { fmt3: extra } : {});
      else evidenz.push({ ...e3, stand: 'vorschlag', herkunft: `fmt3:${m.kennung}` });
    }
    const block = {};
    if (zusammengefuehrtAbgeleitet.length) block.merkmale_der_aufgegangenen_methode = zusammengefuehrtAbgeleitet;
    if (m.suchfaehig) block.suchfaehig_3x = m.suchfaehig;
    if (!leer(m.kuration_offen)) block.offen = m.kuration_offen;
    if (!leer(m.ki_kuration)) block.ki = m.ki_kuration;
    if (!leer(m.vorschlaege_2_2)) block.vorschlaege_2_2 = m.vorschlaege_2_2;
    if (!leer(m.korrekturen)) block.korrekturen = m.korrekturen;
    if (m.zusammenfuehrung) block.zusammenfuehrung = m.zusammenfuehrung;
    const k3 = m.komposition || {};
    const kompVorschlag = Object.fromEntries(Object.entries(k3).filter(([kk, v]) => kk !== 'schritte_2_1' && !leer(v)));
    if (Object.keys(kompVorschlag).length) block.komposition = kompVorschlag;
    const alt21 = new Set(b.alternativname || []);
    const altNeu = (m.alternativnamen || []).filter((x) => !alt21.has(x));
    if (altNeu.length) block.alternativnamen = altNeu;
    if (Object.keys(block).length) kuration[weitergeleitet ? m.kennung : 'fmt3'] = block;
  }

  const bloom = (b.lernzielniveau || []);
  const band = (p) => (p === 'erinnern' || p === 'verstehen' ? 1 : p === 'anwenden' || p === 'analysieren' ? 2 : 3);
  const profil = {
    $schema: '../schemas/methode.schema.json',
    schema_version: '4.0.0',
    kennung: k,
    name: b.name,
    ...(('alternativname' in b) ? { alternativnamen: b.alternativname } : {}),
    eintragsart: b.eintragsart || 'methode',
    status: b.status,
    beschreibung,
    ausfuehrung,
    aussagen,
    komposition,
    evidenz,
    quellen: b.quellen,
    darstellung: { piktogramm: b.piktogramm, ...(b.plot ? { plot: b.plot } : {}) },
    kennzahlen: {
      anspruchsband_max: bloom.length ? Math.max(...bloom.map(band)) : null,
      granularitaet_fmt3: { r1: 'activity', r2: 'activity', r3: 'sequence', r4: 'programme', r5: 'programme' }[b.reichweite] || null
    },
    ...(Object.keys(kuration).length ? { kuration } : {}),
    provenienz: {
      fmt21: { datei: `data/bausteine/${datei}`, commit: QUELL_COMMIT, ...(('eintragsart' in b) ? {} : { eintragsart_implizit: true }) },
      fmt3: provenienz3,
      ...(herkunft.length ? { fmt3_kurationshinweise: herkunft } : {}),
      ...(abgeloest.length ? { fmt3_abgeloest: abgeloest } : {}),
      nicht_uebernommen: [
        ...Object.keys(STREICHLISTE).filter((f) => !leer(b[f])).map((f) => ({ feld: f, wert: b[f], grund: 'Streichliste' })),
        ...(quellen3.some((m) => !leer(m.operativ)) ? [{ feld: 'fmt3.operativ', grund: 'vollständig aus 2.1-Feldern abgeleitet und reproduzierbar' }] : []),
        ...(quellen3.some((m) => !leer(m.komposition?.schritte_2_1)) ? [{ feld: 'fmt3.komposition.schritte_2_1', grund: 'Kopie von beschreibung.durchfuehrung' }] : [])
      ]
    }
  };
  fs.writeFileSync(path.join(ZIEL, 'methoden', `${k}.json`), JSON.stringify(profil, null, 2) + '\n');
}

// Register und Berichte
fs.writeFileSync(path.join(ZIEL, 'facetten.json'), JSON.stringify({ schema_version: '4.0.0', methoden_facetten: FACETTEN, szenario_facetten: SZENARIO_FACETTEN }, null, 2) + '\n');
fs.mkdirSync(path.join(ZIEL, 'migration'), { recursive: true });
fs.writeFileSync(path.join(ZIEL, 'migration', 'bericht.json'), JSON.stringify(bericht, null, 2) + '\n');
fs.mkdirSync(path.join(ZIEL, 'freigabe'), { recursive: true });
fs.writeFileSync(path.join(ZIEL, 'freigabe', 'fmt3-vorschlaege.json'), JSON.stringify({ hinweis: 'Diese FMT-3-Werte wirken erst nach fachlicher Freigabe (stand: vorschlag → aktiv). Je Eintrag: Methode, Facette, vorgeschlagener Wert, Herkunft, Grund.', anzahl: freigabe.length, eintraege: freigabe }, null, 2) + '\n');
console.log(JSON.stringify(bericht.aussagen), 'Methoden:', bausteinDateien.length, 'Freigabe:', freigabe.length, 'nicht zuordenbar:', bericht.fmt3_nicht_zuordenbar.length, 'Konflikte:', bericht.konflikte.length);
