/**
 * Getrennte Prüfung von Lesen und Zuordnung (Jan, 2026-12-04). Schreibt einen Bericht in Markdown.
 * Aufruf aus der Repo-Wurzel: npm run qualitaet:getrennt [-- <ausgabe.md>]   (ohne Ausgabe: stdout)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../../src/load-data.js';
import { createMatcher, createValidator } from '../../../src/index.js';
import { ladeGetrennt, pruefeGetrennt, type GetrenntErgebnis } from './lauf.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const e = pruefeGetrennt(M, ladeGetrennt(ROOT));

const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)} %` : '–');
const zahl = (x: unknown) => (x === undefined ? '–' : typeof x === 'string' ? x : JSON.stringify(x));

export function bericht(e: GetrenntErgebnis): string {
  const L = e.lesen;
  const z: string[] = [];
  z.push('# Lesen und Zuordnung getrennt geprüft', '');
  z.push(
    `Goldsatz ${e.goldVersion}: ${L.faelle} Texte mit den Angaben, die im Text stehen (Entwicklerpaket FMT 3.2, konstruierte Texte einer Person). ` +
      `Fachnamen-Reihe: ${e.fachnamen.gesamt} Schreibweisen.`,
    ''
  );
  z.push('## Ergebnis', '');
  z.push(`- **Lesen:** ${pct(L.gefunden, L.verlangt)} der verlangten Angaben getroffen (${L.gefunden} von ${L.verlangt}). Nach der Regel E der Referenz ${L.eReferenz} Angaben ohne Grundlage im Text, davon ${L.erfunden} in Kategorien, die der Text nicht nennt, und ${L.eReferenz - L.erfunden} mit anderem Wert. ${L.kritischVerloren} kritische Angaben verloren. ${L.faelleSauber} von ${L.faelle} Texten fehlerfrei (Übersehenes zählt nur, wenn es kritisch ist).`);
  z.push(`- **Fachnamen:** ${pct(e.fachnamen.treffer, e.fachnamen.gesamt)} erkannt (${e.fachnamen.treffer} von ${e.fachnamen.gesamt}).`);
  const W = e.zuordnung.ausWerten;
  const T = e.zuordnung.ausText;
  z.push(`- **Zuordnung aus vorgegebenen Werten:** ${pct(W.gut, W.faelle)} der Ergebnisse bestehen alle Prüfungen (${W.gut} von ${W.faelle}; ${W.jeArt.ablauf.faelle} Abläufe, ${W.jeArt.phase.faelle} einzelne Phasen).`);
  z.push(`- **Zuordnung aus dem Freitext (ganze Kette):** ${pct(T.gut, T.faelle)} (${T.gut} von ${T.faelle}).`);
  const u = e.zuordnung.ursache;
  z.push(
    `- **Schlechte Ergebnisse aus dem Text:** in ${u.lesen} Fällen ist das Ergebnis aus den Werten gut, aus dem Text nicht (Hinweis auf das Lesen); in ${u.zuordnung} Fällen ist es auch aus den Werten schlecht (Hinweis auf die Zuordnung). ${u.textBesser} Fälle sind nur aus dem Text gut: der Text trägt Signale, die die Werte nicht haben, die Zuordnung ist also kein sauberer Vergleich mit perfektem Lesen.`,
    ''
  );

  z.push('## 1 Lesen je Kategorie', '');
  z.push('| Kategorie | verlangt | getroffen | falsch gelesen | übersehen | erfunden | Trefferquote |', '|---|---:|---:|---:|---:|---:|---:|');
  for (const [k, s] of Object.entries(L.kategorien).sort((a, b) => b[1].verlangt - a[1].verlangt))
    z.push(`| ${k} | ${s.verlangt} | ${s.treffer} | ${s.falsch} | ${s.uebersehen} | ${s.erfunden} | ${pct(s.treffer, s.verlangt)} |`);
  z.push('', 'Kritisch verloren je Kategorie:', '');
  const kv = new Map<string, number>();
  for (const b of L.befunde.filter((x) => x.art === 'kritisch_verloren')) kv.set(b.kategorie, (kv.get(b.kategorie) ?? 0) + 1);
  for (const [k, n] of [...kv].sort((a, b) => b[1] - a[1])) z.push(`- ${k}: ${n}`);
  z.push('', '### Beispiele falsch gelesener und erfundener Angaben', '');
  z.push('| Fall | Text | Kategorie | Soll | Gelesen |', '|---|---|---|---|---|');
  for (const b of L.befunde.filter((x) => x.art === 'falsch' || x.art === 'erfunden').slice(0, 40))
    z.push(`| ${b.id} | ${b.text.replace(/\|/g, '/')} | ${b.kategorie} | ${zahl(b.soll)} | ${zahl(b.ist)} |`);

  z.push('', '## 2 Fachnamen', '');
  z.push('| Fach | nicht erkannt |', '|---|---|');
  for (const [fach, fehl] of e.fachnamen.fehlend) z.push(`| ${fach} | ${fehl.join(', ')} |`);

  z.push('', '## 3 Zuordnung', '');
  z.push('Die Werte des Goldsatzes gehen als feste Felder in die Ablaufplanung, ohne Text. Dieselben Prüfungen laufen auf dem Ablauf aus dem Freitext.', '');
  const zelle = (x: { ja: number; anwendbar: number }) => (x.anwendbar ? `${pct(x.ja, x.anwendbar)} (${x.ja}/${x.anwendbar})` : '–');
  z.push('| Prüfung | aus Werten | davon Abläufe | davon einzelne Phasen | aus Text |', '|---|---:|---:|---:|---:|');
  for (const k of Object.keys(W.kriterien))
    z.push(`| ${k} | ${zelle(W.kriterien[k])} | ${zelle(W.jeArt.ablauf.kriterien[k])} | ${zelle(W.jeArt.phase.kriterien[k])} | ${zelle(T.kriterien[k])} |`);
  z.push('', 'Bei einer einzelnen Phase ist die Prüfung leichter: Zeit heißt, die erste Methode passt; Lernhandlung heißt, einer der ersten drei Vorschläge hat sie.');
  z.push('', 'Gründe, aus vorgegebenen Werten (Anzahl Abläufe):', '');
  for (const [g, n] of e.zuordnung.gruendeWerte.slice(0, 15)) z.push(`- ${g}: ${n}`);
  z.push('', `Angaben ohne Feld in der Ablaufplanung (gehen nicht in den Ablauf ein; stufe = Elementarbereich, den die App bewusst nicht führt): ${e.zuordnung.ohneFeld.map(([k, n]) => `${k} (${n})`).join(', ')}.`, '');
  return z.join('\n') + '\n';
}

const md = bericht(e);
const ziel = process.argv[2];
if (ziel) fs.writeFileSync(ziel, md);
else process.stdout.write(md);
