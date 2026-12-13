# FMT scenario optimization – comparison dataset

This directory contains the 20-scenario three-way comparison created on `feat/gold-scenario-method-comparison-20`.

## Files

### Gold inputs
- `gold/scenarios-20-v0.1.json`
- `gold/reference-solutions-20-v0.1.json`

### Raw comparison runs
Ten pairwise JSON files:
- `results/comparison-raw-GS01-GS02.json`
- `results/comparison-raw-GS03-GS04.json`
- `results/comparison-raw-GS05-GS06.json`
- `results/comparison-raw-GS07-GS08.json`
- `results/comparison-raw-GS09-GS10.json`
- `results/comparison-raw-GS11-GS12.json`
- `results/comparison-raw-GS13-GS14.json`
- `results/comparison-raw-GS15-GS16.json`
- `results/comparison-raw-GS17-GS18.json`
- `results/comparison-raw-GS19-GS20.json`

Each case contains direct catalog search, a primary learning-action query, and the full plan/chain response.

### Deterministic elaborations and LLM briefings
Ten files named `results/elaborations-GSxx-GSyy.json`. These contain the deterministic elaboration returned by `elaborate_plan`, including the full draft and the generated `llmBriefing`. They are **not** actual server-LLM generations.

### Repeatability
Ten files named `results/repeatability-GSxx-GSyy.json`. They compare the first plan run with a second identical call for each scenario.

### Reports and analysis
- `reports/comparison-20-2026-12-13.md`: full results and limitations
- `results/comparison-summary-20.json`: machine-readable case-level analysis
- `scripts/scenario-optimization/analyze_comparison.py`: aggregation script

## Interpretation cautions
- Gold chain assignments are provisional hypotheses derived from the reference profiles.
- Exact method-ID overlap is a retrieval diagnostic only; allowed alternatives are not an exhaustive whitelist.
- The learning-action query used one primary action per scenario.
- No blind judge or human expert ratings were run.
- A deterministic plan and exact time sum do not establish didactic quality.
