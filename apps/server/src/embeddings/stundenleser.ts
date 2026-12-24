import fs from 'node:fs';
import path from 'node:path';
import { ladeHfDateien, type DownloadOptionen } from './textmodell-download.js';

/**
 * Local reader of the Stundenmerkmale (Kettenfix 2026-12-17): a fine-tuned encoder with one softmax head per
 * feature, exported to ONNX by scripts/kettenfix/onnx_export.py. It lets the value-based chain choice work without
 * an LLM. The server runs on without it (null), like the text model.
 */
export const STUNDENLESER_FELDER = [
  'ausgangspunkt',
  'arbeitsgegenstand',
  'hauptarbeitsform',
  'stundenprodukt',
  'stundenfunktion',
  'sozialform',
  'vorlauf'
] as const;
export type StundenleserFeld = (typeof STUNDENLESER_FELDER)[number];

/** koepfe.json written by onnx_export.py. */
export interface StundenleserKoepfe {
  ziele: string[];
  klassen: Record<string, string[]>;
  max_len: number;
  praefix?: string;
  basismodell?: string;
}

/** p ≥ 0.5 was the best cut of the first measurement (Bericht 3.12); FMT_STUNDENLESER_SCHWELLE sets another. */
export const STUNDENLESER_SCHWELLE_STANDARD = 0.5;

export type StundenleserVariante = 'fp32' | 'int8';
export type Lesung = Record<string, { wert: string; p: number }>;

export interface Stundenleser {
  modelId: string;
  koepfe: StundenleserKoepfe;
  lies(text: string): Promise<Lesung>;
}

/** Per head the most probable value with its probability; a head without output is left out. */
export function lesungAusAusgaben(koepfe: StundenleserKoepfe, outputs: Record<string, Float32Array | undefined>): Lesung {
  const out: Lesung = {};
  for (const ziel of koepfe.ziele) {
    const p = outputs[ziel];
    const klassen = koepfe.klassen[ziel];
    if (!p || !klassen?.length) continue;
    let best = 0;
    for (let i = 1; i < Math.min(p.length, klassen.length); i++) if (p[i] > p[best]) best = i;
    out[ziel] = { wert: klassen[best], p: p[best] };
  }
  return out;
}

/**
 * The fields the server takes from the reader: the Stundenmerkmale plus goal kind and learning action. Measured that
 * way (Bericht 3.13: gbert-base with all fields 72,3 % acceptable chains, Stundenmerkmale alone 71,2 %; rare cases
 * 50,9 against 48,3 %).
 */
export const STUNDENLESER_ANFRAGEFELDER = [...STUNDENLESER_FELDER, 'zielart', 'handlung'] as const;

/** Values read with p ≥ schwelle for the named fields; fields already set (by the user or an LLM) are never overwritten. */
export function felderAusLesung(
  lesung: Lesung,
  gesetzt: Record<string, unknown>,
  schwelle: number,
  felder: readonly string[] = STUNDENLESER_FELDER
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of felder) {
    const l = lesung[f];
    if (!l || l.p < schwelle) continue;
    const vorhanden = gesetzt[f];
    if (vorhanden !== undefined && vorhanden !== null && vorhanden !== '') continue;
    out[f] = l.wert;
  }
  return out;
}

export interface StundenleserEinstellung {
  dir: string | null;
  variante: StundenleserVariante;
  schwelle: number;
  /** Hugging Face repository to download a missing model from (FMT_STUNDENLESER_REPO); none: no download. */
  repo?: string;
  revision?: string;
  /** Token for a private repository (FMT_STUNDENLESER_TOKEN, else HF_TOKEN). */
  token?: string;
}

/**
 * FMT_STUNDENLESER_DIR (default models/stundenleser next to dist-data; "none" turns it off), FMT_STUNDENLESER_DTYPE
 * fp32|int8 (default fp32: int8 changed 11 % of the top values of gbert-large, Bericht 3.13), FMT_STUNDENLESER_SCHWELLE.
 */
export function stundenleserEinstellung(distDataDir: string, env: NodeJS.ProcessEnv = process.env): StundenleserEinstellung {
  const variante: StundenleserVariante = env.FMT_STUNDENLESER_DTYPE === 'int8' ? 'int8' : 'fp32';
  const s = Number(env.FMT_STUNDENLESER_SCHWELLE);
  const schwelle = env.FMT_STUNDENLESER_SCHWELLE && Number.isFinite(s) ? s : STUNDENLESER_SCHWELLE_STANDARD;
  if (env.FMT_STUNDENLESER_DIR === 'none') return { dir: null, variante, schwelle };
  const repo = env.FMT_STUNDENLESER_REPO?.trim() || undefined;
  const token = env.FMT_STUNDENLESER_TOKEN || env.HF_TOKEN || undefined;
  return {
    dir: env.FMT_STUNDENLESER_DIR || path.join(distDataDir, '..', 'models', 'stundenleser'),
    variante,
    schwelle,
    ...(repo ? { repo, revision: env.FMT_STUNDENLESER_REVISION || undefined, token } : {})
  };
}

