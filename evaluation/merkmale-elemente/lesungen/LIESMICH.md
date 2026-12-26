# Block E, Probe: Merkmale an Katalogelementen (26.12.2026)

Quelle: Branch janschachtschabel/project-thread-yv4czl, evaluation/merkmale-elemente, Stand 21a8fa98 (Aufträge E1 bis E4 und H,
probe-E.jsonl mit 42 und probe-H.jsonl mit 18 Elementen). Leser: claude-sonnet-5-6, Aufwand low, 6 Elemente je Aufruf, ohne Werkzeuge,
je Auftrag ein Systemprompt, je Element `=== TEXT <id> ===` und der Text. Zwei getrennte Durchgänge, Reihenfolge mit Seed 751 und 752
gemischt (random.Random(seed).shuffle der Probendatei). Eine ungültige Antwort wurde einmal wiederholt und danach so übernommen.
Geprüft mit `auswerten.fehler` aus dem Quellordner.

| Datei | Zeilen | fehlen | erste Antwort ungültig | Zeilen mit Verstößen | Aufrufe | Tokens (davon Ausgabe) | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| E1-1.jsonl | 42 | 0 | 0 | 0 | 7 | 100206 (31316) | 62 % | `1e3b5a80335819a24f772b5eacb811d63afd530435193d944a552f3398164532` |
| E1-2.jsonl | 42 | 0 | 6 | 0 | 8 | 110632 (31844) | 63 % | `f87abc388a223865fa6a53994e761b3a8bd9a811da2ee6c262445876c215d692` |
| E2-1.jsonl | 42 | 0 | 19 | 7 | 11 | 138285 (30689) | 62 % | `27397e89171d916ad88b59371461f8dea4eaba3234a7195a5df8fd657690abcd` |
| E2-2.jsonl | 42 | 0 | 11 | 4 | 9 | 119611 (30322) | 63 % | `57bb5254ff8ae6afc1ca115cd2e30ba93957aca2f14a43336170c2900e8b1591` |
| E3-1.jsonl | 42 | 0 | 0 | 0 | 7 | 82868 (26836) | 62 % | `742cd2346d52cddd3c09417db87e14e90f670e213f54bea19f6286c89e8af8ac` |
| E3-2.jsonl | 42 | 0 | 1 | 0 | 8 | 90977 (28244) | 63 % | `584b8aca1e548dd227d13771eeed719897ffaf150eca5809467ffc713236d78f` |
| E4-1.jsonl | 42 | 0 | 0 | 0 | 7 | 73387 (22648) | 62 % | `7f55e3d3022798bc4f6fc4c6bddf93356b8291bedaf159515a0212a4a9c1753e` |
| E4-2.jsonl | 42 | 0 | 0 | 0 | 7 | 73339 (22632) | 63 % | `759571c12356162ee08d6db2729e4768af9f218a1663de93ec98869c4f92e9ca` |
| H-1.jsonl | 18 | 0 | 0 | 0 | 3 | 39474 (13525) | 62 % | `4096614b6437549a7b56497685d05b5290eec8eb73fae5d805fa968432bf1e6e` |
| H-2.jsonl | 18 | 0 | 0 | 0 | 3 | 39078 (13115) | 63 % | `c3891f721855f8bcfdf0320e8e0b3415901e10737649af6b72f8298257a16ed3` |

Zusammen 70 Aufrufe, 867857 Tokens (davon Ausgabe 251171), 2026-12-26 20:12:38 bis 2026-12-26 20:20:32.

## Übernommene Verstöße

- E2-1 methode:direkte-instruktion: handlungsfolge: Wert doppelt
- E2-1 methode:mooc-kursformat: handlungsfolge: Wert doppelt
- E2-1 methode:nachsteuern-lernstand: handlungsfolge: Wert doppelt
- E2-1 kette:direkte-instruktion: handlungsfolge: Wert doppelt
- E2-1 kette:fertigkeit-bewegung: handlungsfolge: Wert doppelt
- E2-1 kette:kondition-training: handlungsfolge: Wert doppelt
- E2-1 kette:design-zyklus: handlungsfolge: Wert doppelt
- E2-2 methode:brainwriting-635: handlungsfolge: Wert doppelt
- E2-2 methode:nachsteuern-lernstand: handlungsfolge: Wert doppelt
- E2-2 kette:direkte-instruktion: handlungsfolge: Wert doppelt
- E2-2 kette:design-zyklus: handlungsfolge: Wert doppelt
