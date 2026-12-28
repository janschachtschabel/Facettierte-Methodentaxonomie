/**
 * Gemeinsame Bausteine der MCP-Werkzeuge: Kernfelder ohne Enum-Listen, das Objekt `facetten` und `normalisiereAnfrage`,
 * die Anfragefelder, Facetten-IDs und Werkzeug-Argumente prüft und Bezeichnungen in Codes übersetzt. Unbekannte Werte
 * werden mit den nächsten Treffern des Vokabulardiensts gemeldet, nicht mit der ganzen Werteliste.
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { ZAHL_GRENZEN, type ZahlGrenze } from '@fmt/core';
import type { CatalogStore } from '../catalog-store.js';
import type { ServerConfig } from '../config.js';
import { erlaubteCodes, labelZuCode, zahlenFehler } from '../eingaben.js';
import { MAX_TEXT_CHARS } from '../routes/validation.js';

/** Log des MCP-Servers (pino-artig: Objekt zuerst); bei HTTP das Anfrage-Log, bei stdio stderr. */
export interface McpLog {
  error: (obj: Record<string, unknown>, msg?: string) => void;
}

/** Was jedes Werkzeug zum Registrieren bekommt. */
export interface WerkzeugKontext {
  server: McpServer;
  store: CatalogStore;
  config: ServerConfig;
  log?: McpLog;
  /** Weitere Argumente je Werkzeug (nicht im Schema gelistet); describe_vocabulary({ feld: <Werkzeug> }) nennt sie. */
  argumente: Map<string, Record<string, z.ZodTypeAny>>;
}

// ------------------------------------------------------------------ Antworten

/** Kompaktes JSON: Einrückung macht die Antwort ein Viertel größer und sagt einem Modell nichts. */
export const textResult = (obj: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(obj) }] });
/** Fehler tragen isError, damit ein Client sie ohne Lesen des Texts erkennt. */
export const fehlerResult = (obj: Record<string, unknown>) => ({ ...textResult(obj), isError: true });
export const errorResult = (fehler: string) => fehlerResult({ fehler });

// ------------------------------------------------------------------ Schemas

const WERTE = 'Code, Bezeichnung oder URI; Werte: describe_vocabulary';
const wort = z.string().max(200);

/** Die sechs Kernfelder, in allen Planungswerkzeugen gleich und ohne Enum-Listen; je ein Wert (die Suche: kernfelderSuche). */
export const kernfelder = {
  bildungsstufe: wort.optional().describe(WERTE),
  fachbereich: wort.optional().describe(WERTE),
  zeitMin: z.number().int().optional().describe('Minuten'),
  gruppe: z.number().int().optional().describe('Anzahl der Lernenden'),
  raum: wort.optional().describe(WERTE),
  maxTechnik: wort.optional().describe(WERTE)
};
export const KERNFELDER = Object.keys(kernfelder);
/** Kernfelder der Suche: fachbereich nimmt auch eine Liste (Methoden eines der Bereiche). */
export const kernfelderSuche = { ...kernfelder, fachbereich: z.union([wort, z.array(wort).max(20)]).optional().describe(`${WERTE}; auch Liste`) };

/** Alle weiteren Angaben: Schlüssel Anfragefeld oder Facetten-ID, Wert Code, Bezeichnung, Zahl, Ja/Nein oder Liste. */
export const facetten = z
  .record(z.string().max(80), z.union([z.string().max(MAX_TEXT_CHARS), z.number(), z.boolean(), z.array(z.string().max(200)).max(50)]))
  .optional()
  .describe('Weitere Angaben: Anfragefeld oder Facetten-ID → Wert(e), z. B. {"zielart":"konzepte"}; Liste: describe_vocabulary');

/** Freier Text außerhalb des Schemas (z. B. fach), begrenzt wie bei REST. */
export const freierText = z.string().max(MAX_TEXT_CHARS);
/** Ganze Zahl außerhalb des Schemas; eine Zahl als Text („30“) zählt wie bei REST-Abfrageparametern. */
export const ganzeZahl = (min: number, max = 100000) =>
  z.preprocess((v) => (typeof v === 'string' && /^\s*\d+\s*$/.test(v) ? Number(v) : v), z.number().int().min(min).max(max));

export const text = (beschreibung = 'Anfrage in eigenen Worten') => z.string().max(MAX_TEXT_CHARS).describe(beschreibung);

