# Lesungen zum Messplan didaktische Ansätze (26.12.2026)

Ohne Texte. `fall` ist die Kennung aus training-paket-2026-12-25. Kein Testfall. Aufrufe über `claude -p` ohne Werkzeuge, jede Lesung
in eigenen Aufrufen ohne Merkmale, Kette oder andere Lesung. Zeiten in MEZ. Keine Deutung.

- alle (A): 2.518 Trainingsfälle (2.028 WLO, 490 geschriebene), dieselben wie bei der Kettenmessung.
- dev (AS, AH, FO, FH): die 400 WLO-Fälle der Fehleranalyse vom 26.12.
- stabil (SA): 200 Fälle aus alle, Zufall mit Seed 77.
- Seeds: Mischung der sortierten Kennungen je Lauf.
- `anweisung-A.md` und `anweisung-F.md`: A-AUFTRAG.md und F-AUFTRAG.md im Ordner darüber, unverändert.
- Bei F steht „keine Angabe" ausdrücklich als `"ansatz": null`.

## Läufe

| Datei | Zeilen / Soll | Modell | Aufwand | je Aufruf | Seed | Beginn | Ende | Tokens (davon Ausgabe) | ungültige Antworten | Wochenkontingent danach | SHA-256 |
|---|---:|---|---|---:|---:|---|---|---:|---:|---:|---|
| A.jsonl | 2518 / 2518 | claude-opus-5-6 | low | 20 | 701 | 2026-12-26 18:07:27 | 2026-12-26 18:16:40 | 1486334 (133911) | 0 | 61,0 % | `57cdd27fb0c7cafef8fff1c5c0a3528a1c9bc667def7668ecb6a7fa5736ce546` |
| SA.jsonl | 200 / 200 | claude-opus-5-6 | low | 20 | 711 | 2026-12-26 18:16:43 | 2026-12-26 18:17:49 | 117866 (10604) | 0 | 61,0 % | `03254638e3bb60088529efe3ece27ae2609cfb473736332f894fdae5e4d5561c` |
| AS.jsonl | 400 / 400 | claude-sonnet-5-6 | low | 20 | 721 | 2026-12-26 18:17:52 | 2026-12-26 18:19:46 | 244562 (26698) | 0 | 61,0 % | `d2ed6cec9e69f0195b5ad81a9daea6e94ac6d5d7d2effa63514e79da7329ddde` |
| AH.jsonl | 400 / 400 | claude-haiku-5-5 | low | 20 | 722 | 2026-12-26 18:19:49 | 2026-12-26 18:22:44 | 324309 (106420) | 0 | 61,0 % | `dcda30bbf2239e99a39ec5d0b72ae148ca931c2ba5a38e49c3fc65279f917d37` |
| FO.jsonl | 400 / 400 | claude-opus-5-6 | low | 20 | 731 | 2026-12-26 18:22:47 | 2026-12-26 18:24:27 | 117133 (16283) | 0 | 61,0 % | `aa3d664bc4d2f181596851cfe19d784cf76514dc72c550490d508f31ca281d4f` |
| FH.jsonl | 400 / 400 | claude-haiku-5-5 | low | 20 | 732 | 2026-12-26 18:24:30 | 2026-12-26 18:26:51 | 173640 (72763) | 0 | 61,0 % | `d70fe5b3d25b1fbd77f51acb0be039976ea5d4e8c609e68d77d9c5304676bb07` |

## Anweisungen

| Datei | SHA-256 |
|---|---|
| anweisung-A.md | `d686638f856be90e0ab1e88c720f642cdd66a0c3e26bbd68845bba6b6c7773bc` |
| anweisung-F.md | `8b967f3e1b22b89695867745c8cbef516cfc2888e2114ff6cf226351d57694e1` |

## Übereinstimmung der Zweitlesung

### A gegen SA (200 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| erster | 85,0 % | 0,84 |
| zweiter | 68,0 % | 0,66 |

## Verteilung der Werte

### A (2518 Zeilen)

erster = keiner: 3,6 %. Ohne zweiten: 15,9 %.

