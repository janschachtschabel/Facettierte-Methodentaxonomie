# Auftrag: Testfälle für die zweite Messung lesen (26.12.2026)

Drei Lesungen der 710 Testfälle (470 WLO, 240 geschrieben), Texte wie bei der zweifachen Sonnet-Lesung der neun Merkmale
(`llm/neun-merkmale-sonnet-zweifach.jsonl`, dieselben Kennungen). Jede in eigenen Aufrufen, ohne Kette, Etikett oder andere Lesung im Aufruf.
Arbeitsweise, Prüfung, Ablage und Protokoll wie bei den laufenden Lesungen (Ordner `lesungen/`, LIESMICH.md), dort je Datei deutlich als Testfälle vermerkt.

| Datei | Modell | Aufwand | Anweisung | Inhalt |
|---|---|---|---|---|
| TZ.jsonl | claude-sonnet-5-6 | low | `Z-AUFTRAG.md`, `Z-erlaubt.json` | die acht bestätigten Merkmale |
| TZH.jsonl | claude-haiku-5-5 | low | `Z-AUFTRAG.md`, `Z-erlaubt.json` | dieselben, schwächeres Modell |
| TK.jsonl | claude-opus-5-6 | low | `anweisung-K.md` | erste und zweite Kette |

Reihenfolge TZ, TZH, TK. Die Testfälle dienen nur der Messung: nie ins Training, nichts an ihnen auswählen. Danach kurz melden, dass sie da sind.
Texte bleiben lokal, ins Repo kommen nur Kennungen und Werte.
