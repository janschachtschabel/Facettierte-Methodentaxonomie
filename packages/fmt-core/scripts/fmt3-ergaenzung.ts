/**
 * Ergänzungen der Methodendatenbank: neue Methoden, die die App nach der Lieferung 3.2.7 aufnimmt.
 *
 * Aus einem Entwurf je Methode (2.x-Baustein, KI-Teil, Typisierung) entstehen
 * - `data/bausteine/<kennung>.json` (der Baustein wie im Bestand),
 * - `data/fmt3/ergaenzungen/methoden/<kennung>.json` (Eintrag im Modell FMT 3, Format der gelieferten Methodendateien),
 * - Einträge in `data/fmt3/typisierung/typisierung_3.2.9.json`,
 * - die Reihenfolge in `data/fmt3/ergaenzungen/ergaenzungen.json`.
 *
 * Die gelieferte Methodendatenbank bleibt unverändert (Prüfsumme). Die Regeln der Abbildung Baustein → Merkmale und
 * Suchprojektion sind die der Referenz (`fmt30/daten/methodendatenbank30.py`, Funktionen `baue` und
 * `operativ_allgemein`, und `migration/methodendatenbank_30_zu_31.py`), hier mit Status `abgeleitet` und der Quelle
 * `app-ergaenzung@<stand>:<kennung>.json#<feld>`. Lernhandlung, Schritte und die übrigen KI-Merkmale kommen aus dem
 * Entwurf (von einer KI verfasst, von einer zweiten KI geprüft, keine Fachperson): Status `ki_geprueft`, alles `unreviewed`.
 *
 * Aufruf: npx tsx packages/fmt-core/scripts/fmt3-ergaenzung.ts <entwurf-ordner> [dataDir]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KI_ROLLE, merkmaleAusBaustein, projektion, richtung } from '../src/fmt3/aus-baustein.js';

export { KI_ROLLE, merkmaleAusBaustein, projektion, richtung };

const liste = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : v == null ? [] : [v as string]);
const pyStr = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export const STAND = '2026-12-04';
export const KI_QUELLE = `ki_ergaenzung_${STAND}`;
export const KI_PRUEFUNG = `ki_pruefung_${STAND}`;
export const PRUEFER = 'KI (keine Fachperson, K-3)';

type Obj = Record<string, unknown>;
type Aussage = Obj & { merkmal: string; wert: unknown; rolle: string; review: 'unreviewed'; status: string; quelle: string };

export interface Entwurf {
  kennung: string;
  baustein: Obj & { kennung: string; name: string };
  ki: {
    handlungen: string[];
    braucht?: string[];
    sozialform?: string[];
    gruppe?: { min: number; max: number };
    dauer?: { min: number; typisch: number };
    ressourcen?: Obj;
    granularitaet: string;
    gruppierung?: Obj;
    produziert?: unknown[];
    schritte: { nr: number; text: string; akteur: string; handlungen: string[]; afb: number }[];
    merkmale: { merkmal: string; wert: unknown }[];
    suche?: { zweck_bewertung: boolean; feine_lernhandlungen: string[] };
  };
  typisierung: {
    klasse: string;
    klasse_grund: string;
    zwecke: string[];
    zweck_grund: string;
    ebene: string;
    dauer_typisch_min?: number;
    ansatz: string | null;
  };
}

/** Werte an einen Fakt anhängen, den `projektion` angelegt hat (anders als `ergaenze` der Suche 3.2.8 legt sie keinen neuen an). */
function ergaenze(v: Obj, key: string, werte: unknown[], quelle: string): void {
  if (!werte.length) return;
  const facts = v.facts as Obj[];
  const f = facts.find((x) => x.key === key);
  if (!f) throw new Error(`Fakt ${key} fehlt in der Projektion`);
  const bisher = (f.value as unknown[]) ?? [];
  const neu = werte.filter((w) => !bisher.some((x) => JSON.stringify(x) === JSON.stringify(w)));
  if (neu.length) {
    f.value = [...bisher, ...neu];
    f.source_refs = [...new Set([...(f.source_refs as string[]), quelle])].sort(pyStr);
  }
}