| Ansatz | erster | zweiter |
|---|---:|---:|
| spielbasiert | 85 (3,4 %) | 86 (3,4 %) |
| situationsorientiert | 13 (0,5 %) | 18 (0,7 %) |
| selbstbildungsorientiert | 0 (0,0 %) | 0 (0,0 %) |
| sinnlich-aesthetisch | 91 (3,6 %) | 67 (2,7 %) |
| handlungsorientiert-werkstueck | 134 (5,3 %) | 75 (3,0 %) |
| entdeckend | 385 (15,3 %) | 242 (9,6 %) |
| forschend | 242 (9,6 %) | 151 (6,0 %) |
| projektorientiert | 34 (1,4 %) | 30 (1,2 %) |
| problemorientiert | 82 (3,3 %) | 89 (3,5 %) |
| fallbasiert | 71 (2,8 %) | 85 (3,4 %) |
| genetisch | 3 (0,1 %) | 12 (0,5 %) |
| kooperativ | 80 (3,2 %) | 103 (4,1 %) |
| kollaborativ | 43 (1,7 %) | 80 (3,2 %) |
| peer-gestuetzt | 23 (0,9 %) | 33 (1,3 %) |
| lernen-durch-lehren | 35 (1,4 %) | 38 (1,5 %) |
| individualisiert | 46 (1,8 %) | 84 (3,3 %) |
| reflexiv | 17 (0,7 %) | 44 (1,7 %) |
| arbeitsprozessorientiert | 24 (1,0 %) | 21 (0,8 %) |
| arbeitsplatzbezogen | 6 (0,2 %) | 6 (0,2 %) |
| simulationsbasiert | 97 (3,9 %) | 55 (2,2 %) |
| service-learning | 3 (0,1 %) | 11 (0,4 %) |
| selbstgesteuert | 34 (1,4 %) | 54 (2,1 %) |
| selbstorganisiert | 0 (0,0 %) | 7 (0,3 %) |
| transformativ | 18 (0,7 %) | 49 (1,9 %) |
| biografieorientiert | 84 (3,3 %) | 61 (2,4 %) |
| erfahrungsorientiert | 75 (3,0 %) | 86 (3,4 %) |
| situiert | 15 (0,6 %) | 54 (2,1 %) |
| adaptiv | 0 (0,0 %) | 1 (0,0 %) |
| direkte-instruktion | 85 (3,4 %) | 56 (2,2 %) |
| offener-unterricht | 10 (0,4 %) | 8 (0,3 %) |
| montessori | 0 (0,0 %) | 0 (0,0 %) |
| freinet | 0 (0,0 %) | 1 (0,0 %) |
| aufgabenbasiert | 18 (0,7 %) | 13 (0,5 %) |
| gesicherter-transfer | 5 (0,2 %) | 9 (0,4 %) |
| kontrastbildung | 14 (0,6 %) | 25 (1,0 %) |
| rueckmeldegestuetzte-revision | 5 (0,2 %) | 27 (1,1 %) |
| konzeptwechsel-konflikt | 11 (0,4 %) | 13 (0,5 %) |
| schrittweise-verhaltensformung | 0 (0,0 %) | 0 (0,0 %) |
| kommunikativ-sprache | 36 (1,4 %) | 27 (1,1 %) |
| bilingualer-sachfachunterricht | 19 (0,8 %) | 5 (0,2 %) |
| fragend-entwickelnd | 116 (4,6 %) | 63 (2,5 %) |
| uebend | 155 (6,2 %) | 83 (3,3 %) |
| diskursiv | 192 (7,6 %) | 142 (5,6 %) |
| flipped | 21 (0,8 %) | 4 (0,2 %) |
| keiner | 91 (3,6 %) | 0 (0,0 %) |

### SA (200 Zeilen)

erster = keiner: 5,0 %. Ohne zweiten: 17,5 %.

