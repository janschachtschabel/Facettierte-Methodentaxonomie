import { trifftSuche } from '../../data/trifftSuche.js';
import {
  DIFF_MATRIX_MEASURES,
  DIFF_MATRIX_PERSONAS,
  DIFF_MATRIX_VARIABLES,
  GESPERRTE_MATRIX_KATEGORIEN,
  ZUGANGSWERTE,
  getMeasureEnrichment,
  type MatrixOberkategorie
} from '@fmt/core';
// Die Zellen der Differenzierungsmatrix (Version 2) stehen im Kern als Daten bereit, aber ohne eigenen Export: je
// Ausprägung eine Zeichenkette mit einem Zeichen je Maßnahme, '0'..'4' für −2..+2 (wie scoreDifferentiationMatrix sie liest).
import { DIFF_MATRIX_DATA } from '../../../../../packages/fmt-core/dist/src/differentiationMatrixData.js';

const ZEILEN = DIFF_MATRIX_DATA.matrix as unknown as Record<string, string>;

/** Ein Merkmal der Lernvoraussetzungen (Kategorie einer Anpassungsvariable) mit seinen Ausprägungen. */
export interface MatrixMerkmal {
  id: string;
  name: string;
  oberId: string;
  oberName: string;
  auspraegungen: Array<{ id: string; name: string }>;
}

/** Eine Differenzierungsmaßnahme (Ausprägung einer Maßnahmen-Kategorie), in der Reihenfolge der Matrixspalten. */
export interface MatrixMassnahme {
  index: number;
  id: string;
  name: string;
  kategorieId: string;
  kategorieName: string;
  bereichId: string;
  bereich: string;
  umsetzung: string;
}

/** Oberkategorien der Lernvoraussetzungen ohne gesperrte Kategorien (Lerntypen, data/teilgruppen.json `gesperrt`). */
export const MERKMAL_GRUPPEN: Array<{ id: string; name: string; merkmale: MatrixMerkmal[] }> = (DIFF_MATRIX_VARIABLES as readonly MatrixOberkategorie[])
  .map((ok) => ({
    id: ok.id,
    name: ok.name,
    merkmale: ok.kategorien
      .filter((k) => !GESPERRTE_MATRIX_KATEGORIEN.includes(k.id))
      .map((k) => ({ id: k.id, name: k.name, oberId: ok.id, oberName: ok.name, auspraegungen: k.auspraegungen.map((a) => ({ id: a.id, name: a.name })) }))
  }))
  .filter((g) => g.merkmale.length > 0);

/** Findet die Suche diese Lernvoraussetzung? Name, Oberkategorie und Ausprägungen zählen. */
export const passtMerkmal = (suche: string, m: MatrixMerkmal): boolean =>
  trifftSuche(suche, m.name, m.oberName, m.auspraegungen.map((a) => a.name).join(' '));

const MERKMAL_JE_ID = new Map(MERKMAL_GRUPPEN.flatMap((g) => g.merkmale.map((m) => [m.id, m] as const)));
const AUSPRAEGUNG_JE_ID = new Map(
  MERKMAL_GRUPPEN.flatMap((g) => g.merkmale.flatMap((m) => m.auspraegungen.map((a) => [a.id, { ...a, merkmal: m }] as const)))
);

/** Die Werte einer Teilgruppe (Merkmal → Ausprägung) als Auswahl der Matrix; Werte, die die Matrix nicht führt, fallen weg. */
export function auswahlAus(werte: Readonly<Record<string, string>> | undefined): Record<string, string> {
  return Object.fromEntries(Object.entries(werte || {}).filter(([k, v]) => MERKMAL_JE_ID.has(k) && AUSPRAEGUNG_JE_ID.has(v)));
}

/** Lernvoraussetzung hinter einer Ausprägung: „Sprachkompetenz“ und „Sprachkompetenz: gering“; Unbekanntes als Kennung. */
export function auspraegungText(id: string): { merkmal: string; ganz: string } {
  const a = AUSPRAEGUNG_JE_ID.get(id);
  if (!a) return { merkmal: id, ganz: id };
  return { merkmal: a.merkmal.name.replace(/\s*\(.*\)$/, ''), ganz: `${a.merkmal.name}: ${a.name}` };
}

