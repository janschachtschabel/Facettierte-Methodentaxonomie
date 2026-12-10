import { useEffect, useState } from 'react';
import type { fmt4 } from '@fmt/core';

/** GET /api/profiles/<kennung>?herkunft=1; je Kennung einmal je Sitzung, ein Fehler wird nicht gemerkt. */
const geladen = new Map<string, Promise<fmt4.Profil>>();
const fertig = new Map<string, fmt4.Profil>();

export function ladeMethodenProfil(kennung: string): Promise<fmt4.Profil> {
  const vorhanden = geladen.get(kennung);
  if (vorhanden) return vorhanden;
  const p = (async () => {
    const r = await fetch(`/api/profiles/${encodeURIComponent(kennung)}?herkunft=1`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as fmt4.Profil;
  })().then(
    (profil) => {
      fertig.set(kennung, profil);
      return profil;
    },
    (e: unknown) => {
      geladen.delete(kennung);
      throw e;
    }
  );
  geladen.set(kennung, p);
  return p;
}

/** Nur für Tests: vergisst die geladenen Profile. */
export function vergissMethodenProfile(): void {
  geladen.clear();
  fertig.clear();
}

export function useMethodenProfil(kennung: string | undefined): { profil: fmt4.Profil | null; laedt: boolean; fehler: string | null } {
  const [stand, setStand] = useState<{ kennung?: string; profil: fmt4.Profil | null; fehler: string | null }>({
    kennung,
    profil: kennung ? (fertig.get(kennung) ?? null) : null,
    fehler: null
  });
  useEffect(() => {
    if (!kennung || fertig.has(kennung)) return;
    let aktiv = true;
    ladeMethodenProfil(kennung).then(
      (profil) => aktiv && setStand({ kennung, profil, fehler: null }),
      (e: unknown) => aktiv && setStand({ kennung, profil: null, fehler: e instanceof Error ? e.message : String(e) })
    );
    return () => {
      aktiv = false;
    };
  }, [kennung]);
  if (!kennung) return { profil: null, laedt: false, fehler: null };
  const profil = fertig.get(kennung) ?? (stand.kennung === kennung ? stand.profil : null);
  const fehler = profil || stand.kennung !== kennung ? null : stand.fehler;
  return { profil, laedt: !profil && !fehler, fehler };
}
