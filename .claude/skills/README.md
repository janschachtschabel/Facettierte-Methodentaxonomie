# Projektlokale Skills

Diese Skills sind nur in diesem Projekt eingebunden, nicht systemweit.

## UI und UX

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

## Wissenschaftliches Arbeiten (Taxonomie-Paper)

Eingerichtet am 2026-12-10 für das geplante Paper über die Taxonomie und ihr Vorgehen. Jeder fremde Skill wurde vor
der Übernahme gelesen bzw. maschinell geprüft (Netzadressen, Shell-Befehle, versteckte Zeichen, Anweisungen an das
Modell); der Stand ist unten festgehalten.

| Ordner | Quelle und Stand | Lizenz | Wofür |
| --- | --- | --- | --- |
| `academic-paper` | https://github.com/Imbad0202/academic-research-skills (ARS v3.24.5, Commit c9b13b7, Skill-Version 3.3.1), von Cheng-I Wu | **CC BY-NC 4.0**, siehe `LICENSE-academic-research-skills` | Gliederung (`plan`, `outline-only`), Literaturreview (`lit-review`), Abstract, Zitierprüfung (`citation-check`), KI-Offenlegung (`disclosure`), Umgang mit Gutachten (`revision-coach`, `rebuttal-audit`) |
| `academic-paper-reviewer` | wie oben, Skill-Version 1.11.1 | **CC BY-NC 4.0** | simulierte Begutachtung des eigenen Entwurfs (Herausgeber, Methodik, Fach, Perspektive, Devil's Advocate) |
| `ref-verify` | https://github.com/Moonweave-Research/ref-verify (v1.3.3, Commit e713815) | MIT, siehe `LICENSE-ref-verify` | deterministische Prüfung von DOIs, Literaturlisten (BibTeX, RIS, Text) und Aussagen gegen Abstracts über Crossref, OpenAlex, Semantic Scholar, PubMed; erkennt in Crossref markierte Rückzüge |
| `literatur-suche` | Eigenbau des Projekts | Apache-2.0 wie das Repo | Suche in OpenAlex, Crossref und DNB (Bücher mit ISBN/URN), Suchprotokoll |

Abweichungen von den Quellen:

- ARS: Nur die Skill-Ordner `academic-paper` und `academic-paper-reviewer` sind übernommen, unverändert bis auf einen
  Block „Projektregeln FMT“ oben in der jeweiligen `SKILL.md` (Änderung im Sinne von CC BY-NC 4.0 Abschnitt 3(a)(1)(B)).
  Er schließt den Modus `full` (ganzes Paper schreiben) aus, verbietet Umschreiben gegen KI-Erkennung, verlangt
  die Offenlegung der KI-Nutzung und die Prüfung jeder Quelle. Nicht übernommen: `deep-research`, `academic-pipeline`,
  `sr-screener`, die Ordner `shared/`, `scripts/`, `hooks/` und die Slash-Befehle (so auch die Projekt-Installation
  laut ARS-Anleitung, Methode 1). Cross-Model-Prüfung, die Manuskripte an OpenAI oder Google sendet, ist damit aus.
- ref-verify: `SKILL.md`, `src/` und Lizenz übernommen, unverändert bis auf einen Projekthinweis oben in der
  `SKILL.md`. Keine Abhängigkeiten außer der Python-Standardbibliothek; schreibt nur einen Antwort-Cache unter
  `~/.cache/ref-verify`.

**Lizenzhinweis CC BY-NC 4.0:** Die beiden ARS-Ordner dürfen nur nicht kommerziell genutzt und weitergegeben werden.
Für dieses Projekt (nicht kommerzielle Forschung, Paper) passt das. Sie gehören nicht zur Apache-2.0-Lizenz des Repos
und gelangen nicht ins Docker-Image. Wer das Repo kommerziell nachnutzt, muss diese beiden Ordner entfernen.

Bewusst nicht übernommen (siehe Bericht im Projekt): `paper-search-mcp` (Sci-Hub-Download ist als Werkzeug fest
eingebaut, rund 14 000 Zeilen Code, Schwerpunkt Biomedizin und Informatik), Zotero-MCP (lohnt nur mit Jans
Zotero-Bibliothek), K-Dense-Sammlung (biomedizinisch, verlangt KI-Abbildungen), Skills mit „de-AI“-Umschreiben oder
Ghostwriting-Modus.
