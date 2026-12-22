import crypto from 'node:crypto';
import fs from 'node:fs';
import { nurMethoden, type FmtData, type OehSubjectCrosswalk, type VocabValue, type suchkern } from '@fmt/core';
import type { TextmodellId, TextRolle } from './textmodell-profile.js';
import { methodenText, ZIELART_PROTOTYPEN } from './prototypen.js';

/** A sentence encoder: normalised vectors, one per text. */
export interface TextEncoder {
  modelId: string;
  /** Model profile; thresholds belong to it (llm/textsignale.ts). */
  profil: TextmodellId;
  /** Checksum of the model file: precomputed vectors are used only for the same model. */
  pruefsumme: string;
  dim: number;
  /** Requests and index entries may be encoded differently (TextRolle). */
  encode(texts: string[], rolle: TextRolle): Promise<Float32Array[]>;
}

export interface TextmodellEintrag {
  art: 'zielart' | 'methode' | 'wert';
  code: string;
  /** Vocabulary (scheme id) of a value. */
  schema?: string;
  text: string;
}

export interface TextmodellVektoren {
  modelId: string;
  pruefsumme: string;
  dim: number;
  /** Key `art:schema:code` → vector. */
  eintraege: Record<string, Float32Array>;
  /** Key → hash of the text the vector was computed from; a vector whose text changed is encoded again. */
  textHash?: Record<string, string>;
}

/** A crosswalk vocabulary (e.g. OEH didacticPlanningTools): concepts with code (URI or id), label, altLabels, definition. */
export interface TextmodellCrosswalk {
  id: string;
  titel: string;
  konzepte: Array<{ code: string; label: string; alt?: string[]; definition?: string }>;
}

export interface TextmodellAnalyse {
  /** Learning-goal kinds by similarity, best first: [code, cosine]. */
  zielart: Array<[string, number]>;
  /** The 40 most similar methods: kennung → cosine. */
  methods: Record<string, number>;
  /** Per vocabulary the three most similar values: [id, cosine]. */
  werte: Record<string, Array<[string, number]>>;
  dauerMs: number;
}

export interface TextmodellIndex {
  modelId: string;
  profil: TextmodellId;
  pruefsumme: string;
  /** Number of texts encoded while building (0 when every vector came precomputed). */
  neuBerechnet: number;
  analyse(text: string): Promise<TextmodellAnalyse>;
  vektoren(): TextmodellVektoren;
}

const schluessel = (t: TextmodellEintrag) => `${t.art}:${t.schema || ''}:${t.code}`;

/** sha256 of the text, first 16 hex digits. */
export const textHash = (text: string) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);

/**
 * Schemes without vectors: dqr is no method property since FMT 4.0 (construct error); a level named in the request
 * stays context and is read by pattern.
 */
const OHNE_VEKTOR = new Set(['dqr']);

interface SkosKonzept {
  id: string;
  prefLabel?: Record<string, string>;
  altLabel?: Record<string, string[]>;
  definition?: Record<string, string>;
  narrower?: SkosKonzept[];
}

/** Crosswalk from a SKOS concept scheme (hasTopConcept/narrower) with German labels. */
export function crosswalkAusSkos(id: string, skos: { title?: Record<string, string>; hasTopConcept?: SkosKonzept[] }): TextmodellCrosswalk {
  const konzepte: TextmodellCrosswalk['konzepte'] = [];
  const walk = (k: SkosKonzept) => {
    konzepte.push({ code: k.id, label: k.prefLabel?.de || k.id, alt: k.altLabel?.de, definition: k.definition?.de });
    (k.narrower || []).forEach(walk);
  };
  (skos.hasTopConcept || []).forEach(walk);
  return { id, titel: skos.title?.de || id, konzepte };
}

/** Crosswalk of the OEH school and university subjects (ids of data/crosswalk/oeh-faecher.json). */
export function crosswalkAusFaechern(id: string, f: OehSubjectCrosswalk): TextmodellCrosswalk {
  const konzepte = [...f.schulfaecher, ...(f.hochschulfaecher || [])].map((s) => ({ code: s.id, label: s.label, alt: s.alt }));
  return { id, titel: 'Fach', konzepte };
}

const werteVon = (s: FmtData['schemes'][number]): VocabValue[] => s.werte || (s.gruppen || []).flatMap((g) => g.werte);

/** FMT 3.0 sources: vocabularies (terms with label and definition) and the categories of the input contract. */
export type SuchkernQuellen = Pick<suchkern.SuchkernData, 'vokabulare' | 'eingabevokabulare'> & Partial<Pick<suchkern.SuchkernData, 'typisierung'>>;

const begriffText = (t: suchkern.Begriff) => [t.pref_label_de, ...(t.aliases || []).map((a) => a.label_de), t.definition_de].filter(Boolean).join('. ');