/** Lerngruppen (keine einzelnen Lernenden), wie Plan und Anpassung sie lesen. */
export const teilgruppe = z
  .object({
    id: z.string().max(MAX_TEXT_CHARS),
    label: z.string().max(MAX_TEXT_CHARS),
    count: z.number().int().min(1).optional(),
    personaId: z.string().max(MAX_TEXT_CHARS).optional(),
    profile: z.string().max(MAX_TEXT_CHARS).optional(),
    text: z.string().max(MAX_TEXT_CHARS).optional(),
    selectedValues: z.record(z.string().max(MAX_TEXT_CHARS), z.string().max(MAX_TEXT_CHARS)).optional(),
    genannt: z.array(z.string().max(MAX_TEXT_CHARS)).max(50).optional(),
    ohneSchrift: z.array(z.enum(['lesen', 'schreiben'])).max(2).optional(),
    ohneBewegung: z.boolean().optional()
  })
  .describe('Gruppe mit id ("regel" = Regelgruppe), label, count und Merkmalen');
export const teilgruppen = z
  .array(teilgruppe)
  .max(20)
  .optional()
  .describe('Teilgruppen mit Anzahl und Merkmalen; Merkmale: describe_vocabulary feld "differenzierung"');

export const plan = z.record(z.string().max(MAX_TEXT_CHARS), z.unknown());

/** Ein Werkzeug mit Kernfeldern und weiteren Argumenten auf oberster Ebene (die normalisiereAnfrage prüft). */
export const offen = <T extends z.ZodRawShape>(shape: T) => z.looseObject(shape);

// ------------------------------------------------------------------ Normalisierung

export interface Uebersetzung {
  feld: string;
  eingabe: unknown;
  code: string | string[];
}
export interface Normalfehler {
  fehler: string;
  feld: string;
  eingabe: unknown;
  vorschlaege: Array<{ code: string; label: string }>;
}
export interface NormalOptionen {
  /** Argumente des Werkzeugs außerhalb der Anfrage, mit zod geprüft und nicht übersetzt. */
  eigene?: Record<string, z.ZodTypeAny>;
  /** Weitere Felder des Werkzeugs (z. B. Suchfilter): Schlüssel → erlaubte Codes, oder ein zod-Typ für freie Werte. */
  zusatz?: Record<string, readonly string[] | z.ZodTypeAny>;
  /** Schlüssel, die das Werkzeug selbst schon gelesen hat (werden übergangen). */
  ohne?: readonly string[];
  /** Codefelder mit einem Wert, die hier auch eine Liste nehmen (z. B. fachbereich in der Suche). */
  liste?: readonly string[];
}
export interface Normalisiert {
  anfrage: Record<string, unknown>;
  eigene: Record<string, unknown>;
  uebersetzt: Uebersetzung[];
  /** Hinweise, z. B. ein Feld oben und in facetten mit verschiedenen Werten (der Wert oben gilt). */
  hinweise: string[];
}

const kompakt = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '');

