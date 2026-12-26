# Lauf T: neue Merkmale aus Texten, kleiner Test (26.12.2026)

Quelle: Branch janschachtschabel/project-thread-aquoeg, evaluation/merkmale-texte, Stand 60aec8f3. Die 200 Fälle aus faelle-probe.txt
(100 Kurzanfragen aus Abläufen, nur die Kurzanfrage; 100 WLO-Stunden mit demselben Text wie bei P1). Aufrufe ohne Werkzeuge, Aufwand low,
je Text `=== TEXT <id> ===`. S1 und S2: Sonnet, langer Auftrag, 15 je Aufruf, Seed 801 und 802. SK: Sonnet, Kurzform, 30 je Aufruf,
Seed 803, mit `bau.lies_kurz` übersetzt. H1: Haiku, langer Auftrag, 15 je Aufruf, Seed 804. Keine Texte.

| Datei | Zeilen | fehlen | Merkmale mit Angabe je Fall | erste Antwort ungültig | verworfene Angaben | unlesbare Angaben | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| T1-S1.jsonl | 200 | 0 | 9.6 | 58 | 23 | 0 | 18 | 120469 | 57536 | 50109 | 64 % | `b3a3a014a18bdd03f0e519f26bf6a088708c6dc81c506e60e9e46bbc147d50a6` |
| T2-S1.jsonl | 200 | 0 | 8.7 | 1 | 0 | 0 | 15 | 94020 | 33350 | 35923 | 64 % | `e6f78c13eb23b2755152dc9e4062f8462efd4c09c1e275e1874075f58cf4c235` |
| T3-S1.jsonl | 200 | 0 | 5.9 | 6 | 0 | 0 | 16 | 100596 | 37697 | 26549 | 64 % | `3d7b9337cdc8912f42801c06aca23dfab5870f452b752af5d7a545e4dde2487c` |
| T4-S1.jsonl | 200 | 0 | 4.1 | 34 | 2 | 0 | 17 | 115494 | 78740 | 21587 | 64 % | `5b134ddadcb3a9e97644b4ba7a441b2480a7993bbd3e1d7220747d04953ae101` |
| T5-S1.jsonl | 200 | 0 | 2.0 | 66 | 36 | 0 | 19 | 104230 | 41701 | 21920 | 64 % | `c92045d6907abf6c9f290289f683012ba4e3ef2bf51ea620cadcec8d459b2d9c` |
| T1-S2.jsonl | 200 | 0 | 9.6 | 46 | 39 | 0 | 18 | 118111 | 64728 | 48164 | 64 % | `8ddccd437301156b87b3fb584c2b606aa3c5322dcb3b57667d60e67aade0e6a6` |
| T2-S2.jsonl | 200 | 0 | 8.9 | 30 | 37 | 0 | 16 | 102874 | 58820 | 39103 | 64 % | `55f284386a3cd8c49e27ce41425f77868b39eb79710a508760ce86d5a7dd4274` |
| T3-S2.jsonl | 200 | 0 | 6.2 | 13 | 0 | 0 | 15 | 97614 | 51405 | 27709 | 64 % | `beaa66a54433d5a6078eeaede51a90ab40e6de60ecaf7b91ec57fa4554b9c384` |
| T4-S2.jsonl | 200 | 0 | 3.7 | 60 | 4 | 0 | 18 | 124305 | 70971 | 21829 | 64 % | `fa9a737c24ba9b27ca27d5e5a7326f6529685841a2b760051016a41265ed4ad6` |
| T5-S2.jsonl | 200 | 0 | 2.3 | 29 | 1 | 0 | 16 | 88715 | 42162 | 14549 | 64 % | `d498316585b8fd5ce5937470c83914b2560b7d30ed40d0c435df0a2383cd45ef` |
| T1-SK.jsonl | 200 | 0 | 12.5 | 0 | 0 | 169 | 7 | 60369 | 6022 | 13370 | 64 % | `6b8c571dc6c2ae3604c67d649a8db615d3614bb92e9a53974442fc85fed815e6` |
| T2-SK.jsonl | 200 | 0 | 9.0 | 0 | 0 | 301 | 7 | 59066 | 5642 | 11743 | 64 % | `adb74451126df4eeb7d4922c28a0670abf174fda99dcc042ebdcbd8c4789287f` |
| T3-SK.jsonl | 200 | 0 | 7.9 | 0 | 0 | 16 | 7 | 59355 | 5722 | 8477 | 64 % | `5c34b295d49db7dca907ddad55cfb42239e50859ea80f278f0f1b759fc71541e` |
| T4-SK.jsonl | 200 | 0 | 4.3 | 27 | 0 | 75 | 8 | 70054 | 9519 | 9821 | 64 % | `dd163c89d79cd02fa412a8a456014f8fab31ac466a8845f81f34a9e802a91fd0` |
| T1-H1.jsonl | 200 | 0 | 12.6 | 187 | 388 | 0 | 28 | 187232 | 102702 | 278957 | 64 % | `a2107e1c48b8cdd5a2da5065eb3fcde3baa2044b944beacfdc5a15528b712af1` |
| T2-H1.jsonl | 200 | 0 | 9.1 | 184 | 523 | 0 | 28 | 177673 | 90841 | 270344 | 64 % | `3ac50efc2df33d2950fb4ecc0ffb7fc877ef231efcbb5d1609848aadb659bd2f` |
| T3-H1.jsonl | 200 | 0 | 6.0 | 48 | 17 | 0 | 18 | 116064 | 44551 | 132862 | 64 % | `07b938ba9a6305c1e6849f5b737a90f7d391918815ca27311f5a792e38b4d872` |
| T4-H1.jsonl | 200 | 0 | 2.5 | 129 | 133 | 0 | 23 | 158580 | 68238 | 138450 | 64 % | `7bfad173bc8e4a3733352890805f3ca6af921e57261c15fac24a115cde905dd0` |
| T5-H1.jsonl | 200 | 0 | 2.4 | 184 | 367 | 0 | 41 | 224454 | 91034 | 85515 | 64 % | `b75146869054d5a1c495e1812fd6cc61d0388ff219fb500027bf02373dfc4d4d` |

