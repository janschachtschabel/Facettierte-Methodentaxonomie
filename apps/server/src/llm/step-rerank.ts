/**
 * Fix 1 (Optional LLM Variant): Strict-JSON step reranker over a pre-validated FMT-4 candidate pool.
 * Guarantees 0 hallucinated methods: the LLM may ONLY pick a `kennung` from the passed validated pool.
 * Falls back cleanly to null (local ONNX Cross-Encoder / deterministic engine) on missing key, timeout, or invalid ID.
 */
import type { ServerConfig } from '../config.js';

export interface LlmStepCandidate {
  kennung: string;
  name: string;
  dauer: string;
  kurz: string;
}

export interface LlmStepRerankResult {
  kennung: string;
  begruendung: string;
}

export async function rerankStepWithLlm(
  config: Pick<ServerConfig, 'llmBaseUrl' | 'llmModel' | 'llmApiKey' | 'llmTimeoutMs'>,
  opts: {
    szenarioText: string;
    schrittLabel: string;
    bildungsstufe?: string;
    fachbereich?: string;
    candidates: readonly LlmStepCandidate[];
  }
): Promise<LlmStepRerankResult | null> {
  if (!config.llmBaseUrl || !config.llmApiKey || !config.llmModel || opts.candidates.length < 2) {
    return null;
  }
  const allowed = new Set(opts.candidates.map((c) => c.kennung));
  const listText = opts.candidates
    .map((c, i) => `${i + 1}. ${c.kennung} (${c.name}, ${c.dauer}): ${c.kurz}`)
    .join('\n');

  const prompt =
    `Szenario: ${opts.szenarioText}\n` +
    `Unterrichtsschritt: ${opts.schrittLabel}\n` +
    `Bildungsstufe: ${opts.bildungsstufe || 'unbekannt'} | Fachbereich: ${opts.fachbereich || 'unbekannt'}\n\n` +
    `Wähle aus diesen vorvalidierten FMT-Methoden die EINZIGE fachlich, altersgerecht und raum-/themenbezogen beste Methode:\n` +
    `${listText}\n\n` +
    `Antworte ausschließlich als JSON-Objekt: {"kennung":"<exakte kennung aus der Liste>","begruendung":"<1 kurzer Satz auf Deutsch>"}`;

  const controller = new AbortController();
  const timeoutMs = Math.min(config.llmTimeoutMs || 3000, 3500);
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `${config.llmBaseUrl.replace(/\/$/, '')}/chat/completions`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llmApiKey}`
      },
      body: JSON.stringify({
        model: config.llmModel,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Du bist ein präziser deutschsprachiger Fachdidaktik-Reranker. Antworte nur mit validem JSON.' },
          { role: 'user', content: prompt }
        ]
      }),
      signal: controller.signal
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return null;
    const parsed = JSON.parse(content) as { kennung?: string; begruendung?: string };
    if (!parsed.kennung || !allowed.has(parsed.kennung)) return null;
    return { kennung: parsed.kennung, begruendung: String(parsed.begruendung || '').slice(0, 200) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
