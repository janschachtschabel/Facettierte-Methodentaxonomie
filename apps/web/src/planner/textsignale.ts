/** What the server reads from a text beyond the core (POST /api/text-signals): verb rules and, when loaded, the text model. */
export interface Textsignale {
  text: string;
  zielart?: string;
  semanticScores?: Record<string, number>;
  /** Request fields the text model filled (only where the text names nothing), e.g. { sprachniveau: 'a2' }. */
  felder?: Record<string, string | string[]>;
  /** Methods whose learning action fits the text, best first. */
  bevorzugt?: string[];
  /** Features the server's Stundenleser read, each value with its probability (for the chain choice). */
  merkmalsverteilung?: Record<string, Record<string, number>>;
  /** Everything the local reader read, for the control view (erkannt.ts). */
  lesung?: ModellLesung;
}

/** One reading per feature: the strongest value and its probability; werte: all values of a feature with several. */
export interface ModellLesung {
  modell: string;
  schwelle: number;
  merkmale: Record<string, { wert: string; p: number; werte?: string[] }>;
}

function lesungAus(v: unknown): ModellLesung | undefined {
  const l = v as Partial<ModellLesung> | null | undefined;
  if (!l || typeof l.modell !== 'string' || typeof l.schwelle !== 'number' || !l.merkmale || typeof l.merkmale !== 'object') return undefined;
  const merkmale = Object.fromEntries(
    Object.entries(l.merkmale).filter(([, m]) => typeof m?.wert === 'string' && typeof m.p === 'number' && (m.werte === undefined || Array.isArray(m.werte)))
  );
  return { modell: l.modell, schwelle: l.schwelle, merkmale };
}

type Abruf = (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'json'>>;

/** Asks the server; null when it cannot answer (offline, no server, error). Never throws. */
export async function holeTextsignale(text: string, fach: string, abruf: Abruf, signal?: AbortSignal): Promise<Textsignale | null> {
  if (!text.trim()) return null;
  try {
    const res = await abruf('/api/text-signals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ text, ...(fach.trim() ? { fach: fach.trim() } : {}) }),
      signal
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { zielart?: unknown; semanticScores?: unknown; felder?: unknown; bevorzugt?: unknown; lesung?: unknown; merkmalsverteilung?: unknown };
    const istWert = (v: unknown) => typeof v === 'string' || (Array.isArray(v) && v.every((x) => typeof x === 'string'));
    const felder =
      j.felder && typeof j.felder === 'object' ? Object.fromEntries(Object.entries(j.felder as Record<string, unknown>).filter(([, v]) => istWert(v))) : undefined;
    const scores =
      j.semanticScores && typeof j.semanticScores === 'object'
        ? Object.fromEntries(Object.entries(j.semanticScores as Record<string, unknown>).filter(([, v]) => typeof v === 'number'))
        : undefined;
    const bevorzugt = Array.isArray(j.bevorzugt) ? j.bevorzugt.filter((k): k is string => typeof k === 'string') : [];
    const lesung = lesungAus(j.lesung);
    return {
      text,
      ...(typeof j.zielart === 'string' ? { zielart: j.zielart } : {}),
      ...(scores && Object.keys(scores).length ? { semanticScores: scores as Record<string, number> } : {}),
      ...(felder && Object.keys(felder).length ? { felder: felder as Record<string, string | string[]> } : {}),
      ...(bevorzugt.length ? { bevorzugt } : {}),
      ...(j.merkmalsverteilung && typeof j.merkmalsverteilung === 'object'
        ? { merkmalsverteilung: j.merkmalsverteilung as Record<string, Record<string, number>> }
        : {}),
      ...(lesung ? { lesung } : {})
    };
  } catch {
    return null;
  }
}
