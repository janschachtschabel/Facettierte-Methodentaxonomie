import fs from 'node:fs';
import path from 'node:path';
import { phasentextQuelle } from '@fmt/core';
import { ladeHfDateien, type DownloadOptionen } from './textmodell-download.js';

/**
 * Small model for the phase texts of the last builder step (Hugging Face JanSchachtschabel/fmt-phasentext-mt5-small-de,
 * a trimmed German mT5-small): it writes one paragraph per phase without an LLM. ONNX fp32 with a greedy loop of our own,
 * as the reader does (Messung 28.12.2026: same texts as PyTorch, 1.7 s per phase on 4 threads, 476 MB RAM; int8 wrote worse
 * German). The server runs on without it (null).
 */

/** Files in the model repository; the ONNX pair comes from optimum (text2text-generation-with-past). */
export const phasentextDateien = ['config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/encoder_model.onnx', 'onnx/decoder_model_merged.onnx'];

/** The published model (Docker sets it as FMT_PHASENTEXT_REPO; locally there is no download unless set). */
export const PHASENTEXT_REPO = 'JanSchachtschabel/fmt-phasentext-mt5-small-de';
/** Most new tokens per text, as in training (MAX_AUS). */
export const PHASENTEXT_MAX_NEU = 256;
/** Longest input, as in training (MAX_EIN). */
export const PHASENTEXT_MAX_EIN = 1024;

/** The parts of an ONNX Runtime session the loop needs; tests pass stand-ins. */
export interface OnnxSitzung {
  readonly inputNames: readonly string[];
  readonly outputNames: readonly string[];
  run(feeds: Record<string, unknown>): Promise<Record<string, { data: unknown; dims: readonly number[] }>>;
}
/** Constructor of ort.Tensor (passed in, so the loop runs without onnxruntime in tests). */
export type TensorArt = new (type: 'int64' | 'float32' | 'bool', data: unknown, dims: readonly number[]) => { data: unknown; dims: readonly number[] };

export interface Kopfdaten {
  schichten: number;
  koepfe: number;
  dKv: number;
  start: number;
  ende: number;
}

const int64 = (Tensor: TensorArt, ids: readonly number[]) => new Tensor('int64', BigInt64Array.from(ids, (x) => BigInt(x)), [1, ids.length]);

/**
 * Greedy decoding with the merged decoder. First step: use_cache_branch false and empty caches [1, heads, 0, d_kv]; later
 * steps get the decoder cache of the step before and the encoder cache of the first step (optimum builds it wrongly for the
 * first step otherwise, Messung 28.12.2026). Returns the new token ids without start and end token.
 */
export async function gierigErzeugen(
  m: { encoder: OnnxSitzung; decoder: OnnxSitzung; Tensor: TensorArt; kopf: Kopfdaten },
  eingabeIds: readonly number[],
  maxNeu: number = PHASENTEXT_MAX_NEU
): Promise<number[]> {
  const { encoder, decoder, Tensor, kopf } = m;
  const maske = new Tensor('int64', new BigInt64Array(eingabeIds.length).fill(1n), [1, eingabeIds.length]);
  const enc = await encoder.run({ input_ids: int64(Tensor, eingabeIds), attention_mask: maske });
  const versteckt = enc.last_hidden_state;
  const pastNamen = decoder.inputNames.filter((n) => n.startsWith('past_key_values.'));
  let past: Record<string, unknown> = Object.fromEntries(pastNamen.map((n) => [n, new Tensor('float32', new Float32Array(0), [1, kopf.koepfe, 0, kopf.dKv])]));
  const neu: number[] = [];
  let token = kopf.start;
  for (let schritt = 0; schritt < maxNeu; schritt++) {
    const out = await decoder.run({
      input_ids: int64(Tensor, [token]),
      encoder_attention_mask: maske,
      encoder_hidden_states: versteckt,
      use_cache_branch: new Tensor('bool', new Uint8Array([schritt > 0 ? 1 : 0]), [1]),
      ...past
    });
    const logits = out.logits.data as Float32Array;
    const v = out.logits.dims[out.logits.dims.length - 1];
    const ab = logits.length - v;
    let best = 0;
    for (let i = 1; i < v; i++) if (logits[ab + i] > logits[ab + best]) best = i;
    if (best === kopf.ende) break;
    neu.push(best);
    token = best;
    const naechste: Record<string, unknown> = {};
    for (const n of pastNamen) {
      naechste[n] = schritt > 0 && n.includes('.encoder.') ? past[n] : out[n.replace('past_key_values', 'present')];
    }
    past = naechste;
  }
  return neu;
}

/**
 * Runs one task after another across all requests, so a small server never computes two texts at once. msJePhase is a
 * moving average of the measured phases (start: the given value).
 */
export class Warteschlange {
  private kette: Promise<unknown> = Promise.resolve();
  private offen = 0;
  constructor(public msJePhase: number) {}

  /** Tasks queued or running. */
  get wartend(): number {
    return this.offen;
  }

  einreihen<T>(aufgabe: () => Promise<T>): Promise<T> {
    this.offen++;
    const lauf = this.kette.then(aufgabe, aufgabe).finally(() => {
      this.offen--;
    });
    this.kette = lauf.catch(() => undefined);
    return lauf;
  }