| Lesung | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe |
|---|---:|---:|---:|---:|
| S1 | 85 | 534809 | 249024 | 156088 |
| S2 | 83 | 531619 | 288086 | 151354 |
| SK | 29 | 248844 | 26905 | 43411 |
| H1 | 138 | 864003 | 397366 | 906128 |

Die Läufe wurden nach T1-S1 bis T3-S1 einmal neu gestartet, um blockweise zu pushen; der Verbrauch der dabei abgebrochenen ersten Aufrufe (höchstens fünf, T4-S1) ist nicht erfasst.
Die Kurzform (SK) wurde nach T1 bis T3 verworfen; T5-SK wurde nicht mehr gelesen. Ein zweiter Neustart vor T5 hat wieder höchstens fünf begonnene Aufrufe ohne erfassten Verbrauch hinterlassen.

## Block N1: Nachtest

Stand d17c72d8: N1-AUFTRAG.md, dieselben 200 Fälle, 15 je Aufruf, Aufwand low. S1 Sonnet (Seed 811), H1 Haiku (Seed 812). Eingelesen mit
`bau.pruefe` (Klammerfehler geheilt, erfundene Werte und Angaben ohne Grundlage verworfen und gezählt). Wiederholt nur bei unlesbarem
JSON oder fehlenden Fällen.

| Datei | Zeilen | fehlen | Merkmale mit Angabe je Fall | Verstöße | Fälle mit Verstoß | Antworten ohne lesbaren Fall | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| N1-S1.jsonl | 200 | 0 | 5.4 | 0 | 0 | 0 | 14 | 86753 | 37296 | 25678 | 64 % | `999452bb63a346926b0bb60003274299d66693d21c64598939ae6e4c2724791c` |
| N1-H1.jsonl | 200 | 0 | 6.5 | 14 | 14 | 18 | 16 | 97401 | 34188 | 152172 | 64 % | `8d946ce1eac04c01b6e7d9f63339050913a51aacc7522105ff9f447b395f0e95` |

Verstöße je Lesung, Merkmal und Art: H1 aktivitaet: keine Grundlage 14.

T1-H1n bis T3-H1n entfallen: Die verworfenen ersten Antworten von H1 sind nicht gespeichert.

## Große Annotation

