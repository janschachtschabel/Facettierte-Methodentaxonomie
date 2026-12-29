"""Offline-Prüfung der projektlokalen PaperPush-Einrichtung (.claude/, .mcp.json).

PaperPush (Pachter Lab, GPL-3.0) ist nur zum Prüfen und Vorbereiten eingebunden:
Portal-Login und Einreichung sind gesperrt, die KI-Offenlegung bleibt Pflicht.
"""

import json
import pathlib
import unittest

WURZEL = pathlib.Path(__file__).resolve().parents[2]
SKILLS = WURZEL / ".claude" / "skills"
UEBERNOMMEN = (
    "paperpush-validate",
    "paperpush-fix",
    "paperpush-prepare-submission",
    "paperpush-pick-venue",
    "paperpush-autofill",
    "paperpush-respond-to-reviewers",
)
NICHT_UEBERNOMMEN = (
    "paperpush-login",
    "paperpush-submit",
    "paperpush-portal-debug",
    "paperpush-transfer",
    "paperpush-add-venue",
    "paperpush-add-venue-validate",
)


class Einrichtung(unittest.TestCase):
    def test_mcp_server_eingetragen(self):
        mcp = json.loads((WURZEL / ".mcp.json").read_text(encoding="utf-8"))
        self.assertEqual(mcp["mcpServers"]["paperpush"]["command"], "paperpush-mcp")

    def test_nur_pruefende_skills(self):
        for name in UEBERNOMMEN:
            self.assertTrue((SKILLS / name / "SKILL.md").is_file(), name)
        for name in NICHT_UEBERNOMMEN:
            self.assertFalse((SKILLS / name).exists(), name)

    def test_projektregeln_in_jedem_skill(self):
        for name in UEBERNOMMEN:
            text = (SKILLS / name / "SKILL.md").read_text(encoding="utf-8")
            kopf, rumpf = text.split("\n---\n", 1)
            self.assertIn("name: " + name, kopf)
            self.assertIn("Projektregeln FMT", rumpf[:3000], name)
            self.assertIn("KI-Offenlegung", rumpf[:3000], name)

    def test_lizenz_liegt_bei(self):
        lizenz = (SKILLS / "LICENSE-paperpush").read_text(encoding="utf-8")
        self.assertIn("GNU GENERAL PUBLIC LICENSE", lizenz)
        self.assertIn("Version 3", lizenz)

    def test_einreichung_gesperrt(self):
        regeln = json.loads((WURZEL / ".claude" / "settings.json").read_text(encoding="utf-8"))["permissions"]["deny"]
        for werkzeug in ("login", "submit", "submit_act", "submit_resume", "submit_signed_in"):
            self.assertIn(f"mcp__paperpush__{werkzeug}", regeln)
        self.assertIn("Bash(paperpush login*)", regeln)
        self.assertIn("Bash(paperpush submit*)", regeln)
        self.assertIn("Bash(*paperpush*install-skills*)", regeln)


if __name__ == "__main__":
    unittest.main()
