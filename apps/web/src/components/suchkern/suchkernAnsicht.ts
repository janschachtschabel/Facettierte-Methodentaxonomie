/**
 * Reine Hilfen der FMT-3.0-Anzeige in der Web-App (Methodendetail, Katalog, Vergleich).
 * Alle Zahlen kommen aus den Daten; nichts ist fest verdrahtet.
 */
import { suchkern } from '@fmt/core';

type Bundle = suchkern.SuchkernBundle;
type Methode = suchkern.Methode3Anzeige;

/** Merkmal der Klassifikation (Altwerte aus FMT 2.1): steht immer nachrangig am Ende. */
export const ALTWERT_MERKMAL = 'F47';

export interface SichtAnsicht {
  sicht: suchkern.SichtId;
  label: string;
  w: string[];
  /** Merkmale mit Aussagen, ohne F47. */
  merkmale: suchkern.MerkmalAussagen[];
  /** F47-Aussagen dieser Sicht (Altwerte), sonst null. */
  altwerte: suchkern.MerkmalAussagen | null;
}

/**
 * Alle sechs Sichten in fester Reihenfolge, auch ohne Aussage (das zeigt den Kurationsbedarf).
 * F47 steht getrennt, damit die Anzeige es nachrangig ans Ende setzen kann.
 */
export function sichtenDerMethode(m: Pick<Methode, 'merkmale'>, data: Bundle): SichtAnsicht[] {
  const gruppen = new Map(suchkern.aussagenNachSicht(m, data).map((g) => [g.sicht as string, g]));
  return suchkern.SICHT_REIHENFOLGE.map((s) => {
    const g = gruppen.get(s);
    const alle = g?.merkmale ?? [];
    return {
      sicht: s,
      label: data.sichten.views[s].label,
      w: data.sichten.views[s].w,
      merkmale: alle.filter((x) => x.id !== ALTWERT_MERKMAL),
      altwerte: alle.find((x) => x.id === ALTWERT_MERKMAL) ?? null
    };
  });
}

/** „Wozu? Was?“ */
export const wFragen = (w: string[]) => w.map((x) => `${x}?`).join(' ');

/** Klartext der Lernhandlungen mit ihrem Stand: „Analysieren, Erklären (Setzung im Pilot)“. */
export function lernhandlungText(m: Pick<Methode, 'merkmale'>, data: Bundle): string | null {
  const lh = suchkern.lernhandlungen(m);
  if (!lh.length) return null;
  const teile: string[] = [];
  const TEXT = { setzung: 'Setzung im Pilot', vorschlag: 'Vorschlag, ungeprüft', vorlaeufig: 'vorläufig, von einer KI geprüft' } as const;
  for (const status of ['setzung', 'vorschlag', 'vorlaeufig'] as const) {
    const namen = lh.filter((l) => l.status === status).map((l) => suchkern.begriffLabel(l.handlung, data));
    if (namen.length) teile.push(`${namen.join(', ')} (${TEXT[status]})`);
  }
  return teile.join('; ');
}

/* ---------- Vorschläge aus FMT 2.2 ---------- */

/** Feld der Prüfliste 2.2 → Label, Wertevokabular der App 2.1, Feld im Bestand und Prüfstatus-Schlüssel. */
export const VORSCHLAG_FELDER: Record<string, { label: string; schema?: string; bestand?: string; pruef?: string }> = {
  wissensart_d1: { label: 'Wissensart', schema: 'aufgabenstruktur', pruef: 'd1_pruefstatus' },
  raumbedarf_vorschlag: { label: 'Raumbedarf', schema: 'raumbedarf', bestand: 'raumbedarf', pruef: 'raum_pruefstatus' },
  schriftbedarf_vorschlag: { label: 'Schriftbedarf', schema: 'schriftbedarf', bestand: 'schriftbedarf', pruef: 'schrift_pruefstatus' },
  termineMin_vorschlag: { label: 'Mindestzahl der Termine', bestand: 'termineMin', pruef: 'termine_pruefstatus' },
  fach_ungeeignet_vorschlag: { label: 'Fachausschluss (Hinweis)', schema: 'fachbereich' },
  stufe_ungeeignet_alt: { label: 'Stufenausschluss (Baustein)', schema: 'bildungsstufe' },
  vorwissen_alt: { label: 'Vorwissen (Baustein)', schema: 'vorwissen' },
  fachausstattung_art: { label: 'Art der Fachausstattung', schema: 'fachausstattungart', pruef: 'fachausstattung_pruefstatus' }
};

