/**
 * Modelle aufnehmen, die in der Cloud nicht ladbar sind (huggingface.co gesperrt): auf einem Rechner mit Modell
 * schreibt dieses Skript Scores bzw. Vektoren in eine Datei, die Cloud wertet sie aus.
 *
 *   tsx scripts/modell-messung/aufnahme.mts reranker <modellOrdner> <ausgabe.json.gz>
 *     Cross-Encoder: Score für jedes Paar (Schritt-Anfrage, Methode) aus evaluation/modell-messung/paare.json.
 *   tsx scripts/modell-messung/aufnahme.mts einbettung <modellOrdner> <cls|mean> <praefix> <ausgabe.json.gz> [onnx-datei]
 *     Text-Embedding: Vektoren für alle Texte der E5-Aufnahme (evaluation/wlo-real/e5-aufnahme.json.gz), die
 *     Anfragen und Methodentexte aus paare.json; Format wie die E5-Aufnahme (wiedergabe() spielt sie ab).
 *
 * Der Modellordner hat das Hugging-Face-Layout: tokenizer.json (+ tokenizer_config.json) und onnx/model.onnx
 * (fp32; ein anderer Dateiname als letztes Argument). Zeiten werden mitgeschrieben (ms je Paar bzw. Text, CPU).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [modus, dir, ...rest] = process.argv.slice(2);
if (!modus || !dir) throw new Error('Aufruf: reranker <ordner> <aus> | einbettung <ordner> <cls|mean> <praefix> <aus> [onnx]');

const ort = await import('onnxruntime-node');
const { Tokenizer } = await import('@huggingface/tokenizers');
const tokDatei = path.join(dir, 'tokenizer.json');
const tokConfig = path.join(dir, 'tokenizer_config.json');
const tokenizer = new Tokenizer(
  JSON.parse(fs.readFileSync(tokDatei, 'utf8')),
  fs.existsSync(tokConfig) ? JSON.parse(fs.readFileSync(tokConfig, 'utf8')) : {}
);
const onnxName = modus === 'einbettung' ? rest[3] || 'onnx/model.onnx' : rest[1] || 'onnx/model.onnx';
const modellDatei = path.join(dir, onnxName);
const session = await ort.InferenceSession.create(modellDatei, { graphOptimizationLevel: 'all', intraOpNumThreads: Number(process.env.FMT_THREADS) || 4 });
const mitTypen = session.inputNames.includes('token_type_ids');
const pruefsumme = crypto.createHash('sha256').update(fs.readFileSync(modellDatei)).digest('hex').slice(0, 16);
const MAX = 512;
const ids = (enc: { ids: Array<number | undefined> }) => enc.ids.filter((x): x is number => typeof x === 'number');

async function lauf(batch: number[][], typen?: number[][]) {
  const len = Math.max(...batch.map((b) => b.length));
  const n = batch.length;
  const inp = new BigInt64Array(n * len);
  const mask = new BigInt64Array(n * len);
  const typ = new BigInt64Array(n * len);
  batch.forEach((b, i) =>
    b.forEach((x, j) => {
      inp[i * len + j] = BigInt(x);
      mask[i * len + j] = 1n;
      typ[i * len + j] = BigInt(typen?.[i]?.[j] ?? 0);
    })
  );
  const feeds: Record<string, InstanceType<typeof ort.Tensor>> = {
    input_ids: new ort.Tensor('int64', inp, [n, len]),
    attention_mask: new ort.Tensor('int64', mask, [n, len])
  };
  if (mitTypen) feeds.token_type_ids = new ort.Tensor('int64', typ, [n, len]);
  return { out: await session.run(feeds), len };
}

const paare = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation/modell-messung/paare.json'), 'utf8')) as {
  queries: string[];
  docs: Record<string, string>;
  schritte: Array<{ q: number; pool: string[] }>;
};

if (modus === 'reranker') {
  const aus = rest[0];
  const outName = session.outputNames.includes('logits') ? 'logits' : session.outputNames[0];
  const scores: number[][] = [];
  const t0 = Date.now();
  let nPaare = 0;
  // FMT_SCHRITTE / FMT_TEXTE: nur die ersten n (für eine Zeitmessung ohne Parallellast)
  for (const [si, s] of paare.schritte.slice(0, Number(process.env.FMT_SCHRITTE) || undefined).entries()) {
    const zeile: number[] = [];
    for (let i = 0; i < s.pool.length; i += 16) {
      const teil = s.pool.slice(i, i + 16);
      const enc = teil.map((k) => tokenizer.encode(paare.queries[s.q], { text_pair: paare.docs[k] } as never) as never as {
        ids: Array<number | undefined>;
        type_ids?: Array<number | undefined>;
      });
      const b = enc.map((e) => {
        const x = ids(e);
        return x.length > MAX ? [...x.slice(0, MAX - 1), x[x.length - 1]] : x;
      });
      const t = enc.map((e, j) => (e.type_ids || []).slice(0, b[j].length).map((v) => v ?? 0));
      const { out } = await lauf(b, t);
      const d = out[outName].data as Float32Array;
      const breite = d.length / teil.length;
      for (let j = 0; j < teil.length; j++) zeile.push(Number(d[j * breite + (breite > 1 ? 1 : 0)]));
      nPaare += teil.length;
    }
    scores.push(zeile);
    if (si % 20 === 0) console.error(`${si}/${paare.schritte.length} Schritte, ${((Date.now() - t0) / nPaare).toFixed(1)} ms/Paar`);
  }
  const msJePaar = (Date.now() - t0) / nPaare;
  fs.writeFileSync(aus, zlib.gzipSync(JSON.stringify({ modell: path.basename(dir), onnx: onnxName, pruefsumme, msJePaar, scores })));
  console.error(`fertig: ${nPaare} Paare, ${msJePaar.toFixed(1)} ms/Paar → ${aus}`);
} else if (modus === 'einbettung') {
  const [pooling, praefix, aus] = rest;
  const e5 = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'evaluation/wlo-real/e5-aufnahme.json.gz'))).toString('utf8'));
  const texte = [...new Set([...Object.keys(e5.vektoren), ...paare.queries, ...Object.values(paare.docs)])].slice(
    0,
    Number(process.env.FMT_TEXTE) || undefined
  );
  const outName = session.outputNames.includes('last_hidden_state') ? 'last_hidden_state' : session.outputNames[0];
  const vektoren: Record<string, string> = {};
  const t0 = Date.now();
  let dim = 0;
  for (let i = 0; i < texte.length; i += 8) {
    const teil = texte.slice(i, i + 8);
    const b = teil.map((t) => {
      const x = ids(tokenizer.encode(`${praefix}${t}`) as never);
      return x.length > MAX ? [...x.slice(0, MAX - 1), x[x.length - 1]] : x;
    });
    const { out, len } = await lauf(b);
    const o = out[outName];
    const d = o.data as Float32Array;
    dim = (o.dims as number[])[2];
    teil.forEach((t, j) => {
      const v = new Float32Array(dim);
      if (pooling === 'cls') for (let k = 0; k < dim; k++) v[k] = d[j * len * dim + k];
      else {
        for (let p = 0; p < b[j].length; p++) for (let k = 0; k < dim; k++) v[k] += d[(j * len + p) * dim + k];
        for (let k = 0; k < dim; k++) v[k] /= b[j].length;
      }
      let n = 0;
      for (let k = 0; k < dim; k++) n += v[k] ** 2;
      n = Math.sqrt(n) || 1;
      for (let k = 0; k < dim; k++) v[k] /= n;
      vektoren[t] = Buffer.from(v.buffer).toString('base64');
    });
    if (i % 800 === 0) console.error(`${i}/${texte.length} Texte, ${((Date.now() - t0) / Math.max(i, 1)).toFixed(1)} ms/Text`);
  }
  const msJeText = (Date.now() - t0) / texte.length;
  const modelId = `${path.basename(dir)} (${onnxName}, ${pooling}, Präfix "${praefix}")`;
  fs.writeFileSync(aus, zlib.gzipSync(JSON.stringify({ modelId, pruefsumme, dim, msJeText, vektoren })));
  console.error(`fertig: ${texte.length} Texte, dim ${dim}, ${msJeText.toFixed(1)} ms/Text → ${aus}`);
} else throw new Error(`Unbekannter Modus ${modus}`);
