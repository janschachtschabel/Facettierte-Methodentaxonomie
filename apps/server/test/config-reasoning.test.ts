import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

// Messung 2026-12-10 (docs/qualitaet/2026-12-10-ki-reasoning-messung.md): "none" ist 8–20 % schneller, gleiche Ausgabelänge.
describe('LLM_REASONING_EFFORT', () => {
  it('steht ohne Angabe auf none', () => {
    expect(loadConfig({}).llmReasoningEffort).toBe('none');
  });
  it('übernimmt eine gesetzte Stufe', () => {
    expect(loadConfig({ LLM_REASONING_EFFORT: 'low' }).llmReasoningEffort).toBe('low');
  });
});
