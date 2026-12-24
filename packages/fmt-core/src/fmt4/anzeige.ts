/**
 * Anzeige eines Methodenprofils nach den W-Feldern des W-Rasters (data/vocab.json → wfelder): aktive Aussagen und
 * Vorschläge mit Facettenlabel und Klartext des Werts. Rein, ohne Dateizugriff.
 */
import { verbundKlartext } from './verbundwert.js';
import type { Fmt4Data, Profil, Vokabular } from './typen.js';

/** Ein W-Feld des W-Rasters (data/vocab.json → wfelder). */
export interface WFeld {
  id: string;
  name: string;
  frage?: string;
}

export interface ProfilEintrag {
  facette: string;
  /** Bezeichnung der Facette */
  label: string;
  wert: unknown;
  wertLabel: string;
  rolle?: string;
  kraft?: string;
  /** Wert, für den die Methode ungeeignet ist (`eignung: not_recommended`), mit Grund, wenn bekannt. */
  ungeeignet?: true;
  grund?: string;
  /** Noch nicht freigegebener Vorschlag (`stand: vorschlag`); wirkt nicht in der Suche. */
  vorschlag?: true;
}

export interface ProfilFeld {
  wFeld: string;
  label: string;
  frage?: string;
  eintraege: ProfilEintrag[];
}

export interface ProfilAnzeige {
  kennung: string;
  name: string;
  felder: ProfilFeld[];
}

const lesbar = (s: string) => s.replace(/_/g, ' ');
/** Grund einer Aussage als Text (in Profilen Text oder `{ text, grundlage, quelle }`). */
const grundText = (g: unknown): string | undefined =>
  typeof g === 'string' ? g : g && typeof g === 'object' && typeof (g as { text?: unknown }).text === 'string' ? (g as { text: string }).text : undefined;

/** Klartext eines Aussagewerts: Codes über das Vokabular, Listen mit Komma, Records als „Schlüssel: Wert“. */
export function wertKlartext(wert: unknown, vok: Vokabular | undefined): string {
  if (wert === true) return 'ja';
  if (wert === false) return 'nein';
  if (typeof wert === 'number') return String(wert);
  if (typeof wert === 'string') return vok?.werte.find((w) => w.code === wert)?.label ?? wert;
  if (Array.isArray(wert)) return wert.map((w) => wertKlartext(w, vok)).join(', ');
  if (wert && typeof wert === 'object')
    return Object.entries(wert as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `${lesbar(k)}: ${wertKlartext(v, vok)}`)
      .join(' · ');
  return '';
}

/**
 * Aktive Aussagen und Vorschläge eines Profils nach W-Feldern, in der Reihenfolge von `wFelder`. Eine Facette mit
 * mehreren W-Feldern erscheint in jedem; leere W-Felder fehlen. Abgelöste Aussagen und Historie bleiben außen vor.
 */
export function profilAnzeige(p: Profil, data: Pick<Fmt4Data, 'facetten' | 'vokabulare' | 'vokabularVon'>, wFelder: readonly WFeld[]): ProfilAnzeige {
  const facette = new Map(data.facetten.map((f) => [f.id, f]));
  const je = new Map<string, ProfilEintrag[]>();
  for (const a of p.aussagen) {
    if (a.stand !== 'aktiv' && a.stand !== 'vorschlag') continue;
    const f = facette.get(a.facette);
    if (!f) continue;
    const vok = data.vokabulare[data.vokabularVon[f.id]];
    const e: ProfilEintrag = {
      facette: f.id,
      label: f.label,
      wert: a.wert,
      wertLabel: verbundKlartext(f.id, a.wert, (c) => wertKlartext(c, vok)) ?? (wertKlartext(a.wert, vok) || String(a.wert ?? '')),
      ...(a.rolle ?? f.rolle ? { rolle: (a.rolle ?? f.rolle) as string } : {}),
      ...(a.kraft ? { kraft: a.kraft } : {}),
      ...(a.eignung === 'not_recommended' ? { ungeeignet: true as const, ...(grundText(a.grund) ? { grund: grundText(a.grund) } : {}) } : {}),
      ...(a.stand === 'vorschlag' ? { vorschlag: true as const } : {})
    };
    if (!e.wertLabel.trim()) continue;
    for (const w of f.w_felder ?? []) (je.get(w) ?? je.set(w, []).get(w)!).push(e);
  }
  const felder: ProfilFeld[] = [];
  for (const w of wFelder) {
    const eintraege = je.get(w.id);
    if (eintraege?.length) felder.push({ wFeld: w.id, label: w.name, ...(w.frage ? { frage: w.frage } : {}), eintraege });
  }
  return { kennung: p.kennung, name: p.name, felder };
}

/** Eine Aussage im Profilbündel: Index der Facette, Wert und nur abweichende Angaben. */
export type BuendelAussage = [number, unknown] | [number, unknown, { r?: string; k?: string; u?: 1; g?: string; v?: 1 }];