/** Alle 172 Maßnahmen in Spaltenreihenfolge der Matrix. */
export const MASSNAHMEN: MatrixMassnahme[] = (() => {
  const liste: MatrixMassnahme[] = [];
  for (const ok of DIFF_MATRIX_MEASURES as readonly MatrixOberkategorie[])
    for (const k of ok.kategorien)
      for (const a of k.auspraegungen)
        liste.push({
          index: liste.length,
          id: a.id,
          name: a.name,
          kategorieId: k.id,
          kategorieName: k.name,
          bereichId: ok.id,
          bereich: ok.name,
          umsetzung: getMeasureEnrichment(a.id, k.id).umsetzungsimpuls
        });
  return liste;
})();

/** Teilgruppen-Vorlagen (Personas der Matrix), Werte ohne gesperrte Kategorien. */
export const VORLAGEN = DIFF_MATRIX_PERSONAS.map((p) => ({
  id: p.id,
  name: p.name,
  beschreibung: p.description,
  werte: Object.fromEntries(Object.entries(p.values).filter(([k, v]) => MERKMAL_JE_ID.has(k) && AUSPRAEGUNG_JE_ID.has(v)))
}));

/** Auswahl: je Merkmal (Kategorie) höchstens eine Ausprägung. */
export type MatrixAuswahl = Record<string, string>;

/** Wert der Matrix für eine Ausprägung und eine Maßnahme: −2 bis +2 (0, wenn die Matrix nichts führt). */
export function zellwert(auspraegungId: string, massnahme: MatrixMassnahme): number {
  const zeile = ZEILEN[auspraegungId];
  if (!zeile || massnahme.index >= zeile.length) return 0;
  return zeile.charCodeAt(massnahme.index) - 50;
}

export interface GewaehltesMerkmal {
  merkmalId: string;
  merkmal: string;
  auspraegungId: string;
  auspraegung: string;
}

/** Die gewählten Merkmale in der Reihenfolge der Matrix (Oberkategorie, Kategorie). */
export function gewaehlteMerkmale(auswahl: MatrixAuswahl): GewaehltesMerkmal[] {
  const out: GewaehltesMerkmal[] = [];
  for (const g of MERKMAL_GRUPPEN)
    for (const m of g.merkmale) {
      const a = AUSPRAEGUNG_JE_ID.get(auswahl[m.id] ?? '');
      if (a && a.merkmal.id === m.id) out.push({ merkmalId: m.id, merkmal: m.name, auspraegungId: a.id, auspraegung: a.name });
    }
  return out;
}

export interface Bewertung {
  massnahme: MatrixMassnahme;
  /** Summe der Zellwerte über die gewählten Merkmale. */
  summe: number;
  /** Matrixwert: Summe im Verhältnis zum Höchstwert (2 je Merkmal), −100 bis +100 %. */
  prozent: number;
  /** Zellwerte je gewähltem Merkmal (Reihenfolge wie gewaehlteMerkmale). */
  werte: number[];
  /** Zugangsausschluss (FMT 3.2.4): die gewählten Ausprägungen mit Zugangsbedarf, die die Maßnahme mit −2 bewerten. */
  ausgeschlossenDurch?: string[];
}

export interface MatrixErgebnis {
  merkmale: GewaehltesMerkmal[];
  /** Je Maßnahmen-Kategorie die Maßnahme(n) mit dem höchsten Wert, ab dem Mindestwert; absteigend. */
  massnahmen: Bewertung[];
  /** Maßnahmen, deren Matrixwert bei oder unter dem negativen Mindestwert liegt; aufsteigend. */
  vermeiden: Bewertung[];
}

const vergleich = (a: Bewertung, b: Bewertung) => b.summe - a.summe || a.massnahme.index - b.massnahme.index;

/**
 * Reiht die Maßnahmen zur Auswahl wie die frühere Anwendung „Binnendifferenzierungsmatrix“: Summe der Zellwerte je
 * Maßnahme über die gewählten Merkmale; je Maßnahmen-Kategorie zählt nur die beste Ausprägung (bei Gleichstand alle),
 * und nur ab dem Mindestwert (Matrixwert in Prozent). Werte sind keine geprüfte Eignung.
 */