/**
 * Values of the input contract's enumerations (eingabevokabulare): a value that stands for an FMT 3.0 term gets the
 * term's label and definition, a plain value its category and word. A category that repeats a vocabulary already
 * listed (handlung2, handlung_zuhause → actions) is left out: the same vectors serve it.
 */
function eingabeTexte(f3: SuchkernQuellen): TextmodellEintrag[] {
  const begriffe = new Map(f3.vokabulare.flatMap((v) => v.terms.map((t) => [t.id, t] as const)));
  const gesehen = new Set<string>();
  const texte: TextmodellEintrag[] = [];
  for (const [kategorie, k] of Object.entries(f3.eingabevokabulare.kategorien)) {
    if (k.typ !== 'aufzaehlung' && k.typ !== 'menge') continue;
    const werte = k.werte;
    if (typeof werte === 'string' && werte.startsWith('vokabular:')) {
      const vok = f3.vokabulare.find((v) => v.id === werte.slice('vokabular:'.length));
      if (!vok || gesehen.has(werte)) continue;
      gesehen.add(werte);
      for (const t of vok.terms) texte.push({ art: 'wert', code: t.id, schema: `eingabe:${kategorie}`, text: begriffText(t) });
    } else if (Array.isArray(werte)) {
      const zuBegriff = (k.fmt_begriffe || {}) as Record<string, string>;
      for (const w of werte) {
        if (typeof w !== 'string') continue;
        const b = begriffe.get(zuBegriff[w]);
        const wort = w.replace(/[_-]+/g, ' ');
        texte.push({ art: 'wert', code: w, schema: `eingabe:${kategorie}`, text: b ? `${wort}: ${begriffText(b)}` : `${kategorie.replace(/_/g, ' ')}: ${wort}` });
      }
    }
  }
  return texte;
}

/**
 * Everything that gets a precomputed vector: learning-goal kinds, methods (no helps), all vocabulary values (except
 * OHNE_VEKTOR) and, with FMT 3.0, the values of the input contract's categories, every term of every FMT 3.0 vocabulary
 * (vokabular:<id>) and of the typing vocabularies (typisierung:<id>); with crosswalks every concept (crosswalk:<id>).
 */
export function textmodellTexte(data: Pick<FmtData, 'bausteine' | 'schemes'>, f3?: SuchkernQuellen | null, crosswalks?: TextmodellCrosswalk[] | null): TextmodellEintrag[] {
  const texte: TextmodellEintrag[] = ZIELART_PROTOTYPEN.map((z) => ({ art: 'zielart', code: z.code, text: `${z.label}: ${z.text}` }));
  for (const b of nurMethoden(data.bausteine)) texte.push({ art: 'methode', code: b.kennung, text: methodenText(b) });
  for (const s of data.schemes) {
    if (OHNE_VEKTOR.has(s.id)) continue;
    for (const w of werteVon(s)) {
      const text = [w.label, ...(w.alt || []), w.definition || ''].filter(Boolean).join('. ');
      texte.push({ art: 'wert', code: w.id, schema: s.id, text: `${s.titel}: ${text}` });
    }
  }
  if (f3) {
    texte.push(...eingabeTexte(f3));
    for (const v of f3.vokabulare) for (const t of v.terms) texte.push({ art: 'wert', code: t.id, schema: `vokabular:${v.id}`, text: `${v.label_de}: ${begriffText(t)}` });
    for (const v of f3.typisierung?.vokabulare || [])
      for (const t of v.terms) {
        const text = [t.pref_label_de, ...(t.aliases || []), t.definition_de].filter(Boolean).join('. ');
        texte.push({ art: 'wert', code: t.id, schema: `typisierung:${v.id}`, text: `${v.label_de}: ${text}` });
      }
  }
  for (const c of crosswalks || [])
    for (const k of c.konzepte) {
      const text = [k.label, ...(k.alt || []), k.definition || ''].filter(Boolean).join('. ');
      texte.push({ art: 'wert', code: k.code, schema: `crosswalk:${c.id}`, text: `${c.titel}: ${text}` });
    }
  return texte;
}