function abstand(a: string, b: string): number {
  let vorher = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const jetzt = [i];
    for (let j = 1; j <= b.length; j++) jetzt[j] = Math.min(vorher[j] + 1, jetzt[j - 1] + 1, vorher[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    vorher = jetzt;
  }
  return vorher[b.length];
}

/** Die bis zu n ähnlichsten Namen (für unbekannte Schlüssel und Kennungen). */
export function aehnlichste(eingabe: string, namen: Iterable<string>, n = 3): string[] {
  const e = kompakt(eingabe);
  return [...new Set(namen)]
    .map((name) => {
      const k = kompakt(name);
      const punkte = k.includes(e) || e.includes(k) ? 0.9 : 1 - abstand(e, k) / Math.max(e.length, k.length, 1);
      return { name, punkte };
    })
    .filter((x) => x.punkte >= 0.5)
    .sort((a, b) => b.punkte - a.punkte)
    .slice(0, n)
    .map((x) => x.name);
}

/** Anfragefeld zu einem Schlüssel: das Feld selbst, `lernort` (früherer Name von raum) oder eine Facetten-ID des Anfragevertrags. */
export function feldZu(store: CatalogStore, schluessel: string): string | undefined {
  if (store.matcher.felder().some((f) => f.feld === schluessel)) return schluessel;
  if (schluessel === 'lernort') return 'raum';
  return store.fmt4.anfragevertrag.find((a) => a.facette === schluessel)?.feld;
}

/** Erlaubte Codes eines Anfragefelds: aus der Feldliste des Kerns, sonst aus dem Vokabular des Felds (z. B. handlung). */
function codesVon(store: CatalogStore, feld: string): string[] | undefined {
  const f = store.matcher.felder().find((x) => x.feld === feld);
  if (f?.typ === 'integer' || f?.typ === 'boolean') return undefined;
  if (f?.typ === 'string' && !['handlung', 'handlung2'].includes(feld)) return undefined;
  return erlaubteCodes(store, feld) ?? store.vokabular.vokabular(feld)?.werte.map((w) => w.code);
}

type Ergebnis<T> = { ok: T } | { fehler: Normalfehler };

/**
 * Ein Wert eines Codefelds als Code: Code, Bezeichnung, altLabel, Konzept-URI (labelZuCode) oder ein Begriff, den die
 * Begriffsauflösung eindeutig auflöst („Klasse 7“ → sek1). Eine Eingabe, die nur wie ein verschriebener Code aussieht
 * („sek 1“), ist ein Fehler mit Vorschlägen, damit Tippfehler nicht still übersetzt werden.
 */
function zuCode(store: CatalogStore, feld: string, erlaubt: readonly string[], v: unknown, vokabularFeld = feld): Ergebnis<string | string[]> {
  const s = typeof v === 'number' ? String(v) : v;
  if (typeof s !== 'string') return { fehler: { fehler: `Feld „${feld}“: erwartet wird ein Code oder eine Bezeichnung.`, feld, eingabe: v, vorschlaege: [] } };
  if (erlaubt.includes(s)) return { ok: s };
  const kleine = erlaubt.find((c) => c.toLowerCase() === s.trim().toLowerCase());
  if (kleine) return { ok: kleine };
  const c = labelZuCode(store, vokabularFeld, s);
  if (typeof c === 'string' && erlaubt.includes(c)) return { ok: c };
  const wieCode = erlaubt.some((code) => kompakt(code) === kompakt(s));
  if (!wieCode) {
    const a = store.begriffe.aufloesen([{ begriff: s, feld: vokabularFeld }])[0];
    if (a?.status === 'eindeutig') {
      const werte = [...new Set(a.kandidaten.flatMap((k) => [k.wert].flat()))].filter((x): x is string => typeof x === 'string');
      if (werte.length && werte.every((w) => erlaubt.includes(w))) return { ok: werte.length === 1 ? werte[0] : werte };
    }
  }
  return {
    fehler: {
      fehler: `Feld „${feld}“: unbekannter Wert „${s}“.`,
      feld,
      eingabe: v,
      vorschlaege: store.vokabular.naechste(vokabularFeld, s, 3)
    }
  };
}

/** Werte eines Codefelds (einzeln oder Liste) als Codes; die Form der Eingabe bleibt, Listen werden flach. */
function codesAus(store: CatalogStore, feld: string, erlaubt: readonly string[], v: unknown, uebersetzt: Uebersetzung[], vokabularFeld = feld): Ergebnis<unknown> {
  const liste = Array.isArray(v);
  const out: string[] = [];
  for (const x of liste ? v : [v]) {
    const r = zuCode(store, feld, erlaubt, x, vokabularFeld);
    if ('fehler' in r) return r;
    if (r.ok !== x) uebersetzt.push({ feld: vokabularFeld, eingabe: x, code: r.ok });
    out.push(...[r.ok].flat());
  }
  return { ok: liste || out.length > 1 ? out : out[0] };
}

function zahlAus(feld: string, v: unknown): Ergebnis<unknown> {
  const n = typeof v === 'string' && /^\s*\d+\s*$/.test(v) ? Number(v) : v;
  const grenze: ZahlGrenze = (ZAHL_GRENZEN as Record<string, ZahlGrenze>)[feld] ?? { min: 0 };
  const bad = zahlenFehler({ [feld]: n }, { [feld]: grenze });
  return bad ? { fehler: { fehler: bad.fehler, feld, eingabe: v, vorschlaege: [] } } : { ok: n };
}

/** Freie Werte eines Anfragefelds ohne Werteliste: Text (thema, einheit) oder Kennungen (bevorzugt). */
function freiAus(feld: string, typ: string | undefined, v: unknown): Ergebnis<unknown> {
  const textOk = (x: unknown) => typeof x === 'string';
  if (typ === 'object')
    return v && typeof v === 'object' && !Array.isArray(v)
      ? { ok: v }
      : { fehler: { fehler: `Feld „${feld}“: erwartet wird ein Objekt {Merkmal: Wert oder Liste von Werten}.`, feld, eingabe: v, vorschlaege: [] } };
  const ok = typ === 'codes' ? textOk(v) || (Array.isArray(v) && v.length <= 50 && v.every(textOk)) : textOk(v);
  if (ok) return { ok: v };
  const erwartet = typ === 'codes' ? 'ein Text oder eine Liste von Texten' : 'ein Text';
  return { fehler: { fehler: `Feld „${feld}“: erwartet wird ${erwartet}.`, feld, eingabe: v, vorschlaege: [] } };
}

/** Prüft einen Wert mit zod; der Fehler nennt das Feld (und den Pfad darin). */
function zodAus(schluessel: string, typ: z.ZodTypeAny, wert: unknown): Ergebnis<unknown> {
  const r = typ.safeParse(wert);
  if (r.success) return { ok: r.data };
  const issue = r.error.issues[0];
  const pfad = [schluessel, ...(issue?.path ?? [])].join('.');
  return { fehler: { fehler: `Feld „${pfad}“: ${issue?.message ?? 'ungültig'}`, feld: schluessel, eingabe: wert, vorschlaege: [] } };
}

function jaNeinAus(feld: string, v: unknown): Ergebnis<unknown> {
  if (typeof v === 'boolean') return { ok: v };
  if (v === 'true' || v === 'false') return { ok: v === 'true' };
  return { fehler: { fehler: `Feld „${feld}“: erwartet wird true oder false.`, feld, eingabe: v, vorschlaege: [] } };
}

/**
 * Prüft und übersetzt die Angaben eines Werkzeugaufrufs: Kernfelder und weitere Schlüssel auf oberster Ebene sowie das
 * Objekt `facetten`. Ein Schlüssel ist ein Anfragefeld, eine Facetten-ID des Anfragevertrags (wird zum Feld), ein
 * Zusatzfeld des Werkzeugs oder ein eigenes Argument (mit zod geprüft). Felder auf oberster Ebene gehen vor `facetten`.
 */
export function normalisiereAnfrage(store: CatalogStore, roh: Record<string, unknown>, opt: NormalOptionen = {}): Normalisiert | { fehler: Normalfehler } {
  const { facetten: fac, ...oben } = roh;
  if (fac != null && (typeof fac !== 'object' || Array.isArray(fac)))
    return { fehler: { fehler: 'Feld „facetten“: erwartet wird ein Objekt.', feld: 'facetten', eingabe: fac, vorschlaege: [] } };
  const eintraege = [...Object.entries((fac as Record<string, unknown>) ?? {}), ...Object.entries(oben)];
  const anfrage: Record<string, unknown> = {};
  const eigene: Record<string, unknown> = {};
  const uebersetzt: Uebersetzung[] = [];
  const hinweise: string[] = [];
  /** Woher der Wert eines Anfragefelds kam (Schlüssel und Eingabe), um einen Widerspruch zu nennen. */
  const herkunft = new Map<string, { schluessel: string; eingabe: unknown }>();
  const ausFacetten = Object.keys((fac as Record<string, unknown>) ?? {}).length;
  for (const [i, [schluessel, wert]] of eintraege.entries()) {
    const name = i < ausFacetten ? `facetten.${schluessel}` : schluessel;
    if (wert === undefined || opt.ohne?.includes(schluessel)) continue;
    // Freier Text ist wie bei REST begrenzt, auch in Feldern außerhalb des Schemas.
    if ([wert].flat().some((x) => typeof x === 'string' && x.length > MAX_TEXT_CHARS))
      return { fehler: { fehler: `Feld „${schluessel}“: höchstens ${MAX_TEXT_CHARS} Zeichen.`, feld: schluessel, eingabe: String(wert).slice(0, 80), vorschlaege: [] } };
    // Nur eigene Schlüssel: „constructor“ oder „toString“ sind keine Argumente, auch wenn ein Objekt sie erbt.
    if (opt.eigene && Object.hasOwn(opt.eigene, schluessel)) {
      const r = zodAus(schluessel, opt.eigene[schluessel], wert);
      if ('fehler' in r) return r;
      eigene[schluessel] = r.ok;
      continue;
    }
    if (opt.zusatz && Object.hasOwn(opt.zusatz, schluessel)) {
      const erlaubt = opt.zusatz[schluessel];
      if (wert === null || wert === '') {
        anfrage[schluessel] = wert;
        continue;
      }
      const r = Array.isArray(erlaubt) ? codesAus(store, schluessel, erlaubt, wert, uebersetzt) : zodAus(schluessel, erlaubt as z.ZodTypeAny, wert);
      if ('fehler' in r) return r;
      anfrage[schluessel] = r.ok;
      continue;
    }
    const feld = feldZu(store, schluessel);
    if (!feld) {
      const namen = [
        ...store.matcher.felder().map((f) => f.feld),
        ...store.fmt4.anfragevertrag.map((a) => a.facette),
        ...Object.keys(opt.zusatz ?? {}),
        ...Object.keys(opt.eigene ?? {})
      ];
      return {
        fehler: {
          fehler: `Unbekanntes Feld „${schluessel}“ (Anfragefeld oder Facetten-ID; Liste: describe_vocabulary).`,
          feld: schluessel,
          eingabe: wert,
          vorschlaege: aehnlichste(schluessel, namen).map((n) => ({ code: n, label: store.vokabular.uebersicht().anfragefelder.find((a) => a.feld === n)?.label ?? n }))
        }
      };
    }
    if (wert === null || wert === '') continue;
    const typ = store.matcher.felder().find((f) => f.feld === feld)?.typ;
    const erlaubt = codesVon(store, feld);
    const r =
      typ === 'integer'
        ? zahlAus(feld, wert)
        : typ === 'boolean'
          ? jaNeinAus(feld, wert)
          : erlaubt
            ? codesAus(store, schluessel, erlaubt, typ === 'code' && Array.isArray(wert) && wert.length === 1 ? wert[0] : wert, uebersetzt, feld)
            : freiAus(schluessel, typ, wert);
    if ('fehler' in r) return r;
    if (typ === 'code' && Array.isArray(r.ok) && !opt.liste?.includes(feld))
      return { fehler: { fehler: `Feld „${schluessel}“: nur ein Wert erlaubt.`, feld: schluessel, eingabe: wert, vorschlaege: [] } };
    // Der Kern prüft zuletzt wie bei REST (Grenzen, Schreibweisen); er sieht hier nur noch Codes.
    const bad = (feld === 'ohneSchrift' && typeof r.ok === 'boolean') || Array.isArray(r.ok) ? null : store.matcher.pruefeFeld(feld, r.ok);
    if (bad) return { fehler: { fehler: bad.fehler, feld: schluessel, eingabe: wert, vorschlaege: store.vokabular.naechste(feld, String(wert), 3) } };
    const vorher = herkunft.get(feld);
    if (vorher && feld in anfrage && JSON.stringify(anfrage[feld]) !== JSON.stringify(r.ok))
      hinweise.push(
        `Feld „${feld}“ steht zweimal mit verschiedenen Werten (${vorher.schluessel}: ${JSON.stringify(vorher.eingabe)}, ${name}: ${JSON.stringify(wert)}); es gilt ${JSON.stringify(r.ok)}.`
      );
    herkunft.set(feld, { schluessel: name, eingabe: wert });
    anfrage[feld] = r.ok;
  }
  return { anfrage, eigene, uebersetzt, hinweise };
}

/** Fehlerantwort für ein Ergebnis von normalisiereAnfrage. */
export const normalFehler = (r: { fehler: Normalfehler }) => fehlerResult({ ...r.fehler });

/**
 * `uebersetzt` nur, wenn etwas übersetzt wurde; `eingabehinweise` (z. B. ein Widerspruch zwischen Kernfeld und
 * facetten) nur, wenn es welche gibt. Eigener Name, weil manche Antworten schon `hinweise` tragen.
 */
export const mitUebersetzt = (uebersetzt: Uebersetzung[], hinweise: readonly string[] = []) => ({
  ...(uebersetzt.length ? { uebersetzt } : {}),
  ...(hinweise.length ? { eingabehinweise: [...hinweise] } : {})
});

/** Erlaubte Codes eines Felds außerhalb der Anfrage (Suchfilter, Differenzierung), wie REST sie prüft. */
export const codes = (store: CatalogStore, feld: string): string[] => erlaubteCodes(store, feld) ?? [];

/** JSON-Schema der weiteren Argumente eines Werkzeugs (für describe_vocabulary). */
export function argumenteAlsSchema(eigene: Record<string, z.ZodTypeAny>) {
  return z.toJSONSchema(z.object(eigene), { unrepresentable: 'any', io: 'input' });
}