/** Der Eintrag im Modell FMT 3 zu einem Entwurf. */
export function methodeAusEntwurf(e: Entwurf): Obj {
  const k = e.kennung;
  const b = e.baustein;
  const quelle = (feld: string) => `app-ergaenzung@${STAND}:${k}.json#${feld}`;
  const { merkmale: abgeleitet, offen } = merkmaleAusBaustein(b, quelle);
  // Die KI-Prüfung hat die abgeleitete Steuerung mitgeprüft (wie ki_bestaetigt im Bestand); die Suche liest F17 nur so.
  for (const a of abgeleitet) if (a.merkmal === 'F17') a.ki_bestaetigt = KI_PRUEFUNG;
  const ki = (merkmal: string, wert: unknown, rolle: string): Aussage => ({
    merkmal, wert, rolle, review: 'unreviewed', status: 'ki_geprueft', quelle: KI_QUELLE, pruefung: KI_PRUEFUNG, ki_bestaetigt: KI_PRUEFUNG
  });
  const handlungen = [...new Set(e.ki.handlungen)];
  const kiMerkmale = e.ki.merkmale.map((x) => ki(x.merkmal, x.wert, KI_ROLLE[x.merkmal]));
  const merkmale = [...abgeleitet, ...handlungen.map((h) => ki('F03', h, 'angebot')), ...kiMerkmale];

  const variante = projektion(k, b, handlungen, [KI_QUELLE]);
  for (const x of kiMerkmale) {
    const w = x.wert as Obj | string;
    if (x.merkmal === 'F30' && typeof w === 'string') ergaenze(variante, 'evidence_channels', [w.slice(w.indexOf('.') + 1)], KI_QUELLE);
    else if (x.merkmal === 'F49' && typeof w === 'object' && w.kind === 'context.simulated') ergaenze(variante, 'methods', ['rahmen:fall'], KI_QUELLE);
  }
  for (const a of abgeleitet.filter((x) => x.merkmal === 'F17')) {
    const w = a.wert as { bereich: string; halter: string[] };
    const wahl = ({ 'decision.path': 'reihenfolge', 'decision.content': 'thema' } as Record<string, string>)[w.bereich];
    if (wahl && w.halter.includes('lernende')) ergaenze(variante, 'choice_options', [wahl], KI_QUELLE);
  }
  if (e.ki.suche?.zweck_bewertung) ergaenze(variante, 'methods', ['zweck:bewertung'], KI_QUELLE);

  const evidenz = liste(b.evidenz as never).map((x) => {
    const ev = x as unknown as Obj;
    return { grad: ev.grad, befund: ev.befund, geltung: ev.geltung, quelle: ev.quelle, richtung_vorschlag: richtung(String(ev.befund ?? '')), review: 'unreviewed' };
  });
  const kurationOffen = [
    `Neu aufgenommen am ${STAND}: Beschreibung von einer KI verfasst und von einer zweiten KI geprüft, fachlich noch nicht geprüft`,
    ...offen,
    ...(evidenz.length ? ['Evidenz: Richtung, Vergleich und Geltung prüfen (Q-K06)'] : []),
    'Komposition: konstitutive Felder sowie verbrauchte und erzeugte Artefakte (F36) festlegen'
  ];
  const baustein322: Obj = {
    handlungen,
    braucht: e.ki.braucht ?? [],
    sozialform: e.ki.sozialform ?? [],
    gruppe: e.ki.gruppe ?? { min: b.gruppeMin, max: b.gruppeMax },
    dauer: e.ki.dauer ?? { min: b.dauerMin, typisch: b.dauerMax },
    ...(e.ki.ressourcen && Object.keys(e.ki.ressourcen).length ? { ressourcen: e.ki.ressourcen } : {}),
    granularitaet: e.ki.granularitaet,
    ...(e.ki.gruppierung ? { gruppierung: e.ki.gruppierung } : {}),
    ...(e.ki.produziert?.length ? { produziert: e.ki.produziert } : {})
  };
  return {
    kennung: k,
    name: b.name,
    alternativnamen: liste(b.alternativname),
    kurzbeschreibung: b.kurzbeschreibung,
    status_2_1: b.status,
    suchfaehig: 'nein',
    korrekturen: [],
    zusammenfuehrung: null,
    merkmale,
    vorschlaege_2_2: null,
    evidenz,
    operativ: [variante],
    kuration_offen: kurationOffen,
    komposition: {
      konstitutiv: [],
      kernkomponenten_vorschlag: (liste(b.kernkomponente as never) as unknown as Obj[]).map((x) => ({ ...x, review: 'unreviewed' })),
      plaetze: [],
      rahmen: null,
      schritte_2_1: liste(b.durchfuehrung),
      variantennamen_2_1: liste(b.variante)
    },
    ki_kuration: {
      status: 'ki_geprueft',
      review: 'unreviewed',
      pruefung: KI_PRUEFUNG,
      pruefer: PRUEFER,
      baustein_3_2_2: baustein322,
      schritte_3_2_5: e.ki.schritte.map((s) => ({ ...s, review: 'unreviewed', quelle: KI_QUELLE })),
      suche_3_2_6: e.ki.suche ?? { zweck_bewertung: false, feine_lernhandlungen: [] }
    },
    ergaenzung: {
      stand: STAND,
      grund: 'Fehlte im Katalog (Abgleich mit einer Methodenliste von 500 Begriffen); Aufnahme entschieden von Jan Schachtschabel am 2026-12-04',
      verfasst: 'KI (keine Fachperson)',
      pruefung: KI_PRUEFUNG
    }
  };
}

