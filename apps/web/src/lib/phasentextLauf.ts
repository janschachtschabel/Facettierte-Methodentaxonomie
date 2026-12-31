import { useState } from 'react';
import type { ThematicPhaseRow } from '../planner/scenarioModel.js';
import { lesePhasentextAntwort, type PhasentextFortschritt } from './phasentextStream.js';
import { sekundenText } from '../components/Wartebalken.js';

/** One run of the small phase-text model (POST /api/assistant/phasentexte), shared by step 5 and the draft studio. */
export interface PhasentextLauf {
  /** Progress while the model writes; null when idle. */
  stand: PhasentextFortschritt | null;
  laeuft: boolean;
  status: string | null;
  fehler: string | null;
  starte: (payload: unknown, schaetzungMs: number) => Promise<void>;
}

export function usePhasentextLauf(opts: {
  onTabelle: (rows: ThematicPhaseRow[]) => void;
  onText: (text: string) => void;
  /** The server answered 503: it has no model (any more). */
  onOhneModell: () => void;
}): PhasentextLauf {
  const [stand, setStand] = useState<PhasentextFortschritt | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);

  const starte = async (payload: unknown, schaetzungMs: number) => {
    setLaeuft(true);
    setFehler(null);
    setStatus(null);
    setStand({ fertig: 0, gesamt: 0, restMs: schaetzungMs });
    try {
      const res = await fetch('/api/assistant/phasentexte', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const ende = await lesePhasentextAntwort(res, setStand);
      if (ende.fehler) {
        if (ende.ohneModell) opts.onOhneModell();
        setFehler(ende.fehler);
        return;
      }
      if (ende.thematischeTabelle?.length) opts.onTabelle(ende.thematischeTabelle);
      if (ende.ausarbeitung) opts.onText(ende.ausarbeitung);
      setStatus(`✓ Phasentexte vom kleinen Modell geschrieben (${sekundenText(ende.dauerMs || 0)}), ohne KI. Prüfe und ergänze sie in Tabelle und Text.`);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Netzwerkfehler');
    } finally {
      setStand(null);
      setLaeuft(false);
    }
  };

  return { stand, laeuft, status, fehler, starte };
}
