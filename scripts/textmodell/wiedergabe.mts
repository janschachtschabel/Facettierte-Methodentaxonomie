/**
 * Textmodell ohne Modell nachspielen: aufnahme.mts zeichnet auf einem Rechner mit Modell die Vektoren aller Texte der
 * Messungen auf, hier spielt ein Encoder sie ab. So laufen Messungen dort, wo huggingface.co gesperrt ist. Texte stehen
 * nur als Prüfsumme in der Datei; ein Text ohne Aufnahme bricht ab (keine stillen Nullvektoren).
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { textHash, type TextEncoder } from '../../apps/server/src/embeddings/textmodell-index.js';
import type { TextmodellId, TextRolle } from '../../apps/server/src/embeddings/textmodell-profile.js';

export interface Aufnahme {
  modelId: string;
  profil: TextmodellId;
  pruefsumme: string;
  dim: number;
  /** Rolle → Prüfsumme des Textes → Vektor (int16, Skala 1/32767, base64). */
  vektoren: Record<TextRolle, Record<string, string>>;
  zeiten: Record<string, unknown>;
}

export const packe = (v: Float32Array) => Buffer.from(Int16Array.from(v, (x) => Math.round(x * 32767)).buffer).toString('base64');
const entpacke = (s: string) => {
  const b = Buffer.from(s, 'base64');
  return Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), (x) => x / 32767);
};

export const liesAufnahme = (datei: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(datei)).toString('utf8')) as Aufnahme;

export function wiedergabe(datei: string): TextEncoder {
  const a = liesAufnahme(datei);
  return {
    modelId: a.modelId,
    profil: a.profil,
    pruefsumme: a.pruefsumme,
    dim: a.dim,
    async encode(texte, rolle) {
      return texte.map((t) => {
        const v = a.vektoren[rolle][textHash(t)];
        if (!v) throw new Error(`Text ohne Aufnahme (${rolle}): ${t.slice(0, 80)}`);
        return entpacke(v);
      });
    }
  };
}
