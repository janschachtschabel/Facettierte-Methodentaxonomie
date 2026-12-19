# Etappe 2: Fable bewertet alle brauchbaren Treffer – auf Jans PC, fortsetzbar

Jan (2026-12-19 11:37): „du darfst das restliche Kontingent voll ausnutzen … plane ein, dass es eventuell nicht reicht und wir
eine Fortsetzungsmöglichkeit nach dem Reset brauchen – bewerte alle brauchbaren Daten.“ Reset: 23.12., 21 Uhr.
Hauptziel ist die Vollständigkeitsprüfung des Katalogs; die Golddaten sind der zweite Schritt, werden aber hier gleich mit erfasst,
damit kein Text zweimal gelesen werden muss.

Regeln wie in `AUFTRAG-ERSCHLIESSUNG.md` (Volltexte nur lokal, ins Repo nur eigene Worte und Strukturen, keine wörtlichen Absätze,
CPU höchstens 50–60 %).

## Eingang und Reihenfolge

Alle Einträge aus `daten/vorpruefung-haiku.jsonl` mit Klasse `stunde`, `reihe` mit `reihe_stunde_abgrenzbar: true`, `aktivitaet`
und `methode` ohne die 131 segu-Seiten (3.190). Reihen ohne abgrenzbare Stunde (724) kommen **zuletzt** dazu: für die Lückenanalyse
(Ketten über mehrere Stunden, Großformen) zählen sie, Stundengold liefern sie nicht.

Reihenfolge, vor dem Lesen festgelegt und als `daten/bewertung-reihenfolge.txt` (nur IDs) abgelegt:
1. die 203 `stunde`/`reihe` ohne passenden `kette_hinweis` (Lückenkandidaten)
2. übrige `stunde`, dann `reihe` (abgrenzbar), innerhalb gemischt mit Vorrang für seltene Ketten/Werte aus
   `/mnt/project-files/kettenfix/recherche/2026-12-18-seltene-werte.md` (liegt im Repo nicht; Liste der seltenen Ketten:
   recherche, erkundung, entscheiden, sel-regulation, auftakt, direkte-instruktion, pbl-siebensprung, diagnostizieren-foerdern,
   kondition-training, quellenarbeit, flipped-qa, pruefungsvorbereitung, design-zyklus, fuenf-e, aufgabenbasiert, spielbasiert,
   vollstaendige-handlung, projektlernen, peer-review-feedback; nach `kette_hinweis` vorziehen)
3. `aktivitaet`, 4. `methode`, 5. Reihen ohne abgrenzbare Stunde. Startwert 20261219.

## Je Eintrag (Subagent Modell **fable**, etwa 10 Einträge je Subagent)

Kontext für den Subagenten: `katalog-kompakt.md` (Methoden, Ketten, Ablaufmuster, Ansätze; neu erzeugen mit
`python scripts/wlo-praxis/katalog_kompakt.py`), die Wertelisten der Stundenmerkmale aus
`evaluation/kettenfix/llm/neue-merkmale-v2-AUFTRAG.md`, Zielart aus `data/vocab.json` (Schema `zielart`) und die Lernhandlungen
`act.*` wie in `evaluation/kettenfix/parameter-gold.jsonl`. Text wie in Etappe 1 (höchstens 12.000 Zeichen, sonst Anfang +
ablaufreichster Abschnitt). Fable liest selbst und entscheidet; kein Skript zur Entscheidung.

Verdeckte Abläufe (Fließtext, Aufgabenfolge, Materialfolge) ausdrücklich rekonstruieren. Fehlt ein Teil des Ablaufs, ergänzen und
die ergänzten Schritte mit `ergaenzt: true` markieren; ist mehr als die Hälfte ergänzt, `angereichert: true`.

Ausgabe je Eintrag eine Zeile in `daten/bewertung/<paket>.jsonl` (eine Datei je Paket, damit die Fortsetzung nur fehlende Pakete
nachholt):

