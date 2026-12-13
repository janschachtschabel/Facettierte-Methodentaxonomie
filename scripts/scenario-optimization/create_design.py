#!/usr/bin/env python3
"""Create a deterministic greedy pairwise covering design for discrete factor levels."""
import argparse
import itertools
import json
import random
from pathlib import Path


def load(path):
    with Path(path).open(encoding="utf-8") as f:
        return json.load(f)


def build_design(spec, max_runs=40, seed=20261213):
    factors = spec.get("factors", [])
    if not factors:
        raise ValueError("parameter-space must define at least one factor")
    names, levels = [], []
    for factor in factors:
        values = list(dict.fromkeys(factor["levels"]))
        if len(values) < 2:
            raise ValueError(f"{factor['name']}: at least two distinct levels required")
        if factor.get("baseline") not in values:
            values.insert(0, factor.get("baseline"))
        names.append(factor["name"])
        levels.append(values)
    baseline = tuple(f.get("baseline", vals[0]) for f, vals in zip(factors, levels))
    candidates = list(itertools.product(*levels))
    if len(candidates) <= max_runs:
        selected, uncovered = candidates, set()
        method = "full_factorial"
    else:
        rng = random.Random(seed)
        universe = {
            (i, a, j, b)
            for i in range(len(levels)) for j in range(i + 1, len(levels))
            for a in levels[i] for b in levels[j]
        }
        def coverage(row):
            return {(i, row[i], j, row[j]) for i in range(len(row)) for j in range(i + 1, len(row))}
        uncovered = universe - coverage(baseline)
        selected = [baseline]
        while uncovered and len(selected) < max_runs:
            scored = [(len(coverage(row) & uncovered), rng.random(), row)
                      for row in candidates if row not in selected]
            if not scored:
                break
            gain, _, best = max(scored, key=lambda x: (x[0], x[1]))
            if gain == 0:
                break
            selected.append(best)
            uncovered -= coverage(best)
        method = "greedy_pairwise_covering"
    rows = []
    for index, row in enumerate(selected):
        rows.append({
            "variant_id": "baseline" if row == baseline else f"v{index:03d}",
            "is_baseline": row == baseline,
            "values": {f["path"]: value for f, value in zip(factors, row)}
        })
    return {
        "seed": seed, "method": method, "factor_names": names,
        "candidate_combinations": len(candidates), "max_runs": max_runs,
        "selected_runs": len(rows),
        "uncovered_pair_assignments": len(uncovered),
        "variants": rows
    }


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--space", default="evaluation/scenario-optimization/experiments/parameter-space.json")
    p.add_argument("--out", default="evaluation/scenario-optimization/experiments/design.json")
    p.add_argument("--max-runs", type=int, default=40)
    p.add_argument("--seed", type=int, default=20261213)
    args = p.parse_args()
    result = build_design(load(args.space), args.max_runs, args.seed)
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(f"{result['method']}: {result['selected_runs']} variants; uncovered pairs={result['uncovered_pair_assignments']}; wrote {args.out}")


if __name__ == "__main__":
    main()
