/**
 * Fix 1 Unified Orchestrator (v2 with True E5 Semantic Union + Core-Product Anchors):
 *  - Hybrid Candidate Pool: Top-12 Rule Candidates U Top-12 E5 Semantic Catalog Methods U Core-Product Anchors
 *  - Strictly pre-validated (stage, subject, duration, no duplicates, FmtValidator 0 errors)
 *  - Dual-Mode Reranker:
 *      'llm'        : Optional BYOK/Server LLM strict-JSON reranker (falls back to 'local-onnx')
 *      'local-onnx' : 100% LLM-free local German-capable ONNX Cross-Encoder (jina-reranker-v2 / bge-reranker-v2-m3)
 *      'deterministic': Pure FMT-4 rule engine fallback
 */
import { createMatcher, type Baustein, type FmtData, type FmtValidator } from '@fmt/core';
import type { ServerConfig } from '../config.js';
import type { E5Index } from '../embeddings/e5-index.js';
import type { LocalStepReranker } from '../embeddings/reranker.js';
import { rerankStepWithLlm } from './step-rerank.js';

export type RerankerMode = 'llm' | 'local-onnx' | 'deterministic';

export interface HybridRerankReport {
  modus: RerankerMode;
  modell: string;
  e5UnionAktiv: boolean;
  produktAnkerAktiv: string[];
  gepruefteSchritte: number;
  verbesserteSchritte: Array<{
    schritt: string;
    vorher: string;
    nachher: string;
    quelle: 'llm' | 'local-onnx';
    poolHerkunft: 'regel' | 'e5-union' | 'produkt-anker';
    score?: number;
    begruendung?: string;
  }>;
}

/** Idee 3: Core-Product Anchors — generic product/activity cues that inject matching catalog specialists into the validated pool. */
const CORE_PRODUCT_ANCHORS: Array<{ re: RegExp; methoden: string[] }> = [
  { re: /\b(?:sql|programmier\w*|python|scratch|javascript|html|css|live[- ]?coding)\b/i, methoden: ['live-coding-uebung', 'pair-programming'] },
  { re: /\b(?:pin[- ]?up|zwischenkritik|entwurfsstudio|atelier|modell\w*\s+.*feedback)\b/i, methoden: ['studio-pinup-kritik', 'galeriemethode'] },
  { re: /\b(?:retrospektive|agile[- ]?coaching|sprint\b)\b/i, methoden: ['agile-retrospektive'] },
  { re: /\b(?:bodenprofil|kartier\w*|gelände\w*|exkursion|freiland)\b/i, methoden: ['feldprotokoll-kartierung'] },
  { re: /\b(?:sicherheitsunterweisung|brandschutz|fluchtwege|arbeitssicherheit)\b/i, methoden: ['praxisunterweisung-visuell'] },
  { re: /\b(?:verkaufsgespräch|einwandbehandlung|reklamationsgespräch|kundengespräch|beratungsgespräch)\b/i, methoden: ['rollenskript-leitfaden', 'praxistraining-schamfrei', 'debriefing-deroling'] },
  { re: /\b(?:skizze|kompositorisch|bildkomposition|entwurf\s+anfertig)\b/i, methoden: ['gestaltungsaufgabe-gruppen', 'galeriemethode'] },
  { re: /\b(?:essay\w*.*(?:überarbeit|schreib|peer)|exposé\w*.*(?:review|peer))\b/i, methoden: ['schreibkonferenz', 'expose-peer-review'] },
  { re: /\b(?:einkaufen\s+mit\s+bargeld|alltagstraining|ohne\s+zeitdruck|talker|unterstützte\s+kommunikation)\b/i, methoden: ['materialarbeit-enaktiv', 'bildkarten-zuordnung', 'praxistraining-schamfrei'] }
];