const PRUEFSTATUS: Record<string, string> = { unknown: 'unbekannt', unreviewed: 'ungeprüft', reviewed: 'geprüft' };
export const pruefstatusKlartext = (s: string | undefined) => (s ? PRUEFSTATUS[s] ?? s : '–');

export interface VorschlagZeile {
  feld: string;
  label: string;
  wert: string;
  pruefstatus: string;
  /** Text zum Bestand, wenn der Vorschlag abweicht, sonst null. */
  abweichung: string | null;
}

type BestandFelder = { raumbedarf?: string[]; schriftbedarf?: string[]; termineMin?: number | null };

/** Lesbare Zeilen der Vorschläge 2.2; Felder mit Abweichung erscheinen auch ohne vorgeschlagenen Wert. */
export function vorschlagZeilen(v: suchkern.Vorschlaege22, bestand: BestandFelder, labelOf: (s: string, c: string) => string): VorschlagZeile[] {
  const abw = new Set(v.abweichung_zum_bestand);
  const feldZuBestand = (feld: string) => Object.entries(VORSCHLAG_FELDER).find(([, d]) => d.bestand === feld)?.[0] ?? feld;
  const felder = [...Object.keys(v.werte)];
  for (const b of v.abweichung_zum_bestand) {
    const f = feldZuBestand(b);
    if (!felder.includes(f)) felder.push(f);
  }
  const lesbar = (schema: string | undefined, roh: string) =>
    roh
      .split('|')
      .filter(Boolean)
      .map((x) => (schema ? labelOf(schema, x) : x))
      .join(', ');
  const bestandText = (feld: string | undefined) => {
    if (feld === 'raumbedarf') return (bestand.raumbedarf || []).map((x) => labelOf('raumbedarf', x)).join(', ') || 'kein Raumbedarf';
    if (feld === 'schriftbedarf') return (bestand.schriftbedarf || []).map((x) => labelOf('schriftbedarf', x)).join(', ') || 'kein Schriftbedarf';
    if (feld === 'termineMin') return bestand.termineMin != null ? `mindestens ${bestand.termineMin} Termine` : 'ein Termin';
    return null;
  };
  return felder.map((feld) => {
    const d = VORSCHLAG_FELDER[feld] ?? { label: feld };
    const roh = v.werte[feld];
    const weicht = d.bestand ? abw.has(d.bestand) : abw.has(feld);
    const b = bestandText(d.bestand);
    return {
      feld,
      label: d.label,
      wert: roh ? lesbar(d.schema, roh) : 'kein Wert vorgeschlagen',
      pruefstatus: pruefstatusKlartext(d.pruef ? v.pruefstatus[d.pruef] : undefined),
      abweichung: weicht ? `weicht vom Bestand ab${b ? ` (Bestand: ${b})` : ''}` : null
    };
  });
}

/* ---------- Evidenz ---------- */

const RICHTUNG: Record<string, string> = {
  für: 'für die Methode',
  gegen: 'gegen die Methode',
  unklar: 'unklar',
  gemischt: 'gemischt',
  'kein Unterschied': 'kein Unterschied'
};
export const richtungKlartext = (r: string) => RICHTUNG[r] ?? r;

/* ---------- Bestand der Datenbank ---------- */

export interface BestandZahlen {
  methoden: number;
  aussagen: number;
  /** Stand der Lernhandlung nach den Aussagen (suchkern.suchstand), nicht nach dem Feld suchfaehig aus 3.0. */
  suchfaehig: Record<suchkern.Suchstand, number>;
  kuration: number;
}

export function bestandZahlen(methoden: ReadonlyArray<Pick<Methode, 'merkmale' | 'ki_kuration' | 'kuration_offen'>>): BestandZahlen {
  const suchfaehig = Object.fromEntries(suchkern.SUCHSTAENDE.map((s) => [s, 0])) as Record<suchkern.Suchstand, number>;
  let aussagen = 0;
  let kuration = 0;
  for (const m of methoden) {
    suchfaehig[suchkern.suchstand(m)]++;
    aussagen += m.merkmale.length;
    kuration += m.kuration_offen.length;
  }
  return { methoden: methoden.length, aussagen, suchfaehig, kuration };
}

/* ---------- Katalogfilter ---------- */

