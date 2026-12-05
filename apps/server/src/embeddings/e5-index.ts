import fs from 'node:fs';
import { nurMethoden, type FmtData, type VocabValue, type fmt3 } from '@fmt/core';
import { methodenText, ZIELART_PROTOTYPEN } from './prototypen.js';

/** A sentence encoder: normalised vectors, one per text. */
export interface TextEncoder {
  modelId: string;
  /** Checksum of the model file: precomputed vectors are used only for the same model. */
  pruefsumme: string;
  dim: number;
  encode(texts: string[]): Promise<Float32Array[]>;
}

export interface E5Text {
  art: 'zielart' | 'methode' | 'wert';
  code: string;
  /** Vocabulary (scheme id) of a value. */
  schema?: string;
  text: string;
}

export interface E5Vektoren {
  modelId: string;
  pruefsumme: string;
  dim: number;
  /** Key `art:schema:code` → vector. */
  eintraege: Record<string, Float32Array>;
}

export interface E5Analyse {
  /** Learning-goal kinds by similarity, best first: [code, cosine]. */
  zielart: Array<[string, number]>;
  /** The 40 most similar methods: kennung → cosine. */
  methods: Record<string, number>;
  /** Per vocabulary the three most similar values: [id, cosine]. */
  werte: Record<string, Array<[string, number]>>;
  dauerMs: number;
}

export interface E5Index {
  modelId: string;
  pruefsumme: string;
  /** Number of texts encoded while building (0 when every vector came precomputed). */
  neuBerechnet: number;
  analyse(text: string): Promise<E5Analyse>;
  vektoren(): E5Vektoren;
}

const schluessel = (t: E5Text) => `${t.art}:${t.schema || ''}:${t.code}`;

const werteVon = (s: FmtData['schemes'][number]): VocabValue[] => s.werte || (s.gruppen || []).flatMap((g) => g.werte);

/** FMT 3.0 sources: vocabularies (terms with label and definition) and the categories of the input contract. */
export type Fmt3Quellen = Pick<fmt3.Fmt3Data, 'vokabulare' | 'eingabevokabulare'>;

const begriffText = (t: fmt3.Begriff) => [t.pref_label_de, ...(t.aliases || []).map((a) => a.label_de), t.definition_de].filter(Boolean).join('. ');

/**
 * Values of the input contract's enumerations (eingabevokabulare): a value that stands for an FMT 3.0 term gets the
 * term's label and definition, a plain value its category and word. A category that repeats a vocabulary already
 * listed (handlung2, handlung_zuhause → actions) is left out: the same vectors serve it.
 */
function eingabeTexte(f3: Fmt3Quellen): E5Text[] {
  const begriffe = new Map(f3.vokabulare.flatMap((v) => v.terms.map((t) => [t.id, t] as const)));
  const gesehen = new Set<string>();
  const texte: E5Text[] = [];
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
 * Everything that gets a precomputed vector: learning-goal kinds, methods (no helps), all vocabulary values and, with
 * FMT 3.0, the values of the input contract's categories and every term of every FMT 3.0 vocabulary (fmt3:<id>).
 */
export function e5Texte(data: Pick<FmtData, 'bausteine' | 'schemes'>, f3?: Fmt3Quellen | null): E5Text[] {
  const texte: E5Text[] = ZIELART_PROTOTYPEN.map((z) => ({ art: 'zielart', code: z.code, text: `${z.label}: ${z.text}` }));
  for (const b of nurMethoden(data.bausteine)) texte.push({ art: 'methode', code: b.kennung, text: methodenText(b) });
  for (const s of data.schemes) {
    for (const w of werteVon(s)) {
      const text = [w.label, ...(w.alt || []), w.definition || ''].filter(Boolean).join('. ');
      texte.push({ art: 'wert', code: w.id, schema: s.id, text: `${s.titel}: ${text}` });
    }
  }
  if (f3) {
    texte.push(...eingabeTexte(f3));
    for (const v of f3.vokabulare) for (const t of v.terms) texte.push({ art: 'wert', code: t.id, schema: `fmt3:${v.id}`, text: `${v.label_de}: ${begriffText(t)}` });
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
 * Builds the index. Vectors from `vorberechnet` are taken when they come from the same model (checksum and
 * dimension); every missing text is encoded now, so a stale or partial file never mixes two models.
 */
export async function buildE5Index(
  encoder: TextEncoder,
  data: Pick<FmtData, 'bausteine' | 'schemes'>,
  vorberechnet?: E5Vektoren | null,
  f3?: Fmt3Quellen | null
): Promise<E5Index> {
  const texte = e5Texte(data, f3);
  const passt = vorberechnet && vorberechnet.pruefsumme === encoder.pruefsumme && vorberechnet.dim === encoder.dim;
  const vek = new Map<string, Float32Array>();
  if (passt) for (const t of texte) {
    const v = vorberechnet.eintraege[schluessel(t)];
    if (v && v.length === encoder.dim) vek.set(schluessel(t), v);
  }
  const fehlend = texte.filter((t) => !vek.has(schluessel(t)));
  if (fehlend.length) {
    const neu = await encoder.encode(fehlend.map((t) => t.text));
    fehlend.forEach((t, i) => vek.set(schluessel(t), neu[i]));
  }
  const eintraege = texte.map((t) => ({ ...t, vec: vek.get(schluessel(t)) as Float32Array }));
  const zielarten = eintraege.filter((e) => e.art === 'zielart');
  const methoden = eintraege.filter((e) => e.art === 'methode');
  const werte = eintraege.filter((e) => e.art === 'wert');

  return {
    modelId: encoder.modelId,
    pruefsumme: encoder.pruefsumme,
    neuBerechnet: fehlend.length,
    async analyse(text: string): Promise<E5Analyse> {
      const t0 = Date.now();
      if (!text || !text.trim()) return { zielart: [], methods: {}, werte: {}, dauerMs: 0 };
      const [q] = await encoder.encode([text]);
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
    vektoren(): E5Vektoren {
      return { modelId: encoder.modelId, pruefsumme: encoder.pruefsumme, dim: encoder.dim, eintraege: Object.fromEntries(vek) };
    }
  };
}

/** Writes the vectors as JSON with base64 float32 (about 1 MB for ~600 texts at 384 dimensions). */
export function schreibeVektordatei(datei: string, v: E5Vektoren): void {
  const eintraege = Object.fromEntries(
    Object.entries(v.eintraege).map(([k, vec]) => [k, Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength).toString('base64')])
  );
  fs.writeFileSync(datei, JSON.stringify({ modelId: v.modelId, pruefsumme: v.pruefsumme, dim: v.dim, eintraege }));
}

/** Reads a vector file; null when it is missing or unreadable. */
export function leseVektordatei(datei: string): E5Vektoren | null {
  try {
    const roh = JSON.parse(fs.readFileSync(datei, 'utf8')) as { modelId: string; pruefsumme: string; dim: number; eintraege: Record<string, string> };
    if (typeof roh.pruefsumme !== 'string' || typeof roh.dim !== 'number' || !roh.eintraege) return null;
    const eintraege: Record<string, Float32Array> = {};
    for (const [k, b64] of Object.entries(roh.eintraege)) {
      const buf = Buffer.from(b64, 'base64');
      eintraege[k] = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    }
    return { modelId: roh.modelId, pruefsumme: roh.pruefsumme, dim: roh.dim, eintraege };
  } catch {
    return null;
  }
}