```json
{"wlo_id":"…","brauchbar":true,"grund_unbrauchbar":null,
 "art":"stunde|reihe-stunde|reihe|methode|aktivitaet",
 "szenario":"Planungsanfrage einer Lehrkraft in eigenen Worten, 2–5 Sätze: Fach, Stufe/Klasse, Dauer, Ziel, Rahmen",
 "eingabe":{"fach":"…","stufe":"…","dauer_min":45},
 "kette":"<ketten-id>|keine","kette_zweite":"<id>|null",
 "kette_fehlt":{"name":"…","schritte":["…"],"begruendung":"…"},
 "ansatz":"<approach-id>|null","ansatz_fehlt":"Name, falls ein erkennbarer Ansatz nicht im Register steht, sonst null",
 "ablaufmuster":"<sequence-id>|null","ablaufmuster_fehlt":"…|null",
 "grossform":"<kennung aus dem Katalog>|null","grossform_fehlt":"Name|null",
 "ablauf":[{"schritt":"eigene Worte","funktion":"einstieg|erarbeitung|sicherung|uebung|transfer|reflexion|…",
            "min":10,"sozialform":"…","methode":"<kennung>|null","methode_text":"Nennung im Text|null","ergaenzt":false}],
 "angereichert":false,
 "methoden":[{"nennung":"…","kennung":"<kennung>|null","passung":"gleich|aehnlich|fehlt",
              "fehlt_vorschlag":{"name":"…","art":"methode|grossform|werkzeug|sozialform|material","kurz":"ein Satz"}}],
 "zielart":"…","handlung":"act.…",
 "stundenmerkmale":{"ausgangspunkt":"…","arbeitsgegenstand":"…","hauptarbeitsform":"…","produkt":"…","funktion":"…",
                    "organisation":"…","vorlauf":"…"},
 "qualitaet":1,"gold_tauglich":true,"ki_vorbehalt":false,
 "luecke":"ein Satz, was der Katalog für diesen Fall nicht abbildet, oder null"}
```

- `qualitaet`: 1 = sehr gut begründeter, vollständiger Ablauf … 5 = kaum verwertbar. `gold_tauglich` nur bei echter Stunde
  (art `stunde` oder `reihe-stunde`), qualitaet ≤ 3, nicht angereichert, kein KI-Vorbehalt.
- `ki_vorbehalt` aus Etappe 1 übernehmen (945 markierte Einträge): bewerten für die Lückenanalyse ja, nie `gold_tauglich`.
- Methoden: nur echte Unterrichtsmethoden/Großformen als `fehlt` melden; Werkzeuge (Apps), Materialarten und Sozialformen mit `art`
  kennzeichnen. Synonyme eines Katalogeintrags sind `aehnlich` mit Kennung, nicht `fehlt`.

Stichprobe zur Güte: 30 zufällige bewertete Einträge ein zweites Mal unabhängig bewerten (anderer Subagent); Übereinstimmung von
kette, grossform, gold_tauglich und Methodenkennungen in `daten/bewertung-doppelt.md`.

## Kontingent und Fortsetzung

- Vor jedem Paketblock Kontingent prüfen; bei **99 %** keine neuen Pakete mehr starten, laufende fertig schreiben, dann
  `daten/bewertung-stand.md` (erledigte/offene Pakete, Zahlen bisher) schreiben, committen, pushen.
- Fortsetzung nach dem Reset: dasselbe Skript liest `bewertung-reihenfolge.txt` und überspringt vorhandene Paketdateien. Den
  Befehl dafür in `bewertung-stand.md` und `daten/LIESMICH.md` festhalten.
- Alle 300 Einträge Zwischenstand committen und pushen (Branch `claude/project-thread-25mo9e`, nur `scripts/wlo-praxis/**`,
  keine Datei aus `.superpowers/`, keine Datei über 5 MB; Paketdateien klein halten).

## Übergabe

`daten/bewertung/*.jsonl`, `bewertung-reihenfolge.txt`, `bewertung-stand.md`, `bewertung-doppelt.md`, Abschnitt „Etappe 2“ in
`daten/LIESMICH.md` (Zahlen je art, brauchbar, gold_tauglich, angereichert, häufigste `fehlt`-Nennungen). Die Lückenanalyse
selbst (Etappe 3) läuft danach in der Cloud.
