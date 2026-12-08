import type { fmt4 } from '@fmt/core';

/** Zahlen der Methodenprofile für die Systematik: Aussagen je Rolle, Aussageart und W-Feld. */
export interface ProfilBestand {
  methoden: number;
  /** Methoden mit mindestens einer Aussage (Hilfen tragen keine). */
  mitAussagen: number;
  aussagen: number;
  vorschlaege: number;
  rollen: Record<string, number>;
  arten: Record<string, number>;
  /** Facetten mit mindestens einer Aussage an einer Methode. */
  facettenMitAussagen: number;
  /** Aussagen je W-Feld; eine Facette in zwei W-Feldern zählt in beiden. */
  jeWFeld: Record<string, number>;
}

export function profilBestand(b: fmt4.ProfilBuendel): ProfilBestand {
  const rollen: Record<string, number> = {};
  const arten: Record<string, number> = {};
  const jeWFeld: Record<string, number> = {};
  const benutzt = new Set<number>();
  let aussagen = 0;
  let vorschlaege = 0;
  let mitAussagen = 0;
  for (const m of b.methoden) {
    if (m.a.length) mitAussagen++;
    for (const [i, , extra] of m.a) {
      const f = b.facetten[i];
      aussagen++;
      benutzt.add(i);
      if (extra?.v) vorschlaege++;
      const rolle = extra?.r ?? f.rolle;
      if (rolle) rollen[rolle] = (rollen[rolle] ?? 0) + 1;
      if (f.aussageart) arten[f.aussageart] = (arten[f.aussageart] ?? 0) + 1;
      for (const w of f.w_felder) jeWFeld[w] = (jeWFeld[w] ?? 0) + 1;
    }
  }
  return { methoden: b.methoden.length, mitAussagen, aussagen, vorschlaege, rollen, arten, facettenMitAussagen: benutzt.size, jeWFeld };
}

/** Frühere Sprungmarken der Systematik und ihr heutiges Ziel (alte Links bleiben gültig). */
export const ALTE_SPRUNGMARKEN: Record<string, string> = { sichten: 'w-felder', merkmale: 'facetten' };

/** Heutige Sprungmarke zu einem Hash wie „#sichten“; undefined, wenn er nicht umgeleitet wird. */
export function neueSprungmarke(hash: string): string | undefined {
  return ALTE_SPRUNGMARKEN[hash.replace(/^#/, '')];
}
