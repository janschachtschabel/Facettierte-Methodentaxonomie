/**
 * Adapter: das Engine-Datenobjekt der FMT-3-Schicht (`SuchkernData`) aus den FMT-4.1-Profilen (data/fmt4/methoden) und den
 * daraus projizierten Bausteinen (data/bausteine). Rein, ohne Dateizugriff; `loadSuchkernData` (laden.ts) liest die Dateien.
 *
 * Abbildung (Plan PR 3, Aufgabe 4):
 * - Merkmale (a): aus dem Baustein nach den Regeln der Referenz (`merkmaleAusBaustein`, Status `migriert`);
 *   F17 eines Bereichs entfällt, wenn (b) für diesen Bereich eine Aussage hat, sonst trägt es `ki_bestaetigt`.
 * - Merkmale (b): jede Aussage mit `fmt3.merkmal` und ohne `fmt3.aus` (aktiv und Vorschlag) mit ihrem FMT-3-Status.
 *   Aussagen aus zusammengeführten Methoden (`fmt3.aus`) erscheinen nicht als eigene Merkmale der Zielmethode.
 * - Katalogvariante (`operativ`): `projektion` des Bausteins mit den Lernhandlungen des Profils (alle Aussagen
 *   `performance.action` ohne `fmt3.aus`, aktiv und Vorschlag) und den feinen Lernhandlungen der Suche 3.2.6.
 * - Typisierung: Klasse, Zwecke (nach Rang) und Handlungsebene aus den Aussagen `method.*`.
 * - Ziele einer Zusammenführung tragen `kuration.fmt3.suchnamen` (Name und Alternativnamen der aufgegangenen Methoden) als
 *   `suchnamen`: Die Suche findet sie so auch unter dem Namen der aufgegangenen Methode.
 * - Kuratierte Zusätze der Pilotvariante (`kuration.fmt3.pilot_operativ`) und die Teile der Typisierung ohne Aussage
 *   (`kuration.fmt3.typisierung`), nachgetragen aus dem Archiv (scripts/fmt4/archiv-nachtrag.mts).
 * Ein Vorschlag (`stand: vorschlag`) wird dabei nicht aktiv: er behält seinen FMT-3-Status (Vorschlag oder ki_geprueft).
 */
import type { Baustein } from '../types.js';
import type { Aussage as Aussage4, Facette, Profil } from '../fmt4/typen.js';
import { merkmaleAusBaustein, projektion } from './aus-baustein.js';
import type {
  AbgeloesteAussage,
  Aussage,
  AussageStatus,
  Evidenz3,
  SuchkernData,
  SuchkernStatisch,
  KiKuration,
  Komposition3,
  Methode3,
  OperativeVariante,
  Rolle3,
  Typisierung3,
  TypisierungDaten,
  Vorschlaege22,
  Zusammenfuehrung
} from './typen.js';

type Obj = Record<string, unknown>;

/** Stand der Typisierung 3.2.9 (Konstanten; die Zuordnung steht als Aussagen `method.*` an den Profilen). */
export const TYPISIERUNG_STAND = { version: '3.2.9', stand: '2026-12-04', review: 'unreviewed' } as const;

interface SuchkernKuration {
  suchfaehig_3x?: Methode3['suchfaehig'];
  offen?: string[];
  korrekturen?: number[];
  zusammenfuehrung?: Zusammenfuehrung | null;
  vorschlaege_2_2?: Vorschlaege22 | null;
  komposition?: Partial<Komposition3>;
  ki?: KiKuration & { baustein_3_2_2?: Obj | null; suche_3_2_6?: KiKuration['suche_3_2_6'] };
  /** Kuratierte Zusätze der Pilotvariante (Nachtrag aus dem Archiv, scripts/fmt4/archiv-nachtrag.mts). */
  pilot_operativ?: {
    bedingungen?: OperativeVariante['requirements'];
    fakten?: Record<string, unknown[]>;
    /** Geltung (scope) für Bedingungen der Projektion, z. B. Netz nur in der Phase zu Hause */
    geltung?: { key: string; operator: string; expected: unknown; scope: Record<string, unknown> }[];
    /** Fakten mit eigener Geltung, unverändert aus der Pilotvariante */
    fakten_mit_geltung?: OperativeVariante['facts'];
  };
  /** Bei Zielen einer Zusammenführung: Name und Alternativnamen der aufgegangenen Methoden (für das Suchdokument). */
  suchnamen?: string[];
  /** Teile der Typisierung 3.2.9, die keine Aussage method.* trägt (Ablaufansatz, Nachprüfung, Gründe …). */
  typisierung?: Partial<Typisierung3>;
}

