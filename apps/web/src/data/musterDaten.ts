import { useEffect, useState } from 'react';
import type { fmt4 } from '@fmt/core';

/**
 * Ablaufmuster und Ansätze (GET /api/ablaufmuster und /api/ansaetze), einmal je Sitzung geladen und von Seitenleiste
 * und Ablaufmuster-Seite geteilt. Ein Fehler wird nicht gemerkt: der nächste Aufruf versucht es neu.
 */
let geladen: fmt4.MusterAnsicht | null = null;
let laufend: Promise<fmt4.MusterAnsicht> | null = null;
/** Hooks, die noch auf Daten warten: ein späterer erfolgreicher Abruf erreicht alle, auch nach einem früheren Fehler. */
const wartende = new Set<(d: fmt4.MusterAnsicht) => void>();

async function hole(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export function ladeMuster(): Promise<fmt4.MusterAnsicht> {
  if (geladen) return Promise.resolve(geladen);
  laufend ??= Promise.all([hole('/api/ablaufmuster'), hole('/api/ansaetze')]).then(
    ([m, a]) => {
      geladen = { regeln: m.regeln ?? [], muster: m.muster, ansaetze: a.ansaetze, arten: a.arten };
      for (const melde of [...wartende]) melde(geladen);
      return geladen;
    },
    (e: unknown) => {
      laufend = null;
      throw e;
    }
  );
  return laufend;
}

/** Nur für Tests: vergisst die geladenen Daten. */
export function vergissMuster(): void {
  geladen = null;
  laufend = null;
}

/** `laden = false`: nur schon geladene Daten lesen, nichts abrufen. */
export function useMusterDaten(laden = true): { daten: fmt4.MusterAnsicht | null; fehler: string | null } {
  const [daten, setDaten] = useState<fmt4.MusterAnsicht | null>(geladen);
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    if (daten || !laden) return;
    let aktiv = true;
    const melde = (d: fmt4.MusterAnsicht) => {
      if (!aktiv) return;
      setDaten(d);
      setFehler(null);
    };
    wartende.add(melde);
    ladeMuster().catch((e: unknown) => {
      if (aktiv) setFehler(e instanceof Error ? e.message : String(e));
    });
    return () => {
      aktiv = false;
      wartende.delete(melde);
    };
  }, [daten, laden]);
  return { daten, fehler };
}
