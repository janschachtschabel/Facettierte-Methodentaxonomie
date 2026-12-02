import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { fmt3 } from '@fmt/core';

/**
 * FMT-3.0-Daten der Web-App: Taxonomie (55 Merkmale, sechs Sichten), Vokabulare, Regeln, Oberflächentexte und die
 * Aussagen je Methode (ohne operative Projektion). Einmal von /api/v3/katalog?v=<Prüfsumme> geladen, getrennt vom Katalog 2.1.
 */
export interface Fmt3ContextValue {
  fmt3: fmt3.Fmt3Bundle | null;
  loading: boolean;
  error: string | null;
  /** 3.0-Aussagen einer Methode nach Kennung; undefined, solange nicht geladen oder unbekannt. */
  methode: (kennung: string) => fmt3.Methode3Anzeige | undefined;
}

const Fmt3Ctx = createContext<Fmt3ContextValue | null>(null);

export type Fmt3Fetch = (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/**
 * Adresse des Bündels: mit ?v=<Prüfsumme> aus /api/v3/version (kleine Antwort, immer frisch), damit der Browser das
 * Bündel unveränderlich zwischenspeichert und es nur bei einer neuen Version wieder lädt. Ohne gültige Prüfsumme
 * (Fehler, alter Server) wie bisher ohne v.
 */
async function katalogUrl(hole: Fmt3Fetch): Promise<string> {
  try {
    const res = await hole('/api/v3/version');
    if (res.ok) {
      const v = ((await res.json()) as { versionHash?: unknown } | null)?.versionHash;
      if (typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)) return `/api/v3/katalog?v=${v}`;
    }
  } catch {
    // Ohne Version laden wir das Bündel wie bisher.
  }
  return '/api/v3/katalog';
}

export function Fmt3Provider({ children, fetcher, initial }: { children: React.ReactNode; fetcher?: Fmt3Fetch; initial?: fmt3.Fmt3Bundle }) {
  const [bundle, setBundle] = useState<fmt3.Fmt3Bundle | null>(initial ?? null);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initial) return;
    let aktiv = true;
    const hole: Fmt3Fetch = fetcher ?? ((url) => fetch(url));
    katalogUrl(hole)
      .then((url) => hole(url))
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as fmt3.Fmt3Bundle;
      })
      .then((b) => {
        if (aktiv) setBundle(b);
      })
      .catch((e: unknown) => {
        if (aktiv) setError(`Die FMT-3.0-Daten konnten nicht geladen werden (${e instanceof Error ? e.message : String(e)}).`);
      })
      .finally(() => {
        if (aktiv) setLoading(false);
      });
    return () => {
      aktiv = false;
    };
  }, [fetcher, initial]);

  const value = useMemo<Fmt3ContextValue>(() => {
    const nachKennung = new Map((bundle?.methoden ?? []).map((m) => [m.kennung, m] as const));
    return { fmt3: bundle, loading, error, methode: (kennung) => nachKennung.get(kennung) };
  }, [bundle, loading, error]);

  return <Fmt3Ctx.Provider value={value}>{children}</Fmt3Ctx.Provider>;
}

/** Außerhalb des Providers (z. B. in älteren Tests) liefert der Hook einen leeren Zustand statt zu werfen. */
export function useFmt3(): Fmt3ContextValue {
  return useContext(Fmt3Ctx) ?? { fmt3: null, loading: false, error: null, methode: () => undefined };
}
