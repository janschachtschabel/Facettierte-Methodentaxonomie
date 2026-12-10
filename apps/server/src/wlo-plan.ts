import {
  WLO_BILDUNGSSTUFEN,
  WLO_EINORDNUNG,
  alsKachel,
  istInhaltstyp,
  sanitizeWloSearchWord,
  searchWloOer,
  type WloInhaltstyp,
  type WloKachel,
  type WloSearchParams,
  type WloSuchOptionen
} from './routes/oer.js';

/**
 * WLO-Inhalte zu einem Plan: je Phase des Ablaufs bis zu n Treffer im Kachel-Format, gesucht mit Thema, Fach und
 * Bildungsstufe des Plans. Die Materialart steuert nur die Reihenfolge (Inhaltstyp-Vorrang): zuerst die Materialrolle der
 * Methode (data/crosswalk/wlo-materialrollen.json), ohne Rolle ein Inhaltstyp aus der Bezeichnung der Phase.
 * Freiwillig (Parameter `wlo`).
 */

/** Treffer je Phase: Voreinstellung und Obergrenze. */
export const WLO_PRO_PHASE = { voreinstellung: 3, max: 6 } as const;
/** Höchstens so viele Suchen gleichzeitig. */
export const WLO_PARALLEL = 3;
/** Zeitlimit je Suche und für alle Suchen einer Antwort. */
export const WLO_ZEITLIMIT_MS = 9000;
export const WLO_GESAMT_MS = 15000;

export interface WloPlanOptionen {
  proPhase: number;
}

/** Der Wert des Parameters `wlo` (true oder { proPhase }), mit derselben Fehlermeldung in REST und MCP. */
export type WloParameter = boolean | { proPhase?: number };

const WLO_FEHLER = `Feld „wlo“: erwartet wird true, false oder { proPhase: 1 bis ${WLO_PRO_PHASE.max} }.`;

/** Liest den Parameter `wlo`: null heißt aus (Voreinstellung); ein unlesbarer Wert ergibt einen Fehlertext. */
export function wloPlanOption(v: unknown): { optionen: WloPlanOptionen | null } | { fehler: string } {
  if (v == null || v === false) return { optionen: null };
  if (v === true) return { optionen: { proPhase: WLO_PRO_PHASE.voreinstellung } };
  if (typeof v !== 'object' || Array.isArray(v)) return { fehler: WLO_FEHLER };
  const keys = Object.keys(v);
  if (keys.some((k) => k !== 'proPhase')) return { fehler: WLO_FEHLER };
  const n = (v as { proPhase?: unknown }).proPhase;
  if (n === undefined) return { optionen: { proPhase: WLO_PRO_PHASE.voreinstellung } };
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > WLO_PRO_PHASE.max) return { fehler: WLO_FEHLER };
  return { optionen: { proPhase: n } };
}

/**
 * Inhaltstyp, der zur Funktion einer Phase gehört (aus der Bezeichnung des Kettenschritts). Nur Rückfall für Methoden
 * ohne Materialrolle; der Test vom 2026-12-10 zeigte, dass die Phase allein oft den falschen Typ wählt.
 */
const PHASE_ZU_INHALTSTYP: Array<[RegExp, WloInhaltstyp]> = [
  [/einstieg|vorwissen|engage|interesse|aktivier|motivier|hinf(ü|ue)hr/i, 'video'],
  [/lernstand|evaluat|pr(ü|ue)f|kontroll|test|diagnos/i, 'quiz'],
  [/konsolid|(ü|ue)b(en|ung)|festig|wiederhol|wiederkehr|abruf|automatis/i, 'uebung'],
  [/explore|erkund|experiment|untersuch|forsch/i, 'experiment'],
  [/transfer|anwend|elaborate|vertief/i, 'interaktiv'],
  [/erarbeit|konzept|explain|kl(ä|ae)r|darbiet|instruk|sichern|information/i, 'arbeitsblatt']
];

export function inhaltstypFuerPhase(phaseLabel: string): WloInhaltstyp | null {
  return PHASE_ZU_INHALTSTYP.find(([muster]) => muster.test(phaseLabel))?.[1] ?? null;
}

export interface WloSuchrahmen {
  thema: string;
  fach?: string;
  fachbereich?: string;
  bildungsstufe?: string;
}

/** Woher der Inhaltstyp-Vorrang einer Phase kommt: Materialrolle der Methode, Bezeichnung der Phase oder keiner. */
export type WloVorrangHerkunft = 'methode' | 'phase' | null;

export interface WloPhasenTreffer {
  key: string;
  phase: string;
  /** Erster (wichtigster) Inhaltstyp des Vorrangs; null ohne Vorrang. */
  inhaltstyp: WloInhaltstyp | null;
  inhaltstypen: string[];
  herkunft: WloVorrangHerkunft;
  treffer: WloKachel[];
  fehler?: string;
}

