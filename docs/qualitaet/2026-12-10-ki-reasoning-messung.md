# Messung: Reasoning-Stufe none gegenüber low (2026-12-10)

Gemessen auf Jans PC mit `scripts/messung-ki-reasoning.mts` (Modell `gpt-6-luna`, OpenAI, 3 Runden × 3 Szenarien je Stufe, 18 Läufe, keine Fehler, nichts abgeschnitten).

| Stufe | Ausgestalten | Material | Stream: erster Text | Stream: gesamt |
|---|---|---|---|---|
| low | 10,1 s | 11,5 s | 2,3 s | 11,5 s |
| none | 9,2 s | 10,0 s | 0,8 s | 9,2 s |

(Mittelwerte; Szenarien: Säuren und Laugen, Bruchrechnung, Weimarer Republik.)

## Befund

- `none` ist 8–20 % schneller, die Ausgaben sind gleich lang (kein systematischer Unterschied in der Zeichenzahl).
- Beim langen Material (Weimarer Republik, 8–10k Zeichen) bringt `none` kaum Zeitgewinn: Dort bestimmt die Ausgabelänge die Wartezeit.
- Mit Streaming erscheint der erste Text bei `none` fast immer nach 0,5–0,7 s, bei `low` nach 0,6–3,5 s.

## Folgerung

- Standard `LLM_REASONING_EFFORT` ist jetzt `none` (Server, Docker, `.env.example`). Wer mehr Sorgfalt will, setzt `low`.
- Streaming würde die gefühlte Wartezeit beim Material und beim Rahmentext am stärksten senken (erster Text nach unter 1 s statt nach 10–17 s). Das ist ein eigener Umbau (Server-Sent Events im Assistenten und Anzeige im Baukasten) und noch nicht umgesetzt.
