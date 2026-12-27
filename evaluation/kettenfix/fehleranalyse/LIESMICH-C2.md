# Kette bei gleicher Stunde mit weniger Phasen (C2, 26.12.2026)

Auftrag: Abschnitt „C2“ in `AUFTRAG.md` auf dem Zweig `janschachtschabel/project-thread-aquoeg`. Die Ergebnisse sind nicht gedeutet.

| Datei | Zeilen | SHA-256 |
|---|---:|---|
| phasen.jsonl | 108 | `264ab13745267c311390dc65d3ac1b491e907a7bceac9caebb08b3f2081da915` |

Je Zeile `fall`, `phasen_vorher`, `phasen_nachher`, `u1`, `u2`, `z1`, `z2`, je mit `kette` und `zweite`. Eine leere `zweite` heißt: keine zweite Kette
genannt (u1 14, u2 20, z1 18, z2 21 von 108).

## Eingaben

- Gruppen: `phasen-teil.jsonl` (SHA-256 `c05a3804…`), unverändert. Ketten: `data/ketten.json`, 38 (SHA-256 `164e3a4f…`).
- Phasen: Hugging Face `JanSchachtschabel/synthetic-german-lesson-plan-annotations`, Stand `fde3dcaa`, `data/phasen/train.parquet`. Dieselben Phasen stehen seit dem 27.12.2026 unter gleichem Pfad in
  `JanSchachtschabel/synthetic-german-lesson-plans` (Stand `b4c64353`).
- Kopf: Hugging Face `JanSchachtschabel/synthetic-german-lesson-plans`, Stand `4a473215`, `data/originale/train.parquet`.
- Nur die Teile `train` wurden geladen. Die Phasenzahl passt bei 108 von 108 Abläufen zu `phasen_vorher`.

## Lauf und Verbrauch

- Modell `claude-sonnet-5-6` (in allen Protokollen geprüft), Aufwand niedrig, 14 Texte je Aufruf (letzter Aufruf je Durchgang 10), höchstens 6 gleichzeitig.
- Seeds 201 (`u1`), 202 (`u2`), 203 (`z1`), 204 (`z2`), je Durchgang 8 Aufrufe, zusammen 32.
- 7.635.219 Tokens: 5.511.651 aus dem Zwischenspeicher gelesen, 2.062.296 in den Zwischenspeicher geschrieben, 192 übrige Eingabe, 61.080 Ausgabe.
- Wochenkontingent vorher und nachher 55 %, nichts über das Abo hinaus.
- 432 von 432 Antworten gültig, kein Nachlesen nötig. Jeder Aufruf hat seine Eingabe vollständig gelesen und keine andere Datei geöffnet.

## Auffälligkeiten

- Anderer Aufrufweg: `beschriften.py` ging nicht, weil `claude -p` auf diesem Rechner nicht angemeldet ist. Gelesen haben Unteragenten der App. Die
  Anweisung aus dem Auftrag stand wörtlich am Anfang der Eingabedatei, dazu kam aber der Systemtext der App. Daher auch der hohe Verbrauch.
- Der Inhalt einer Phase besteht aus den Feldern `funktion` und `aktivitaet` des Annotationsdatensatzes. Das ist die ausgewertete Fassung der Phase,
  nicht der Wortlaut der ursprünglichen Planung. `funktion` nennt den Zweck der Phase und kann die Kettenwahl in beiden Fassungen stützen.
- 290 von 1.040 Phasen haben keine Minutenangabe. In 67 Gruppen fehlt sie nur bei einem Teil der Phasen, dort steht in `z` die Summe der bekannten Minuten.
- Parallele Phasen und Alternativen zählen in der Summe mit, daher kann sie über der Dauer der Stunde liegen.
- Der Kopf wurde per Skript aus der Planung gezogen und ist in `u` und `z` gleich. Bei 6 Abläufen fand es keine Ziele, bei 10 kein Feld für die Dauer.
