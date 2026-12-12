/**
 * E5 ohne Modell nachspielen: Auf einem Rechner mit Modell zeichnet ein Encoder-Wrapper jeden kodierten Text mit
 * seinem Vektor auf; in der Cloud spielt ein Encoder die Aufnahme wieder ab. So laufen Ablationen der E5-Wege dort,
 * wo das Modell nicht ladbar ist. Ein Text ohne Aufnahme bricht ab (keine stillen Nullvektoren).
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import type { TextEncoder } from '../../apps/server/src/embeddings/e5-index.js';

interface Aufnahme { modelId: string; pruefsumme: string; dim: number; vektoren: Record<string, string> }

const b64 = (v: Float32Array) => Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64');
const vonB64 = (s: string) => {
  const buf = Buffer.from(s, 'base64');
  return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};

function lies(datei: string): Aufnahme | null {
  if (!fs.existsSync(datei)) return null;
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(datei)).toString('utf8')) as Aufnahme;
}

export function aufnehmend(inner: TextEncoder, datei: string): TextEncoder & { speichern(): number } {
  const alt = lies(datei);
  const vektoren: Record<string, string> = alt && alt.pruefsumme === inner.pruefsumme ? { ...alt.vektoren } : {};
  return {
    modelId: inner.modelId,
    pruefsumme: inner.pruefsumme,
    dim: inner.dim,
    async encode(texts) {
      const out = await inner.encode(texts);
      texts.forEach((t, i) => (vektoren[t] = b64(out[i])));
      return out;
    },
    speichern() {
      const a: Aufnahme = { modelId: inner.modelId, pruefsumme: inner.pruefsumme, dim: inner.dim, vektoren };
      fs.writeFileSync(datei, zlib.gzipSync(JSON.stringify(a)));
      return Object.keys(vektoren).length;
    }
  };
}

export function wiedergabe(datei: string): TextEncoder {
  const a = lies(datei);
  if (!a) throw new Error(`Keine E5-Aufnahme unter ${datei}`);
  return {
    modelId: a.modelId,
    pruefsumme: a.pruefsumme,
    dim: a.dim,
    async encode(texts) {
      return texts.map((t) => {
        const s = a.vektoren[t];
        if (!s) throw new Error(`Text ohne E5-Aufnahme: ${t.slice(0, 80)}`);
        return vonB64(s);
      });
    }
  };
}
