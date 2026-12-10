---
name: literatur-suche
description: Sucht wissenschaftliche Literatur für das FMT-Taxonomie-Paper in OpenAlex, Crossref und der Deutschen Nationalbibliothek (DNB, auch Bücher ohne DOI) und protokolliert jede Suche nachvollziehbar. Nutzen bei „suche Literatur/Paper zu …“, „gibt es Studien zu …“, „finde die Quelle für …“, „Buch von … mit ISBN“, „Suchprotokoll“.
---

# Literatursuche für das Taxonomie-Paper

Eigenbau des Projekts. Ein Skript, nur Python-Standardbibliothek, liest nur Metadaten aus offenen Katalogen
ohne Konto und ohne Schlüssel. Es lädt keine Volltexte herunter und nutzt keine Schattenbibliotheken.

## Aufruf

Aus dem Projektordner (Python 3.10 oder neuer):

```bash
python .claude/skills/literatur-suche/scripts/suche.py "taxonomy teaching methods" -q openalex,crossref -n 10 --ab 2000
python .claude/skills/literatur-suche/scripts/suche.py "Baumgartner Taxonomie Unterrichtsmethoden" -q dnb
python .claude/skills/literatur-suche/scripts/suche.py "pedagogy typology research methods" --json > treffer.json
```

- `-q` Quellen: `openalex` (breit, mit Abstract), `crossref` (DOI-Metadaten), `dnb` (deutschsprachige Bücher,
  ISBN und URN). Standard: alle drei.
- `--ab JAHR` frühestes Erscheinungsjahr, `-n` Treffer je Quelle.
- `--protokoll docs/paper/literatur/suchprotokoll.md` hängt Suche (Zeit, Quelle, Trefferzahl, Abfrage-URL über die
  JSON-Ausgabe) und Treffer an das Suchprotokoll an. Für das Paper jede Suche so protokollieren.
- Optional `LITERATUR_MAILTO` setzen (höfliche Nutzung von OpenAlex und Crossref), nur mit einer Adresse, die Jan
  freigegeben hat.

Das Skript beendet sich mit Code 1, wenn keine Quelle geantwortet hat. Ein Netzfehler ist kein Suchergebnis: dann
nicht „nichts gefunden“ melden. In der Cloud-Umgebung sind diese Hosts gesperrt; dort auf Jans Rechner ausführen
(Remote Control) oder Jan bitten, die Hosts freizugeben.

## Regeln

1. **Kein Identifier, kein Zitat.** Nur Treffer mit DOI, ISBN oder URN kommen in die Literaturliste. „KEIN
   IDENTIFIER“ heißt: von Hand im Katalog nachweisen oder weglassen.
2. Inhaltliche Aussagen über eine Quelle nur aus dem abgerufenen Abstract oder Volltext, nie aus dem Gedächtnis.
   Für jede Aussage, die im Paper zitiert wird, danach `ref-verify` (`check-claim` oder `check-bib`).
3. Treffer sind Kandidaten. Was davon ins Paper kommt, entscheiden die Autoren.
4. Suchbegriffe deutsch und englisch, mit Synonymen (z. B. „Unterrichtsmethode“, „teaching method“,
   „instructional strategy“, „pedagogical pattern“, „learning design“, „taxonomy“, „typology“, „faceted
   classification“).

## Was im Projekt schon geprüft ist

- Geprüfte Recherchen und Prüfprotokoll mit 18 bestätigten Quellen (DOI):
  `/mnt/project-files/fmt41-pruefung/literatur/2026-12-10-abgleich-recherchen-mit-bericht.md` (Abschnitt 5),
  dazu die Recherchen zu Taxonomien und Szenario-Facetten im selben Ordner.
- Bekannte Fehlzuordnungen aus früheren KI-Recherchen (nicht wiederholen): Die Typologie approach/strategy/tactics/
  tasks stammt von Nind & Lewthwaite 2019 (Research Papers in Education, DOI 10.1080/02671522.2019.1601756, Heft
  2020), nicht von Feo 2018. Baumgartner, Taxonomie von Unterrichtsmethoden, Waxmann 2011 (ISBN 978-3-8309-2546-0),
  2. Aufl. 2014 (ISBN 978-3-8309-3186-7): ohne DOI, ref-verify meldet ihn daher als UNVERIFIED, Nachweis über `dnb`.
- Im Repo: `docs/datenpflege/2026-12-10-aufnahmekriterium-belegte-verwendung.md`.

## Zusammenspiel

- `academic-paper` (Modi `lit-review`, `plan`, `outline-only`, `citation-check`, `disclosure`): Gliederung und
  Literaturarbeit, mit den Projektregeln oben in dessen SKILL.md.
- `academic-paper-reviewer`: simulierte Begutachtung des eigenen Entwurfs.
- `ref-verify`: deterministische Prüfung von DOIs, Literaturliste und Aussagen gegen Abstracts.
