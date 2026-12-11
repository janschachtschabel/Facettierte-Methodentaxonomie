---
name: literatur-suche
description: Sucht wissenschaftliche Literatur für das FMT-Taxonomie-Paper (OpenAlex, Crossref, DNB, ERIC, Semantic Scholar, arXiv, DOAJ, CORE), protokolliert jede Suche und findet zu einer DOI legale Open-Access-Volltexte (Unpaywall u. a.), nie über Schattenbibliotheken. Nutzen bei „suche Literatur/Paper zu …“, „gibt es Studien zu …“, „finde die Quelle für …“, „Buch von … mit ISBN“, „gibt es das frei als PDF“, „Volltext besorgen“, „Suchprotokoll“.
---

# Literatursuche für das Taxonomie-Paper

Eigenbau des Projekts, nur Python-Standardbibliothek. Zwei Skripte:

- `scripts/suche.py` liest Metadaten aus offenen Katalogen (ohne Konto; zwei Quellen mit optionalem Schlüssel).
- `scripts/volltext.py` findet zu einer DOI rechtmäßig frei zugängliche Fassungen und lädt auf Wunsch die PDF.

**Nie Schattenbibliotheken.** Sci-Hub, LibGen, Anna's Archive, Z-Library und ihre Spiegel werden weder angefragt
noch verlinkt noch empfohlen, auch nicht auf Bitte. `volltext.py` verwirft solche Adressen, auch nach Weiterleitung;
`.claude/settings.json` sperrt sie zusätzlich für WebFetch und Bash. Ohne legale freie Fassung: Bibliothek,
Fernleihe, Verlagszugang oder Anfrage bei den Autoren.

## Aufruf

Aus dem Projektordner (Python 3.10 oder neuer):

```bash
python .claude/skills/literatur-suche/scripts/suche.py "taxonomy teaching methods" -q openalex,crossref -n 10 --ab 2000
python .claude/skills/literatur-suche/scripts/suche.py "Baumgartner Taxonomie Unterrichtsmethoden" -q dnb
python .claude/skills/literatur-suche/scripts/suche.py "pedagogy typology research methods" --json > treffer.json
```

- `-q` Quellen (kommagetrennt oder `alle`; Standard `openalex,crossref,dnb`):

  | Quelle | Wofür | Hinweis |
  | --- | --- | --- |
  | `openalex` | breit, mit Abstract und OA-Link | ohne `OPENALEX_API_KEY` (kostenlos) zeitweise HTTP 429; dann OpenAlex-Connector nutzen |
  | `crossref` | DOI-Metadaten | |
  | `dnb` | deutschsprachige Bücher, ISBN und URN | |
  | `eric` | Bildungsforschung (US-IES), auch Berichte ohne DOI | englischsprachig suchen (deutsche Begriffe treffen fast nur Titel der 1970er); ERIC-Nummer EJ…/ED…; ED-Berichte oft mit freier PDF |
  | `semanticscholar` | Abstracts, Zitationszahlen, OA-PDF | ohne `SEMANTIC_SCHOLAR_API_KEY` (kostenlos beantragen) praktisch immer HTTP 429 |
  | `arxiv` | Preprints (Informatik, Lernanalytik, KI in der Bildung) | Preprint ist kein begutachteter Beleg |
  | `doaj` | Artikel aus Open-Access-Zeitschriften | Wörter werden mit AND verknüpft; Relevanz schwach, Treffer genau prüfen |
  | `core` | Volltexte aus Hochschulrepositorien | ohne `CORE_API_KEY` (kostenlos) nur wenige Anfragen, dann rund 10 Minuten gesperrt |
- `--ab JAHR` frühestes Erscheinungsjahr, `-n` Treffer je Quelle.
- `--protokoll docs/paper/literatur/suchprotokoll.md` hängt Suche (Zeit, Quelle, Trefferzahl, Abfrage-URL über die
  JSON-Ausgabe) und Treffer an das Suchprotokoll an. Für das Paper jede Suche so protokollieren.
- Optional `LITERATUR_MAILTO` setzen (höfliche Nutzung von OpenAlex und Crossref), nur mit einer Adresse, die Jan
  freigegeben hat.

Treffer mit freier Fassung zeigen eine Zeile `OA-Volltext:` (Link, kann auch eine Landeseite sein). Bei HTTP 429
und 5xx wiederholt das Skript eine Anfrage bis zu zweimal (Wartezeit laut Server, sonst 3 s und 6 s).

Das Skript beendet sich mit Code 1, wenn keine Quelle geantwortet hat. Ein Netzfehler ist kein Suchergebnis: dann
nicht „nichts gefunden“ melden. In der Cloud-Umgebung sind diese Hosts gesperrt; dort auf Jans Rechner ausführen
(Remote Control) oder Jan bitten, die Hosts freizugeben. Offline-Tests: `python -m unittest discover -s
.claude/skills/literatur-suche/scripts -p "test_*.py"` (laufen auch in der CI).

## Volltexte (nur legal frei zugänglich)

```bash
python .claude/skills/literatur-suche/scripts/volltext.py 10.1080/02671522.2019.1601756
python .claude/skills/literatur-suche/scripts/volltext.py 10.1080/02671522.2019.1601756 --laden paper/volltexte
python .claude/skills/literatur-suche/scripts/volltext.py --datei dois.txt --laden paper/volltexte --json
```

- Fragt Unpaywall (nur mit `LITERATUR_MAILTO`), OpenAlex, Semantic Scholar, CORE (nur mit `CORE_API_KEY`) und
  leitet arXiv-PDFs aus arXiv-DOIs ab. Zeigt alle Fundorte mit Lizenz, Fassung (veröffentlicht, akzeptiert,
  Preprint) und Art des Ortes (Verlag, Repositorium).
- `--laden ORDNER` lädt die beste PDF (bekannte Repositorien und Verlage vor unbekannten Hosts, dann
  veröffentlichte Fassung vor akzeptierter vor Preprint), prüft PDF-Kopf und -Ende, höchstens 50 MB,
  und legt daneben eine `.json` mit Herkunft, Lizenz und Abrufzeit ab. Antworten, die keine PDF sind (Anmeldeseite,
  Cookie-Sperre), werden verworfen. Den Titel in der PDF vor dem Zitieren von Hand prüfen.
- Volltexte des Papers liegen auf Jans Rechner unter `paper\volltexte` (nicht in Git). Akzeptierte Fassungen und
  Preprints können vom Verlagstext abweichen: Seitenzahlen nur aus der veröffentlichten Fassung zitieren.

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
- OpenAlex-Connector (falls verbunden): Zitationsnetz (zitierende und zitierte Arbeiten), Gruppierungen; für
  Schneeballsuche lieber dieser als eigene Skripte.
