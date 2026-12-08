import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { fmt4 } from '@fmt/core';

/**
 * Methodenprofile der Web-App: Facetten mit W-Feldern und Klartext der Werte, aktive Aussagen und Vorschläge je Methode.
 * Einmal von /api/profiles?v=<Prüfsumme> geladen; `anzeige(kennung)` ordnet ein Profil nach W-Feldern.
 */
export interface ProfileContextValue {
  buendel: fmt4.ProfilBuendel | null;
  loading: boolean;
  error: string | null;
  anzeige: (kennung: string) => fmt4.ProfilAnzeige | undefined;
}

const Ctx = createContext<ProfileContextValue | null>(null);

export type ProfileFetch = (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

async function buendelUrl(hole: ProfileFetch): Promise<string> {
  try {
    const res = await hole('/api/profiles/version');
    if (res.ok) {
      const v = ((await res.json()) as { versionHash?: unknown } | null)?.versionHash;
      if (typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)) return `/api/profiles?v=${v}`;
    }
  } catch {
    // ohne Version laden
  }
  return '/api/profiles';
}

export function ProfileProvider({ children, fetcher, initial }: { children: React.ReactNode; fetcher?: ProfileFetch; initial?: fmt4.ProfilBuendel }) {
  const [buendel, setBuendel] = useState<fmt4.ProfilBuendel | null>(initial ?? null);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initial) return;
    let aktiv = true;
    const hole: ProfileFetch = fetcher ?? ((url) => fetch(url));
    buendelUrl(hole)
      .then((url) => hole(url))
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as fmt4.ProfilBuendel;
      })
      .then((b) => {
        if (aktiv) setBuendel(b);
      })
      .catch(() => {
        if (aktiv) setError('Die Eigenschaften der Methode sind gerade nicht verfügbar.');
      })
      .finally(() => {
        if (aktiv) setLoading(false);
      });
    return () => {
      aktiv = false;
    };
  }, [fetcher, initial]);

  const value = useMemo<ProfileContextValue>(() => {
    const cache = new Map<string, fmt4.ProfilAnzeige | undefined>();
    return {
      buendel,
      loading,
      error,
      anzeige: (kennung) => {
        if (!buendel) return undefined;
        if (!cache.has(kennung)) cache.set(kennung, fmt4.profilAusBuendel(buendel, kennung));
        return cache.get(kennung);
      }
    };
  }, [buendel, loading, error]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Außerhalb des Providers ein leerer Zustand statt eines Fehlers. */
export function useProfile(): ProfileContextValue {
  return (
    useContext(Ctx) ?? {
      buendel: null,
      loading: false,
      error: null,
      anzeige: () => undefined
    }
  );
}