export interface WloPlanErgebnis {
  suchangaben: {
    suchbegriff: string;
    fach: string | null;
    fachbereich: string | null;
    bildungsstufe: string | null;
    proPhase: number;
    phasen: Array<{ phase: string; inhaltstyp: WloInhaltstyp | null; inhaltstypen: string[]; herkunft: WloVorrangHerkunft }>;
  };
  jePhase: WloPhasenTreffer[];
  /** Nur gesetzt, wenn keine einzige Suche gelang. */
  fehler?: string;
}

type Suchantwort = { ergebnisse: WloKachel[]; vorrang?: { ids: string[] } };
type Suche = (p: WloSearchParams, o: WloSuchOptionen) => Promise<Suchantwort>;

export interface WloAbhaengigkeiten {
  suche?: Suche;
  zeitlimitMs?: number;
  gesamtMs?: number;
  parallel?: number;
}

/** Wartet höchstens `ms` und nie über das Gesamtsignal hinaus, auch wenn die Suche das Signal nicht beachtet. */
const dauerText = (ms: number) => (ms < 1000 ? `${ms} ms` : `${Math.round(ms / 100) / 10} s`);

function mitZeitlimit<T>(arbeit: (signal: AbortSignal) => Promise<T>, ms: number, gesamt: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (gesamt.aborted) return reject(new Error('Gesamtzeit überschritten'));
    const eigener = new AbortController();
    const ende = (fehler: Error) => {
      eigener.abort();
      reject(fehler);
    };
    const timer = setTimeout(() => ende(new Error(`Zeitüberschreitung nach ${dauerText(ms)}`)), ms);
    const beiGesamt = () => ende(new Error('Gesamtzeit überschritten'));
    gesamt.addEventListener('abort', beiGesamt, { once: true });
    arbeit(eigener.signal)
      .then(resolve, (e: unknown) =>
        reject(e instanceof Error && e.name === 'AbortError' ? new Error(`Zeitüberschreitung nach ${dauerText(ms)}`) : e)
      )
      .finally(() => {
        clearTimeout(timer);
        gesamt.removeEventListener('abort', beiGesamt);
      });
  });
}

/** Führt die Aufgaben mit höchstens `parallel` gleichzeitig aus; das Ergebnis steht in der Reihenfolge der Aufgaben. */
async function begrenztParallel<T>(aufgaben: Array<() => Promise<T>>, parallel: number): Promise<Array<PromiseSettledResult<T>>> {
  const out: Array<PromiseSettledResult<T>> = new Array(aufgaben.length);
  let naechste = 0;
  const arbeiter = async () => {
    while (naechste < aufgaben.length) {
      const i = naechste++;
      try {
        out[i] = { status: 'fulfilled', value: await aufgaben[i]() };
      } catch (reason) {
        out[i] = { status: 'rejected', reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, aufgaben.length) }, arbeiter));
  return out;
}

const fehlerText = (e: unknown) => `WirLernenOnline-Suche fehlgeschlagen (${e instanceof Error ? e.message : 'Netzwerkfehler'}).`;

/**
 * Sucht WLO-Treffer für die Phasen eines Plans. Gleiche Suchanfragen laufen nur einmal; ein Treffer erscheint nur in
 * einer Phase, solange die Suche für die übrigen Phasen Alternativen bringt. Wirft nie: Fehler stehen im Ergebnis.
 */