const suchkernKuration = (p: Profil): SuchkernKuration => ((p.kuration as { fmt3?: SuchkernKuration } | undefined)?.fmt3 ?? {}) as SuchkernKuration;
const suchkernTeil = (a: Aussage4): { merkmal?: string; status?: string; aus?: string } | undefined =>
  a.fmt3 as { merkmal?: string; status?: string; aus?: string } | undefined;
const ohnePraefix = (q: string | undefined): string => (q ?? '').replace(/^fmt3:/, '');

/** Aussagen einer zusammengeführten Methode (`fmt3.aus`) gehören nicht zur Zielmethode selbst. */
const eigen = (a: Aussage4): boolean => !suchkernTeil(a)?.aus;

/** Lernhandlungen der Katalogvariante: F03 des Profils (aktiv und Vorschlag), dann die feinen Lernhandlungen 3.2.6. */
export function handlungenAusProfil(p: Profil): string[] {
  const aus = p.aussagen.filter((a) => a.facette === 'performance.action' && eigen(a) && typeof a.wert === 'string').map((a) => a.wert as string);
  const fein = suchkernKuration(p).ki?.suche_3_2_6?.feine_lernhandlungen ?? [];
  return [...new Set([...aus, ...fein])];
}

/** Die FMT-3-Merkmale (b) eines Profils: jede eigene Aussage mit FMT-3-Merkmal, mit ihrem FMT-3-Status. */
function merkmaleAusAussagen(p: Profil, pruefung: string | undefined): Aussage[] {
  const out: Aussage[] = [];
  for (const a of p.aussagen) {
    const f = suchkernTeil(a);
    if (!f?.merkmal || f.aus) continue;
    const status = (f.status ?? 'vorschlag') as AussageStatus;
    const quelle = ohnePraefix(a.quelle);
    const m: Aussage = { merkmal: f.merkmal, wert: a.wert as Aussage['wert'], rolle: (a.rolle ?? 'angebot') as Rolle3, review: 'unreviewed', status, quelle };
    if (a.kraft === 'hart') m.kraft = 'hart';
    if (status === 'ki_geprueft' && pruefung) m.pruefung = pruefung;
    if (pruefung && (status === 'setzung (Pilot)' || status === 'vorschlag' || quelle.startsWith('ki_ergaenzung_'))) m.ki_bestaetigt = pruefung;
    out.push(m);
  }
  return out;
}

/** Ein Eintrag aus `komposition.erzeugt` ohne die Herkunftsangaben der Migration (`stand`, `quelle`). */
const ohneHerkunft = ({ stand: _s, quelle: _q, ...rest }: Obj): Obj => rest;

/**
 * Werte an einen Fakt der Projektion anhängen (ergänzen, nie ersetzen), wie die KI-Kuration 3.2.3/3.2.6 den Katalog der
 * Methodendatenbank 3.2.7 ergänzt hat (dieselbe Regel liest die Suche 3.2.8 in `katalog32`).
 */
function ergaenze(v: OperativeVariante, key: string, werte: unknown[], quelle: string): void {
  const f = v.facts.find((x) => x.key === key);
  if (!f || !werte.length) return;
  const bisher = (f.value as unknown[] | null) ?? [];
  const neu = werte.filter((w) => !bisher.some((x) => JSON.stringify(x) === JSON.stringify(w)));
  if (!neu.length) return;
  f.value = [...bisher, ...neu];
  f.source_refs = [...new Set([...f.source_refs, quelle])].sort();
}

