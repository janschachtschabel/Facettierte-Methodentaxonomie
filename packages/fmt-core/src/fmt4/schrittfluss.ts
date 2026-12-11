/**
 * Was ein Schritt braucht und was er erzeugt (Literaturprüfung 11.12.2026, P17), gemeinsam mit den Materialplätzen je
 * Schritt (Materialkonzept M4). Regelbasiert aus Lernhandlungen, Schritttexten, `komposition.erzeugt` und dem
 * Materialentwurf abgeleitet, ungeprüft, nur Anzeige.
 */
import type { Profil } from './typen.js';

/** Materialplatz eines Schritts (data/entwurf/materialauszeichnung.json). */
export interface SchrittMaterialPlatz {
  schritt: number;
  funktion: string;
  herkunft: string;
  je?: string;
}

export type Bedarf =
  | { art: 'material'; funktion: string; herkunft: string }
  | { art: 'ergebnis'; ausSchritt: number };

export type Erzeugnis = { art: 'ergebnis' } | { art: 'artefakt'; id: string };

export interface SchrittFluss {
  nr: number;
  braucht: Bedarf[];
  erzeugt: Erzeugnis[];
}

/** Handlungen, die ein Arbeitsergebnis hervorbringen. */
export const ERZEUGENDE_HANDLUNGEN = ['act.create', 'act.plan'];
const ERZEUGT_TEXT = /\b(?:erstell|entw(?:i|e)rf|entwerfen|verfass|schreib|gestalt|notier|formulier|zeichne|skizzier|bau(?:en|t)\b|halten?\b[^.]{0,30}fest|festhalten|sammel|protokollier|dokumentier)/i;
const NUTZT_ERGEBNIS = /\b(?:ergebnis|entw[uü]rf|produkt|lösung|plakat|notiz|stichpunkt|skizze|text|protokoll|idee|arbeitsstand)/i;
const VERWENDET = /\b(?:präsentier|vorstell|stellen?\b[^.]{0,30}vor|vergleich|überarbeit|austausch|tausch|auswert|bewert|zusammenführ|zusammentrag|besprech|diskutier|prüf|ergänz|weitergeb|vortrag|aufhäng|aushäng|kommentier|vorles|liest\b)/i;

type Schritt = { nr: number; text?: string; akteur?: string; handlungen?: string[]; stand?: string };

/** Fluss je Schritt; leer ohne Schritte. */
export function schrittfluss(p: Profil, material: readonly SchrittMaterialPlatz[] = []): SchrittFluss[] {
  const schritte = (((p.komposition ?? {}) as { schritte?: Schritt[] }).schritte ?? []).filter((s) => s.stand !== 'abgeloest');
  const artefakte = ((((p.komposition ?? {}) as { erzeugt?: Array<{ id?: string; stand?: string }> }).erzeugt ?? []) as Array<{ id?: string }>)
    .map((e) => e.id)
    .filter((x): x is string => Boolean(x));
  const erzeugend = schritte.map(
    (s) => (s.handlungen ?? []).some((h) => ERZEUGENDE_HANDLUNGEN.includes(h)) || (s.akteur !== 'lehrkraft_leitet' && ERZEUGT_TEXT.test(s.text ?? ''))
  );
  const letzter = erzeugend.lastIndexOf(true);
  return schritte.map((s, i) => {
    const braucht: Bedarf[] = material
      .filter((m) => m.schritt === s.nr)
      .map((m) => ({ art: 'material' as const, funktion: m.funktion, herkunft: m.herkunft }));
    const vorher = erzeugend.slice(0, i).lastIndexOf(true);
    const text = s.text ?? '';
    // Ein Ergebnis wird genutzt, wenn der Schritt es nennt und damit arbeitet, oder direkt nach dem erzeugenden Schritt damit arbeitet.
    if (vorher >= 0 && VERWENDET.test(text) && (NUTZT_ERGEBNIS.test(text) || vorher === i - 1)) braucht.push({ art: 'ergebnis', ausSchritt: schritte[vorher].nr });
    const erzeugt: Erzeugnis[] = erzeugend[i] ? [{ art: 'ergebnis' }] : [];
    if (i === letzter) for (const id of artefakte) erzeugt.push({ art: 'artefakt', id });
    return { nr: s.nr, braucht, erzeugt };
  });
}