export async function wloTrefferFuerPlan(
  phasen: ReadonlyArray<{ key: string; phaseLabel: string; inhaltstypen?: readonly string[] }>,
  rahmen: WloSuchrahmen,
  optionen: WloPlanOptionen,
  abh: WloAbhaengigkeiten = {}
): Promise<WloPlanErgebnis> {
  const suche: Suche = abh.suche ?? searchWloOer;
  const zeitlimitMs = abh.zeitlimitMs ?? WLO_ZEITLIMIT_MS;
  const n = Math.max(1, Math.min(WLO_PRO_PHASE.max, optionen.proPhase));
  // Die Suche filtert nur nach Stufen, die WLO kennt; andere Angaben bleiben ungenutzt und werden nicht genannt.
  const bildungsstufe = rahmen.bildungsstufe && (WLO_BILDUNGSSTUFEN as readonly string[]).includes(rahmen.bildungsstufe) ? rahmen.bildungsstufe : undefined;
  const fachbereich = rahmen.fachbereich && rahmen.fachbereich !== 'uebergreifend' ? rahmen.fachbereich : undefined;
  const vorrang = phasen.map((p): { inhaltstypen: string[]; herkunft: WloVorrangHerkunft } => {
    // Nur Typen, die die Suche kennt; bleibt keiner übrig, gilt der Rückfall über die Phase.
    const bekannt = [...new Set((p.inhaltstypen ?? []).filter(istInhaltstyp))];
    if (bekannt.length) return { inhaltstypen: bekannt, herkunft: 'methode' };
    const t = inhaltstypFuerPhase(p.phaseLabel);
    return t ? { inhaltstypen: [t], herkunft: 'phase' } : { inhaltstypen: [], herkunft: null };
  });
  const erster = (i: number) => (vorrang[i].inhaltstypen[0] as WloInhaltstyp | undefined) ?? null;
  const angaben = (i: number) => ({ inhaltstyp: erster(i), inhaltstypen: vorrang[i].inhaltstypen, herkunft: vorrang[i].herkunft });
  const typen = vorrang.map((v) => v.inhaltstypen.join('+'));
  const suchangaben: WloPlanErgebnis['suchangaben'] = {
    suchbegriff: sanitizeWloSearchWord(rahmen.thema || rahmen.fach || ''),
    fach: rahmen.fach || null,
    fachbereich: fachbereich || null,
    bildungsstufe: bildungsstufe || null,
    proPhase: n,
    phasen: phasen.map((p, i) => ({ phase: p.phaseLabel, ...angaben(i) }))
  };
  if (!phasen.length || !suchangaben.suchbegriff) {
    return { suchangaben, jePhase: phasen.map((p, i) => ({ key: p.key, phase: p.phaseLabel, ...angaben(i), treffer: [] })) };
  }

  // Gleiche Suchanfragen (hier: gleicher Vorrang bei gleichem Rahmen) nur einmal; genug Treffer für die Entdoppelung.
  const schluessel = [...new Set(typen)];
  const maxItems = Math.min(16, Math.max(n * 2, n * phasen.length));
  const gesamt = new AbortController();
  const gesamtTimer = setTimeout(() => gesamt.abort(), abh.gesamtMs ?? WLO_GESAMT_MS);
  let ergebnisse: Array<PromiseSettledResult<Suchantwort>>;
  try {
    ergebnisse = await begrenztParallel(
      schluessel.map((typ) => () =>
        mitZeitlimit(
          (signal) =>
            suche(
              { query: rahmen.thema || rahmen.fach || '', fach: rahmen.fach, fachbereich, bildungsstufe, inhaltstypen: typ ? typ.split('+') : [], maxItems },
              { timeoutMs: zeitlimitMs, signal }
            ),
          zeitlimitMs,
          gesamt.signal
        )
      ),
      abh.parallel ?? WLO_PARALLEL
    );
  } finally {
    clearTimeout(gesamtTimer);
  }
  const jeSchluessel = new Map(schluessel.map((s, i) => [s, ergebnisse[i]]));

  // Vergabe in drei Durchgängen: erst bekommt jede Phase Treffer ihrer eigenen Materialart, dann füllen noch nicht
  // vergebene Treffer auf, zuletzt lieber ein Treffer doppelt als eine leere Phase. Die Reihenfolge der Suche bleibt.
  const kennung = (k: WloKachel) => k.wwwurl || k.id;
  const vergeben = new Set<string>();
  const listen = phasen.map((_, i) => {
    const r = jeSchluessel.get(typen[i])!;
    return r.status === 'fulfilled' ? r.value : null;
  });
  const auswahl: WloKachel[][] = phasen.map(() => []);
  const nimm = (i: number, passt: (k: WloKachel) => boolean) => {
    const liste = listen[i]?.ergebnisse;
    if (!liste) return;
    for (const k of liste) {
      if (auswahl[i].length >= n) break;
      if (auswahl[i].includes(k) || !passt(k)) continue;
      auswahl[i].push(k);
      vergeben.add(kennung(k));
    }
  };
  phasen.forEach((_, i) => {
    const eigene = new Set(listen[i]?.vorrang?.ids ?? []);
    nimm(i, (k) => eigene.has(k.id) && !vergeben.has(kennung(k)));
  });
  phasen.forEach((_, i) => nimm(i, (k) => !vergeben.has(kennung(k))));
  phasen.forEach((_, i) => nimm(i, () => true));

  const jePhase: WloPhasenTreffer[] = phasen.map((p, i) => {
    const r = jeSchluessel.get(typen[i])!;
    const basis = { key: p.key, phase: p.phaseLabel, ...angaben(i) };
    if (r.status === 'rejected') return { ...basis, treffer: [], fehler: fehlerText(r.reason) };
    const liste = r.value.ergebnisse;
    const treffer = [...auswahl[i]].sort((a, b) => liste.indexOf(a) - liste.indexOf(b)).map(alsKachel);
    return { ...basis, treffer };
  });

  const fehlgeschlagen = ergebnisse.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
  return {
    suchangaben,
    jePhase,
    ...(fehlgeschlagen.length === ergebnisse.length ? { fehler: fehlerText(fehlgeschlagen[0].reason) } : {})
  };
}

/** Block `wlo` auf Planebene: Quelle, Einordnung, Suchangaben und bei einem Ausfall der Fehler statt Treffern. */
export function wloPlanBlock(e: WloPlanErgebnis) {
  return {
    quelle: 'WirLernenOnline' as const,
    einordnung: WLO_EINORDNUNG,
    suchangaben: e.suchangaben,
    ...(e.fehler ? { fehler: e.fehler } : {})
  };
}
