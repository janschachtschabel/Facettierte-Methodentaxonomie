/**
 * Materialanbindung, Entwurfsstand (Vorabkonzept vom 11.12.2026, docs/konzepte/materialanbindung): vier FMT-Vokabulare
 * (data/entwurf/materialvokabulare.json) und die Auszeichnung der Methoden (data/entwurf/materialauszeichnung.json).
 * Suche und Planung lesen die Auszeichnung nicht; die automatischen Materialvorschläge (phasenmaterial.ts) lesen Bedarf
 * und Herkunft.
 */

export interface MaterialVokabularWert {
  id: string;
  label: string;
  definition: string;
  beispiel: string;
  /** Begriffe aus OEH new_lrt (UUID-Teil der URI), als skos:relatedMatch. */
  oeh?: string[];
}

export interface MaterialVokabular {
  id: 'materialbedarf' | 'materialfunktion' | 'materialherkunft' | 'materialanforderung';
  titel: string;
  beschreibung: string;
  werte: MaterialVokabularWert[];
}

export interface MaterialVokabulare {
  titel: string;
  beschreibung: string;
  ns: string;
  creator: string;
  license: string;
  version: string;
  status: string;
  /** Präfix der OEH-new_lrt-URIs. */
  oeh: string;
  vokabulare: MaterialVokabular[];
}

/** Menge eines Materials: einmal für den Plan, je Person, Gruppe, Teilthema oder Teilgruppe. */
export const MATERIAL_JE = ['plan', 'person', 'gruppe', 'teilthema', 'teilgruppe'] as const;
export type MaterialJe = (typeof MATERIAL_JE)[number];

/** Ein Materialplatz in einem Ablaufschritt der Methode (komposition.schritte[].nr). */
export interface MaterialPlatz {
  schritt: number;
  funktion: string;
  herkunft: string;
  je?: MaterialJe;
  anforderung?: string[];
  /** Nur bei Herkunft lernprodukt: Schritt dieser Methode, in dem das Lernprodukt entsteht; fehlt er, stammt es aus einer früheren Phase des Plans. */
  aus_schritt?: number;
  /** false: optional (Standard: Pflicht). */
  pflicht?: boolean;
  hinweis?: string;
}

export interface MaterialMethode {
  bedarf: string;
  /** Herkunft je Angabe in beschreibung.material, gleiche Reihenfolge. */
  herkunft: string[];
  plaetze?: MaterialPlatz[];
  /** Offener Prüfpunkt der Erstbefüllung. */
  pruefen?: string;
}

export interface MaterialAuszeichnung {
  titel: string;
  beschreibung: string;
  status: 'entwurf';
  stand: string;
  methoden: Record<string, MaterialMethode>;
}

export interface MaterialEntwurf {
  vokabulare: MaterialVokabulare;
  auszeichnung: MaterialAuszeichnung;
}

/** Was die Prüfung je Methode braucht: Materialangaben und Nummern der Ablaufschritte. */
export interface MaterialPruefMethode {
  kennung: string;
  material: string[];
  schritte: number[];
}

/** Liest Materialangaben und Schrittnummern aus den FMT-4.1-Methodenprofilen (data/fmt4/methoden). */
export function methodenFuerMaterialpruefung(profile: Array<{ kennung: string; beschreibung?: Record<string, unknown> }>): MaterialPruefMethode[] {
  return profile.map((p) => {
    const roh = p as unknown as { komposition?: { schritte?: Array<{ nr: number }> } };
    const material = p.beschreibung?.material;
    return {
      kennung: p.kennung,
      material: Array.isArray(material) ? (material as string[]) : [],
      schritte: (roh.komposition?.schritte ?? []).map((s) => s.nr)
    };
  });
}

const MIT_PLAETZEN = new Set(['vorzubereiten', 'speziell']);