/** Stand in FMT 3.0 als Filterwerte (Suchfähigkeit). */
export const STAND3_LABEL: Record<suchkern.Suchstand, string> = {
  pilot: 'Lernhandlung gesetzt (Pilot)',
  vorlaeufig: 'Lernhandlung vorläufig',
  vorschlag: 'Lernhandlung als Vorschlag',
  keine: 'bekannt ohne Lernhandlung',
  nein: 'ohne Lernhandlung'
};

/** Trifft der 3.0-Filter (Lernhandlung, Stand) auf die Methode zu? Ohne 3.0-Daten zur Methode: nein. */
export function passtZuSuchkernFilter(m: Methode | undefined, f: { lernhandlung?: string; stand3?: string }): boolean {
  if (!f.lernhandlung && !f.stand3) return true;
  if (!m) return false;
  if (f.stand3 && suchkern.suchstand(m) !== f.stand3) return false;
  if (f.lernhandlung && !suchkern.lernhandlungen(m).some((l) => l.handlung === f.lernhandlung)) return false;
  return true;
}

/* ---------- Vergleich ---------- */

export interface VergleichZeile {
  id: string;
  label: string;
  a: string[];
  b: string[];
  verschieden: boolean;
}

export interface VergleichGruppe {
  sicht: suchkern.SichtId | 'altwerte';
  label: string;
  w: string[];
  zeilen: VergleichZeile[];
}

const wertMitStand = (a: suchkern.Aussage, data: Bundle) => {
  const w = suchkern.wertKlartext(a, data);
  return a.status === 'vorschlag' ? `${w} (Vorschlag, ungeprüft)` : w;
};

const gleich = (x: string[], y: string[]) => x.length === y.length && [...x].sort().join('\n') === [...y].sort().join('\n');

/** Merkmale zweier Methoden nach den sechs Sichten; F47 (Altwerte) als letzte Gruppe, je Vokabular eine Zeile. */
export function vergleichGruppen(ma: Pick<Methode, 'merkmale'>, mb: Pick<Methode, 'merkmale'>, data: Bundle): VergleichGruppe[] {
  const sa = sichtenDerMethode(ma, data);
  const sb = sichtenDerMethode(mb, data);
  const nr = (id: string) => Number(id.replace(/\D/g, '')) || 0;
  const gruppen: VergleichGruppe[] = sa.map((ga, i) => {
    const gb = sb[i];
    const ids = [...new Set([...ga.merkmale, ...gb.merkmale].map((m) => m.id))].sort((x, y) => nr(x) - nr(y));
    const zeilen = ids.map((id) => {
      const xa = ga.merkmale.find((m) => m.id === id);
      const xb = gb.merkmale.find((m) => m.id === id);
      const a = (xa?.aussagen ?? []).map((x) => wertMitStand(x, data));
      const b = (xb?.aussagen ?? []).map((x) => wertMitStand(x, data));
      return { id, label: (xa ?? xb)!.label, a, b, verschieden: !gleich(a, b) };
    });
    return { sicht: ga.sicht, label: ga.label, w: ga.w, zeilen };
  });
  // F47: one row per legacy vocabulary.
  const altwerte = (m: Pick<Methode, 'merkmale'>) => {
    const je = new Map<string, string[]>();
    for (const a of m.merkmale.filter((x) => x.merkmal === ALTWERT_MERKMAL)) {
      const w = a.wert as { vokabular?: string };
      const text = suchkern.wertKlartext(a, data);
      const i = text.indexOf('): ');
      const name = i > 0 ? text.slice(0, text.indexOf(' (Klassifikation des Bausteins')) : w.vokabular ?? 'Klassifikation';
      const wert = i > 0 ? text.slice(i + 3) : text;
      if (!je.has(name)) je.set(name, []);
      je.get(name)!.push(wert);
    }
    return je;
  };
  const aa = altwerte(ma);
  const ab = altwerte(mb);
  const namen = [...new Set([...aa.keys(), ...ab.keys()])];
  gruppen.push({
    sicht: 'altwerte',
    label: 'Klassifikation des Bausteins',
    w: [],
    zeilen: namen.map((n) => {
      const a = aa.get(n) ?? [];
      const b = ab.get(n) ?? [];
      return { id: `${ALTWERT_MERKMAL}-${n}`, label: n, a, b, verschieden: !gleich(a, b) };
    })
  });
  return gruppen;
}
