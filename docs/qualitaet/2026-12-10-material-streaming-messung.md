# Material-Streaming: Kontrollmessung (2026-12-10)

Gemessen auf Jans PC mit `scripts/messung-material-stream.mts`. Der Server lief lokal, der Abruf erfolgte über HTTP,
so wie der Browser ihn erlebt. Modell gpt-6-luna, Reasoning none, 3 Runden, 2 Fälle: ein kurzes Quiz (Fotosynthese)
und ein langes Arbeitsblatt (Weimarer Republik). Rohwerte stehen in `evaluation/ki/2026-12-10-material-stream.json`.

| Weg | erster sichtbarer Text (Mittel) | gesamt (Mittel) |
|---|---|---|
| ohne Streaming (`/api/assistant/material`) | 9,5 s | 9,5 s |
| mit Streaming (`/api/assistant/material/stream`) | 0,8 s (0,5–1,2 s) | 8,5 s |

Beim langen Arbeitsblatt erschien bisher nach 14,5 bis 15,5 s der erste Text, mit Streaming nach 0,5 bis 1,2 s.
Die Gesamtzeit bleibt im Rahmen der Streuung, denn sie hängt von der Länge der Antwort ab.
Gemessen wird also gleich lang gewartet, aber der Text ist fast sofort zu sehen.