/** Prüft die Auszeichnung gegen Vokabulare und Methodenprofile. Leere Liste = gültig. */
export function pruefeMaterialEntwurf(
  vok: MaterialVokabulare,
  a: MaterialAuszeichnung,
  methoden: MaterialPruefMethode[],
  weiterleitungen: Record<string, string> = {}
): string[] {
  const werte = (id: MaterialVokabular['id']) => new Set(vok.vokabulare.find((v) => v.id === id)?.werte.map((w) => w.id) ?? []);
  const bedarf = werte('materialbedarf');
  const funktion = werte('materialfunktion');
  const herkunft = werte('materialherkunft');
  const anforderung = werte('materialanforderung');
  const je = new Set<string>(MATERIAL_JE);
  const profil = new Map(methoden.map((m) => [m.kennung, m]));
  const fehler: string[] = [];

  for (const m of methoden) if (!a.methoden[m.kennung]) fehler.push(`${m.kennung}: fehlt in der Auszeichnung`);

  for (const [k, e] of Object.entries(a.methoden)) {
    if (weiterleitungen[k]) {
      fehler.push(`${k}: alte Kennung, gilt jetzt ${weiterleitungen[k]}`);
      continue;
    }
    const p = profil.get(k);
    if (!p) {
      fehler.push(`${k}: unbekannte Methode`);
      continue;
    }
    if (!bedarf.has(e.bedarf)) fehler.push(`${k}: unbekannter Bedarf ${e.bedarf}`);
    if (!Array.isArray(e.herkunft)) {
      fehler.push(`${k}: Herkunft fehlt`);
      continue;
    }
    if (e.herkunft.length !== p.material.length) fehler.push(`${k}: Herkunft hat ${e.herkunft.length} Angaben, Material ${p.material.length}`);
    e.herkunft.forEach((h, i) => {
      if (!herkunft.has(h)) fehler.push(`${k}: unbekannte Herkunft ${h} (Angabe ${i + 1})`);
    });
    fehler.push(...bedarfWiderspruch(k, e.bedarf, e.herkunft));
    const plaetze = e.plaetze ?? [];
    if (plaetze.length && !MIT_PLAETZEN.has(e.bedarf)) fehler.push(`${k}: Plätze nur bei Bedarf vorzubereiten oder speziell`);
    const schritte = new Set(p.schritte);
    plaetze.forEach((pl, i) => {
      const ort = `${k} Platz ${i + 1}`;
      if (!schritte.has(pl.schritt)) fehler.push(`${ort}: Schritt ${pl.schritt} fehlt`);
      if (!funktion.has(pl.funktion)) fehler.push(`${ort}: unbekannte Funktion ${pl.funktion}`);
      if (!herkunft.has(pl.herkunft)) fehler.push(`${ort}: unbekannte Herkunft ${pl.herkunft}`);
      if (pl.herkunft !== 'lernprodukt' && !e.herkunft.includes(pl.herkunft))
        fehler.push(`${ort}: Herkunft ${pl.herkunft} steht bei keiner Materialangabe`);
      if (pl.je !== undefined && !je.has(pl.je)) fehler.push(`${ort}: unbekannte Menge ${pl.je}`);
      const anf = pl.anforderung ?? [];
      if (anf.length > 2) fehler.push(`${ort}: höchstens 2 Anforderungen`);
      anf.forEach((x) => {
        if (!anforderung.has(x)) fehler.push(`${ort}: unbekannte Anforderung ${x}`);
      });
      if (pl.herkunft === 'lernprodukt') {
        // Ohne aus_schritt stammt das Lernprodukt aus einer früheren Phase des Plans (Textlupe nach einer Schreibphase).
        if (pl.aus_schritt === undefined) return;
        if (pl.aus_schritt >= pl.schritt) fehler.push(`${ort}: aus_schritt ${pl.aus_schritt} muss vor Schritt ${pl.schritt} liegen`);
        else if (!schritte.has(pl.aus_schritt)) fehler.push(`${ort}: aus_schritt ${pl.aus_schritt} fehlt`);
      } else if (pl.aus_schritt !== undefined) {
        fehler.push(`${ort}: aus_schritt nur bei Herkunft lernprodukt`);
      }
    });
  }
  return fehler;
}

/**
 * Bedarf und Herkunft der Angaben müssen zusammenpassen: „keins“ nur mit allgemeinem Material oder Lernprodukten,
 * „standardausstattung“ ohne Themenmaterial, Vorlage oder Werkzeug, „speziell“ nur mit Werkzeug oder Ausstattung.
 */
export function bedarfWiderspruch(k: string, bedarf: string, herkunft: string[]): string[] {
  const hat = (...h: string[]) => herkunft.some((x) => h.includes(x));
  if (bedarf === 'keins' && herkunft.some((x) => x !== 'allgemein' && x !== 'lernprodukt'))
    return [`${k}: Bedarf keins, aber Herkunft ${herkunft.join(', ')}`];
  if (bedarf === 'standardausstattung' && hat('thema', 'vorlage', 'werkzeug'))
    return [`${k}: Bedarf standardausstattung, aber Herkunft ${herkunft.join(', ')}`];
  if (bedarf === 'speziell' && !hat('werkzeug', 'ausstattung')) return [`${k}: Bedarf speziell ohne Werkzeug oder Ausstattung`];
  return [];
}