| Ansatz | erster | zweiter |
|---|---:|---:|
| spielbasiert | 9 (4,5 %) | 6 (3,0 %) |
| situationsorientiert | 0 (0,0 %) | 2 (1,0 %) |
| selbstbildungsorientiert | 0 (0,0 %) | 0 (0,0 %) |
| sinnlich-aesthetisch | 8 (4,0 %) | 4 (2,0 %) |
| handlungsorientiert-werkstueck | 15 (7,5 %) | 8 (4,0 %) |
| entdeckend | 33 (16,5 %) | 18 (9,0 %) |
| forschend | 20 (10,0 %) | 14 (7,0 %) |
| projektorientiert | 1 (0,5 %) | 4 (2,0 %) |
| problemorientiert | 7 (3,5 %) | 3 (1,5 %) |
| fallbasiert | 6 (3,0 %) | 5 (2,5 %) |
| genetisch | 0 (0,0 %) | 0 (0,0 %) |
| kooperativ | 3 (1,5 %) | 9 (4,5 %) |
| kollaborativ | 4 (2,0 %) | 7 (3,5 %) |
| peer-gestuetzt | 3 (1,5 %) | 1 (0,5 %) |
| lernen-durch-lehren | 4 (2,0 %) | 3 (1,5 %) |
| individualisiert | 5 (2,5 %) | 4 (2,0 %) |
| reflexiv | 3 (1,5 %) | 6 (3,0 %) |
| arbeitsprozessorientiert | 1 (0,5 %) | 2 (1,0 %) |
| arbeitsplatzbezogen | 0 (0,0 %) | 0 (0,0 %) |
| simulationsbasiert | 3 (1,5 %) | 7 (3,5 %) |
| service-learning | 0 (0,0 %) | 3 (1,5 %) |
| selbstgesteuert | 4 (2,0 %) | 4 (2,0 %) |
| selbstorganisiert | 0 (0,0 %) | 0 (0,0 %) |
| transformativ | 0 (0,0 %) | 6 (3,0 %) |
| biografieorientiert | 4 (2,0 %) | 5 (2,5 %) |
| erfahrungsorientiert | 8 (4,0 %) | 3 (1,5 %) |
| situiert | 0 (0,0 %) | 0 (0,0 %) |
| adaptiv | 0 (0,0 %) | 0 (0,0 %) |
| direkte-instruktion | 7 (3,5 %) | 3 (1,5 %) |
| offener-unterricht | 1 (0,5 %) | 1 (0,5 %) |
| montessori | 0 (0,0 %) | 0 (0,0 %) |
| freinet | 0 (0,0 %) | 0 (0,0 %) |
| aufgabenbasiert | 2 (1,0 %) | 1 (0,5 %) |
| gesicherter-transfer | 1 (0,5 %) | 0 (0,0 %) |
| kontrastbildung | 2 (1,0 %) | 3 (1,5 %) |
| rueckmeldegestuetzte-revision | 0 (0,0 %) | 4 (2,0 %) |
| konzeptwechsel-konflikt | 1 (0,5 %) | 1 (0,5 %) |
| schrittweise-verhaltensformung | 0 (0,0 %) | 0 (0,0 %) |
| kommunikativ-sprache | 1 (0,5 %) | 2 (1,0 %) |
| bilingualer-sachfachunterricht | 1 (0,5 %) | 0 (0,0 %) |
| fragend-entwickelnd | 9 (4,5 %) | 9 (4,5 %) |
| uebend | 9 (4,5 %) | 10 (5,0 %) |
| diskursiv | 14 (7,0 %) | 7 (3,5 %) |
| flipped | 1 (0,5 %) | 0 (0,0 %) |
| keiner | 10 (5,0 %) | 0 (0,0 %) |

### AS (400 Zeilen)

erster = keiner: 5,5 %. Ohne zweiten: 27,8 %.