export async function applyHybridStepReranking(opts: {
  text: string;
  plan: any;
  data: FmtData;
  validator: FmtValidator;
  e5?: E5Index | null;
  localReranker?: LocalStepReranker | null;
  llmConfig?: Pick<ServerConfig, 'llmBaseUrl' | 'llmModel' | 'llmApiKey' | 'llmTimeoutMs'>;
  useLlm?: boolean;
  /** Minimum Cross-Encoder score advantage over current top-1 to trigger a swap. */
  minLocalMargin?: number;
}): Promise<HybridRerankReport> {
  const { text, plan, data, validator, e5, localReranker, llmConfig, useLlm = false, minLocalMargin = 0.06 } = opts;
  const llmReady = Boolean(useLlm && llmConfig?.llmBaseUrl && llmConfig?.llmApiKey && llmConfig?.llmModel);
  const activeMode: RerankerMode = llmReady ? 'llm' : localReranker ? 'local-onnx' : 'deterministic';

  const anchorIds = new Set<string>();
  for (const a of CORE_PRODUCT_ANCHORS) {
    if (a.re.test(text)) for (const id of a.methoden) anchorIds.add(id);
  }

  const report: HybridRerankReport = {
    modus: activeMode,
    modell: llmReady ? llmConfig!.llmModel : localReranker ? localReranker.modelId : 'fmt4-rules-only',
    e5UnionAktiv: Boolean(e5),
    produktAnkerAktiv: [...anchorIds],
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

  // 1. Capture deterministic Top-16 rule candidates per step
  const captured: Record<number, Array<{ id: string; hard: number[]; soft: number; b: Baustein }>> = {};
  const m = createMatcher(data, validator, {
    onStepCandidates: ({ stepIndex, candidates }: any) => {
      if (captured[stepIndex]) return;
      const cmp = (a: any, b: any) => {
        for (let i = 0; i < Math.min(a.hard.length, b.hard.length); i++) if (a.hard[i] !== b.hard[i]) return a.hard[i] - b.hard[i];
        return a.soft - b.soft;
      };
      captured[stepIndex] = [...candidates].sort(cmp).slice(0, 16);
    }
  });
  const krit = m.lesen(text);
  m.zuordnen({ ...krit.felder, modus: 'ablauf' });

  // 2. Idee 1: True E5 Semantic Union — fetch Top-20 semantically closest catalog methods ONCE per plan
  const e5UnionIds: string[] = [];
  if (e5) {
    try {
      const e5Res = await e5.analyse(text);
      const sortedE5 = Object.entries(e5Res.methods || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([k]) => k);
      e5UnionIds.push(...sortedE5);
    } catch {
      // silent fallback
    }
  }

  const used = new Set<string>(teile.filter((t) => t.typ === 'Einsatz').map((t) => t.baustein));

  let einsatzIdx = -1;
  for (let i = 0; i < teile.length; i++) {
    const t = teile[i];
    if (t.typ !== 'Einsatz') continue;
    einsatzIdx++;
    const stepMeta = kette?.schritte?.find((s) => s.id === t.kettenschritt);
    if (stepMeta && stepMeta.rolle !== 'haupt') continue;
    const rawPool = captured[einsatzIdx] || [];
    const curId: string = t.baustein;
    const curB = byId.get(curId);
    if (!curB) continue;
    const curDur: number = Number(t.dauerMin || 15);
    const bestHard = rawPool[0]?.hard?.join(',') || '';
    const bestSoft = rawPool[0]?.soft ?? 0;

    // Build unified candidate list: current + validated rule top-8 + E5 union + Core-Product Anchors
    type PoolItem = { id: string; b: Baustein; origin: 'regel' | 'e5-union' | 'produkt-anker' };
    const seen = new Set<string>();
    const validPool: PoolItem[] = [];

    const tryAdd = (id: string, origin: PoolItem['origin'], ruleMeta?: { hard: number[]; soft: number }) => {
      if (seen.has(id)) return;
      const b = byId.get(id);
      if (!b) return;
      if (id !== curId) {
        if (used.has(id)) return;
        // Strict stage & subject guardrails (zero Primar-in-Sek or Musik-in-BWL leaks!)
        if (stufe && (b.ungeeignetBeiStufe || []).includes(stufe)) return;
        if (stufe === 'primar' && id === 'concept-mapping') return;
        // Generic taxonomy constraint gates (raumzeit, termine, technik, computerraum, gruppe, hands-on steps)
        const kontext = arr.kontext || {};
        const isDistanzAnfrage = kontext.raumzeit === 'distanz' || kontext.raumzeit === 'asynchron' || /\b(?:distanz|asynchron|hausaufgabe|zu\s+hause|heimarbeit)\b/i.test(text);
        const bRz = (b as any).raumzeit as string[] | undefined;
        if (!isDistanzAnfrage && bRz?.length && !bRz.includes('praesenz')) return;
        if ((!kontext.termine || kontext.termine <= 1) && Number((b as any).termineMin || 1) > 1) return;
        const noPc = kontext.maxTechnik === 't-keine' || /\b(?:ohne\s+(?:pc|computer|laptop|tablet|rechner|endgeraet)|kein\s+(?:pc|computer|rechner)|rein\s+analog)\b/i.test(text);
        const bTech = String((b as any).technik || 't-keine');
        const bRaum = ((b as any).raumbedarf || []) as string[];
        if (noPc && (bTech !== 't-keine' || bRaum.includes('computerraum'))) return;
        if (bRaum.includes('computerraum')) {
          const hasDigitalContext = kontext.raum === 'computerraum' || /\b(?:pc|computer|rechner|laptop|tablet|programm\w*|code|coding|sql|python|html|css|scratch|software|datenbank|ide|digital\w*)\b/i.test(text);
          if (!hasDigitalContext) return;
        }
        const gruppe = Number(kontext.gruppe || 0);
        if (gruppe > 0) {
          if (b.gruppeMin && gruppe < b.gruppeMin) return;
          if (b.gruppeMax && gruppe > b.gruppeMax) return;
        }
        // Never replace a hands-on experiment or motor-skill execution step with a pure verbal plenary discussion
        const HANDS_ON_EXP = new Set(['experiment', 'freihandexperiment', 'schuelerexperiment', 'laborversuch', 'demonstrationsexperiment', 'feldprotokoll-kartierung']);
        const VERBAL_TALK = new Set(['klassendiskussion', 'lehrgespraech', 'plenumsdiskussion', 'podiumsdiskussion', 'fishbowl', 'sokratisches-gespraech', 'debatte', 'klassenspaziergang']);
        if ((HANDS_ON_EXP.has(curId) || t.kettenschritt === 'x3' || t.kettenschritt === 'b3') && VERBAL_TALK.has(id)) return;
        // For experiment execution step x3, require enactive or scientific-investigation character (no pure creative writing)
        if (t.kettenschritt === 'x3') {
          const bRepr = ((b as any).repraesentation || []) as string[];
          const bHand = ((b as any).handlung || []) as string[];
          if (!bRepr.includes('enaktiv') && !bHand.includes('act.investigate') && !bHand.includes('act.observe')) return;
        }
        const fbs = b.fachbereich || [];
        if (fach && fbs.length > 0 && !fbs.includes(fach) && !fbs.includes('uebergreifend')) return;
        if (ruleMeta && bestHard && ruleMeta.hard.join(',') !== bestHard) return;
        if (ruleMeta && ruleMeta.soft > bestSoft + 4.5) return;
        if (b.dauerMin > curDur + 8 || b.dauerMax < Math.max(5, curDur - 8)) return;
        // Check learning function compatibility for E5 / anchor additions
        if (origin !== 'regel' && stepMeta?.funktion?.length) {
          const bFn = new Set(b.lernfunktion || []);
          if (!stepMeta.funktion.some((fn) => bFn.has(fn))) return;
        }
        // Strict FmtValidator gate: 0 errors allowed!
        const trialTeile = teile.map((x, idx) => (idx === i ? { ...x, baustein: id } : x));
        const trialArr = { ...arr, ablauf: { ...arr.ablauf, teile: trialTeile } };
        if (validator.validate(trialArr).meldungen.some((msg) => msg.schwere === 'Fehler')) return;
      }
      seen.add(id);
      validPool.push({ id, b, origin });
    };

    tryAdd(curId, 'regel');
    for (const id of anchorIds) tryAdd(id, 'produkt-anker');
    for (const c of rawPool) {
      if (validPool.length >= 10) break;
      tryAdd(c.id, 'regel', { hard: c.hard, soft: c.soft });
    }
    for (const id of e5UnionIds) {
      if (validPool.length >= 16) break;
      tryAdd(id, 'e5-union');
    }

    if (validPool.length < 2) continue;
    report.gepruefteSchritte++;

    const stepLabel = stepMeta?.label || t.kettenschritt || `Phase ${einsatzIdx + 1}`;
    let pickedItem: PoolItem | null = null;
    let pickedSource: 'llm' | 'local-onnx' = 'local-onnx';
    let pickedScore: number | undefined;
    let pickedReason: string | undefined;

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
        pickedItem = validPool.find((x) => x.id === llmRes.kennung) || null;
        pickedSource = 'llm';
        pickedReason = llmRes.begruendung;
      }
    }

    if (!pickedItem && localReranker) {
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
      // Core-product anchors get a small 0.04 tie-break boost because they directly match the requested product
      const adjusted = scored
        .map((s) => {
          const item = validPool.find((x) => x.id === s.kennung)!;
          return { ...s, item, eff: s.score + (item.origin === 'produkt-anker' ? 0.05 : 0) };
        })
        .sort((a, b) => b.eff - a.eff);
      const best = adjusted[0];
      if (best && best.kennung !== curId && best.eff - curScore >= minLocalMargin) {
        pickedItem = best.item;
        pickedSource = 'local-onnx';
        pickedScore = Number(best.score.toFixed(3));
      } else if (top && top.kennung !== curId && top.score - curScore >= minLocalMargin) {
        pickedItem = validPool.find((x) => x.id === top.kennung) || null;
        pickedSource = 'local-onnx';
        pickedScore = Number(top.score.toFixed(3));
      }
    }

    if (pickedItem && pickedItem.id !== curId) {
      teile[i] = { ...t, baustein: pickedItem.id };
      used.delete(curId);
      used.add(pickedItem.id);
      if (Array.isArray(plan.schritte)) {
        const ps = plan.schritte.find((s: any) => s.schritt === t.kettenschritt);
        if (ps) {
          ps.baustein = pickedItem.id;
          ps.name = pickedItem.b.name;
        }
      }
      report.verbesserteSchritte.push({
        schritt: t.kettenschritt || `phase_${einsatzIdx + 1}`,
        vorher: curId,
        nachher: pickedItem.id,
        quelle: pickedSource,
        poolHerkunft: pickedItem.origin,
        ...(pickedScore != null ? { score: pickedScore } : {}),
        ...(pickedReason ? { begruendung: pickedReason } : {})
      });
    }
  }

  return report;
}
