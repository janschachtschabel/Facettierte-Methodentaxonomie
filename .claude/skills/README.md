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
| `academic-paper` | https://github.com/Imbad0202/academic-research-skills (ARS v3.24.5, Commit c9b13b7, Skill-Version 3.3.1), von Cheng-I Wu | **CC BY-NC 4.0**, siehe `LICENSE-academic-research-skills` | ganzer Entwurf (`full`), Gliederung (`plan`, `outline-only`), Literaturreview (`lit-review`), Abstract, Zitierprüfung (`citation-check`), KI-Offenlegung (`disclosure`), Umgang mit Gutachten (`revision-coach`, `rebuttal-audit`) |
| `academic-paper-reviewer` | wie oben, Skill-Version 1.11.1 | **CC BY-NC 4.0** | simulierte Begutachtung des eigenen Entwurfs (Herausgeber, Methodik, Fach, Perspektive, Devil's Advocate) |
| `ref-verify` | https://github.com/Moonweave-Research/ref-verify (v1.3.3, Commit e713815) | MIT, siehe `LICENSE-ref-verify` | deterministische Prüfung von DOIs, Literaturlisten (BibTeX, RIS, Text) und Aussagen gegen Abstracts über Crossref, OpenAlex, Semantic Scholar, PubMed; erkennt in Crossref markierte Rückzüge |
| `literatur-suche` | Eigenbau des Projekts (erweitert 2026-12-11) | Apache-2.0 wie das Repo | Suche in OpenAlex, Crossref, DNB (Bücher mit ISBN/URN), ERIC, Semantic Scholar, arXiv, DOAJ, CORE; Suchprotokoll; legale Open-Access-Volltexte zu einer DOI (`volltext.py`) |

Abweichungen von den Quellen:

- ARS: Nur die Skill-Ordner `academic-paper` und `academic-paper-reviewer` sind übernommen, unverändert bis auf einen
  Block „Projektregeln FMT“ oben in der jeweiligen `SKILL.md` (Änderung im Sinne von CC BY-NC 4.0 Abschnitt 3(a)(1)(B)).
  Er macht die sichtbare Offenlegung der KI-Nutzung zur festen Bedingung jeder Fassung (Hinweis auf der ersten Seite
  und Abschnitt „Einsatz von KI-Werkzeugen“) und verlangt die Prüfung jeder Quelle. Seit 2026-12-29 (Jan) sind alle
  Modi freigegeben, auch `full`, dazu ein de-AI-Schritt, der nur die Sprache glättet, Inhalte und Quellen unverändert
  lässt und die Offenlegung nie berührt. Nicht übernommen: `deep-research`, `academic-pipeline`,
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
Zotero-Bibliothek), K-Dense-Sammlung (biomedizinisch, verlangt KI-Abbildungen), fremde Skills mit „de-AI“-Umschreiben
oder Ghostwriting-Modus (der de-AI-Schritt ist stattdessen als Projektregel im Skill `academic-paper` beschrieben).

### Erweiterung `literatur-suche` (2026-12-11)

Geprüft wurden zwei Skills (vollständig gelesen) und als Wissensquelle zwei MCP-Pakete (Code nach Quellen,
Netzadressen und Schattenbibliotheken durchsucht, die Schnittstellen-Module gelesen):

| Quelle | Stand | Lizenz | Befund |
| --- | --- | --- | --- |
| https://github.com/openags/paper-search-mcp, Skill `claude-code/SKILL.md` und Code | Commit cab1b5c | MIT | Skill ruft nur die CLI `paper-search` auf, die das ganze Paket (über 20 Quellen) installiert. Sci-Hub ist als Quelle (`academic_platforms/sci_hub.py`) und als Rückfall beim Download (`--use-scihub`) eingebaut. Nicht übernommen, weder Skill noch Code. |
| https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills, `skills/68-research-productivity-skills/academic-paper-search/SKILL.md` | Commit 200169d | CC BY-SA 4.0 | Reine Anleitung mit `curl`-Beispielen, keine Schattenbibliotheken. Schwerpunkt Wirtschaft (SSRN, NBER, Zeitschriftenkennungen) und Zotero; passt nur in Teilen. Text nicht übernommen (sonst Share-Alike für den Skill). |
| PyPI `uniarticles-mcp` 3.2.0 (Quellpaket) | 3.2.0 | MIT | Gelesen als Wissensquelle: 14 Quellen über offizielle Schnittstellen, keine Schattenbibliotheken. Bestätigt die Schnittstellen von DOAJ und CORE (CORE ohne Schlüssel nach wenigen Anfragen gesperrt). Kein Code übernommen. |

Übernommen sind nur Fakten über öffentliche Schnittstellen (Adressen, Parameter, Felder von arXiv, Semantic Scholar,
CORE, DOAJ, Unpaywall, ERIC), neu geschrieben in Python ohne Abhängigkeiten. Dazu kommt ERIC als Bildungsdatenbank, die
keine der beiden Vorlagen hat. Was schon da war (OpenAlex, Crossref, DNB, Prüfung über `ref-verify`) bleibt, wie es ist.

