import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { suchkern } from '@fmt/core';

/**
 * FMT-3.0-Daten der Web-App: Taxonomie (55 Merkmale, sechs Sichten), Vokabulare, Regeln, Oberflächentexte und die
 * Aussagen je Methode (ohne operative Projektion). Einmal von /api/bundle?v=<Prüfsumme> geladen, getrennt vom Katalog 2.1.
 */
export interface SuchdatenContextValue {
  suchkern: suchkern.SuchkernBundle | null;
  loading: boolean;
  error: string | null;
  /** 3.0-Aussagen einer Methode nach Kennung; undefined, solange nicht geladen oder unbekannt. */
  methode: (kennung: string) => suchkern.Methode3Anzeige | undefined;
}

const SuchdatenCtx = createContext<SuchdatenContextValue | null>(null);

export type SuchdatenFetch = (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/**
 * Adresse des Bündels: mit ?v=<Prüfsumme> aus /api/bundle/version (kleine Antwort, immer frisch), damit der Browser das
 * Bündel unveränderlich zwischenspeichert und es nur bei einer neuen Version wieder lädt. Ohne gültige Prüfsumme
 * (Fehler, alter Server) wie bisher ohne v.
 */
async function katalogUrl(hole: SuchdatenFetch): Promise<string> {
  try {
    const res = await hole('/api/bundle/version');
    if (res.ok) {
      const v = ((await res.json()) as { versionHash?: unknown } | null)?.versionHash;
      if (typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)) return `/api/bundle?v=${v}`;
    }
  } catch {
    // Ohne Version laden wir das Bündel wie bisher.
  }
  return '/api/bundle';
}

export function SuchdatenProvider({ children, fetcher, initial }: { children: React.ReactNode; fetcher?: SuchdatenFetch; initial?: suchkern.SuchkernBundle }) {
  const [bundle, setBundle] = useState<suchkern.SuchkernBundle | null>(initial ?? null);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initial) return;
    let aktiv = true;
    const hole: SuchdatenFetch = fetcher ?? ((url) => fetch(url));
    katalogUrl(hole)
      .then((url) => hole(url))
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as suchkern.SuchkernBundle;
      })
      .then((b) => {
        if (aktiv) setBundle(b);
      })
      .catch((e: unknown) => {
        if (aktiv) setError(`Die Prüfdaten konnten nicht geladen werden (${e instanceof Error ? e.message : String(e)}).`);
      })
      .finally(() => {
        if (aktiv) setLoading(false);
      });
    return () => {
      aktiv = false;
    };
  }, [fetcher, initial]);

  const value = useMemo<SuchdatenContextValue>(() => {
    const nachKennung = new Map((bundle?.methoden ?? []).map((m) => [m.kennung, m] as const));
    return { suchkern: bundle, loading, error, methode: (kennung) => nachKennung.get(kennung) };
  }, [bundle, loading, error]);

  return <SuchdatenCtx.Provider value={value}>{children}</SuchdatenCtx.Provider>;
}

/** Außerhalb des Providers (z. B. in älteren Tests) liefert der Hook einen leeren Zustand statt zu werfen. */
export function useSuchdaten(): SuchdatenContextValue {
  return useContext(SuchdatenCtx) ?? { suchkern: null, loading: false, error: null, methode: () => undefined };
}
