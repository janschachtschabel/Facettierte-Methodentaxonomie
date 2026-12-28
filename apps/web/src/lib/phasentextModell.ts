import { useEffect, useState } from 'react';

/** What /api/meta says about the small phase-text model of the server. */
interface ModellStand {
  bereit: boolean;
  msJePhase: number;
}

const AUS: ModellStand = { bereit: false, msJePhase: 2000 };
let anfrage: Promise<ModellStand> | null = null;

/** Asks the server once per page load while the model is ready; until then each new use asks again. */
function frageServer(): Promise<ModellStand> {
  if (typeof fetch !== 'function') return Promise.resolve(AUS);
  anfrage ??= Promise.resolve()
    .then(() => fetch('/api/meta', { cache: 'no-cache', headers: { Accept: 'application/json' } }))
    .then(async (r) => {
      if (!r?.ok) return AUS;
      const m = ((await r.json()) as { phasentextModell?: { bereit?: boolean; msJePhase?: number | null } }).phasentextModell;
      return m?.bereit ? { bereit: true, msJePhase: Number(m.msJePhase) || AUS.msJePhase } : AUS;
    })
    .catch(() => AUS)
    .then((stand) => {
      // Not ready yet (the server may still be loading it): the next step 4 asks again.
      if (!stand.bereit) anfrage = null;
      return stand;
    });
  return anfrage;
}

/** For tests and after a 503: the next use asks the server again. */
export function vergissPhasentextModell(): void {
  anfrage = null;
}

/** Whether the server's small phase-text model is ready, and the expected time for n phases. */
export function usePhasentextModell() {
  const [stand, setStand] = useState<ModellStand>(AUS);
  useEffect(() => {
    let aktiv = true;
    void frageServer().then((s) => aktiv && setStand(s));
    return () => {
      aktiv = false;
    };
  }, []);
  return {
    bereit: stand.bereit,
    schaetzungMs: (phasen: number) => Math.max(1, phasen) * stand.msJePhase,
    nichtBereit: () => {
      vergissPhasentextModell();
      setStand(AUS);
    }
  };
}

const KI_DAUER_KEY = 'fmt_ki_dauer_ms';
const KI_DAUER_START = 25000;

/** Usual duration of a KI elaboration, from earlier runs in this browser (start: 25 s). */
export function kiSchaetzungMs(): number {
  try {
    return Number(localStorage.getItem(KI_DAUER_KEY)) || KI_DAUER_START;
  } catch {
    return KI_DAUER_START;
  }
}

export function merkeKiDauer(ms: number): void {
  if (!(ms > 0)) return;
  try {
    localStorage.setItem(KI_DAUER_KEY, String(Math.round(kiSchaetzungMs() * 0.6 + ms * 0.4)));
  } catch {
    // No storage: the start value stays.
  }
}
