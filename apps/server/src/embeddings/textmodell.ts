import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { TextEncoder } from './textmodell-index.js';
import { TEXTMODELL_PROFILE, TEXTMODELL_STANDARD, type TextmodellId, type TextmodellProfil, type TextmodellVariante, type TextRolle } from './textmodell-profile.js';

const MAX_TOKENS = 512;

async function pruefsummeVon(datei: string): Promise<string> {
  const hash = crypto.createHash('sha256');
  for await (const teil of fs.createReadStream(datei)) hash.update(teil as Buffer);
  return hash.digest('hex').slice(0, 16);
}

/**
 * Loads a text model with ONNX Runtime. Returns null when a file is missing, so the server runs on without it. The
 * profile says how the model wants to be used: prefix per role of the text, and which tokens make the vector (CLS or
 * mean). Vectors are normalised to length 1. `threads` limits the CPU threads (default: all cores).
 */
export async function loadTextEncoder(
  dir: string,
  variante: TextmodellVariante = 'fp32',
  profil: TextmodellProfil & { id: TextmodellId } = TEXTMODELL_PROFILE[TEXTMODELL_STANDARD],
  threads?: number
): Promise<TextEncoder | null> {
  const modellDatei = path.join(dir, profil.dateien[variante]);
  const tokDatei = path.join(dir, 'tokenizer.json');
  const tokConfigDatei = path.join(dir, 'tokenizer_config.json');
  if (![modellDatei, tokDatei].every((f) => fs.existsSync(f))) return null;

  // Loaded only when a model is there: the native runtime stays out of servers without the text model.
  const ort = await import('onnxruntime-node');
  const { Tokenizer } = await import('@huggingface/tokenizers');
  const tokenizer = new Tokenizer(
    JSON.parse(fs.readFileSync(tokDatei, 'utf8')),
    fs.existsSync(tokConfigDatei) ? JSON.parse(fs.readFileSync(tokConfigDatei, 'utf8')) : {}
  );
  const session = await ort.InferenceSession.create(modellDatei, {
    graphOptimizationLevel: 'all',
    ...(threads && threads > 0 ? { intraOpNumThreads: threads } : {})
  });
  const mitTypen = session.inputNames.includes('token_type_ids');
  // Token vectors: "last_hidden_state" (Transformers.js export) or "token_embeddings" (Sentence Transformers export).
  const ausgabe = ['last_hidden_state', 'token_embeddings'].find((n) => session.outputNames.includes(n)) ?? session.outputNames[0];
  const pruefsumme = `${profil.id}-${variante}-${await pruefsummeVon(modellDatei)}`;

  const einbetten = async (text: string, rolle: TextRolle): Promise<Float32Array> => {
    // A token without an id (unknown to a word-level vocabulary) is left out rather than sent as nonsense.
    let ids = (tokenizer.encode(`${profil.praefix[rolle]}${text}`).ids as Array<number | undefined>).filter((x): x is number => typeof x === 'number');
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
    // CLS: the first token stands for the text; mean: the average over all tokens.
    const tokens = profil.pooling === 'cls' ? 1 : seq;
    for (let t = 0; t < tokens; t++) for (let d = 0; d < dim; d++) vec[d] += roh[t * dim + d];
    let norm = 0;
    for (let d = 0; d < dim; d++) norm += (vec[d] /= tokens) ** 2;
    norm = Math.sqrt(norm) || 1;
    for (let d = 0; d < dim; d++) vec[d] /= norm;
    return vec;
  };

  const probe = await einbetten('Probe', 'anfrage');
  return {
    modelId: `${path.basename(dir)} (${variante})`,
    profil: profil.id,
    pruefsumme,
    dim: probe.length,
    async encode(texts: string[], rolle: TextRolle) {
      const out: Float32Array[] = [];
      for (const t of texts) out.push(await einbetten(t, rolle));
      return out;
    }
  };
}