/**
 * Katalog wie in der Methodendatenbank 3.2.7: Nachweis (F30), Aufgabenrahmen Fall (F49) und Wahl der Lernenden (F17) aus
 * den KI-geprüften Merkmalen, dazu der Zweck Bewertung (Suche 3.2.6).
 */
function ergaenzeVariante(v: OperativeVariante, merkmale: Aussage[], zweckBewertung: boolean): void {
  for (const x of merkmale) {
    if (x.merkmal === 'F03' || !(x.quelle === 'ki_kuration_merkmale_3.2.3' || x.ki_bestaetigt || x.status === 'ki_geprueft')) continue;
    const w = x.wert as Obj | string;
    if (x.merkmal === 'F30' && typeof w === 'string') ergaenze(v, 'evidence_channels', [w.slice(w.indexOf('.') + 1)], 'ki_kuration_3.2.3');
    else if (x.merkmal === 'F49' && typeof w === 'object' && w && w.kind === 'context.simulated') ergaenze(v, 'methods', ['rahmen:fall'], 'ki_kuration_3.2.3');
    else if (x.merkmal === 'F17' && typeof w === 'object' && w && ((w.halter as string[] | undefined) ?? []).includes('lernende')) {
      const wahl = ({ 'decision.path': 'reihenfolge', 'decision.content': 'thema' } as Record<string, string>)[String(w.bereich)];
      if (wahl) ergaenze(v, 'choice_options', [wahl], 'ki_kuration_3.2.3');
    }
  }
  if (zweckBewertung) ergaenze(v, 'methods', ['zweck:bewertung'], 'ki_kuration_3.2.6');
}

/**
 * Kuratierte Zusätze der Pilotvariante (FMT 3.0): Bedingungen ohne Geltung nur, wenn die Projektion Schlüssel und Operator
 * nicht schon setzt (dann gilt der heutige Wert), Bedingungen mit Geltung (Phase) immer; Faktwerte werden angehängt, Fakten
 * mit Geltung übernommen, und Bedingungen der Projektion bekommen die Geltung der Pilotvariante.
 */
function pilotZusaetze(v: OperativeVariante, z: SuchkernKuration['pilot_operativ']): void {
  if (!z) return;
  for (const r of z.bedingungen ?? []) {
    const mitGeltung = Object.keys(r.scope ?? {}).length > 0;
    if (!mitGeltung && v.requirements.some((x) => x.key === r.key && x.operator === r.operator)) continue;
    v.requirements.push({ ...r });
  }
  for (const [key, werte] of Object.entries(z.fakten ?? {})) ergaenze(v, key, werte, 'pilot_3.0');
  for (const g of z.geltung ?? [])
    for (const r of v.requirements) if (r.key === g.key && r.operator === g.operator && JSON.stringify(r.expected) === JSON.stringify(g.expected)) r.scope = { ...g.scope };
  for (const f of z.fakten_mit_geltung ?? []) v.facts.push(JSON.parse(JSON.stringify(f)));
}

/** Bereich einer F17-Aussage (decision.*). */
const bereichVon = (a: Aussage): string | undefined => (a.merkmal === 'F17' ? String((a.wert as { bereich?: unknown }).bereich ?? '') : undefined);

