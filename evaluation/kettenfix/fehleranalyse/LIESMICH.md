# Fehleranalyse der Kettenwahl: Teilstand (26.12.2026)

Auftrag: `AUFTRAG.md`. Die Lesungen sind unvollständig abgebrochen, weil der Arbeitsspeicher seit 12:03 Uhr unter der Startgrenze lag. Den Rest liest
ein anderer Rechner. Dateien mit `-teil` sind unvollständig. Die Ergebnisse sind nicht gedeutet.

## Ergebnisse

| Datei | Zeilen | SHA-256 |
|---|---:|---|
| urteile-teil.jsonl | 290 | `2d30f9171b12ccc55e463be8fa1f897d353fe9fd737007e8aff9527f65f49432` |
| grundlage-entwicklung-teil.jsonl | 280 | `d210dd57403c5a1fc3c6fb84782980bda828c4953eea92383d27d4c9bc9c29be` |
| sozialform-genannt.jsonl | 400 | `8d6161fffa3c5ad54e8445d21346fb53164757c6fa99d83a49d45534aa641918` |
| phasen-teil.jsonl | 108 | `c05a3804198da3f15b6bdea94ec2fc6b297dca3adf145964c696711acc4c132f` |

- `urteile-teil.jsonl`: Durchgang 1 mit 160, Durchgang 2 mit 130 von je 195 Fällen. Der Tausch im zweiten Durchgang ist zurückgerechnet.
- `phasen-teil.jsonl`: nur Gruppen und Phasenzahlen. `u1`, `u2`, `z1`, `z2` fehlen ganz.
- `offen.json`: Kennungen der noch nicht gelesenen Fälle je Lauf.

## Stand und Verbrauch

| Lauf | Modell, Aufwand | je Aufruf | Seed | gelesen | offen | Tokens |
|---|---|---:|---:|---:|---:|---:|
| A, Durchgang 1 | Opus 5.6, mittel | 10 | 101 | 160 | 35 | 73.609 |
| A, Durchgang 2 | Opus 5.6, mittel | 10 | 102 | 130 | 65 | 63.917 |
| B, neun Merkmale | Sonnet 5.6, niedrig | 20 | 103 | 280 | 120 | 181.958 |
| B, Sozialform (Wortsuche) | ohne Modell | | | 400 | 0 | 0 |
| C, Zusammenfassen | Sonnet 5.6, niedrig | 9 | 26 | 108 | 18 | 163.691 |
| C, Kette unverändert 1 und 2 | Sonnet 5.6, niedrig | 14 | 201, 202 | 0 | 2 × 126 | 0 |
| C, Kette zusammengefasst 1 und 2 | Sonnet 5.6, niedrig | 14 | 203, 204 | 0 | 2 × 126 | 0 |

Dazu die Formproben mit je einem Aufruf: A 5.162, B 14.077, C 12.043 Tokens. Zusammen 514.457 Tokens (Eingabe, Zwischenspeicher und Ausgabe).
Wochenkontingent zuletzt gemessen bei 51 %, nichts über das Abo hinaus. Keine ungültige Antwort.

## Was der andere Rechner braucht

Diese Dateien liegen nur auf dem bisherigen Rechner und gehören nicht ins Repo. „Zeilen“ zählt Zeilenumbrüche.