Stand 8cf7808e: G1 bis G3, 15 Texte je Aufruf, Aufwand low, bis zu 9 Aufrufe zugleich. GE: die 2.712 Trainingsfälle ohne Abläufe, Sonnet,
Seeds 901 bis 903. GW: die 515 weiteren WLO-Einträge (faelle-wlo-weitere.txt, Text = Kurzanfrage aus der WLO-Auswertung), Sonnet, Seeds 901
bis 903. GH: die 400 dev-Fälle und die 1.000 Fälle von Teil B, Haiku, Seeds 911 bis 913. GA: die 27.826 Kurzanfragen aus Abläufen des
Trainingsteils, Sonnet, Portionen aus portionen.py (Stand 32362ac2, Startwert 42), innerhalb der Portion mit random.Random(921) gemischt.
GZ: dasselbe für die 6.863 zurückgehaltenen Abläufe (Auswahl und Test), getrennt, nie zum Training. GA- und GZ-Etiketten liegen nur lokal.
Kein Testfall, kein Fall mit dem Text eines Testfalls, kein KI-Vorbehalt (GW geprüft); GA ohne die 6.863 zurückgehaltenen. Eingelesen mit
`bau.pruefe`; wiederholt nur bei unlesbarem JSON oder fehlenden Fällen.

| Datei | Zeilen | fehlen | Merkmale mit Angabe je Fall | Verstöße | Fälle mit Verstoß | ohne lesbare Antwort | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | letzter Aufruf | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---|
| GE-G1.jsonl | 2712 | 0 | 10.1 | 0 | 0 | 0 | 181 | 1213719 | 671040 | 529495 | 22:39 | 65 % | `cc1b307cc59e8b8e65a3074c96c81ba4550a8b0430d5a466e5d03b42a689c733` |
| GE-G2.jsonl | 2712 | 0 | 8.4 | 0 | 0 | 1 | 182 | 1227657 | 683456 | 440805 | 22:46 | 66 % | `60c35080c9a7843bb366191fb8e708af9fa151e21effc5681bd0f783ae5ce3bb` |
| GE-G3.jsonl | 2712 | 0 | 5.1 | 2 | 2 | 0 | 181 | 1240053 | 697500 | 295953 | 22:52 | 66 % | `d12a62ccc4cb18c15c767e887dc3da7abceedbd30038375484d95edf14dd0967` |
| GW-G1.jsonl | 515 | 0 | 10.1 | 0 | 0 | 1 | 36 | 240595 | 134208 | 100608 | 22:57 | 66 % | `f47c6b89b1d738476c5e205b6e8f5c72cd9784d8a7f4e72b87f1d26c32f2aefc` |
| GW-G2.jsonl | 515 | 0 | 8.9 | 1 | 1 | 14 | 36 | 244539 | 135936 | 88781 | 22:58 | 66 % | `ff486eacc5ee2087d54248647867426ced05852e5371223d9cdeecca06b9fdbd` |
| GW-G3.jsonl | 515 | 0 | 5.3 | 0 | 0 | 0 | 35 | 241139 | 135625 | 56531 | 23:00 | 66 % | `7378144a57a0ffe13ed76948e07825b9829ee013d8a2e9b506dd6e959dbd9814` |
| GH-G1.jsonl | 1400 | 0 | 12.3 | 219 | 68 | 1 | 95 | 637846 | 350432 | 1077392 | 23:13 | 66 % | `de490e251ad22157611ff3c3235795b060fb2822a049fde598aab5c5695a3db1` |
| GH-G2.jsonl | 1400 | 0 | 9.4 | 135 | 68 | 31 | 97 | 655665 | 362496 | 960131 | 23:21 | 66 % | `92741d30bcd2e481122648af548dced2562cecb6f4a64a2df857782b8b4e5b96` |
| GH-G3.jsonl | 1400 | 0 | 5.7 | 263 | 57 | 49 | 98 | 672908 | 375875 | 761674 | 23:28 | 67 % | `59da755d0cdebd86b591c5fc31ccba1a42e32eceac0bf3c4938ad296fe3eddf6` |

- GE: 8136 Zeilen, 4947682 Tokens, 1824 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: ? (unbekannt) 1, gruppenbildung (keine Grundlage) 1.
- GW: 1545 Zeilen, 972193 Tokens, 1888 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: facharbeitsweise (keine Grundlage) 1.
- GH: 4200 Zeilen, 4765616 Tokens, 3404 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: produktart (keine Grundlage) 44, erkenntnisweg (keine Grundlage) 36, perspektiven (keine Grundlage) 29, ergebnistraeger (keine Grundlage) 25, bewegungsmuster (keine Grundlage) 24, untersuchung (keine Grundlage) 23, aufhaenger (keine Grundlage) 23, verfahren (keine Grundlage) 21.
