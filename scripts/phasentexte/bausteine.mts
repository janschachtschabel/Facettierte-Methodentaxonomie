/** Reine Funktionen des Durchlaufs für die Phasentexte (Anleitung: LIESMICH.md); getestet in apps/server/test/phasentexte.test.ts. */
import { vergleichsform } from '../../apps/server/src/routes/oer.js';

export interface Phase {
  nr: number;
  von: number;
  phase: string;
  dauerMin: number;
  sozialform: string[];
  kennung: string;
  methode: string;
  kurz: string;
  schritte: string[];
  /** Sofort-Ausarbeitung der App (gestaltePhase). */
  lehrkraft: string;
  lernende: string;
  brauchtThemenmaterial: boolean;
  /** WLO-Inhaltstypen der Materialrolle als Klartext, wichtigster zuerst. */
  inhaltstypen: string[];
}

export interface Treffer {
  id: string;
  titel: string;
  beschreibung: string | null;
  schlagworte: string[];
  inhaltstyp: string | null;
  wwwurl: string;
  lizenz: string | null;
}

export interface Rahmen {
  thema: string;
  fach: string | null;
  stufe: string | null;
  ziele: string[];
}

const ohneAuszeichnung = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
const ohneAnfuehrung = (s: string) => /^[„"“»]([^„"“”»«]*)["“”«]$/.exec(s)?.[1] ?? s;

const VORSPANN = /^(?:[\p{L}-]+\s+){0,3}(?:Unterrichtsplanung|Bildungsangebot|Sitzungsplanung|Seminarplanung|Kursplanung|Stundenplanung)\b[^:]*(?::\s*|$)/iu;
const THEMENZEILE = /^[\s|>*-]*(?:\*\*)?(?:Stundenthema|Thema(?: der [\p{L}]+)?|Arbeitstitel|Titel)(?:\*\*)?\s*[:|]\s*(?:\*\*)?\s*([^\n|]+)/imu;

/** Thema einer Planung: der Titel ohne Vorspann, sonst die Themenzeile; null, wenn beides fehlt. */
export function themaAusPlanung(md: string): string | null {
  const titel = ohneAuszeichnung(/^#{1,3}\s+(.+)$/m.exec(md)?.[1] ?? '');
  const ausTitel = ohneAnfuehrung(titel.replace(VORSPANN, '').trim());
  if (ausTitel) return ausTitel;
  return ohneAnfuehrung(ohneAuszeichnung(THEMENZEILE.exec(md)?.[1] ?? '')) || null;
}

/** Die ersten höchstens drei Punkte unter einer Überschrift mit „Ziel“ oder „Kompetenz“. */
export function lernziele(md: string): string[] {
  const zeilen = md.split('\n');
  const start = zeilen.findIndex((z) => /^(?:#{1,5}\s|\*\*).*(?:ziel|kompetenz)/i.test(z));
  if (start < 0) return [];
  const ziele: string[] = [];
  for (const z of zeilen.slice(start + 1)) {
    if (/^#{1,5}\s/.test(z) || ziele.length === 3) break;
    const punkt = /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/.exec(z)?.[1];
    if (punkt) ziele.push(ohneAuszeichnung(punkt).replace(/[.;,]$/, ''));
  }
  return ziele;
}

type Kriterium = { property: string; values: string[] };

/** Suchen zu einem Thema, von eng nach weit; der Abruf geht nur weiter, solange zu wenig Treffer da sind. Begriffe: stärkster zuerst. */
export function suchstufen(begriffe: readonly string[], fachUris: readonly string[], stufeUri: string | null): Kriterium[][] {
  if (!begriffe.length) return [];
  const wort = (n: number): Kriterium => ({ property: 'ngsearchword', values: [begriffe.slice(0, n).join(' ')] });
  const fach: Kriterium[] = fachUris.length ? [{ property: 'virtual:taxonid', values: [...fachUris] }] : [];
  const stufe: Kriterium[] = stufeUri ? [{ property: 'ccm:educationalcontext', values: [stufeUri] }] : [];
  const alle = [[wort(2), ...fach, ...stufe], [wort(1), ...fach], [wort(1)]];
  return alle.filter((s, i) => alle.findIndex((t) => JSON.stringify(t) === JSON.stringify(s)) === i);
}

const LANGE_PHASE_MIN = 20;

/**
 * Vorläufige Auswahl, bis die App eine eigene Funktion dafür hat: Phasen ohne Bedarf an Themenmaterial bleiben leer, ein
 * Treffer muss den stärksten Themenbegriff in Titel oder Schlagwörtern tragen, jeder Treffer kommt einmal vor. In der Regel
 * ein Material; zwei nur in langen Phasen, wenn beide zur Materialart der Methode passen.
 */
export function materialJePhase(phasen: readonly Phase[], treffer: readonly Treffer[], begriffe: readonly string[]): Treffer[][] {
  const begriff = vergleichsform(begriffe[0] ?? '').trim();
  const zumThema = begriff ? treffer.filter((t) => vergleichsform([t.titel, ...t.schlagworte].join(' ')).includes(begriff)) : [];
  const vergeben = new Set<string>();
  return phasen.map((p) => {
    if (!p.brauchtThemenmaterial) return [];
    const frei = zumThema.filter((t) => !vergeben.has(t.wwwurl));
    const passend = frei.filter((t) => t.inhaltstyp != null && p.inhaltstypen.includes(t.inhaltstyp));
    const wahl = p.dauerMin >= LANGE_PHASE_MIN && passend.length >= 2 ? passend.slice(0, 2) : [passend[0] ?? frei[0]].filter(Boolean);
    for (const t of wahl) vergeben.add(t.wwwurl);
    return wahl;
  });
}

const mitPunkt = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/** Eingabe des Modells zu einer Phase (Index in phasen). */
export function eingabeText(r: Rahmen, phasen: readonly Phase[], i: number, material: readonly Treffer[]): string {
  const p = phasen[i];
  const nachbar = (n: Phase | undefined) => (n ? `${n.phase} mit ${n.methode}. ${n.kurz}` : null);
  const zeilen: Array<[string, string | null]> = [
    ['Thema', r.thema],
    ['Fach', r.fach],
    ['Stufe', r.stufe],
    ['Ziele', r.ziele.join('; ') || null],
    [`Phase ${p.nr} von ${p.von}`, [p.phase, `${p.dauerMin} Minuten`, p.sozialform.join(', ')].filter(Boolean).join(', ')],
    ['Methode', `${mitPunkt(p.methode)} ${p.kurz}`.trim()],
    ['Schritte', p.schritte.map((s, k) => `${k + 1}. ${s}`).join(' ') || null],
    ['Lehrkraft', p.lehrkraft],
    ['Lernende', p.lernende],
    ['Material', material.map((m) => `${m.titel}${m.inhaltstyp ? ` (${m.inhaltstyp})` : ''}${m.beschreibung ? `: ${m.beschreibung}` : ''}`).join(' | ') || 'keines'],
    ['Davor', nachbar(phasen[i - 1])],
    ['Danach', nachbar(phasen[i + 1])]
  ];
  return zeilen.filter(([, w]) => w).map(([k, w]) => `${k}: ${w}`).join('\n');
}