const DATEIEN: Record<StundenleserVariante, string> = { fp32: 'model.onnx', int8: 'model.int8.onnx' };

/** Files the reader needs for one variant. */
export const stundenleserDateien = (variante: StundenleserVariante) => ['tokenizer.json', 'koepfe.json', DATEIEN[variante]];

export const stundenleserVollstaendig = (dir: string, variante: StundenleserVariante) =>
  stundenleserDateien(variante).every((f) => fs.existsSync(path.join(dir, f)) && fs.statSync(path.join(dir, f)).size > 50);

/** Downloads the missing files of a variant from a Hugging Face repository (exported by onnx_export.py). */
export async function ladeStundenleserHerunter(
  dir: string,
  variante: StundenleserVariante,
  o: DownloadOptionen & { modelId: string; token?: string }
): Promise<void> {
  await ladeHfDateien(dir, stundenleserDateien(variante), { ...o, name: 'Stundenleser' });
}

/** Loads the reader; null when a file is missing. */
export async function loadStundenleser(dir: string, variante: StundenleserVariante = 'fp32', threads?: number): Promise<Stundenleser | null> {
  const modellDatei = path.join(dir, DATEIEN[variante]);
  const tokDatei = path.join(dir, 'tokenizer.json');
  const kopfDatei = path.join(dir, 'koepfe.json');
  if (![modellDatei, tokDatei, kopfDatei].every((f) => fs.existsSync(f))) return null;

  const ort = await import('onnxruntime-node');
  const { Tokenizer } = await import('@huggingface/tokenizers');
  const koepfe = JSON.parse(fs.readFileSync(kopfDatei, 'utf8')) as StundenleserKoepfe;
  const tokConfigDatei = path.join(dir, 'tokenizer_config.json');
  const tokenizer = new Tokenizer(
    JSON.parse(fs.readFileSync(tokDatei, 'utf8')),
    fs.existsSync(tokConfigDatei) ? JSON.parse(fs.readFileSync(tokConfigDatei, 'utf8')) : {}
  );
  const session = await ort.InferenceSession.create(modellDatei, {
    graphOptimizationLevel: 'all',
    ...(threads && threads > 0 ? { intraOpNumThreads: threads } : {})
  });
  const mitTypen = session.inputNames.includes('token_type_ids');
  const maxLen = koepfe.max_len || 384;

  const lies = async (text: string): Promise<Lesung> => {
    let ids = (tokenizer.encode(`${koepfe.praefix ?? ''}${text}`).ids as Array<number | undefined>).filter(
      (x): x is number => typeof x === 'number'
    );
    if (ids.length > maxLen) ids = [...ids.slice(0, maxLen - 1), ids[ids.length - 1]];
    const n = ids.length;
    const feeds: Record<string, InstanceType<typeof ort.Tensor>> = {
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids, (x) => BigInt(x)), [1, n]),
      attention_mask: new ort.Tensor('int64', new BigInt64Array(n).fill(1n), [1, n])
    };
    if (mitTypen) feeds.token_type_ids = new ort.Tensor('int64', new BigInt64Array(n), [1, n]);
    const res = await session.run(feeds);
    const outputs: Record<string, Float32Array> = {};
    for (const ziel of koepfe.ziele) if (res[ziel]) outputs[ziel] = res[ziel].data as Float32Array;
    return lesungAusAusgaben(koepfe, outputs);
  };

  return { modelId: `${koepfe.basismodell ?? path.basename(dir)} (${variante})`, koepfe, lies };
}

/** Loads the reader named by the settings; never throws (a broken model leaves the server running without it). */
export async function ladeStundenleser(
  distDataDir: string,
  env: NodeJS.ProcessEnv = process.env,
  log: (zeile: string) => void = (z) => console.info(`[FMT] ${z}`),
  abruf?: DownloadOptionen['abruf']
): Promise<Stundenleser | null> {
  const { dir, variante, repo, revision, token } = stundenleserEinstellung(distDataDir, env);
  if (!dir) return null;
  // FMT_STUNDENLESER_THREADS caps the CPU threads of one read (default: ONNX Runtime's choice).
  const threads = Number(env.FMT_STUNDENLESER_THREADS) || undefined;
  try {
    if (repo && !stundenleserVollstaendig(dir, variante)) await ladeStundenleserHerunter(dir, variante, { modelId: repo, revision, token, log, abruf });
    const leser = await loadStundenleser(dir, variante, threads);
    if (leser) log(`Stundenleser bereit: ${leser.modelId}.`);
    return leser;
  } catch (err) {
    log(`Stundenleser nicht geladen (${dir}, ${variante}): ${(err as Error).message}`);
    return null;
  }
}