export function bewerte(auswahl: MatrixAuswahl, mindestProzent: number): MatrixErgebnis {
  const merkmale = gewaehlteMerkmale(auswahl);
  if (!merkmale.length) return { merkmale, massnahmen: [], vermeiden: [] };
  const hoechst = merkmale.length * 2;
  const alle: Bewertung[] = MASSNAHMEN.map((m) => {
    const werte = merkmale.map((g) => zellwert(g.auspraegungId, m));
    const summe = werte.reduce((s, w) => s + w, 0);
    const durch = merkmale.filter((g, i) => werte[i] === -2 && Object.hasOwn(ZUGANGSWERTE, g.auspraegungId)).map((g) => g.auspraegungId);
    return { massnahme: m, summe, prozent: Math.round((summe / hoechst) * 100), werte, ...(durch.length ? { ausgeschlossenDurch: durch } : {}) };
  });
  const mindest = Math.max(1, mindestProzent);
  const massnahmen: Bewertung[] = [];
  const jeKategorie = new Map<string, Bewertung[]>();
  for (const b of alle) jeKategorie.set(b.massnahme.kategorieId, [...(jeKategorie.get(b.massnahme.kategorieId) ?? []), b]);
  for (const liste of jeKategorie.values()) {
    const best = Math.max(...liste.filter((b) => !b.ausgeschlossenDurch).map((b) => b.summe));
    for (const b of liste) if (b.summe === best && b.prozent >= mindest && !b.ausgeschlossenDurch) massnahmen.push(b);
  }
  massnahmen.sort(vergleich);
  // Ausgeschlossene zuerst (gleich wie hoch ihr Matrixwert ist), danach die übrigen zu vermeidenden.
  const vermeiden = [
    ...alle.filter((b) => b.ausgeschlossenDurch),
    ...alle.filter((b) => !b.ausgeschlossenDurch && b.summe < 0 && b.prozent <= -mindest).sort((a, b) => a.summe - b.summe || a.massnahme.index - b.massnahme.index)
  ];
  return { merkmale, massnahmen, vermeiden };
}

export type TopFilter = 'top5' | 'top10' | 'alle';
export const TOP_ANZAHL: Record<TopFilter, number> = { top5: 5, top10: 10, alle: Infinity };

/** Vorzeichen wie in der Legende: „+2“, „0“, „−1“ (echtes Minuszeichen). */
export const mitVorzeichen = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

const csvFeld = (s: string | number) => {
  const t = String(s);
  return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/** CSV der Matrix (Semikolon, für Tabellenprogramme): Maßnahmen × gewählte Merkmale, dazu Summe und Matrixwert. */
export function matrixCsv(ergebnis: MatrixErgebnis, zeilen: Bewertung[]): string {
  const kopf = ['Maßnahme', 'Bereich', 'Kategorie', ...ergebnis.merkmale.map((m) => `${m.merkmal}: ${m.auspraegung}`), 'Summe', 'Matrixwert (%)'];
  const rumpf = zeilen.map((b) => [b.massnahme.name, b.massnahme.bereich, b.massnahme.kategorieName, ...b.werte, b.summe, b.prozent]);
  return [kopf, ...rumpf].map((z) => z.map(csvFeld).join(';')).join('\n') + '\n';
}

/** Checkliste als Markdown: gewählte Merkmale, gereihte Maßnahmen mit Umsetzung, eher vermeiden; mit Herkunft der Werte. */
export function matrixMarkdown(ergebnis: MatrixErgebnis, massnahmen: Bewertung[], vermeiden: Bewertung[], hinweis: string, vorlage?: string): string {
  const z: string[] = ['# Binnendifferenzierungsmatrix: Maßnahmen zur Auswahl', ''];
  if (vorlage) z.push(`- **Vorlage:** ${vorlage}`);
  z.push(`- **Lernvoraussetzungen:** ${ergebnis.merkmale.map((m) => `${m.merkmal}: ${m.auspraegung}`).join('; ')}`, '', `*${hinweis}*`, '');
  z.push('## Maßnahmen');
  for (const b of massnahmen) z.push(`- [ ] **${b.massnahme.name}** (${b.massnahme.bereich}, Matrixwert ${mitVorzeichen(b.prozent)} %): ${b.massnahme.umsetzung}`);
  if (vermeiden.length) {
    z.push('', '## Eher vermeiden');
    for (const b of vermeiden)
      z.push(
        b.ausgeschlossenDurch
          ? `- **${b.massnahme.name}** (${b.massnahme.bereich}, ausgeschlossen: Zugang für die Lerngruppe nicht gegeben)`
          : `- **${b.massnahme.name}** (${b.massnahme.bereich}, Matrixwert ${mitVorzeichen(b.prozent)} %)`
      );
  }
  return z.join('\n') + '\n';
}
