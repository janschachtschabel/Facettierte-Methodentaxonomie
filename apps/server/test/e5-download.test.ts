import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { e5Dateien, ladeE5Herunter } from '../src/embeddings/e5-download.js';

const antwort = (inhalt: string, ok = true) => ({ ok, status: ok ? 200 : 500, arrayBuffer: async () => new TextEncoder().encode(inhalt).buffer });

describe('E5 herunterladen', () => {
  it('nennt Tokenizer und die Modelldatei der Variante', () => {
    expect(e5Dateien('fp32')).toEqual(['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model.onnx']);
    expect(e5Dateien('q8')).toContain('onnx/model_quantized.onnx');
  });

  it('lädt nur fehlende Dateien von Hugging Face', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-dl-'));
    fs.writeFileSync(path.join(dir, 'config.json'), '{"schon":"da","und":"gross genug für die Prüfung"}');
    const abruf = vi.fn(async (_url: string) => antwort('x'.repeat(100)));
    await ladeE5Herunter(dir, 'fp32', { abruf });
    expect(abruf.mock.calls.map(([u]) => u)).toEqual([
      'https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/tokenizer.json',
      'https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/tokenizer_config.json',
      'https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/onnx/model.onnx'
    ]);
    expect(fs.statSync(path.join(dir, 'onnx/model.onnx')).size).toBe(100);
  });

  it('hinterlässt bei einem Fehler keine halbe Datei', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-dl-'));
    const abruf = vi.fn(async (url: string) => (url.endsWith('.onnx') ? antwort('', false) : antwort('y'.repeat(100))));
    await expect(ladeE5Herunter(dir, 'fp32', { abruf })).rejects.toThrow(/HTTP 500/);
    expect(fs.existsSync(path.join(dir, 'onnx/model.onnx'))).toBe(false);
    expect(fs.readdirSync(path.join(dir, 'onnx'))).toEqual([]);
  });

  it('schreibt einen Datenstrom direkt auf die Platte', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-dl-'));
    const abruf = vi.fn(async () => {
      const r = new Response('z'.repeat(300));
      return { ok: true, status: 200, body: r.body, arrayBuffer: async () => { throw new Error('nicht puffern'); } };
    });
    await ladeE5Herunter(dir, 'q8', { abruf });
    expect(fs.statSync(path.join(dir, 'onnx/model_quantized.onnx')).size).toBe(300);
  });
});