function dot(a: Float32Array, b: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

const rund = (x: number) => Math.round(x * 10000) / 10000;

/**
 * Builds the index. Vectors from `vorberechnet` (one source or several, e.g. dist-data and the cache next to the
 * model) are taken when they come from the same model (checksum and dimension) and from the same text (text hash);
 * per key the first source with a matching entry wins. Every missing or stale text is encoded now, so a stale or
 * partial file never mixes two models or an old text into the index.
 */
export async function buildTextmodellIndex(
  encoder: TextEncoder,
  data: Pick<FmtData, 'bausteine' | 'schemes'>,
  vorberechnet?: TextmodellVektoren | null | Array<TextmodellVektoren | null>,
  f3?: SuchkernQuellen | null,
  crosswalks?: TextmodellCrosswalk[] | null
): Promise<TextmodellIndex> {
  const texte = textmodellTexte(data, f3, crosswalks);
  const hash = new Map(texte.map((t) => [schluessel(t), textHash(t.text)]));
  const quellen = (Array.isArray(vorberechnet) ? vorberechnet : [vorberechnet]).filter(
    (q): q is TextmodellVektoren => !!q && q.pruefsumme === encoder.pruefsumme && q.dim === encoder.dim
  );
  const vek = new Map<string, Float32Array>();
  for (const t of texte) {
    const k = schluessel(t);
    for (const q of quellen) {
      const v = q.eintraege[k];
      if (v && v.length === encoder.dim && q.textHash?.[k] === hash.get(k)) {
        vek.set(k, v);
        break;
      }
    }
  }
  const fehlend = texte.filter((t) => !vek.has(schluessel(t)));
  if (fehlend.length) {
    const neu = await encoder.encode(fehlend.map((t) => t.text), 'eintrag');
    fehlend.forEach((t, i) => vek.set(schluessel(t), neu[i]));
  }
  const eintraege = texte.map((t) => ({ ...t, vec: vek.get(schluessel(t)) as Float32Array }));
  const zielarten = eintraege.filter((e) => e.art === 'zielart');
  const methoden = eintraege.filter((e) => e.art === 'methode');
  const werte = eintraege.filter((e) => e.art === 'wert');

  return {
    modelId: encoder.modelId,
    profil: encoder.profil,
    pruefsumme: encoder.pruefsumme,
    neuBerechnet: fehlend.length,
    async analyse(text: string): Promise<TextmodellAnalyse> {
      const t0 = Date.now();
      if (!text || !text.trim()) return { zielart: [], methods: {}, werte: {}, dauerMs: 0 };
      const [q] = await encoder.encode([text], 'anfrage');
      const zielart = zielarten.map((z) => [z.code, rund(dot(q, z.vec))] as [string, number]).sort((a, b) => b[1] - a[1]);
      const methods = Object.fromEntries(
        methoden
          .map((m) => [m.code, rund(dot(q, m.vec))] as [string, number])
          .sort((a, b) => b[1] - a[1])
          .slice(0, 40)
      );
      const proSchema = new Map<string, Array<[string, number]>>();
      for (const w of werte) {
        const liste = proSchema.get(w.schema as string) || [];
        liste.push([w.code, rund(dot(q, w.vec))]);
        proSchema.set(w.schema as string, liste);
      }
      const werteTop = Object.fromEntries([...proSchema].map(([s, l]) => [s, l.sort((a, b) => b[1] - a[1]).slice(0, 3)]));
      return { zielart, methods, werte: werteTop, dauerMs: Date.now() - t0 };
    },
    vektoren(): TextmodellVektoren {
      const textHashe = Object.fromEntries([...vek.keys()].map((k) => [k, hash.get(k) as string]));
      return { modelId: encoder.modelId, pruefsumme: encoder.pruefsumme, dim: encoder.dim, eintraege: Object.fromEntries(vek), textHash: textHashe };
    }
  };
}

/** Writes the vectors as JSON with base64 float32 (about 6 MB for ~1,400 texts at 768 dimensions). */
export function schreibeVektordatei(datei: string, v: TextmodellVektoren): void {
  const eintraege = Object.fromEntries(
    Object.entries(v.eintraege).map(([k, vec]) => [k, Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength).toString('base64')])
  );
  fs.writeFileSync(datei, JSON.stringify({ modelId: v.modelId, pruefsumme: v.pruefsumme, dim: v.dim, textHash: v.textHash || {}, eintraege }));
}

/** Reads a vector file; null when it is missing or unreadable. */
export function leseVektordatei(datei: string): TextmodellVektoren | null {
  try {
    const roh = JSON.parse(fs.readFileSync(datei, 'utf8')) as {
      modelId: string;
      pruefsumme: string;
      dim: number;
      textHash?: Record<string, string>;
      eintraege: Record<string, string>;
    };
    if (typeof roh.pruefsumme !== 'string' || typeof roh.dim !== 'number' || !roh.eintraege) return null;
    const eintraege: Record<string, Float32Array> = {};
    for (const [k, b64] of Object.entries(roh.eintraege)) {
      const buf = Buffer.from(b64, 'base64');
      eintraege[k] = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    }
    return { modelId: roh.modelId, pruefsumme: roh.pruefsumme, dim: roh.dim, eintraege, textHash: roh.textHash };
  } catch {
    return null;
  }
}