| Datei | Zweck | Zeilen | SHA-256 |
|---|---|---:|---|
| `anweisung-A.md` | Anweisung A | 8 | `9f596d65ef85e664e9616726748c074764d0338f63585a6de66344e52f425ea8` |
| `anweisung-B.md` | Anweisung B | 112 | `903da355fd8b78d5dfbb4c1aa94d13b3e0ee3d01e835458dd5d7ee4d1209c15b` |
| `anweisung-C.md` | Anweisung Zusammenfassen | 11 | `19722d6359cf73216f08a6301f2301ab4d1c030cf652dca0cae20a7175a44a97` |
| `anweisung-K.md` | Anweisung Kette lesen | 50 | `6416c40d00be65447aadbaa6c2d0f11881aa50264be756db57ff61ff1b67360a` |
| `bau2.py` | setzt die Texte der vier Kettenlesungen zusammen | 18 | `15c198cfb38a1b108f57f5a9e87a2d00fbb6af6c491c3e5a2f03e5093fe7f0dc` |
| `c-ablaeufe.jsonl` | C, Phasen für das Zusammensetzen, mit Texten | 126 | `b7bc29a0c7ef8788a0697118d565d1608992a3ff6b4d19ef35e06c817a366754` |
| `ein-A1.jsonl` | A, Durchgang 1, mit Texten | 195 | `8c00989d724487b6466f9c3b8d804bee8c137a549998a5e55f5edad4e2215e0c` |
| `ein-A2.jsonl` | A, Durchgang 2 (A und B getauscht), mit Texten | 195 | `6a484c49a876398b9a62b02d263af61f5cb34ea1aceb0c8a3558c80ec43424e1` |
| `ein-B.jsonl` | B, mit Texten | 400 | `3aa8f6872430addba90f6c506df8e11753e2b0a8a5fdccd61f4585fc80d081b1` |
| `ein-C.jsonl` | C, Zusammenfassen und unveränderte Fassung, mit Texten | 126 | `d544dafae5e1c945b39d43bedd817a8b602655e57c4d59541f28a0d56d8900fd` |
| `erg-A1.jsonl` | fertige Antworten zum Fortsetzen | 160 | `5b37d514bd5b6d76f8b9831af6aeb5838759256c4fa185f8d5e85e04ee9bcbee` |
| `erg-A2.jsonl` | fertige Antworten zum Fortsetzen (noch getauscht) | 130 | `a1510d709f644fab97540e6bcba91237030317382778564cbe230cf7dbaa848e` |
| `erg-B.jsonl` | fertige Antworten zum Fortsetzen | 280 | `4785d44352268b8972da9f043e0495d60d817c2549219130eca60506cf6fca07` |
| `erg-C.jsonl` | C, fertige Gruppen mit Gruppennamen (enthält Namen, daher nicht im Repo) | 108 | `3268201d99fe405c847c813d23a0361a42765beebef7e745a4a8caa4999cfa07` |
| `erlaubt-B.json` | erlaubte Werte für B | 111 | `9b55d6caa197a3fd89268a9b696d7b8b84d801ed2f146a2d3fc1e96022518480` |
| `ketten.json` | 38 Ketten | 4375 | `164e3a4f06257be5842562a35c8433ef4e69de4e8cedf914d0f5b6576c88f218` |
| `lauf.py` | Leseskript (Pfade anpassen) | 56 | `0d41be1ff23e2f09dd8e552e883db4dceb295689ec7e6f20a97ac4a99ed4a312` |

- A braucht `ein-A1.jsonl` und `ein-A2.jsonl`, B `ein-B.jsonl`, C `ein-C.jsonl`, `c-ablaeufe.jsonl` und `erg-C.jsonl`.
- `ein-u1`, `ein-u2`, `ein-z1` und `ein-z2` gibt es noch nicht. `bau2.py` erzeugt sie, sobald die 18 offenen Abläufe zusammengefasst sind.
- Das Leseskript setzt an vorhandenen `erg-*.jsonl` an und liest nur die offenen Fälle. Es nutzt `beschriften.py` aus
  `scripts/kettenfix/vergleich`.

## Auffälligkeiten

- Vor dem Start geprüft: kein Fall aus `paare.jsonl` oder `entwicklungsfaelle.txt` liegt im Testsatz der 710, alle 126 Abläufe gehören zu `train`,
  je 18 aus B1 bis B7.
- Neue Aufrufe starteten nur bei mindestens 3,4 GB freiem Speicher und unter 60 % Last. Zeitweise fiel der freie Speicher durch andere Programme
  trotzdem unter 3 GB.
- Die zweite Lesung von A und das Zusammenfassen endeten vorzeitig, weil ihr leeres temporäres Arbeitsverzeichnis nicht mehr gültig war
  (WinError 267). Die betroffenen Fälle stehen in `offen.json`.
- Für C wurden die vollen Phasentexte verwendet, weil die vorhandenen Ablauftexte Phasen auf etwa 45 Zeichen kürzen. In der zusammengefassten Fassung
  steht der Gruppenname als Titel und die Summe der bekannten Minuten dahinter. Der Kopf bleibt gleich.
- Die Anweisung für B fehlt in diesem Commit unter dem im Auftrag genannten Pfad. Verwendet wurde die Fassung aus Commit `a0d5a9ca` (Prüfsumme oben).