  gemessen(ms: number): void {
    this.msJePhase = Math.round(this.msJePhase * 0.7 + ms * 0.3);
  }

  /** Expected time for n more phases, counting the tasks already waiting. */
  schaetzungMs(n: number): number {
    return (this.offen + n) * this.msJePhase;
  }
}

export interface PhasentextModell {
  modelId: string;
  /** Phase text for one input (eingabeText); runs in the queue. */
  schreibe(eingabe: string): Promise<string>;
  warteschlange: Warteschlange;
}

export interface PhasentextEinstellung {
  dir: string | null;
  repo?: string;
  revision?: string;
  token?: string;
  threads?: number;
}

/**
 * FMT_PHASENTEXT_DIR (default models/phasentext next to dist-data; "none" turns it off), FMT_PHASENTEXT_REPO (download of
 * missing files; Docker: the published model), FMT_PHASENTEXT_REVISION, FMT_PHASENTEXT_TOKEN (else HF_TOKEN), FMT_PHASENTEXT_THREADS.
 * A downloaded model gets its own folder per repository and revision.
 */
export function phasentextEinstellung(distDataDir: string, env: NodeJS.ProcessEnv = process.env): PhasentextEinstellung {
  const threads = Number(env.FMT_PHASENTEXT_THREADS) || undefined;
  if (env.FMT_PHASENTEXT_DIR === 'none') return { dir: null };
  const repo = env.FMT_PHASENTEXT_REPO?.trim() || undefined;
  const revision = env.FMT_PHASENTEXT_REVISION || undefined;
  const token = env.FMT_PHASENTEXT_TOKEN || env.HF_TOKEN || undefined;
  const eigener = repo ? [`${repo.split('/').pop()}-${(revision ?? 'main').slice(0, 8)}`] : [];
  return {
    dir: env.FMT_PHASENTEXT_DIR || path.join(distDataDir, '..', 'models', 'phasentext', ...eigener),
    ...(threads ? { threads } : {}),
    ...(repo ? { repo, revision, token } : {})
  };
}

const vorhanden = (dir: string) => phasentextDateien.every((f) => fs.existsSync(path.join(dir, f)) && fs.statSync(path.join(dir, f)).size > 50);

/** Loads the model from a folder; null when a file is missing. */
export async function loadPhasentextModell(dir: string, threads?: number): Promise<PhasentextModell | null> {
  if (!vorhanden(dir)) return null;
  const ort = await import('onnxruntime-node');
  const { Tokenizer } = await import('@huggingface/tokenizers');
  const lies = (f: string) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const config = lies('config.json');
  const gen = lies('generation_config.json');
  const tokenizer = new Tokenizer(lies('tokenizer.json'), lies('tokenizer_config.json'));
  const optionen = { graphOptimizationLevel: 'all' as const, ...(threads ? { intraOpNumThreads: threads } : {}) };
  const encoder = await ort.InferenceSession.create(path.join(dir, 'onnx', 'encoder_model.onnx'), optionen);
  const decoder = await ort.InferenceSession.create(path.join(dir, 'onnx', 'decoder_model_merged.onnx'), optionen);
  const kopf: Kopfdaten = {
    schichten: config.num_decoder_layers ?? config.num_layers,
    koepfe: config.num_heads,
    dKv: config.d_kv,
    start: gen.decoder_start_token_id ?? config.decoder_start_token_id ?? 0,
    ende: gen.eos_token_id ?? config.eos_token_id ?? 1
  };
  const warteschlange = new Warteschlange(2000);
  const schreibe = (eingabe: string) =>
    warteschlange.einreihen(async () => {
      const start = Date.now();
      let ids = (tokenizer.encode(phasentextQuelle(eingabe)).ids as Array<number | undefined>).filter((x): x is number => typeof x === 'number');
      if (ids.length > PHASENTEXT_MAX_EIN) ids = [...ids.slice(0, PHASENTEXT_MAX_EIN - 1), ids[ids.length - 1]];
      const neu = await gierigErzeugen({ encoder, decoder, Tensor: ort.Tensor as unknown as TensorArt, kopf }, ids);
      const text = tokenizer.decode(neu, { skip_special_tokens: true }).trim();
      warteschlange.gemessen(Date.now() - start);
      return text;
    });
  return { modelId: `${path.basename(dir)} (onnx fp32)`, schreibe, warteschlange };
}

/** Loads the model named by the settings, downloading missing files; never throws. */
export async function ladePhasentextModell(
  distDataDir: string,
  env: NodeJS.ProcessEnv = process.env,
  log: (zeile: string) => void = (z) => console.info(`[FMT] ${z}`),
  abruf?: DownloadOptionen['abruf']
): Promise<PhasentextModell | null> {
  const { dir, repo, revision, token, threads } = phasentextEinstellung(distDataDir, env);
  if (!dir) return null;
  try {
    if (repo && !vorhanden(dir)) await ladeHfDateien(dir, phasentextDateien, { modelId: repo, revision, token, log, abruf, name: 'Phasentext-Modell' });
    const modell = await loadPhasentextModell(dir, threads);
    if (modell) log(`Phasentext-Modell bereit: ${modell.modelId}.`);
    return modell;
  } catch (err) {
    log(`Phasentext-Modell nicht geladen (${dir}): ${(err as Error).message}`);
    return null;
  }
}