/** Eine Methode der FMT-3-Schicht aus Profil und projiziertem Baustein. */
export function methodeAusProfil(p: Profil, b: Baustein, _facetten: Facette[] = []): Methode3 {
  const k = p.kennung;
  const kur = suchkernKuration(p);
  const ki = kur.ki;
  const pruefung = ki?.pruefung;
  const bo = b as unknown as Obj;

  const ausAussagen = merkmaleAusAussagen(p, pruefung);
  const bereicheKi = new Set(ausAussagen.map(bereichVon).filter((x): x is string => !!x));
  const abgeleitet = merkmaleAusBaustein(bo, (feld) => `fmt4:${k}#${feld}`, 'migriert').merkmale as unknown as Aussage[];
  const ausBaustein: Aussage[] = [];
  for (const a of abgeleitet) {
    const bereich = bereichVon(a);
    if (bereich !== undefined) {
      if (bereicheKi.has(bereich)) continue;
      if (pruefung) a.ki_bestaetigt = pruefung;
    }
    ausBaustein.push(a);
  }

  const komposition = p.komposition as { schritte?: (Obj & { quelle?: string })[]; erzeugt?: unknown[] } | undefined;
  const schritte = (komposition?.schritte ?? [])
    .filter((s) => String(s.quelle ?? '').startsWith('ki_'))
    .map(({ stand: _stand, ...s }) => s) as unknown as KiKuration['schritte_3_2_5'];
  const ki_kuration: KiKuration | undefined = ki
    ? {
        ...ki,
        baustein_3_2_2: ki.baustein_3_2_2
          ? {
              ...ki.baustein_3_2_2,
              ...(komposition?.erzeugt?.length ? { produziert: komposition.erzeugt.map((e) => ohneHerkunft(e as Obj)) } : {})
            }
          : null,
        schritte_3_2_5: schritte
      }
    : undefined;

  const handlungen = handlungenAusProfil(p);
  const quellen = [...new Set(p.aussagen.filter((a) => a.facette === 'performance.action' && eigen(a)).map((a) => ohnePraefix(a.quelle) || 'fmt4'))].sort();
  const variante = projektion(k, bo, handlungen, quellen.length ? quellen : [`fmt4:${k}`]) as unknown as OperativeVariante;
  const merkmale = [...ausAussagen.filter((a) => a.merkmal === 'F03'), ...ausBaustein, ...ausAussagen.filter((a) => a.merkmal !== 'F03')];
  ergaenzeVariante(variante, merkmale, ki?.suche_3_2_6?.zweck_bewertung === true);
  pilotZusaetze(variante, kur.pilot_operativ);
  // Bekannt ohne Lernhandlung (KI-Prüfung 3.2.7, etwa Gruppenbildung): der Katalog führt die Tätigkeit als bekannt leer.
  const kiHandlungen = (ki?.baustein_3_2_2 as { handlungen?: unknown } | null | undefined)?.handlungen;
  if (!handlungen.length && Array.isArray(kiHandlungen) && kiHandlungen.length === 0 && !variante.facts.some((f) => f.key === 'actions'))
    variante.facts.unshift({ key: 'actions', value: [], scope: {}, state: 'known', review: 'unreviewed', source_refs: [pruefung ?? 'ki_pruefung_3.2.7'], coverage: 'complete' } as never);

  const evidenz = ((p.evidenz as (Obj & { fmt3?: Obj })[] | undefined) ?? []).map(
    (e) => ({ grad: e.grad, befund: e.befund, geltung: e.geltung, quelle: e.quelle, ...(e.fmt3 ?? {}) }) as unknown as Evidenz3
  );
  const besch = (p.beschreibung ?? {}) as { kurz?: string; kurzbeschreibung?: string };
  const abgeloest = (p.provenienz as { fmt3_abgeloest?: AbgeloesteAussage[] } | undefined)?.fmt3_abgeloest;

  return {
    kennung: k,
    name: p.name,
    alternativnamen: [...(p.alternativnamen ?? [])],
    kurzbeschreibung: besch.kurz ?? besch.kurzbeschreibung ?? '',
    status_2_1: String(p.status ?? ''),
    suchfaehig: kur.suchfaehig_3x ?? 'nein',
    korrekturen: kur.korrekturen ?? [],
    zusammenfuehrung: kur.zusammenfuehrung ?? null,
    merkmale,
    vorschlaege_2_2: kur.vorschlaege_2_2 ?? null,
    evidenz,
    operativ: [variante],
    kuration_offen: kur.offen ?? [],
    komposition: {
      konstitutiv: kur.komposition?.konstitutiv ?? [],
      kernkomponenten_vorschlag: kur.komposition?.kernkomponenten_vorschlag ?? [],
      plaetze: kur.komposition?.plaetze ?? [],
      rahmen: kur.komposition?.rahmen ?? null,
      schritte_2_1: [...(b.durchfuehrung ?? [])],
      variantennamen_2_1: kur.komposition?.variantennamen_2_1 ?? []
    },
    ...(ki_kuration ? { ki_kuration } : {}),
    ...(abgeloest?.length ? { abgeloeste_merkmale: abgeloest } : {}),
    ...(kur.suchnamen?.length ? { suchnamen: [...kur.suchnamen] } : {})
  };
}

