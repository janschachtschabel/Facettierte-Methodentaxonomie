import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { TextEncoder } from './e5-index.js';

export type E5Variante = 'fp32' | 'q8';

/** Model file per variant, in the Hugging Face ONNX layout (e.g. Xenova/multilingual-e5-small). */
export const E5_DATEIEN: Record<E5Variante, string> = { fp32: 'onnx/model.onnx', q8: 'onnx/model_quantized.onnx' };

const MAX_TOKENS = 512;

async function pruefsummeVon(datei: string): Promise<string> {
  const hash = crypto.createHash('sha256');
  for await (const teil of fs.createReadStream(datei)) hash.update(teil as Buffer);
  return hash.digest('hex').slice(0, 16);
}

/**
 * Loads multilingual-e5-small (or another E5 model in the same layout) with ONNX Runtime. Returns null when a file
 * is missing, so the server runs on without it. Every text gets the prefix "query: " (symmetric task, model card);
 * the vector is the mean over the tokens, normalised to length 1.
 */
export async function loadE5Encoder(dir: string, variante: E5Variante = 'fp32'): Promise<TextEncoder | null> {
  const modellDatei = path.join(dir, E5_DATEIEN[variante]);
  const tokDatei = path.join(dir, 'tokenizer.json');
  const tokConfigDatei = path.join(dir, 'tokenizer_config.json');
  if (![modellDatei, tokDatei].every((f) => fs.existsSync(f))) return null;

  // Loaded only when a model is there: the native runtime stays out of servers without E5.
  const ort = await import('onnxruntime-node');
  const { Tokenizer } = await import('@huggingface/tokenizers');
  const tokenizer = new Tokenizer(
    JSON.parse(fs.readFileSync(tokDatei, 'utf8')),
    fs.existsSync(tokConfigDatei) ? JSON.parse(fs.readFileSync(tokConfigDatei, 'utf8')) : {}
  );
  const session = await ort.InferenceSession.create(modellDatei, { graphOptimizationLevel: 'all' });
  const mitTypen = session.inputNames.includes('token_type_ids');
  const ausgabe = session.outputNames.includes('last_hidden_state') ? 'last_hidden_state' : session.outputNames[0];
  const pruefsumme = `${variante}-${await pruefsummeVon(modellDatei)}`;

  const einbetten = async (text: string): Promise<Float32Array> => {
    // A token without an id (unknown to a word-level vocabulary) is left out rather than sent as nonsense.
    let ids = (tokenizer.encode(`query: ${text}`).ids as Array<number | undefined>).filter((x): x is number => typeof x === 'number');
    if (ids.length > MAX_TOKENS) ids = [...ids.slice(0, MAX_TOKENS - 1), ids[ids.length - 1]];
    const n = ids.length;
    const feeds: Record<string, InstanceType<typeof ort.Tensor>> = {
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids, (x) => BigInt(x)), [1, n]),
      attention_mask: new ort.Tensor('int64', new BigInt64Array(n).fill(1n), [1, n])
    };
    if (mitTypen) feeds.token_type_ids = new ort.Tensor('int64', new BigInt64Array(n), [1, n]);
    const out = (await session.run(feeds))[ausgabe];
    const [, seq, dim] = out.dims as number[];
    const roh = out.data as Float32Array;
    const vec = new Float32Array(dim);
    for (let t = 0; t < seq; t++) for (let d = 0; d < dim; d++) vec[d] += roh[t * dim + d];
    let norm = 0;
    for (let d = 0; d < dim; d++) norm += (vec[d] /= seq) ** 2;
    norm = Math.sqrt(norm) || 1;
    for (let d = 0; d < dim; d++) vec[d] /= norm;
    return vec;
  };

  const probe = await einbetten('Probe');
  return {
    modelId: `${path.basename(dir)} (${variante})`,
    pruefsumme,
    dim: probe.length,
    async encode(texts: string[]) {
      const out: Float32Array[] = [];
      for (const t of texts) out.push(await einbetten(t));
      return out;
    }
  };
}
