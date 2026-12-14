#!/usr/bin/env node
/**
 * FMT 4.0 → FMT 2.1: deterministische Projektion der kanonischen Methodenprofile auf das Bausteinformat,
 * das Planer, Ablaufprüfung, REST-/MCP-Schnittstellen und die App (Stand 2.1) lesen.
 *
 * - Projiziert werden aktive Aussagen aller Facetten mit 2.1-Entsprechung (aus 2.1 migriert oder freigegeben).
 * - Vorschläge (stand "vorschlag") wirken nicht.
 * - Felder der Streichliste (dqr) entstehen nicht mehr.
 *
 * Aufruf:  node scripts/fmt4/projektion.mjs            schreibt data/bausteine/*.json neu
 *          node scripts/fmt4/projektion.mjs --pruefen  bricht ab, wenn data/bausteine von der Projektion abweicht
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACETTEN, AUSFUEHRUNG, BESCHREIBUNG, PFLICHT_21 } from './facetten.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const METHODEN = path.join(ROOT, 'data', 'fmt4', 'methoden');
const BAUSTEINE = path.join(ROOT, 'data', 'bausteine');

const facette = new Map(FACETTEN.map((f) => [f.id, f]));

/** Reihenfolge der Felder im erzeugten Baustein (stabil, lesbar). */
const SCHRITTPASSUNG_PFAD = path.join(ROOT, 'data', 'entwurf', 'schrittpassung.json');
const SCHRITTPASSUNG = fs.existsSync(SCHRITTPASSUNG_PFAD) ? JSON.parse(fs.readFileSync(SCHRITTPASSUNG_PFAD, 'utf8')) : undefined;

const FELDORDNUNG = [
  'kennung', 'name', 'alternativname', 'eintragsart', 'status', 'kurzbeschreibung', 'piktogramm', 'ansatz', 'fachbereich', 'fachbereichUngeeignet',
  'faecher', 'spezialisiert', 'kategorie', 'reichweite', 'lernfunktion', 'handlung', 'handlungNeben', 'aufgabentyp', 'schrittklasse', 'engagement', 'weltbezug', 'anleitung', 'steuerung', 'adaptivitaet',
  'interaktion', 'repraesentation', 'raumzeit', 'rolle', 'feedback', 'feedbackEbene', 'supportFunction', 'aufgabe', 'sequenz', 'lernzielniveau', 'vorbedingung', 'nachbedingung',
  'ungeeignetBeiStufe', 'ungeeignetBeiVorwissen', 'eignungsgrund', 'einsatzposition', 'exposition', 'familie', 'anlass', 'anlassUnpassend',
  'kanal', 'mindestKlasse', 'schulgepraegt', 'geraetearbeit', 'dauerMin', 'dauerMax', 'gruppeMin', 'gruppeMax', 'teamMin', 'teamMax',
  'vorbereitungMin', 'termineMin', 'raumbedarf', 'fachausstattungArt', 'raumhinweis', 'schriftbedarf', 'technik', 'internet', 'ki',
  'betreuungshinweis', 'problem', 'durchfuehrung', 'kernkomponente', 'slot', 'komposit', 'material', 'variante', 'hinweis', 'qualitaetsrisiko',
  'evidenz', 'quellen', 'plot'
];
const SKALAR = new Set(['reichweite', 'technik', 'internet', 'ki', 'spezialisiert', 'fachausstattungArt', 'mindestKlasse', 'schulgepraegt']);
const EVIDENZ_21 = ['grad', 'evidenzBezug', 'befund', 'quelle', 'geltung', 'umstritten'];

/**
 * @param {any} p kanonisches Methodenprofil
 * @param {{ nurHerkunft21?: boolean }} [opt] nurHerkunft21: nur Aussagen aus FMT 2.1 (für den Rundlauf im Verlusttest)
 */
