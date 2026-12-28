import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  Warteschlange,
  gierigErzeugen,
  phasentextDateien,
  phasentextEinstellung,
  type OnnxSitzung,
  type TensorArt
} from '../src/embeddings/phasentextmodell.js';

/** Stand-in for ort.Tensor: keeps type, data and dims. */
class T {
  constructor(public type: string, public data: unknown, public dims: number[]) {}
}
const Tensor = T as unknown as TensorArt;
const KOPF = { schichten: 2, koepfe: 6, dKv: 64, start: 0, ende: 1 };

function falscherEncoder(): OnnxSitzung & { feeds: Record<string, T>[] } {
  const feeds: Record<string, T>[] = [];
  return {
    feeds,
    inputNames: ['input_ids', 'attention_mask'],
    outputNames: ['last_hidden_state'],
    async run(f) {
      feeds.push(f as Record<string, T>);
      const n = (f.input_ids as unknown as T).dims[1];
      return { last_hidden_state: new T('float32', new Float32Array(n * 4), [1, n, 4]) } as never;
    }
  };
}

/** Decoder that emits the given tokens one after another; each present tensor carries the step number. */
function falscherDecoder(tokens: number[], vokabel = 10): OnnxSitzung & { feeds: Record<string, T>[] } {
  const feeds: Record<string, T>[] = [];
  const past = [0, 1].flatMap((i) => ['decoder.key', 'decoder.value', 'encoder.key', 'encoder.value'].map((t) => `past_key_values.${i}.${t}`));
  return {
    feeds,
    inputNames: ['encoder_attention_mask', 'input_ids', 'encoder_hidden_states', ...past, 'use_cache_branch'],
    outputNames: ['logits', ...past.map((p) => p.replace('past_key_values', 'present'))],
    async run(f) {
      feeds.push(f as Record<string, T>);
      const schritt = feeds.length - 1;
      const logits = new Float32Array(vokabel);
      logits[tokens[Math.min(schritt, tokens.length - 1)]] = 5;
      const out: Record<string, T> = { logits: new T('float32', logits, [1, 1, vokabel]) };
      for (const p of past) out[p.replace('past_key_values', 'present')] = new T('float32', new Float32Array([schritt]), [1, 6, schritt + 1, 64]);
      return out as never;
    }
  };
}

describe('Gierige Erzeugung mit dem zusammengeführten Decoder', () => {
  it('beginnt ohne Cache, gibt danach den Cache weiter und hört beim Ende-Token auf', async () => {
    const enc = falscherEncoder();
    const dec = falscherDecoder([7, 3, 1]);
    const ids = await gierigErzeugen({ encoder: enc, decoder: dec, Tensor, kopf: KOPF }, [5, 6, 1], 256);
    expect(ids).toEqual([7, 3]);
    expect(dec.feeds).toHaveLength(3);

    const [erster, zweiter, dritter] = dec.feeds;
    expect(Array.from(erster.use_cache_branch.data as Uint8Array)).toEqual([0]);
    expect(erster['past_key_values.0.decoder.key'].dims).toEqual([1, 6, 0, 64]);
    expect(Array.from(erster.input_ids.data as BigInt64Array)).toEqual([0n]);
    expect(erster.encoder_attention_mask.dims).toEqual([1, 3]);

    expect(Array.from(zweiter.use_cache_branch.data as Uint8Array)).toEqual([1]);
    expect(Array.from(zweiter.input_ids.data as BigInt64Array)).toEqual([7n]);
    // Decoder cache from the step before, encoder cache always from the first step.
    expect(Array.from(dritter['past_key_values.1.decoder.value'].data as Float32Array)).toEqual([1]);
    expect(Array.from(dritter['past_key_values.1.encoder.value'].data as Float32Array)).toEqual([0]);
  });

  it('hört nach der Höchstzahl neuer Tokens auf', async () => {
    const ids = await gierigErzeugen({ encoder: falscherEncoder(), decoder: falscherDecoder([4]), Tensor, kopf: KOPF }, [5, 1], 3);
    expect(ids).toEqual([4, 4, 4]);
  });
});

describe('Warteschlange der Phasentexte', () => {
  it('rechnet eine Aufgabe nach der anderen, auch über Anfragen hinweg', async () => {
    const w = new Warteschlange(2000);
    const log: string[] = [];
    const aufgabe = (name: string, ms: number) => () => new Promise<string>((r) => setTimeout(() => { log.push(name); r(name); }, ms));
    const [a, b] = await Promise.all([w.einreihen(aufgabe('a', 20)), w.einreihen(aufgabe('b', 1))]);
    expect([a, b]).toEqual(['a', 'b']);
    expect(log).toEqual(['a', 'b']);
  });

  it('schätzt die Wartezeit aus gemessenen Phasen und den Wartenden', () => {
    const w = new Warteschlange(2000);
    expect(w.schaetzungMs(3)).toBe(6000);
    w.gemessen(1000);
    w.gemessen(1000);
    expect(w.msJePhase).toBeLessThan(2000);
    expect(w.msJePhase).toBeGreaterThan(1000);
  });

  it('zählt die wartenden Aufgaben und gibt sie nach dem Lauf frei, auch nach einem Fehler', async () => {
    const w = new Warteschlange(2000);
    const a = w.einreihen(async () => { throw new Error('x'); });
    const b = w.einreihen(async () => 'b');
    expect(w.wartend).toBe(2);
    await expect(a).rejects.toThrow('x');
    expect(await b).toBe('b');
    expect(w.wartend).toBe(0);
  });
});

describe('Einstellungen des Phasentext-Modells', () => {
  it('liest Ordner, Repository und Threads aus der Umgebung; none schaltet ab', () => {
    expect(phasentextEinstellung('/x/dist-data', { FMT_PHASENTEXT_DIR: 'none' }).dir).toBeNull();
    const e = phasentextEinstellung('/x/dist-data', { FMT_PHASENTEXT_REPO: 'Jan/modell', FMT_PHASENTEXT_REVISION: 'abcdef123', FMT_PHASENTEXT_THREADS: '4' });
    expect(e.repo).toBe('Jan/modell');
    expect(e.threads).toBe(4);
    expect(e.dir).toBe(path.join('/x', 'models', 'phasentext', 'modell-abcdef12'));
  });

  it('nennt die Dateien, die es braucht', () => {
    expect(phasentextDateien).toEqual(['config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/encoder_model.onnx', 'onnx/decoder_model_merged.onnx']);
  });

  it('lädt ohne Dateien nichts und wirft nicht', async () => {
    const { ladePhasentextModell } = await import('../src/embeddings/phasentextmodell.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phasentext-'));
    const log: string[] = [];
    expect(await ladePhasentextModell('/x/dist-data', { FMT_PHASENTEXT_DIR: dir }, (z) => log.push(z))).toBeNull();
  });
});
