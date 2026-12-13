#!/usr/bin/env python3
"""Paired exploratory analysis of scenario-optimization JSONL runs (stdlib only)."""
import argparse
import json
import random
import statistics
from pathlib import Path


def read_runs(path):
    rows = []
    for line_no, line in enumerate(Path(path).read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError as exc:
            raise ValueError(f"line {line_no}: invalid JSON: {exc}") from exc
        for key in ("scenario_id", "variant_id", "ratings"):
            if key not in row:
                raise ValueError(f"line {line_no}: missing {key}")
        rows.append(row)
    return rows


def bootstrap_mean_ci(values, seed=20261213, iterations=4000):
    if not values:
        return None
    rng = random.Random(seed)
    means = sorted(statistics.mean(rng.choices(values, k=len(values))) for _ in range(iterations))
    return [means[int(0.025 * iterations)], means[min(iterations - 1, int(0.975 * iterations))]]


def analyze(rows, baseline="baseline"):
    by_key = {}
    for row in rows:
        key = (row["scenario_id"], row["variant_id"])
        if key in by_key:
            raise ValueError(f"duplicate scenario/variant pair: {key}")
        by_key[key] = row
    scenarios = sorted({r["scenario_id"] for r in rows})
    variants = sorted({r["variant_id"] for r in rows} - {baseline})
    output = {"baseline": baseline, "scenario_count": len(scenarios), "comparisons": []}
    for variant in variants:
        baseline_rows = [by_key[(s, baseline)] for s in scenarios if (s, baseline) in by_key]
        dimensions = sorted(set.intersection(*(set(r.get("ratings", {})) for r in baseline_rows))) if baseline_rows else []
        result = {"variant": variant, "dimensions": {}, "hard_error_rate": {}}
        for dim in dimensions:
            diffs = []
            for scenario in scenarios:
                a, b = by_key.get((scenario, baseline)), by_key.get((scenario, variant))
                if not a or not b:
                    continue
                ra, rb = a["ratings"].get(dim), b["ratings"].get(dim)
                if isinstance(ra, (int, float)) and isinstance(rb, (int, float)):
                    diffs.append(rb - ra)
            if not diffs:
                continue
            wins, losses = sum(d > 0 for d in diffs), sum(d < 0 for d in diffs)
            ci = bootstrap_mean_ci(diffs)
            result["dimensions"][dim] = {
                "n_paired": len(diffs), "mean_delta": round(statistics.mean(diffs), 4),
                "median_delta": round(statistics.median(diffs), 4),
                "wins_ties_losses": [wins, len(diffs) - wins - losses, losses],
                "bootstrap_95_ci_mean_delta": [round(x, 4) for x in ci]
            }
        variant_rows = [r for r in rows if r["variant_id"] == variant]
        error_names = sorted(set().union(*(set(r.get("hard_errors", [])) for r in variant_rows)))
        for error in error_names:
            result["hard_error_rate"][error] = round(
                sum(error in r.get("hard_errors", []) for r in variant_rows) / max(1, len(variant_rows)), 4)
        output["comparisons"].append(result)
    return output


def main():
    p = argparse.ArgumentParser()
    p.add_argument("runs")
    p.add_argument("--baseline", default="baseline")
    p.add_argument("--out", default="evaluation/scenario-optimization/results/paired-analysis.json")
    args = p.parse_args()
    result = analyze(read_runs(args.runs), args.baseline)
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
