import unittest

from analyze_effects import analyze
from create_design import build_design
from validate_gold import validate


class PilotToolsTest(unittest.TestCase):
    def test_gold_split_requires_disjoint_complete_ids(self):
        cases = [{"id": "a"}, {"id": "b"}]
        self.assertEqual(validate(cases, {"development": ["a"], "validation": ["b"]}), [])
        self.assertTrue(validate(cases, {"development": ["a"], "validation": ["a"]}))

    def test_pairwise_design_includes_baseline(self):
        spec = {"factors": [
            {"name": "a", "path": "a", "baseline": 0, "levels": [0, 1]},
            {"name": "b", "path": "b", "baseline": 0, "levels": [0, 1]},
            {"name": "c", "path": "c", "baseline": 0, "levels": [0, 1]}
        ]}
        design = build_design(spec, max_runs=8)
        self.assertEqual(design["method"], "full_factorial")
        self.assertEqual(design["selected_runs"], 8)
        self.assertTrue(any(v["is_baseline"] for v in design["variants"]))

    def test_paired_analysis(self):
        rows = [
            {"scenario_id": "s1", "variant_id": "baseline", "ratings": {"fit": 3}, "hard_errors": []},
            {"scenario_id": "s1", "variant_id": "v1", "ratings": {"fit": 4}, "hard_errors": []},
            {"scenario_id": "s2", "variant_id": "baseline", "ratings": {"fit": 4}, "hard_errors": []},
            {"scenario_id": "s2", "variant_id": "v1", "ratings": {"fit": 2}, "hard_errors": ["time"]}
        ]
        result = analyze(rows)
        dim = result["comparisons"][0]["dimensions"]["fit"]
        self.assertEqual(dim["n_paired"], 2)
        self.assertEqual(dim["wins_ties_losses"], [1, 0, 1])


if __name__ == "__main__":
    unittest.main()