export function projiziere21(p, opt = {}) {
  const b = { kennung: p.kennung, name: p.name };
  if (p.alternativnamen) b.alternativname = p.alternativnamen;
  if (!p.provenienz?.fmt21?.eintragsart_implizit) b.eintragsart = p.eintragsart;
  b.status = p.status;
  for (const [feld, ziel] of Object.entries(BESCHREIBUNG)) if (ziel in (p.beschreibung || {})) b[feld] = p.beschreibung[ziel];
  if (p.darstellung?.piktogramm !== undefined) b.piktogramm = p.darstellung.piktogramm;
  if (p.darstellung?.plot) b.plot = p.darstellung.plot;

  const eignungsgrund = {};
  for (const a of p.aussagen) {
    if (a.stand !== 'aktiv') continue;
    if (opt.nurHerkunft21 && a.quelle !== 'fmt2.1') continue;
    if (a.facette === 'decision.authority') {
      if (a.wert && 'traeger' in a.wert) (b.steuerung ||= {})[a.wert.bereich] = a.wert.traeger;
      continue;
    }
    if (!opt.nurHerkunft21 && a.facette === 'support.function') {
      (b.supportFunction ||= []).push(a.wert);
      continue;
    }
    if (!opt.nurHerkunft21 && a.facette === 'feedback.level') {
      (b.feedbackEbene ||= []).push(a.wert);
      continue;
    }
    const f = facette.get(a.facette);
    const l = f?.legacy?.fmt21;
    if (!l) continue;
    const feld = a.eignung === 'not_recommended' && l.ungeeignet ? l.ungeeignet : l.feld;
    if (SKALAR.has(feld)) b[feld] = a.wert;
    else (b[feld] ||= []).push(a.wert);
    if (a.grund) eignungsgrund[l.grund || (l.ungeeignet ? 'fachbereich' : feld)] = a.grund;
  }
  if (Object.keys(eignungsgrund).length) b.eignungsgrund = eignungsgrund;
  // Schrittpassung (Entwurf, data/entwurf/schrittpassung.json): Kern-/Nebenhandlungen, Aufgabentyp und Klasse je Methode
  // für das Matching je Kettenschritt. Keine 2.1-Entsprechung: im Rundlauf des Verlusttests bleiben sie weg.
  const sp = !opt.nurHerkunft21 ? SCHRITTPASSUNG?.methoden?.[p.kennung] : undefined;
  if (sp) {
    b.handlung = sp.kern;
    if (sp.neben.length) b.handlungNeben = sp.neben;
    if (sp.aufgabentyp.length) b.aufgabentyp = sp.aufgabentyp;
    b.schrittklasse = sp.klasse;
  }

  for (const [feld, pfad] of Object.entries(AUSFUEHRUNG)) {
    let o = p.ausfuehrung;
    for (const s of pfad) o = o === undefined || o === null ? undefined : o[s];
    if (o !== undefined) b[feld] = o;
  }
  b.kernkomponente = p.komposition?.kernkomponenten ?? [];
  if (p.komposition && 'plaetze' in p.komposition) b.slot = p.komposition.plaetze;
  if (p.komposition && 'komposit' in p.komposition) b.komposit = p.komposition.komposit;
  b.evidenz = (p.evidenz || []).filter((e) => e.stand !== 'vorschlag').map((e) => Object.fromEntries(EVIDENZ_21.filter((k) => k in e).map((k) => [k, e[k]])));
  b.quellen = p.quellen;
  for (const f of PFLICHT_21) if (!(f in b)) b[f] = [];

  const sortiert = {};
  for (const k of FELDORDNUNG) if (k in b) sortiert[k] = b[k];
  for (const k of Object.keys(b)) if (!(k in sortiert)) sortiert[k] = b[k];
  return sortiert;
}

export function ladeProfile(dir = METHODEN) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
}

const istHaupt = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (istHaupt) {
  const pruefen = process.argv.includes('--pruefen');
  const profile = ladeProfile();
  let abweichungen = 0;
  for (const p of profile) {
    const ziel = path.join(BAUSTEINE, `${p.kennung}.json`);
    const neu = JSON.stringify(projiziere21(p), null, 2) + '\n';
    if (pruefen) {
      const alt = fs.existsSync(ziel) ? fs.readFileSync(ziel, 'utf8') : '';
      if (alt !== neu) { abweichungen++; if (abweichungen <= 5) console.error(`abweichend: ${p.kennung}`); }
    } else fs.writeFileSync(ziel, neu);
  }
  if (!pruefen) {
    for (const f of fs.readdirSync(BAUSTEINE).filter((x) => x.endsWith('.json'))) {
      if (!profile.some((p) => `${p.kennung}.json` === f)) fs.unlinkSync(path.join(BAUSTEINE, f));
    }
  }
  if (pruefen && abweichungen) { console.error(`${abweichungen} Bausteine weichen von der Projektion ab – node scripts/fmt4/projektion.mjs ausführen.`); process.exit(1); }
  console.log(pruefen ? `Projektion stimmt für ${profile.length} Bausteine.` : `${profile.length} Bausteine aus data/fmt4/methoden erzeugt.`);
}
