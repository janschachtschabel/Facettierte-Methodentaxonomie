# Realer Testsatz aus WLO-Unterrichtsplänen – Arbeitsschritte auf Jans PC

Zweck (Jan, 2026-12-11): ein realer Testsatz als Ergänzung zum synthetischen 300er-Satz.
Rohdaten und Volltexte bleiben lokal unter `.superpowers/wlo-planungen/` (gitignored).
Ins Repo kommen nur abgeleitete Strukturangaben (Fach, Stufe, Dauer, Ziele in eigenen kurzen Worten,
Phasen mit Minuten, Sozialform, Methode) plus WLO-Kennung, Titel, Anbieter, Lizenz und URL. Keine Volltexte,
keine wörtlichen Absätze, keine Arbeitsblätter.

## Schritt 1: Text und Übersicht

```
python -I scripts/wlo-testsatz/konvertiere.py .superpowers/wlo-planungen/daten .superpowers/wlo-planungen/daten/texte.jsonl
```

(Die Zips unter `paket/` sind nur Transportform; gearbeitet wird auf `daten/`. pdftotext aus Git for Windows ist im PATH.)
Danach `scripts/wlo-testsatz/uebersicht.py` laufen lassen (s. u.), es schreibt
`scripts/wlo-testsatz/daten/korpus-uebersicht.csv` (nur Metadaten und Zählwerte, darf ins Repo).

## Schritt 2: Kandidaten und Stichprobe

Kandidat = Unterrichtsplan (abruftyp `unterrichtsplan`) mit Verlaufsplan-Signalen:
`signale.phasen >= 2` und (`signale.zeiten >= 2` oder `signale.verlauf`). Lernobjekte nur zählen, nicht ziehen.
Stichprobe 180 Fälle, geschichtet nach Fachbereich (acht FMT-Fachbereiche über das WLO-Fach) × Stufe
(primar, sek1, sek2, berufsbildung, sonst), proportional, aber je besetzter Zelle mindestens 2,
fester Zufallsstartwert 20261211. `uebersicht.py --stichprobe` schreibt `daten/stichprobe.txt` (IDs).
Weitere 40 Ersatzkandidaten (`daten/ersatz.txt`) für Fälle, die sich beim Lesen als kein Verlaufsplan herausstellen; Ersatz möglichst aus derselben Zelle (Fachbereich × Stufe laut `korpus-uebersicht.csv`) nehmen, sonst aus `ersatz.txt`.

## Schritt 3: Extraktion (Modell liest den Text)

Je Fall den Text aus `texte.jsonl` lesen und **nur aus dem Text** folgendes JSON füllen. Nichts erfinden:
fehlt eine Angabe, `null`. Ziele und Thema in eigenen kurzen Worten (max. 25 Wörter je Ziel), nicht abschreiben.
Enthält ein Dokument mehrere Stunden, nur die **erste vollständige Stunde** mit Verlaufsplan nehmen und `stunde` angeben.
Ist es kein Verlaufsplan (nur Sammlung, Arbeitsblatt, Projektbeschreibung ohne Ablauf), `"verlaufsplan": false`
setzen, Grund nennen und einen Ersatzfall nehmen.

```json
{
  "wlo_id": "…", "titel": "…", "anbieter": "…", "lizenz": "…", "url": "…",
  "verlaufsplan": true, "grund_kein_plan": null, "stunde": "1. Stunde von 4" ,
  "eingabe": {
    "fach": "Geografie", "stufe": "sek1", "klasse": "7/8", "dauer_min": 45,
    "thema": "Schutzmaßnahmen vor Tsunamis",
    "ziele": ["Schutzmaßnahmen benennen", "Auswahlfaktoren erläutern"],
    "vorwissen": "Entstehung von Tsunamis", "lerngruppe": null, "ausstattung": ["Tafel/Beamer"],
    "besonderheiten": null
  },
  "referenz": {
    "phasen": [
      {"name": "Einstieg", "minuten": 10, "sozialform": "Plenum",
       "methode": "Bildimpuls mit Vergleichsauftrag", "lernhandlung": "Bilder beschreiben und vergleichen",
       "material": "Bilder"}
    ],
    "summe_min": 45, "zeit_im_text": true
  },
  "merkmale": {"medien_digital": false, "differenzierung": "keine Angabe", "pruefung_leistung": false},
  "unsicher": []
}
```

Stufenwerte: primar, sek1, sek2, berufsbildung, hochschule, erwachsenenbildung, foerder.
Sozialform-Werte: Plenum, Lehrervortrag, Unterrichtsgespräch, Einzelarbeit, Partnerarbeit, Gruppenarbeit, Stationen, gemischt.
`methode` = die im Text genannte oder klar erkennbare Methode in der Sprache des Plans (z. B. „Think-Pair-Share“,
„Gruppenpuzzle“, „Lehrervortrag“, „Brainstorming an der Tafel“); ist keine erkennbar, `null`.
`zeit_im_text` false, wenn Minuten geschätzt werden mussten (dann `minuten` null lassen statt schätzen).

Ablage: je Fall `scripts/wlo-testsatz/daten/faelle/<wlo_id>.json`; am Ende zusammengeführt
`apps/server/test/wlo-real/faelle.json` (Liste, sortiert nach wlo_id).
Zur Prüfung: 10 zufällige Fälle ein zweites Mal unabhängig extrahieren und Abweichungen in
`scripts/wlo-testsatz/daten/doppelextraktion.md` notieren (Dauer, Phasenzahl, Methode).

## Schritt 4: Methoden-Abgleich (Inhaltstyp „Methoden“)

Aus `meta.jsonl` (abruftyp `methoden`) Titel, Schlagworte, Fach, Stufe nehmen. Je Eintrag die genannte Methode
bestimmen (Titel ist meist der Methodenname; Sammlungen/Portale als `sammlung` kennzeichnen) und gegen
`data/fmt4/methoden/*.json` (Felder `name`, `alternativnamen`, `kennung`) abgleichen: `treffer` (Kennung),
`aehnlich` (Kennung + Begründung) oder `fehlt`. Ergebnis `scripts/wlo-testsatz/daten/methoden-abgleich.csv`
(wlo_id, titel, methode, abgleich, kennung, fach, stufe, url). Ebenso die in Schritt 3 extrahierten
`referenz.phasen[].methode` zählen und abgleichen (`daten/methoden-in-plaenen.csv`).

## Schritt 5: Übergabe

Branch `claude/project-thread-w89gex` aktualisieren (git pull), die abgeleiteten Dateien committen
(nur `scripts/wlo-testsatz/daten/**` und `apps/server/test/wlo-real/faelle.json`), pushen. Vorher prüfen:
`git diff --stat` enthält keine Datei aus `.superpowers/` und keine Datei über 2 MB.
