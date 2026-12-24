import { fmt4, type Baustein } from '@fmt/core';
import { QUELLTYP_TEXT, type Grad, type Quelltyp } from './belege.js';

export type HerkunftArt = 'bestand' | 'typisierung' | 'ki' | 'vorschlag' | 'setzung' | 'freigabe' | 'regel' | 'entscheidung' | 'sonst';

export const HERKUNFT_TEXT: Record<HerkunftArt, string> = {
  bestand: 'aus dem bisherigen Katalog übernommen',
  typisierung: 'Typisierung der Planungsinstrumente',
  ki: 'KI-Kuration',
  vorschlag: 'Vorschlag aus der Durchsicht',
  setzung: 'Setzung',
  freigabe: 'Freigabe nach Durchsicht',
  regel: 'aus einer Regel abgeleitet',
  entscheidung: 'strittiger Fall, von Claude entschieden',
  sonst: 'ohne Angabe'
};

/** Wer eine Aussage hervorgebracht hat (Herkunftsvermerk, automatisch aus quelle und review). */
export const ERSTELLER_TEXT: Record<fmt4.HerkunftArt, string> = {
  ki: 'von einer KI erfasst, nicht einzeln geprüft',
  person: 'von einer Person kuratiert',
  kuration: 'nach modellgestützter Durchsicht gesetzt',
  regel: 'aus einer Regel abgeleitet',
  unbekannt: 'ohne Angabe'
};

export const REVIEW_TEXT: Record<string, string> = {
  kuratiert: 'redaktionell kuratiert',
  freigegeben: 'Freigabe nach Durchsicht',
  entwurf: 'Ersterfassung',
  unreviewed: 'ungeprüft',
  aus_code_uebernommen: 'aus dem Programm übernommen'
};

const REGELN: Array<[string, HerkunftArt]> = [
  ['fmt2', 'bestand'],
  ['fmt3:typisierung', 'typisierung'],
  ['fmt3:ki_', 'ki'],
  ['fmt3:synthetische_szenarien', 'ki'],
  ['fmt3:vorschlag', 'vorschlag'],
  ['fmt3:setzung', 'setzung'],
  ['freigabe:', 'freigabe'],
  ['regel:', 'regel'],
  ['entscheidung:claude', 'entscheidung']
];

export function herkunftArt(quelle: string | undefined): HerkunftArt {
  if (!quelle) return 'sonst';
  return REGELN.find(([p]) => quelle.startsWith(p))?.[1] ?? 'sonst';
}

/** „1 Aussage“, „2 Aussagen“. */
export const einzahl = (n: number, eins: string, viele: string): string => `${n} ${n === 1 ? eins : viele}`;

export const reviewText = (review: string | undefined): string => (review === undefined ? 'ohne Angabe' : (REVIEW_TEXT[review] ?? review));

export interface Zaehlung<T extends string = string> {
  id: T;
  text: string;
  anzahl: number;
}

export interface EintragPruefstand {
  status: 'kuratiert' | 'ersterfassung';
  /** null, solange das Profil fehlt. */
  aussagen: {
    gesamt: number;
    aktiv: number;
    vorschlag: number;
    jeReview: Zaehlung[];
    jeHerkunft: Zaehlung<HerkunftArt>[];
    /** Wer die Aussagen erstellt hat (KI, Person, Regel, Durchsicht). */
    jeErsteller: Zaehlung<fmt4.HerkunftArt>[];
    /** Aussagen mit eigener Fundstelle. */
    mitFundstelle: number;
  } | null;
  evidenz: { anzahl: number; besterGrad: Grad | null };
  quellen: { anzahl: number; jeTyp: Zaehlung[] };
  /** null, solange die Muster laden. */
  verwendung: { muster: Array<{ id: string; label: string }>; ansaetze: Array<{ id: string; name: string }> } | null;
}

function zaehle<T extends string>(werte: T[], text: (id: T) => string): Zaehlung<T>[] {
  const n = new Map<T, number>();
  for (const w of werte) n.set(w, (n.get(w) ?? 0) + 1);
  return [...n].map(([id, anzahl]) => ({ id, text: text(id), anzahl })).sort((a, b) => b.anzahl - a.anzahl);
}

export function eintragPruefstand(q: {
  baustein: Baustein;
  besterGrad: Grad | null;
  profil: fmt4.Profil | null;
  muster: fmt4.MusterAnsicht | null;
}): EintragPruefstand {
  const { baustein, profil, muster } = q;
  const gezaehlt = profil ? (profil.aussagen ?? []).filter((a) => a.stand === 'aktiv' || a.stand === 'vorschlag') : null;
  const k = baustein.kennung;
  return {
    status: baustein.status === 'kuratiert' ? 'kuratiert' : 'ersterfassung',
    aussagen: gezaehlt && {
      gesamt: gezaehlt.length,
      aktiv: gezaehlt.filter((a) => a.stand === 'aktiv').length,
      vorschlag: gezaehlt.filter((a) => a.stand === 'vorschlag').length,
      jeReview: zaehle(
        gezaehlt.map((a) => a.review ?? ''),
        (r) => reviewText(r || undefined)
      ),
      jeHerkunft: zaehle(
        gezaehlt.map((a) => herkunftArt(a.quelle)),
        (h) => HERKUNFT_TEXT[h]
      ),
      jeErsteller: zaehle(
        gezaehlt.map((a) => fmt4.vermerk(k, a).art),
        (h) => ERSTELLER_TEXT[h]
      ),
      mitFundstelle: gezaehlt.filter((a) => fmt4.vermerk(k, a).beleg).length
    },
    evidenz: { anzahl: (baustein.evidenz ?? []).length, besterGrad: q.besterGrad },
    quellen: {
      anzahl: (baustein.quellen ?? []).length,
      jeTyp: zaehle(
        (baustein.quellen ?? []).map((x) => x.quelltyp as string),
        (t) => QUELLTYP_TEXT[t as Quelltyp] ?? t
      )
    },
    verwendung: muster && {
      muster: muster.muster.filter((m) => m.schritte.some((s) => s.beispielmethoden.some((b) => b.kennung === k))).map((m) => ({ id: m.id, label: m.label })),
      ansaetze: muster.ansaetze.filter((a) => a.methoden.some((b) => b.kennung === k)).map((a) => ({ id: a.id, name: a.name }))
    }
  };
}
