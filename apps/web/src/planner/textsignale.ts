import type { MatchRequest } from '@fmt/core';

/** What the server reads from a text beyond the core (POST /api/text-signals): verb rules and, when loaded, the text model. */
export interface Textsignale {
  text: string;
  zielart?: string;
  semanticScores?: Record<string, number>;
  /** Request fields the text model filled (only where the text names nothing), e.g. { sprachniveau: 'a2' }. */
  felder?: Record<string, string | string[]>;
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
    const j = (await res.json()) as { zielart?: unknown; semanticScores?: unknown; felder?: unknown };
    const istWert = (v: unknown) => typeof v === 'string' || (Array.isArray(v) && v.every((x) => typeof x === 'string'));
    const felder =
      j.felder && typeof j.felder === 'object' ? Object.fromEntries(Object.entries(j.felder as Record<string, unknown>).filter(([, v]) => istWert(v))) : undefined;
    const scores =
      j.semanticScores && typeof j.semanticScores === 'object'
        ? Object.fromEntries(Object.entries(j.semanticScores as Record<string, unknown>).filter(([, v]) => typeof v === 'number'))
        : undefined;
    return {
      text,
      ...(typeof j.zielart === 'string' ? { zielart: j.zielart } : {}),
      ...(scores && Object.keys(scores).length ? { semanticScores: scores as Record<string, number> } : {}),
      ...(felder && Object.keys(felder).length ? { felder: felder as Record<string, string | string[]> } : {})
    };
  } catch {
    return null;
  }
}

/**
 * Adds the signals to a request of the same text: the learning-goal kind and every such field only when neither the
 * request nor the text sets it (a choice of the teacher always wins), the method scores only as an ordering hint.
 */
export function mitTextsignalen(req: MatchRequest, sig: Textsignale | null, ausText: Record<string, unknown>): MatchRequest {
  if (!sig || sig.text !== req.text) return req;
  const out: MatchRequest = { ...req };
  if (sig.zielart && !out.zielart && !out.zieltyp && !ausText.zielart && !ausText.zieltyp) out.zielart = sig.zielart;
  if (sig.semanticScores && !out.semanticScores) out.semanticScores = sig.semanticScores;
  const leer = (v: unknown) => v == null || v === '' || (Array.isArray(v) && !v.length);
  const o = out as Record<string, unknown>;
  for (const [feld, wert] of Object.entries(sig.felder || {})) if (leer(o[feld]) && leer(ausText[feld])) o[feld] = wert;
  return out;
}
