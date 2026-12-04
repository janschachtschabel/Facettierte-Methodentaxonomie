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
  z.push(`- **Lesen:** ${pct(L.gefunden, L.verlangt)} der verlangten Angaben getroffen (${L.gefunden} von ${L.verlangt}), ${L.erfunden} erfundene Angaben, ${L.kritischVerloren} kritische Angaben verloren. ${L.faelleSauber} von ${L.faelle} Texten ohne Fehler (nur Übersehenes zählt nicht als Fehler).`);
  z.push(`- **Fachnamen:** ${pct(e.fachnamen.treffer, e.fachnamen.gesamt)} erkannt (${e.fachnamen.treffer} von ${e.fachnamen.gesamt}).`);
  const W = e.zuordnung.ausWerten;
  const T = e.zuordnung.ausText;
  z.push(`- **Zuordnung aus vorgegebenen Werten:** ${pct(W.gut, W.faelle)} der Ergebnisse bestehen alle Prüfungen (${W.gut} von ${W.faelle}).`);
  z.push(`- **Zuordnung aus dem Freitext (ganze Kette):** ${pct(T.gut, T.faelle)} (${T.gut} von ${T.faelle}).`);
  const u = e.zuordnung.ursache;
  z.push(
    `- **Ursache schlechter Abläufe aus dem Text:** ${u.lesen} am Lesen (aus den Werten gut, aus dem Text nicht), ${u.zuordnung} an der Zuordnung (auch aus den Werten schlecht), ${u.textBesser} Fälle sind nur aus dem Text gut.`,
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
  z.push('| Prüfung | aus Werten erfüllt | aus Text erfüllt | anwendbar (Werte) |', '|---|---:|---:|---:|');
  for (const k of Object.keys(W.kriterien))
    z.push(`| ${k} | ${pct(W.kriterien[k].ja, W.kriterien[k].anwendbar)} | ${pct(T.kriterien[k].ja, T.kriterien[k].anwendbar)} | ${W.kriterien[k].anwendbar} |`);
  z.push('', 'Gründe, aus vorgegebenen Werten (Anzahl Abläufe):', '');
  for (const [g, n] of e.zuordnung.gruendeWerte.slice(0, 15)) z.push(`- ${g}: ${n}`);
  z.push('', `Angaben ohne Feld in der Ablaufplanung (gehen nicht in den Ablauf ein): ${e.zuordnung.ohneFeld.map(([k, n]) => `${k} (${n})`).join(', ')}.`, '');
  return z.join('\n') + '\n';
}

const md = bericht(e);
const ziel = process.argv[2];
if (ziel) fs.writeFileSync(ziel, md);
else process.stdout.write(md);
