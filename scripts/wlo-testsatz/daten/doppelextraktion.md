# Doppelextraktion (10 zufällige Fälle, Startwert 20261211)

Zweite, unabhängige Extraktion aus demselben Text (lokal, nicht im Repo) gegen die Erstextraktion in `faelle/`.

| wlo_id | Plan A/B | Dauer A/B | Summe A/B | Phasen A/B | Methoden gleich* |
|---|---|---|---|---|---|
| 1f5140a5-63bf-4702-9b65-4816333b9f99 | True/True | 45/45 | 45/45 | 4/4 | 4/4 |
| 2346a307-1cda-4352-9068-cc96981e4f73 | True/True | 45/None | 45/45 | 2/2 | 1/2 |
| 2a042558-6900-44e5-a3cb-b3b51ef99372 | True/True | 45/45 | 45/45 | 3/3 | 2/3 |
| 41bba744-9010-4183-ac08-16a3083e19e8 | True/True | None/None | 90/90 | 3/3 | 1/3 |
| 5d490d2a-9353-4df4-890d-2a93530df468 | True/True | 90/90 | 90/90 | 5/5 | 3/5 |
| 5f0d8335-1d2a-41be-a478-bc4f03392aa2 | True/True | None/None | None/None | 5/5 | 1/5 |
| 779d68db-3b31-4d42-8ab9-28ab1ecc08e1 | True/True | None/None | 65/65 | 3/3 | 1/3 |
| ad15438c-e16b-4096-b496-494097a631a3 | True/True | 90/90 | 65/65 | 7/7 | 5/7 |
| c251d024-7b25-40f2-bc38-3dbcdd98bc9d | True/True | 90/90 | None/None | 4/4 | 3/4 |
| e9f99489-a901-452a-8a25-c139dac487b6 | True/True | None/None | None/None | 3/3 | 1/3 |

Übereinstimmung: Verlaufsplan ja/nein 10/10, Dauer 9/10, Minutensumme 10/10, Phasenzahl 10/10, Methode je Phase 22/39 (*gleich oder eine Bezeichnung in der anderen enthalten).

Abweichungen:
- 2346a307: Dauer A 45, B null (Text nennt die Stundendauer nicht ausdrücklich; Summe der Phasen in beiden 45).
- Methoden: Unterschiede fast nur in der Benennung (z. B. „Lesen und Fragen klären“ vs. „Lesen der Einführung und Klärung von Fragen“, „Diskussionskarten ordnen“ vs. „… ranken“); in drei Phasen trägt eine Extraktion null, wo die andere eine Bezeichnung hat (5d490d2a Phase 5, ad15438c Phase 7, c251d024 Phase 2).
- Phasengrenzen, Phasenzahl, Minuten und Stundenwahl stimmen in allen zehn Fällen überein.

Folgerung: Struktur (Phasen, Minuten, Stundenwahl) ist stabil extrahierbar; das Feld `methode` ist bei Plänen ohne ausdrücklichen Methodennamen eine freie Umschreibung und für den Methodenabgleich nur eingeschränkt belastbar.
