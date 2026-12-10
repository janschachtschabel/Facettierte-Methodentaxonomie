# Projektlokale Skills für UI und UX

Diese Skills sind nur in diesem Projekt eingebunden (zur Erprobung), nicht systemweit.

| Ordner | Quelle | Lizenz |
| --- | --- | --- |
| `emil-design-eng`, `animate`, `review-animations`, `improve-animations`, `remove-animations`, `find-animation-opportunities`, `animation-performance`, `fix-layout-shift`, `break-ui`, `prototype`, `learn-taste` | https://github.com/emilkowalski/skills | MIT, siehe `LICENSE-emilkowalski-skills` |
| `design-taste-frontend` | https://github.com/leonxlnx/taste-skill (Ordner `skills/taste-skill`) | MIT, siehe `LICENSE-taste-skill` |
| `unslop` | https://github.com/heydamir/unslop (Ordner `skills/unslop`, Stand 8091f22), von Damir Sokolovsky | CC BY 4.0, siehe `LICENSE-unslop` |

Abweichungen von den Quellen:

- Aus `emilkowalski/skills` sind nur die Skills für Web-Oberflächen übernommen (ohne Expo, Swift, Mobile, Sonner).
- `design-taste-frontend` ist ohne den Ordner `assets` (38 MB Bilder, Effekte, Vorlagen für Werbeseiten) übernommen,
  und der Stop-Hook im Kopf der `SKILL.md` ist entfernt. Der Skill ist für Firmen- und Produktseiten geschrieben;
  für diese Anwendung gelten daraus die Regeln zu System (`references/system.md`), Text (`references/copy.md`),
  Bewegung (`references/motion.md`) und Bedienbarkeit, nicht der Bauablauf für Landingpages.
- `unslop` ist ohne `agents/openai.yaml` (nur für Codex) übernommen, sonst unverändert. Die Skripte `scripts/snapshot.mjs`
  und `scripts/story.mjs` brauchen Playwright (Story-Video zusätzlich ffmpeg) und starten höchstens einen lokalen
  Server auf 127.0.0.1; vor der Übernahme gelesen. Der Skill ist auf Dashboards und Landingpages zugeschnitten; für
  diese Anwendung gelten die Prüfliste (`references/signs.md`) und die Durchgänge Abstände, Farbe, Symbole, Text,
  Schrift, Details und Bewegung, nicht der Bau einer Hero-Szene.
