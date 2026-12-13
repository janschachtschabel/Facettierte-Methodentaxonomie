#!/usr/bin/env python3
"""Aggregate the 20-scenario FMT three-arm comparison.

Run from repository root:
    python scripts/scenario-optimization/analyze_comparison.py
"""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "evaluation" / "scenario-optimization"
RESULTS = BASE / "results"
GOLD = BASE / "gold"

EXPECTED_CHAINS = {
    "GS01": "konzeptaufbau", "GS02": "prozedur",
    "GS03": "konzeptaufbau", "GS04": "rezeption",
    "GS05": "konzeptaufbau", "GS06": "experiment",
    "GS07": "konzeptaufbau", "GS08": "produktion",
    "GS09": "quellenarbeit", "GS10": "sprechen",
    "GS11": "prozedur", "GS12": "konzeptaufbau",
    "GS13": "urteilsbildung", "GS14": "produktion",
    "GS15": "fertigkeit-bewegung", "GS16": "experiment",
    "GS17": "aufgabenbasiert", "GS18": "vollstaendige-handlung",
    "GS19": "problemloesen", "GS20": "urteilsbildung",
}


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def collect(prefix: str):
    rows = []
    for path in sorted(RESULTS.glob(f"{prefix}-GS*.json")):
        rows.extend(load_json(path)["cases"])
    return rows


def main():
    raw = collect("comparison-raw")
    replay = collect("repeatability")
    gold = load_json(GOLD / "reference-solutions-20-v0.1.json")
    accepted = {x["scenario_id"]: set(x["acceptable_fmt_method_ids"])
                for x in gold["solutions"]}

    method_status = Counter()
    chain_counts = Counter()
    rows = []
    for case in raw:
        sid = case["scenario_id"]
        plan = case["chain_plan"]
        selected = [x["id"] for x in plan["methods"]]
        allowed = accepted.get(sid, set())
        method_status.update(x["status"] for x in plan["methods"])
        chain_counts[plan["chain_id"]] += 1
        rows.append({
            "scenario_id": sid,
            "expected_chain_hypothesis": EXPECTED_CHAINS[sid],
            "actual_chain": plan["chain_id"],
            "chain_match": EXPECTED_CHAINS[sid] == plan["chain_id"],
            "catalog_hits": case["catalog"]["hits"],
            "catalog_suggestions": len(case["catalog"]["semantic_suggestions"]),
            "learning_candidates": len(case["learning_action"]["list"]),
            "learning_classes": sorted({
                x["class"] for x in case["learning_action"]["list"]
            }),
            "selected_methods": selected,
            "selected_exact_gold_id_overlap": sorted(set(selected) & allowed),
            "method_statuses": [x["status"] for x in plan["methods"]],
            "formal_valid": plan["valid"],
            "in_class_minutes": plan["minutes"],
        })

    repeat_by_id = {x["scenario_id"]: x["identical"] for x in replay}
    summary = {
        "scenario_count": len(rows),
        "catalog_direct_hits": sum(x["catalog_hits"] for x in rows),
        "catalog_semantic_suggestions": sum(x["catalog_suggestions"] for x in rows),
        "learning_action_candidates": sum(x["learning_candidates"] for x in rows),
        "planner_formally_valid": sum(x["formal_valid"] is True for x in rows),
        "chain_reference_hypothesis_matches": sum(x["chain_match"] for x in rows),
        "repeatability_identical": sum(repeat_by_id.values()),
        "repeatability_cases": len(repeat_by_id),
        "method_status_counts": dict(method_status),
        "chain_counts": dict(chain_counts),
        "cases": rows,
    }
    out = RESULTS / "comparison-summary-generated.json"
    out.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n",
                   encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "cases"},
                     ensure_ascii=False, indent=2))
    print(f"Wrote {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
