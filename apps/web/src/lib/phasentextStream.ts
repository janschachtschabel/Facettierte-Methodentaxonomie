import type { ThematicPhaseRow } from '../planner/scenarioModel.js';

/** Progress of the small phase-text model: phases done, phases in all, expected milliseconds left. */
export interface PhasentextFortschritt {
  fertig: number;
  gesamt: number;
  restMs: number;
}

export interface PhasentextErgebnis {
  ausarbeitung?: string;
  thematischeTabelle?: ThematicPhaseRow[];
  dauerMs?: number;
  fehler?: string;
  /** The server has no phase-text model (503): the page keeps the Sofort draft. */
  ohneModell?: boolean;
}

/**
 * Reads the answer of POST /api/assistant/phasentexte: NDJSON lines {typ:'start',phasen,schaetzungMs}, one
 * {typ:'phase',nr,von,restMs,…} per phase, then {typ:'ende', ausarbeitung, thematischeTabelle, meta} or {typ:'fehler'}.
 * A non-2xx answer is a JSON error ({fehler}).
 */
export async function lesePhasentextAntwort(res: Response, onFortschritt: (f: PhasentextFortschritt) => void): Promise<PhasentextErgebnis> {
  if (!res.ok) {
    const ohneModell = res.status === 503 ? { ohneModell: true } : {};
    try {
      const j = (await res.json()) as { fehler?: string };
      return { fehler: j.fehler || 'Phasentexte konnten nicht geschrieben werden.', ...ohneModell };
    } catch {
      return { fehler: `Phasentexte konnten nicht geschrieben werden (HTTP ${res.status}).`, ...ohneModell };
    }
  }
  let ergebnis: PhasentextErgebnis | null = null;
  const zeile = (z: string) => {
    if (!z.trim() || ergebnis) return;
    let o: Record<string, unknown>;
    try {
      o = JSON.parse(z);
    } catch {
      return;
    }
    const zahl = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
    if (o.typ === 'start') {
      onFortschritt({ fertig: 0, gesamt: zahl(o.phasen), restMs: zahl(o.schaetzungMs) });
    } else if (o.typ === 'phase') {
      onFortschritt({ fertig: zahl(o.nr), gesamt: zahl(o.von), restMs: zahl(o.restMs) });
    } else if (o.typ === 'ende') {
      const meta = o.meta as { dauerMs?: unknown } | undefined;
      ergebnis = {
        ausarbeitung: typeof o.ausarbeitung === 'string' ? o.ausarbeitung : undefined,
        thematischeTabelle: Array.isArray(o.thematischeTabelle) ? (o.thematischeTabelle as ThematicPhaseRow[]) : undefined,
        dauerMs: zahl(meta?.dauerMs)
      };
    } else if (o.typ === 'fehler') {
      ergebnis = { fehler: typeof o.fehler === 'string' && o.fehler ? o.fehler : 'Phasentexte konnten nicht geschrieben werden.' };
    }
  };

  if (res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let puffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      puffer += decoder.decode(value, { stream: true });
      let i: number;
      while ((i = puffer.indexOf('\n')) >= 0) {
        zeile(puffer.slice(0, i));
        puffer = puffer.slice(i + 1);
      }
    }
    zeile(puffer + decoder.decode());
  } else {
    for (const z of (await res.text()).split('\n')) zeile(z);
  }
  return ergebnis ?? { fehler: 'Die Verbindung wurde abgebrochen, bevor die Phasentexte fertig waren. Bitte erneut versuchen.' };
}