| Ansatz | erster | zweiter |
|---|---:|---:|
| spielbasiert | 8 (2,0 %) | 6 (1,5 %) |
| situationsorientiert | 1 (0,2 %) | 1 (0,2 %) |
| selbstbildungsorientiert | 0 (0,0 %) | 0 (0,0 %) |
| sinnlich-aesthetisch | 16 (4,0 %) | 12 (3,0 %) |
| handlungsorientiert-werkstueck | 24 (6,0 %) | 9 (2,2 %) |
| entdeckend | 49 (12,2 %) | 22 (5,5 %) |
| forschend | 42 (10,5 %) | 13 (3,2 %) |
| projektorientiert | 2 (0,5 %) | 5 (1,2 %) |
| problemorientiert | 5 (1,2 %) | 2 (0,5 %) |
| fallbasiert | 15 (3,8 %) | 10 (2,5 %) |
| genetisch | 0 (0,0 %) | 1 (0,2 %) |
| kooperativ | 29 (7,2 %) | 48 (12,0 %) |
| kollaborativ | 9 (2,2 %) | 9 (2,2 %) |
| peer-gestuetzt | 0 (0,0 %) | 6 (1,5 %) |
| lernen-durch-lehren | 9 (2,2 %) | 8 (2,0 %) |
| individualisiert | 6 (1,5 %) | 19 (4,8 %) |
| reflexiv | 4 (1,0 %) | 12 (3,0 %) |
| arbeitsprozessorientiert | 2 (0,5 %) | 3 (0,8 %) |
| arbeitsplatzbezogen | 0 (0,0 %) | 0 (0,0 %) |
| simulationsbasiert | 16 (4,0 %) | 11 (2,8 %) |
| service-learning | 0 (0,0 %) | 0 (0,0 %) |
| selbstgesteuert | 6 (1,5 %) | 3 (0,8 %) |
| selbstorganisiert | 0 (0,0 %) | 1 (0,2 %) |
| transformativ | 0 (0,0 %) | 6 (1,5 %) |
| biografieorientiert | 15 (3,8 %) | 13 (3,2 %) |
| erfahrungsorientiert | 14 (3,5 %) | 6 (1,5 %) |
| situiert | 1 (0,2 %) | 8 (2,0 %) |
| adaptiv | 0 (0,0 %) | 0 (0,0 %) |
| direkte-instruktion | 5 (1,2 %) | 3 (0,8 %) |
| offener-unterricht | 1 (0,2 %) | 3 (0,8 %) |
| montessori | 0 (0,0 %) | 0 (0,0 %) |
| freinet | 0 (0,0 %) | 0 (0,0 %) |
| aufgabenbasiert | 2 (0,5 %) | 1 (0,2 %) |
| gesicherter-transfer | 0 (0,0 %) | 0 (0,0 %) |
| kontrastbildung | 2 (0,5 %) | 2 (0,5 %) |
| rueckmeldegestuetzte-revision | 0 (0,0 %) | 0 (0,0 %) |
| konzeptwechsel-konflikt | 4 (1,0 %) | 3 (0,8 %) |
| schrittweise-verhaltensformung | 0 (0,0 %) | 0 (0,0 %) |
| kommunikativ-sprache | 5 (1,2 %) | 4 (1,0 %) |
| bilingualer-sachfachunterricht | 2 (0,5 %) | 4 (1,0 %) |
| fragend-entwickelnd | 21 (5,2 %) | 5 (1,2 %) |
| uebend | 22 (5,5 %) | 11 (2,8 %) |
| diskursiv | 41 (10,2 %) | 18 (4,5 %) |
| flipped | 0 (0,0 %) | 1 (0,2 %) |
| keiner | 22 (5,5 %) | 0 (0,0 %) |

### AH (400 Zeilen)

erster = keiner: 7,2 %. Ohne zweiten: 69,8 %.

