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

/** Frühere Sprungmarken der Systematik und ihr heutiges Ziel auf der Seite (alte Links bleiben gültig). */
export const ALTE_SPRUNGMARKEN: Record<string, string> = { sichten: 'w-felder', einstieg: 'gesamtbild' };

/** Frühere Sprungmarken, deren Inhalt die Seite verlassen hat, und die Seite, auf der er heute steht. */
export const ALTE_SEITEN: Record<string, string> = { facetten: '/katalog/facetten', merkmale: '/katalog/facetten' };

/** Heutige Sprungmarke zu einem Hash wie „#sichten“; undefined, wenn er nicht umgeleitet wird. */
export function neueSprungmarke(hash: string): string | undefined {
  return ALTE_SPRUNGMARKEN[hash.replace(/^#/, '')];
}

/** Eine echte Aussage aus den Profilen für die Anatomie-Grafik der Systematik. */
export interface AussageBeispiel {
  /** Kennung der Methode (für den Abruf ihres vollständigen Profils). */
  kennung: string;
  methode: string;
  facetteId: string;
  facetteLabel: string;
  wFelder: string[];
  wert: string;
  /** Gespeicherter Wert, wie er im Profil steht. */
  roh: unknown;
  rolle?: string;
  kraft?: string;
  aussageart?: string;
  werttyp?: string;
  vorschlag: boolean;
}

/**
 * Wählt eine harte Bedingung mit Begriff als Wert, bevorzugt am Gruppenpuzzle (in jedem Kollegium bekannt); sonst die erste
 * harte Bedingung, sonst die erste Aussage überhaupt. Der Klartext des Werts kommt aus dem Bündel.
 */
export function aussageBeispiel(b: fmt4.ProfilBuendel, bevorzugt = 'gruppenpuzzle'): AussageBeispiel | undefined {
  const kandidaten = [...b.methoden].sort((x, y) => Number(y.kennung === bevorzugt) - Number(x.kennung === bevorzugt));
  const art = (m: (typeof b.methoden)[number], a: fmt4.BuendelAussage) => {
    const f = b.facetten[a[0]];
    return { f, rolle: a[2]?.r ?? f.rolle, kraft: a[2]?.k };
  };
  let treffer: { m: (typeof b.methoden)[number]; a: fmt4.BuendelAussage } | undefined;
  for (const m of kandidaten) {
    const a = m.a.find((x) => {
      const { f, rolle, kraft } = art(m, x);
      return rolle === 'bedingung' && kraft === 'hart' && typeof x[1] === 'string' && f.werttyp === 'code';
    });
    if (a) {
      treffer = { m, a };
      break;
    }
  }
  treffer ??= kandidaten.flatMap((m) => m.a.map((a) => ({ m, a }))).find(Boolean);
  if (!treffer) return undefined;
  const { m, a } = treffer;
  const { f, rolle, kraft } = art(m, a);
  const roh = a[1];
  const wert = typeof roh === 'string' ? (f.werte?.[roh] ?? roh) : typeof roh === 'boolean' ? (roh ? 'ja' : 'nein') : JSON.stringify(roh);
  return {
    kennung: m.kennung,
    methode: m.name,
    facetteId: f.id,
    facetteLabel: f.label,
    wFelder: f.w_felder,
    wert,
    roh,
    ...(rolle ? { rolle } : {}),
    ...(kraft ? { kraft } : {}),
    ...(f.aussageart ? { aussageart: f.aussageart } : {}),
    ...(f.werttyp ? { werttyp: f.werttyp } : {}),
    vorschlag: Boolean(a[2]?.v)
  };
}

/**
 * Prüfstand und Quelle der Beispielaussage im vollständigen Methodenprofil (GET /api/profiles/<kennung>?herkunft=1): die
 * Aussage mit derselben Facette und demselben gespeicherten Wert. null ohne Profil oder ohne Treffer.
 */
export function aussageHerkunft(profil: fmt4.Profil | null, x: AussageBeispiel): { review?: string; quelle?: string } | null {
  if (!profil) return null;
  const roh = JSON.stringify(x.roh);
  const a = (profil.aussagen ?? []).find((y) => y.facette === x.facetteId && JSON.stringify(y.wert) === roh);
  if (!a) return null;
  return { review: a.review, quelle: a.quelle };
}
