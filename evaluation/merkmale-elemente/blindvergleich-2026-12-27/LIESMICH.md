# Blindvergleich zweier Abläufe (Urteile vom 26.12.2026)

Zwei Sätze `x` und `y` mit je drei Paketen. Jede Zeile eines Pakets (`paket-NN.jsonl`) enthält ein Szenario und zwei
Abläufe A und B; der Auftrag steht in `x/AUFTRAG.md` und `y/AUFTRAG.md`. Die Urteile (`ergebnis-NN.jsonl`, gleiche
Reihenfolge wie das Paket) lagen bis zum 29.12.2026 nur auf dem Branch `claude/project-thread-qf7dmp` (Commit a3ee702e)
und sind mit der Branch-Konsolidierung hierher übernommen.

| Satz | Paket | Fälle | A besser | B besser | gleich |
|---|---|---:|---:|---:|---:|
| x | 01 | 20 | 12 | 8 | 0 |
| x | 02 | 20 | 11 | 9 | 0 |
| x | 03 | 19 | 8 | 11 | 0 |
| y | 01 | 20 | 11 | 9 | 0 |
| y | 02 | 20 | 8 | 12 | 0 |
| y | 03 | 16 | 8 | 8 | 0 |
| **x zusammen** | | 59 | 31 | 28 | 0 |
| **y zusammen** | | 56 | 27 | 29 | 0 |

Welcher der beiden Abläufe der alte und welcher der neue Stand ist, steht weder im Repo noch auf dem Branch. Ohne diese Zuordnung zeigen die Urteile nur, dass keiner der beiden Sätze eine deutliche Richtung hat (beide Verhältnisse liegen nahe 1 : 1).
