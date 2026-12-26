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

## Block V: voller Lauf über die Katalogelemente

Quelle wie oben, Stand 739ccaef (geschärfte Aufträge, Werte und `auswerten.py`). claude-sonnet-5-6, Aufwand low, 8 Elemente je Aufruf,
ohne Werkzeuge. Durchgang 2 (`voll-*-2`): zweit-E.jsonl (100) und zweit-H.jsonl (40), Seed 762. Durchgang 1 (`voll-*-1`): aus
elemente.jsonl 545 Methoden, Ketten und Ansätze (E1 bis E4) und 239 Hilfen und Teilgruppen (H), Seed 761. Eine ungültige Antwort wurde
einmal wiederholt und danach so übernommen; fehlte dann noch eine Antwort ganz, folgte ein weiterer Versuch.

| Datei | Zeilen | fehlen | erste Antwort ungültig | Zeilen mit Verstößen | Aufrufe | Tokens (davon Ausgabe) | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| voll-E1-2.jsonl | 100 | 0 | 1 | 0 | 14 | 225008 (77129) | 63 % | `e47eec02bdfe0b478bcbc3e6b52b1cec15a4877c28c5050cc4457166336364b9` |
| voll-E2-2.jsonl | 100 | 0 | 1 | 0 | 14 | 205167 (56960) | 63 % | `06b6b5f0a5ae4533ee3776d3225a9f2aa7efeabc4bcfae9d39722c570f42c192` |
| voll-E3-2.jsonl | 100 | 0 | 0 | 0 | 13 | 181379 (66255) | 63 % | `1b4004d0814c7485be14c7cb19c78d5f974dfa9c2793bf4f9eabc2d94fb9d00e` |
| voll-E4-2.jsonl | 100 | 0 | 0 | 0 | 13 | 161646 (54421) | 63 % | `35fa5f0159c4ebe506110c1f389268f1b45bad34635a0577aa59e8b566c8d584` |
| voll-H-2.jsonl | 40 | 0 | 0 | 0 | 5 | 72721 (28286) | 63 % | `3ff1c4ef48f0807a36e03c7b36c95bbc3ebd6ed5ac9628d671736c419795bbcd` |

Zusammen 59 Aufrufe, 845921 Tokens (davon Ausgabe 283051).

### Übernommene Verstöße

keine