/** Eintrag der Typisierung 3.2.9 zu einem Entwurf. */
export function typisierungAusEntwurf(e: Entwurf): Obj {
  const t = e.typisierung;
  return {
    kennung: e.kennung,
    name: e.baustein.name,
    klasse: t.klasse,
    klasse_grund: t.klasse_grund,
    zwecke: t.zwecke,
    zweck_quelle: 'ergaenzung',
    // Die Begründung im Entwurf gilt für alle Zwecke zusammen.
    zweck_gruende: Object.fromEntries(t.zwecke.map((z) => [z, [t.zweck_grund]])),
    ebene: t.ebene,
    dauer_typisch_min: t.dauer_typisch_min ?? e.ki.dauer?.typisch ?? null,
    ansatz: t.ansatz,
    pattern: false,
    probleme: [],
    review: 'unreviewed',
    status: 'ki_vorschlag',
    quelle: KI_QUELLE
  };
}

const json = (x: unknown) => JSON.stringify(x, null, 2) + '\n';

/** Schreibt alles aus dem Entwurfsordner nach `dataDir`; gibt die Kennungen in Reihenfolge zurück. */
export function schreibeErgaenzungen(entwurfOrdner: string, dataDir: string): string[] {
  const entwuerfe = fs
    .readdirSync(entwurfOrdner)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(entwurfOrdner, f), 'utf8')) as Entwurf);
  const ziel = path.join(dataDir, 'fmt3', 'ergaenzungen');
  fs.mkdirSync(path.join(ziel, 'methoden'), { recursive: true });
  const typPfad = path.join(dataDir, 'fmt3', 'typisierung', 'typisierung_3.2.9.json');
  const typ = JSON.parse(fs.readFileSync(typPfad, 'utf8')) as { methoden: Record<string, Obj> };
  const listePfad = path.join(ziel, 'ergaenzungen.json');
  const bisher = fs.existsSync(listePfad) ? ((JSON.parse(fs.readFileSync(listePfad, 'utf8')) as { reihenfolge: string[] }).reihenfolge ?? []) : [];
  const geliefert = new Set(
    (JSON.parse(fs.readFileSync(path.join(dataDir, 'fmt3', 'methodendatenbank.kopf.json'), 'utf8')) as { reihenfolge: string[] }).reihenfolge
  );
  // Erst alles prüfen, dann schreiben: ein Fehler lässt die Daten unverändert.
  for (const e of entwuerfe) {
    if (geliefert.has(e.kennung)) throw new Error(`${e.kennung} gehört zur gelieferten Datenbank`);
    if (!bisher.includes(e.kennung) && fs.existsSync(path.join(dataDir, 'bausteine', `${e.kennung}.json`)))
      throw new Error(`${e.kennung}: Baustein besteht schon und ist keine Ergänzung`);
    methodeAusEntwurf(e);
  }
  for (const e of entwuerfe) {
    fs.writeFileSync(path.join(dataDir, 'bausteine', `${e.kennung}.json`), json(e.baustein));
    fs.writeFileSync(path.join(ziel, 'methoden', `${e.kennung}.json`), json(methodeAusEntwurf(e)));
    typ.methoden[e.kennung] = typisierungAusEntwurf(e);
  }
  fs.writeFileSync(typPfad, JSON.stringify(typ, null, 1) + '\n');
  // Frühere Ergänzungen bleiben; neue kommen hinten dazu.
  const reihenfolge = [...bisher, ...entwuerfe.map((e) => e.kennung).filter((k) => !bisher.includes(k))];
  fs.writeFileSync(
    path.join(ziel, 'ergaenzungen.json'),
    json({
      id: 'fmt-methodendatenbank-ergaenzungen',
      stand: STAND,
      bedeutung:
        'Methoden, die die App nach der Lieferung der Methodendatenbank 3.2.7 aufgenommen hat. Format wie data/fmt3/methoden; ' +
        'die gelieferte Datenbank bleibt unverändert. Beschreibung von einer KI verfasst und von einer zweiten KI geprüft, alles ungeprüft (unreviewed).',
      erzeugt_mit: 'packages/fmt-core/scripts/fmt3-ergaenzung.ts',
      reihenfolge
    })
  );
  return reihenfolge;
}

const istHaupt = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (istHaupt) {
  const [entwurf, data] = process.argv.slice(2);
  if (!entwurf) throw new Error('Aufruf: fmt3-ergaenzung.ts <entwurf-ordner> [dataDir]');
  const dataDir = data ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data');
  console.log(schreibeErgaenzungen(entwurf, dataDir).join('\n'));
}
