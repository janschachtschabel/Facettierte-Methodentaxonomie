import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TEXTMODELL_PROFILE } from '../src/embeddings/textmodell-profile.js';
import { textmodellDateien, ladeTextmodellHerunter } from '../src/embeddings/textmodell-download.js';

const antwort = (inhalt: string, ok = true) => ({ ok, status: ok ? 200 : 500, arrayBuffer: async () => new TextEncoder().encode(inhalt).buffer });

const ARCTIC = TEXTMODELL_PROFILE['arctic-embed-m-v2'];

describe('Textmodell herunterladen', () => {
  it('nennt Tokenizer und die Modelldatei der Variante', () => {
    expect(textmodellDateien(ARCTIC, 'fp32')).toEqual(['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model.onnx']);
    expect(textmodellDateien(ARCTIC, 'q8')).toContain('onnx/model_int8.onnx');
  });

  it('lädt nur fehlende Dateien von Hugging Face', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-dl-'));
    fs.writeFileSync(path.join(dir, 'config.json'), '{"schon":"da","und":"gross genug für die Prüfung"}');
    const abruf = vi.fn(async (_url: string) => antwort('x'.repeat(100)));
    await ladeTextmodellHerunter(dir, ARCTIC, 'fp32', { abruf });
    expect(abruf.mock.calls.map(([u]) => u)).toEqual([
      `https://huggingface.co/Snowflake/snowflake-arctic-embed-m-v2.0/resolve/${ARCTIC.revision}/tokenizer.json`,
      `https://huggingface.co/Snowflake/snowflake-arctic-embed-m-v2.0/resolve/${ARCTIC.revision}/tokenizer_config.json`,
      `https://huggingface.co/Snowflake/snowflake-arctic-embed-m-v2.0/resolve/${ARCTIC.revision}/onnx/model.onnx`
    ]);
    expect(fs.statSync(path.join(dir, 'onnx/model.onnx')).size).toBe(100);
  });

  it('hinterlässt bei einem Fehler keine halbe Datei', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-dl-'));
    const abruf = vi.fn(async (url: string) => (url.endsWith('.onnx') ? antwort('', false) : antwort('y'.repeat(100))));
    await expect(ladeTextmodellHerunter(dir, ARCTIC, 'fp32', { abruf })).rejects.toThrow(/HTTP 500/);
    expect(fs.existsSync(path.join(dir, 'onnx/model.onnx'))).toBe(false);
    expect(fs.readdirSync(path.join(dir, 'onnx'))).toEqual([]);
  });

  it('schreibt einen Datenstrom direkt auf die Platte', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-dl-'));
    const abruf = vi.fn(async () => {
      const r = new Response('z'.repeat(300));
      return { ok: true, status: 200, body: r.body, arrayBuffer: async () => { throw new Error('nicht puffern'); } };
    });
    await ladeTextmodellHerunter(dir, ARCTIC, 'q8', { abruf });
    expect(fs.statSync(path.join(dir, 'onnx/model_int8.onnx')).size).toBe(300);
  });

  it('das eigenständige Download-Skript kennt dieselben Modelle', async () => {
    // @ts-expect-error plain JavaScript without types
    const { MODELLE } = (await import('../../../scripts/download-textmodell.mjs')) as { MODELLE: Record<string, unknown> };
    expect(MODELLE).toEqual(Object.fromEntries(Object.entries(TEXTMODELL_PROFILE).map(([id, p]) => [id, { ordner: p.ordner, repo: p.repo, revision: p.revision, dateien: p.dateien, variante: p.variante }])));
  });
});
