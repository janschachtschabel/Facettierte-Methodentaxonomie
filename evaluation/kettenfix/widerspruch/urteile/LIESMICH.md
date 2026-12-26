# Urteile zu den Widerspruchsfällen (26.12.2026)

Ohne Texte und ohne Begründungen (diese liegen nur lokal). Auftrag: `../AUFTRAG.md`, `../faelle.jsonl`, `../ketten.json`
(Stand 56dce1f5). Je Fall ein eigener Aufruf über `claude -p` (Version 2.1.358), ohne Werkzeuge, `--safe-mode` (keine Projektanweisungen, kein
Gedächtnis), eigene Systemanweisung aus dem Auftrag (Abschnitt „Anweisung an das Modell" ohne den Satz zur Reihenfolge der
Eingabe), als Eingabe nur Text und die zwei Abläufe, ohne Kennung. Texte wie bei TK.jsonl. Zeiten in MEZ. Keine Deutung.

| Datei | gültig / Soll | Modell | Aufwand | Aufrufe | ungültig | Beginn | Ende | Tokens Eingabe | Tokens Ausgabe | Kontingent danach | SHA-256 |
|---|---:|---|---|---:|---:|---|---|---:|---:|---|---|
| fable.jsonl | 40 / 40 | claude-fable-5-2 | high | 40 | 0 | 2026-12-26 18:47:55 | 2026-12-26 18:53:01 | 67787 | 21712 | seven_day 61 %, seven_day_overage_included 0 % | `cbc8b3c503102ce9fc0c1d20103c6cc75a625db8cf06e72cc7df1922feed0bff` |
| sonnet.jsonl | 40 / 40 | claude-sonnet-5-6 | high | 40 | 0 | 2026-12-26 18:53:01 | 2026-12-26 18:56:19 | 67908 | 17702 | seven_day 61 % | `c162995d2f6ba3b09a0b034f31956051dda59c8d5538f6eb62ade4d964a4569b` |

SHA-256 der Systemanweisung: `1951ff51da61534659389afc617fcdb07e63cc5232da72d731388072a17c7da4`

## Verteilung

- fable: Wahl A 23, B 17, gleich 0, keine 0; sicher 1: 1, 2: 28, 3: 11; dazu 2 Aufrufe, die das Programm vor dem Modell abwies (zu alte Version).
- sonnet: Wahl A 19, B 20, gleich 1, keine 0; sicher 1: 8, 2: 25, 3: 7.