Sperre für Schattenbibliotheken: `scripts/volltext.py` fragt nur Dienste mit legalen Fundorten an und verwirft
Adressen von Sci-Hub, LibGen, Anna's Archive, Z-Library und deren Spiegeln, auch nach einer Weiterleitung. Zusätzlich
verbietet `.claude/settings.json` (`permissions.deny`) WebFetch auf diese Domains und Bash-Befehle, die sie oder die
das Paket `paper-search-mcp` enthalten. Ein Offline-Test prüft, dass diese Regeln da sind.


### PaperPush: Einreichung gegen Venue-Vorgaben prüfen (2026-12-29)

| Ordner | Quelle und Stand | Lizenz | Wofür |
| --- | --- | --- | --- |
| `paperpush-validate`, `paperpush-fix`, `paperpush-prepare-submission`, `paperpush-pick-venue`, `paperpush-autofill`, `paperpush-respond-to-reviewers` | https://github.com/pachterlab/paperpush (Pachter Lab, Caltech), Version 0.7.3, Commit d17a0ef | **GPL-3.0**, siehe `LICENSE-paperpush` | Manuskript gegen die Vorgaben einer Zeitschrift oder Konferenz prüfen (Wort- und Seitenlimits, Pflichtabschnitte, Abbildungen, Anonymität, Literaturangaben über Crossref, OpenAlex, DataCite, arXiv), Fehler beheben, Zeitschrift auswählen, Gutachten beantworten |

Dazu kommt der MCP-Server `paperpush` in `.mcp.json`. Er und die CLI brauchen das Python-Paket auf dem Rechner, auf
dem Claude Code läuft (Python 3.10 oder neuer):

```
pip install "paperpush[mcp,validate]==0.7.3"
```

Danach Claude Code im Repo neu starten und den Projekt-Server `paperpush` freigeben. Ohne das Paket schlägt nur
der Start dieses Servers fehl, sonst ändert sich nichts.

Geprüft vor der Übernahme: Das Wheel auf PyPI ist Datei für Datei gleich dem Git-Stand d17a0ef (150 Python-Dateien).
Keine Schattenbibliotheken, keine Telemetrie oder Analyse-Dienste, keine eingebauten Schlüssel. Netzzugriffe nur
für die Prüfungen (Crossref, OpenAlex, DataCite, arXiv, bioRxiv, NCBI, ORCID, OpenReview, Zenodo, OSF, Figshare,
Hugging Face und die Links im Manuskript) und für die Konferenzliste (conferenceagent.vercel.app, ccfddl.com).
Mit `--disable-network-checks` arbeitet es ganz ohne Netz. Opt-in und nur mit eigenem Schlüssel: Plagiats-Scan
(Winston AI, Originality.ai), KI-Text-Scan (Pangram) und LLM-Prüfungen über Anthropic, OpenAI oder Google; diese
senden den Manuskripttext an den jeweiligen Dienst. Portal-Zugangsdaten legt PaperPush im Schlüsselbund des
Betriebssystems ab (`keyring`).

Abweichungen von der Quelle:

- Übernommen sind nur die Skills zum Prüfen und Vorbereiten, installiert mit
  `paperpush install-skills --project . <Skills>`. Nicht übernommen: `paperpush-login`, `paperpush-submit`,
  `paperpush-portal-debug`, `paperpush-transfer` (Portal-Login und automatisches Ausfüllen des Einreichungsportals)
  sowie `paperpush-add-venue` und `paperpush-add-venue-validate` (für Beiträge zu PaperPush selbst).
- Jede übernommene `SKILL.md` hat oben einen Block „Projektregeln FMT“ (Änderungshinweis im Sinne von GPL-3.0
  Abschnitt 5a): nur prüfen und vorbereiten, keine Einreichung; die sichtbare KI-Offenlegung des Papers bleibt;
  Urteilsprüfungen macht Claude selbst, kein `--ai` mit OpenAI oder Google und kein Plagiats- oder KI-Text-Scan
  ohne ausdrücklichen Auftrag; Literatur zusätzlich mit `ref-verify` prüfen. Sonst unverändert.
- `.claude/settings.json` sperrt die MCP-Werkzeuge `login`, `submit`, `submit_act`, `submit_resume`,
  `submit_signed_in` und die Befehle `paperpush login`, `paperpush submit` und `paperpush install-skills` (Letzteres,
  damit die Skills nicht systemweit oder ohne die Projektregeln neu geschrieben werden). Ein Offline-Test
  (`scripts/paper/test_paperpush.py`) prüft diese Einrichtung in der CI.
- Eine Erziehungswissenschafts- oder Bildungszeitschrift führt PaperPush nicht. Für solche Zeitschriften laufen die
  allgemeinen Prüfungen (`--manuscript` ohne Venue, rund 130 Prüfungen), die Hausregeln von Springer Nature oder
  Elsevier (`--publisher`), oder `paperpush-validate` legt aus den Autorenhinweisen einen vorläufigen Eintrag an.

**Lizenzhinweis GPL-3.0:** Die sechs Skill-Ordner stehen unter GPL-3.0, nicht unter der Apache-2.0-Lizenz des Repos.
Sie sind reine Anleitungen für Claude, kein Teil der App, und gelangen nicht ins Docker-Image. Wer sie weitergibt,
gibt sie mit `LICENSE-paperpush` und unter GPL-3.0 weiter. Der Code von PaperPush liegt nicht im Repo.
