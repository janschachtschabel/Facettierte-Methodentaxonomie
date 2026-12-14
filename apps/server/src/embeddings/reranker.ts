import fs from 'node:fs';
import path from 'node:path';

export interface CrossEncoderCandidate {
  kennung: string;
  text: string;
}

export interface CrossEncoderScore {
  kennung: string;
  score: number;
}

export interface LocalStepReranker {
  modelId: string;
  scorePairs(query: string, candidates: readonly CrossEncoderCandidate[]): Promise<CrossEncoderScore[]>;
}

const MAX_TOKENS = 384;

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/**
 * Loads a local German-capable multilingual ONNX Cross-Encoder (default: jina-reranker-v2-base-multilingual,
 * also supports bge-reranker-v2-m3 in the same ONNX layout).
 * Runs 100% locally via onnxruntime-node (LLM-free, 0 API cost, offline-safe).
 * Returns null if model files are absent so the server falls back cleanly to deterministic ranking.
 */
export async function loadLocalCrossEncoder(
  dir: string,
  modelId = 'jina-reranker-v2-base-multilingual'
): Promise<LocalStepReranker | null> {
  const onnxCandidates = [
    path.join(dir, 'onnx', 'model_quantized.onnx'),
    path.join(dir, 'onnx', 'model_int8.onnx'),
    path.join(dir, 'onnx', 'model.onnx')
  ];
  const modellDatei = onnxCandidates.find((f) => fs.existsSync(f));
  const tokDatei = path.join(dir, 'tokenizer.json');
  const tokConfigDatei = path.join(dir, 'tokenizer_config.json');
  if (!modellDatei || !fs.existsSync(tokDatei)) return null;

  const ort = await import('onnxruntime-node');
  const { Tokenizer } = await import('@huggingface/tokenizers');
  const tokenizer = new Tokenizer(
    JSON.parse(fs.readFileSync(tokDatei, 'utf8')),
    fs.existsSync(tokConfigDatei) ? JSON.parse(fs.readFileSync(tokConfigDatei, 'utf8')) : {}
  );
  const session = await ort.InferenceSession.create(modellDatei, { graphOptimizationLevel: 'all' });
  const inputNames = new Set(session.inputNames);
  const outName = session.outputNames.includes('logits') ? 'logits' : session.outputNames[0];

  const scorePairs = async (query: string, candidates: readonly CrossEncoderCandidate[]): Promise<CrossEncoderScore[]> => {
    if (!candidates.length) return [];
    const results: CrossEncoderScore[] = [];
    for (const cand of candidates) {
      const enc = tokenizer.encode(query, { text_pair: cand.text } as never);
      let ids = (enc.ids as Array<number | undefined>).filter((x): x is number => typeof x === 'number');
      if (ids.length > MAX_TOKENS) ids = [...ids.slice(0, MAX_TOKENS - 1), ids[ids.length - 1]];
      const len = ids.length;
      const inputIds = new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, len]);
      const attentionMask = new ort.Tensor('int64', BigInt64Array.from(new Array(len).fill(1n)), [1, len]);
      const feeds: Record<string, unknown> = { input_ids: inputIds, attention_mask: attentionMask };
      if (inputNames.has('token_type_ids')) {
        const rawTypes = (enc.type_ids as Array<number | undefined> | undefined)?.slice(0, len);
        const typeArr =
          rawTypes && rawTypes.length === len
            ? rawTypes.map((v) => BigInt(v ?? 0))
            : new Array<bigint>(len).fill(0n);
        feeds.token_type_ids = new ort.Tensor('int64', BigInt64Array.from(typeArr), [1, len]);
      }
      const out = await session.run(feeds as Record<string, import('onnxruntime-node').Tensor>);
      const logits = out[outName].data as Float32Array;
      const rawLogit = logits.length > 0 ? Number(logits[0]) : 0;
      results.push({ kennung: cand.kennung, score: sigmoid(rawLogit) });
    }
    return results.sort((a, b) => b.score - a.score);
  };

  return { modelId, scorePairs };
}