/** Typisierung 3.2.9 aus den Aussagen `method.class`, `method.purpose` (nach Rang) und `method.action_level`. */
export function typisierungAusProfil(p: Profil): Typisierung3 | undefined {
  const von = (f: string) => p.aussagen.filter((a) => a.facette === f && typeof a.wert === 'string');
  const klasse = von('method.class')[0];
  if (!klasse) return undefined;
  const zwecke = von('method.purpose').sort((a, b) => Number(a.rang ?? 99) - Number(b.rang ?? 99));
  const ebene = von('method.action_level')[0];
  const belegZweck = zwecke.map((z) => String(z.beleg ?? '')).find((x) => x.startsWith('zweck_quelle:'));
  const kur = suchkernKuration(p);
  const ki = kur.ki;
  const dauer = (ki?.baustein_3_2_2 as { dauer?: { typisch?: number } } | null | undefined)?.dauer?.typisch;
  const t = kur.typisierung ?? {};
  return {
    kennung: p.kennung,
    name: p.name,
    klasse: klasse.wert as string,
    ...(klasse.beleg ? { klasse_grund: String(klasse.beleg) } : {}),
    zwecke: zwecke.map((z) => z.wert as string),
    zweck_quelle: belegZweck ? belegZweck.slice('zweck_quelle:'.length).trim() : '',
    zweck_gruende: {},
    ebene: (ebene?.wert as string) ?? '',
    dauer_typisch_min: dauer ?? null,
    ansatz: null,
    pattern: klasse.wert === 'klasse.geruest',
    probleme: [],
    // Aus kuration.fmt3.typisierung: Ablaufansatz, Muster, Probleme, Gründe, Nachprüfung, Dauer (Nachtrag aus dem Archiv).
    ...t,
    // Freigegeben, sobald die Klasse aktiv ist (Typisierungsprüfung 2026-12-11); sonst KI-Vorschlag.
    ...(klasse.stand === 'aktiv'
      ? { review: String(klasse.review ?? 'freigegeben'), status: 'freigegeben', ...(klasse.freigegeben ? { freigegeben: String(klasse.freigegeben) } : {}) }
      : { review: 'unreviewed', status: 'ki_vorschlag' }),
    quelle: 'ki_typisierung_3.2.9'
  } as Typisierung3;
}

export interface ProfilQuellen {
  statisch: SuchkernStatisch;
  profile: Profil[];
  bausteine: ReadonlyArray<Baustein>;
  facetten: Facette[];
  weiterleitungen: Record<string, string>;
}

/**
 * Engine-Daten der FMT-3-Schicht aus den Profilen: Methoden in der Reihenfolge der Profile (nach Kennung), Typisierung
 * je Methode mit einer Aussage `method.class`. Jedes Profil braucht seinen Baustein.
 */
export function suchkernDatenAusProfilen(q: ProfilQuellen): SuchkernData {
  const { typVokabulare, ...statisch } = q.statisch;
  const bausteine = new Map(q.bausteine.map((b) => [b.kennung, b]));
  const profile = [...q.profile].sort((a, b) => (a.kennung < b.kennung ? -1 : a.kennung > b.kennung ? 1 : 0));
  const methoden: Methode3[] = [];
  const typ: Record<string, Typisierung3> = {};
  for (const p of profile) {
    if (Object.hasOwn(q.weiterleitungen, p.kennung)) throw new Error(`FMT 3: Profil ${p.kennung} steht in weiterleitungen.json`);
    const b = bausteine.get(p.kennung);
    if (!b) throw new Error(`FMT 3: Baustein ${p.kennung} zum Profil fehlt (node scripts/fmt4/projektion.mjs)`);
    methoden.push(methodeAusProfil(p, b, q.facetten));
    const t = typisierungAusProfil(p);
    if (t) typ[p.kennung] = t;
  }
  const typisierung: TypisierungDaten = { ...TYPISIERUNG_STAND, ...typVokabulare, methoden: typ };
  return { ...statisch, methoden, typisierung };
}
