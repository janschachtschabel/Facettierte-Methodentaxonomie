#!/usr/bin/env python3
"""Validate the scenario gold set and its development/validation split (stdlib only)."""
import argparse
import json
from pathlib import Path


def load(path):
    with Path(path).open(encoding="utf-8") as f:
        return json.load(f)


def validate(scenarios, split):
    errors = []
    if not isinstance(scenarios, list):
        return ["scenarios.json must contain a JSON array"]
    ids = []
    for i, case in enumerate(scenarios):
        if not isinstance(case, dict):
            errors.append(f"case[{i}] must be an object")
            continue
        for key in ("id", "input", "hard_requirements", "quality_expectations", "allowed_alternatives"):
            if key not in case:
                errors.append(f"case[{i}] missing required key: {key}")
        if "id" in case:
            ids.append(case["id"])
    if len(ids) != len(set(ids)):
        errors.append("scenario IDs must be unique")
    dev, val = split.get("development", []), split.get("validation", [])
    if set(dev) & set(val):
        errors.append("development and validation IDs overlap")
    if set(dev) | set(val) != set(ids):
        missing = sorted(set(ids) - set(dev) - set(val))
        unknown = sorted((set(dev) | set(val)) - set(ids))
        if missing:
            errors.append(f"IDs not assigned to a split: {missing}")
        if unknown:
            errors.append(f"split references unknown IDs: {unknown}")
    if not dev or not val:
        errors.append("both development and validation partitions must be non-empty")
    return errors


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--scenarios", default="evaluation/scenario-optimization/gold/scenarios.json")
    p.add_argument("--split", default="evaluation/scenario-optimization/gold/split.json")
    args = p.parse_args()
    errors = validate(load(args.scenarios), load(args.split))
    if errors:
        print("INVALID")
        for error in errors:
            print(f"- {error}")
        raise SystemExit(1)
    print(f"VALID: {len(load(args.scenarios))} scenarios; {len(load(args.split)['development'])} development; {len(load(args.split)['validation'])} validation")


if __name__ == "__main__":
    main()
