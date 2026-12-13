# Scenario-Optimization-Pilot

Reproducible, generator-agnostic evaluation harness for FMT scenario optimization. This pilot does not change production ranking, thresholds, prompts, or generation behavior.

## Status

Infrastructure pilot, 2026-12-13. No new scenarios have been generated and no new expert/LLM ratings have been collected in this commit. Historical results are not relabeled as a new gold standard.

## Workflow

1. Prepare gold/scenarios.json using schemas/gold-scenario.schema.json.
2. Keep validation IDs in gold/split.json. The validator checks disjointness and completeness.
3. Define discrete candidate levels in experiments/parameter-space.json. Use exact source symbols, not imaginary runtime config keys.
4. Run python scripts/scenario-optimization/validate_gold.py.
5. Generate a pairwise covering design with python scripts/scenario-optimization/create_design.py --max-runs 40. This creates a design, not generator output.
6. Connect the design to the existing plan endpoint/runner. For every scenario × variant, write one JSONL record as described below.
7. Run python scripts/scenario-optimization/analyze_effects.py runs.jsonl --baseline baseline.

## Run record format

One JSON object per line:

    {
      "scenario_id": "GS-MAT-001",
      "variant_id": "baseline",
      "config": {"SOFT_WEIGHTS.textDistance": 1.5},
      "ratings": {
        "didaktische_passung": 4,
        "methodische_passung": 3,
        "ablaufkohaerenz": 4,
        "zeitplausibilitaet": 5,
        "differenzierung": 3,
        "praxistauglichkeit": 4
      },
      "hard_errors": ["zeitbudget_ueberschritten"]
    }

Ratings are ordinal 1–5. The analysis reports paired differences, wins/ties/losses, bootstrap confidence intervals for mean differences, and hard-error rates. It does not infer causality if generator/model/prompt differs between variants.

## Experimental controls

- Freeze Git commit, model, prompt, decoding settings, E5 mode, and all non-target configuration for a run batch.
- Use identical input scenarios for every variant (paired design).
- Randomize and blind variant labels for judges.
- Preserve raw outputs and judge rationales, not only aggregate scores.
- Keep near-duplicate scenarios in the same split.
- Keep validation cases inaccessible to tuning and inspect them only once after selecting a candidate.
- Human-review a stratified subset and measure judge agreement.
- Report dimensions separately. Hard constraints are guardrails, not compensable score components.

## Implementation boundary

The current matcher exposes ranking weights as exported constants in packages/fmt-core/src/ranking.ts. They are not yet runtime-injectable configuration. The example factor file therefore records source symbols and marks injection as required. Before generator runs, add a test-only parameter seam (or construct matcher instances with injected ranking settings) and prove that the baseline configuration reproduces the unmodified matcher. Do not edit production defaults as part of the experiment.

## Tests

Run the stdlib-only tooling tests from the script directory:

    cd scripts/scenario-optimization
    python -m unittest -v

## Interpretation

The generated covering array is a screening design for discrete candidate levels. It is not a power analysis or a full factorial interaction study. With small samples, effects and intervals are exploratory. Follow up promising factors with focused multi-level experiments; only then consider Optuna or response-surface optimization.

## Historical data

The repository's 300-case, WLO-real, held-out and fresh-set evaluations remain in their original locations. They are useful for regression and hypothesis generation, but have already informed development and must not be presented as a fresh independent validation set.
