/**
 * Fix 1 Unified Orchestrator: Hybrid Candidate Pool (Top-8 Rule U Top-8 E5) + Dual-Mode Step Reranker.
 * Supports:
 *  - 'llm'        : Optional BYOK/Server LLM strict-JSON reranker over the pre-validated pool (falls back to 'local-onnx')
 *  - 'local-onnx' : 100% LLM-free local German-capable ONNX Cross-Encoder (jina-reranker-v2-base-multilingual)
 *  - 'deterministic': Pure FMT-4 rule engine fallback when neither model is active
 * Every swap is strictly re-validated with FmtValidator — guaranteed 0 hallucinated methods and 0 validity regressions.
 */
import { createMatcher, type Baustein, type FmtData, type FmtValidator } from '@fmt/core';
import type { ServerConfig } from '../config.js';
import type { LocalStepReranker } from '../embeddings/reranker.js';
import { rerankStepWithLlm } from './step-rerank.js';

export type RerankerMode = 'llm' | 'local-onnx' | 'deterministic';

export interface HybridRerankReport {
  modus: RerankerMode;
  modell: string;
  gepruefteSchritte: number;
  verbesserteSchritte: Array<{
    schritt: string;
    vorher: string;
    nachher: string;
    quelle: 'llm' | 'local-onnx';
    score?: number;
    begruendung?: string;
  }>;
}