/** Facette im Profilbündel; `werte` = Klartext der vorkommenden Codes. */
export interface BuendelFacette {
  id: string;
  label: string;
  definition?: string;
  aussageart?: string;
  rolle?: string;
  werttyp?: string;
  w_felder: string[];
  werte?: Record<string, string>;
  /** Pflege der Facette (Literaturprüfung 11.12.2026): gepflegt, abgeleitet, zusammengelegt oder Kennzeichen. */
  pflege?: string;
  pflege_regel?: string;
}

/** Szenariofacette im Bündel: beschreibt die Anfrage, nicht die Methode (Systematik). */
export interface BuendelSzenarioFacette {
  id: string;
  label: string;
  definition?: string;
}

/** Kompaktes Bündel aller Profile für die Web-App (GET /api/profiles). */
export interface ProfilBuendel {
  wFelder: WFeld[];
  facetten: BuendelFacette[];
  szenarioFacetten: BuendelSzenarioFacette[];
  methoden: { kennung: string; name: string; a: BuendelAussage[] }[];
}

/** Baut das Bündel: Werte als Code, Klartext einmal je Facette; nur aktive Aussagen und Vorschläge. */
export function profilBuendel(data: Pick<Fmt4Data, 'facetten' | 'szenarioFacetten' | 'vokabulare' | 'vokabularVon' | 'methoden'>, wFelder: readonly WFeld[]): ProfilBuendel {
  const index = new Map(data.facetten.map((f, i) => [f.id, i]));
  const facetten: BuendelFacette[] = data.facetten.map((f) => ({
    id: f.id,
    label: f.label,
    ...(f.definition ? { definition: f.definition } : {}),
    ...(f.aussageart ? { aussageart: f.aussageart } : {}),
    ...(f.rolle ? { rolle: f.rolle } : {}),
    ...(f.werttyp ? { werttyp: f.werttyp } : {}),
    w_felder: f.w_felder ?? [],
    ...(typeof f.pflege === 'string' ? { pflege: f.pflege } : {}),
    ...(typeof f.pflege_regel === 'string' ? { pflege_regel: f.pflege_regel } : {})
  }));
  const szenarioFacetten: BuendelSzenarioFacette[] = data.szenarioFacetten.map((f) => ({ id: f.id, label: f.label, ...(f.definition ? { definition: f.definition } : {}) }));
  const codes = (w: unknown): string[] => (typeof w === 'string' ? [w] : Array.isArray(w) ? w.flatMap(codes) : w && typeof w === 'object' ? Object.values(w).flatMap(codes) : []);
  const methoden = data.methoden.map((p) => {
    const a: BuendelAussage[] = [];
    for (const x of p.aussagen) {
      if (x.stand !== 'aktiv' && x.stand !== 'vorschlag') continue;
      const i = index.get(x.facette);
      if (i === undefined) continue;
      const f = data.facetten[i];
      const vok = data.vokabulare[data.vokabularVon[f.id]];
      const bf = facetten[i];
      for (const c of codes(x.wert)) {
        const l = vok?.werte.find((w) => w.code === c)?.label;
        if (l && l !== c) (bf.werte ??= {})[c] = l;
      }
      const extra: { r?: string; k?: string; u?: 1; g?: string; v?: 1 } = {};
      if (x.rolle && x.rolle !== f.rolle) extra.r = x.rolle;
      if (x.kraft) extra.k = x.kraft;
      if (x.eignung === 'not_recommended') {
        extra.u = 1;
        const g = grundText(x.grund);
        if (g) extra.g = g;
      }
      if (x.stand === 'vorschlag') extra.v = 1;
      a.push(Object.keys(extra).length ? [i, x.wert, extra] : [i, x.wert]);
    }
    return { kennung: p.kennung, name: p.name, a };
  });
  return { wFelder: [...wFelder], facetten, szenarioFacetten, methoden };
}

/** Anzeige eines Profils aus dem Bündel; gleiches Ergebnis wie `profilAnzeige` am Profil. */
export function profilAusBuendel(b: ProfilBuendel, kennung: string): ProfilAnzeige | undefined {
  const m = b.methoden.find((x) => x.kennung === kennung);
  if (!m) return undefined;
  const vokabulare: Fmt4Data['vokabulare'] = {};
  const vokabularVon: Record<string, string> = {};
  for (const f of b.facetten)
    if (f.werte) {
      vokabularVon[f.id] = f.id;
      vokabulare[f.id] = { id: f.id, label: f.label, quelle: 'register', werte: Object.entries(f.werte).map(([code, label]) => ({ code, label, altLabels: [], verweise: [] })) };
    }
  const p: Profil = {
    kennung: m.kennung,
    name: m.name,
    aussagen: m.a.map(([i, wert, e]) => ({
      facette: b.facetten[i].id,
      wert,
      stand: e?.v ? 'vorschlag' : 'aktiv',
      ...(e?.r ? { rolle: e.r } : {}),
      ...(e?.k ? { kraft: e.k } : {}),
      ...(e?.u ? { eignung: 'not_recommended' } : {}),
      ...(e?.g ? { grund: e.g } : {})
    }))
  };
  const facetten = b.facetten.map((f) => ({ id: f.id, label: f.label, rolle: f.rolle, traeger: 'methode', werttyp: 'code', w_felder: f.w_felder }));
  return profilAnzeige(p, { facetten, vokabulare, vokabularVon }, b.wFelder);
}