| Ansatz | erster | zweiter |
|---|---:|---:|
| spielbasiert | 9 (2,2 %) | 3 (0,8 %) |
| situationsorientiert | 2 (0,5 %) | 3 (0,8 %) |
| selbstbildungsorientiert | 0 (0,0 %) | 0 (0,0 %) |
| sinnlich-aesthetisch | 17 (4,2 %) | 6 (1,5 %) |
| handlungsorientiert-werkstueck | 21 (5,2 %) | 2 (0,5 %) |
| entdeckend | 62 (15,5 %) | 2 (0,5 %) |
| forschend | 30 (7,5 %) | 8 (2,0 %) |
| projektorientiert | 3 (0,8 %) | 3 (0,8 %) |
| problemorientiert | 5 (1,2 %) | 2 (0,5 %) |
| fallbasiert | 17 (4,2 %) | 3 (0,8 %) |
| genetisch | 2 (0,5 %) | 1 (0,2 %) |
| kooperativ | 21 (5,2 %) | 22 (5,5 %) |
| kollaborativ | 8 (2,0 %) | 5 (1,2 %) |
| peer-gestuetzt | 0 (0,0 %) | 3 (0,8 %) |
| lernen-durch-lehren | 9 (2,2 %) | 4 (1,0 %) |
| individualisiert | 10 (2,5 %) | 2 (0,5 %) |
| reflexiv | 2 (0,5 %) | 6 (1,5 %) |
| arbeitsprozessorientiert | 0 (0,0 %) | 0 (0,0 %) |
| arbeitsplatzbezogen | 0 (0,0 %) | 0 (0,0 %) |
| simulationsbasiert | 10 (2,5 %) | 3 (0,8 %) |
| service-learning | 0 (0,0 %) | 0 (0,0 %) |
| selbstgesteuert | 9 (2,2 %) | 1 (0,2 %) |
| selbstorganisiert | 1 (0,2 %) | 0 (0,0 %) |
| transformativ | 2 (0,5 %) | 6 (1,5 %) |
| biografieorientiert | 10 (2,5 %) | 5 (1,2 %) |
| erfahrungsorientiert | 14 (3,5 %) | 2 (0,5 %) |
| situiert | 8 (2,0 %) | 3 (0,8 %) |
| adaptiv | 0 (0,0 %) | 0 (0,0 %) |
| direkte-instruktion | 12 (3,0 %) | 1 (0,2 %) |
| offener-unterricht | 1 (0,2 %) | 1 (0,2 %) |
| montessori | 0 (0,0 %) | 0 (0,0 %) |
| freinet | 0 (0,0 %) | 0 (0,0 %) |
| aufgabenbasiert | 0 (0,0 %) | 1 (0,2 %) |
| gesicherter-transfer | 2 (0,5 %) | 1 (0,2 %) |
| kontrastbildung | 5 (1,2 %) | 1 (0,2 %) |
| rueckmeldegestuetzte-revision | 0 (0,0 %) | 0 (0,0 %) |
| konzeptwechsel-konflikt | 5 (1,2 %) | 1 (0,2 %) |
| schrittweise-verhaltensformung | 0 (0,0 %) | 0 (0,0 %) |
| kommunikativ-sprache | 6 (1,5 %) | 3 (0,8 %) |
| bilingualer-sachfachunterricht | 3 (0,8 %) | 1 (0,2 %) |
| fragend-entwickelnd | 7 (1,8 %) | 2 (0,5 %) |
| uebend | 17 (4,2 %) | 1 (0,2 %) |
| diskursiv | 41 (10,2 %) | 13 (3,2 %) |
| flipped | 0 (0,0 %) | 0 (0,0 %) |
| keiner | 29 (7,2 %) | 0 (0,0 %) |

### FO (400 Zeilen)

Ohne Angabe (null): 6,2 %. Mit zwei Werten: 37,5 %.

| Wert | Fälle |
|---|---:|
| instruktion | 12 (3,0 %) |
| kooperativ | 44 (11,0 %) |
| forschend | 124 (31,0 %) |
| offen | 11 (2,8 %) |
| diskurs | 65 (16,2 %) |
| kreativ | 48 (12,0 %) |
| visualisierung | 29 (7,2 %) |
| uebung | 22 (5,5 %) |
| diagnose-feedback | 0 (0,0 %) |
| reflexion | 27 (6,8 %) |
| spiel-simulation | 58 (14,5 %) |
| digital-ki | 85 (21,2 %) |

### FH (400 Zeilen)

Ohne Angabe (null): 2,8 %. Mit zwei Werten: 19,0 %.

| Wert | Fälle |
|---|---:|
| instruktion | 29 (7,2 %) |
| kooperativ | 43 (10,8 %) |
| forschend | 96 (24,0 %) |
| offen | 9 (2,2 %) |
| diskurs | 68 (17,0 %) |
| kreativ | 49 (12,2 %) |
| visualisierung | 36 (9,0 %) |
| uebung | 29 (7,2 %) |
| diagnose-feedback | 0 (0,0 %) |
| reflexion | 24 (6,0 %) |
| spiel-simulation | 44 (11,0 %) |
| digital-ki | 38 (9,5 %) |

## Nachtrag: F-sonnet.jsonl

Das zwölfwertige Ansatzfeld der 2.518 Fälle aus der früheren Beschriftung der sechs Merkmale (Sonnet 5.6, `evaluation/kettenfix/setfit/PROTOKOLL.md`), hier nur die erste
Lesung ohne Texte. Daran und an den neun Merkmalen (`parameterlisten/lesungen/N.jsonl`) lernt `scripts/kettenmodell/trainiere_ansatzwerte.py` die Tabelle der App.