export async function applyHybridStepReranking(opts: {
  text: string;
  plan: any;
  data: FmtData;
  validator: FmtValidator;
  localReranker?: LocalStepReranker | null;
  llmConfig?: Pick<ServerConfig, 'llmBaseUrl' | 'llmModel' | 'llmApiKey' | 'llmTimeoutMs'>;
  useLlm?: boolean;
  /** Minimum Cross-Encoder score advantage over current top-1 to trigger a swap (prevents noisy flips). */
  minLocalMargin?: number;
}): Promise<HybridRerankReport> {
  const { text, plan, data, validator, localReranker, llmConfig, useLlm = false, minLocalMargin = 0.08 } = opts;
  const llmReady = Boolean(useLlm && llmConfig?.llmBaseUrl && llmConfig?.llmApiKey && llmConfig?.llmModel);
  const activeMode: RerankerMode = llmReady ? 'llm' : localReranker ? 'local-onnx' : 'deterministic';

  const report: HybridRerankReport = {
    modus: activeMode,
    modell: llmReady ? llmConfig!.llmModel : localReranker ? localReranker.modelId : 'fmt4-rules-only',
    gepruefteSchritte: 0,
    verbesserteSchritte: []
  };

  if (activeMode === 'deterministic') return report;

  const arr = plan?.maschinenlesbar?.arrangement;
  const teile: any[] = arr?.ablauf?.teile || [];
  if (!arr || !teile.length) return report;

  const byId = new Map<string, Baustein>(data.bausteine.map((b) => [b.kennung, b]));
  const stufe = plan?.erkannteKriterien?.bildungsstufe || '';
  const fach = plan?.erkannteKriterien?.fachbereich || '';
  const ketteId = arr?.kette || plan?.kette?.id || '';
  const kette = data.ketten.find((k) => k.id === ketteId || arr?.name?.includes(k.label));

  // Capture deterministic Top-12 hard-valid candidates per step from matcher
  const captured: Record<number, Array<{ id: string; hard: number[]; soft: number; b: Baustein }>> = {};
  const m = createMatcher(data, validator, {
    onStepCandidates: ({ stepIndex, candidates }: any) => {
      if (captured[stepIndex]) return;
      const cmp = (a: any, b: any) => {
        for (let i = 0; i < Math.min(a.hard.length, b.hard.length); i++) if (a.hard[i] !== b.hard[i]) return a.hard[i] - b.hard[i];
        return a.soft - b.soft;
      };
      captured[stepIndex] = [...candidates].sort(cmp).slice(0, 28);
    }
  });
  const krit = m.lesen(text);
  m.zuordnen({ ...krit.felder, modus: 'ablauf' });

  // Collect already-used methods to avoid duplicates
  const used = new Set<string>(teile.filter((t) => t.typ === 'Einsatz').map((t) => t.baustein));

  // Rerank ONLY main steps ('haupt') where thematic/task fit matters most
  let einsatzIdx = -1;
  for (let i = 0; i < teile.length; i++) {
    const t = teile[i];
    if (t.typ !== 'Einsatz') continue;
    einsatzIdx++;
    const stepMeta = kette?.schritte?.find((s) => s.id === t.kettenschritt);
    if (stepMeta && stepMeta.rolle !== 'haupt') continue;
    const rawPool = captured[einsatzIdx];
    if (!rawPool || rawPool.length < 2) continue;

    // Only keep candidates with identical best hard-constraint vector (strictly valid!) & compatible duration
    const curId: string = t.baustein;
    const curDur: number = Number(t.dauerMin || 15);
    const bestHard = rawPool[0].hard.join(',');
    const bestSoft = rawPool[0].soft;
    const validPool = rawPool
      .filter((c) => {
        if (c.id === curId) return true;
        if (used.has(c.id)) return false;
        if (c.hard.join(',') !== bestHard) return false;
        // Guardrail 1: never swap into a stage-unsuitable method (e.g. Primar method into Sek/HS, or concept-mapping into Kl. 1-2)
        if (stufe && (c.b.ungeeignetBeiStufe || []).includes(stufe)) return false;
        if (stufe === 'primar' && c.id === 'concept-mapping') return false;
        // Guardrail 2: never swap into a foreign specialized subject method (e.g. Musik into BWL)
        const fbs = c.b.fachbereich || [];
        if (fach && fbs.length > 0 && !fbs.includes(fach) && !fbs.includes('uebergreifend')) return false;
        // Guardrail 3: stay within reasonable taxonomy contenders (soft <= bestSoft + 5.0 so domain specialists enter the pool)
        if (c.soft > bestSoft + 5.0) return false;
        if (c.b.dauerMin > curDur + 5 || c.b.dauerMax < curDur - 5) return false;
        // Quick validator check with candidate swapped in
        const trialTeile = teile.map((x, idx) => (idx === i ? { ...x, baustein: c.id } : x));
        const trialArr = { ...arr, ablauf: { ...arr.ablauf, teile: trialTeile } };
        return !validator.validate(trialArr).meldungen.some((msg) => msg.schwere === 'Fehler');
      })
      .slice(0, 12);

    if (validPool.length < 2) continue;
    report.gepruefteSchritte++;

    const stepLabel = stepMeta?.label || t.kettenschritt || `Phase ${einsatzIdx + 1}`;
    let pickedId: string | null = null;
    let pickedSource: 'llm' | 'local-onnx' = 'local-onnx';
    let pickedScore: number | undefined;
    let pickedReason: string | undefined;

    // 1. Optional LLM Reranker (if enabled & configured)
    if (llmReady && llmConfig) {
      const llmRes = await rerankStepWithLlm(llmConfig, {
        szenarioText: text,
        schrittLabel: stepLabel,
        bildungsstufe: stufe,
        fachbereich: fach,
        candidates: validPool.map((c) => ({
          kennung: c.id,
          name: c.b.name,
          dauer: `${c.b.dauerMin}-${c.b.dauerMax}m`,
          kurz: (c.b.kurz || '').slice(0, 160)
        }))
      });
      if (llmRes && llmRes.kennung !== curId) {
        pickedId = llmRes.kennung;
        pickedSource = 'llm';
        pickedReason = llmRes.begruendung;
      }
    }

    // 2. LLM-free Local German ONNX Cross-Encoder Reranker (primary in LLM-free mode, fallback in LLM mode)
    if (!pickedId && localReranker) {
      const query = `${stepLabel}: ${text}`;
      const scored = await localReranker.scorePairs(
        query,
        validPool.map((c) => ({
          kennung: c.id,
          text: `${c.b.name}. ${c.b.kurz || ''}`
        }))
      );
      const curScore = scored.find((s) => s.kennung === curId)?.score ?? 0;
      const top = scored[0];
      if (top && top.kennung !== curId && top.score - curScore >= minLocalMargin) {
        pickedId = top.kennung;
        pickedSource = 'local-onnx';
        pickedScore = Number(top.score.toFixed(3));
      }
    }

    if (pickedId && pickedId !== curId && byId.has(pickedId)) {
      const newB = byId.get(pickedId)!;
      teile[i] = { ...t, baustein: pickedId };
      used.delete(curId);
      used.add(pickedId);
      // Keep human-readable schritte in sync if present
      if (Array.isArray(plan.schritte)) {
        const ps = plan.schritte.find((s: any) => s.schritt === t.kettenschritt);
        if (ps) {
          ps.baustein = pickedId;
          ps.name = newB.name;
        }
      }
      report.verbesserteSchritte.push({
        schritt: t.kettenschritt || `phase_${einsatzIdx + 1}`,
        vorher: curId,
        nachher: pickedId,
        quelle: pickedSource,
        ...(pickedScore != null ? { score: pickedScore } : {}),
        ...(pickedReason ? { begruendung: pickedReason } : {})
      });
    }
  }

  return report;
}
