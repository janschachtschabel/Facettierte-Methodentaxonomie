# Hilft es, wenn das Sprachmodell die Kette direkt nennt?

## Messplan (26.12.2026, 21:15, festgelegt vor den Lesungen)

**Anlass.** Setzte Haiku im Auftrag der App die Kette nebenbei selbst (`zieltyp`), passte sie nur in 58,6 % dieser 70 Fälle (`evaluation/ansaetze/app-auftrag/LIESMICH.md`). Der Auftrag stellte dort keine
Frage nach der Kette und erklärte die Ketten nicht. Mit eigenem Auftrag passte Haikus direkte Wahl früher in 88 % der WLO-Testfälle. Fälle, Maßstab und Auftrag waren verschieden, die Zahlen lassen
sich nicht vergleichen. Beim Ansatz hilft die direkte Nennung zur Hälfte deutlich.

- **Fälle:** die 400 WLO-Stunden für die Entwicklung. Der alte Testsatz bleibt unberührt.
- **Direkte Nennung:** Haiku und Sonnet beantworten `anweisung-K.md` (alle 38 Ketten mit Erklärung, erste und wahlweise zweite Kette), 20 Texte je Aufruf: `HK.jsonl`, `SKD.jsonl`.
- **Merkmale:** neun, je zur Hälfte Sprachmodell und GeistBERT, mit der Tabelle ohne die Entwicklungsfälle.
- **Verglichen werden an denselben Stunden:** nur Merkmale; nur direkte Nennung (erste Kette); beides je zur Hälfte. In der Mischung teilen sich zwei genannte Ketten ihre Hälfte gleich, wie beim Ansatz.
  Nebenbei steht die Mischung, in der nur die erste genannte zählt.
- **Maßstab:** Kette aus der Lesung von Opus (`K.jsonl`), erste oder zweite Wahl. Opus hatte denselben Auftrag wie die direkte Nennung, das begünstigt sie. Deshalb zählt als Gegenprobe die frühere
  Kette von Sonnet aus dem Trainingspaket (mit den Merkmalen zusammen gelesen, das begünstigt eher die Merkmale), und für Sonnet nur mit Vorsicht.
- **Dazu:** wie oft die Kette stimmt, wenn Merkmale und direkte Nennung übereinstimmen, und wer recht hat, wenn sie sich widersprechen.
- **Deutung vorab:** Für die App kommt die Mischung in Frage, wenn sie mit Haiku nach beiden Maßstäben über den Merkmalen liegt, nach dem ersten gesichert, und mit Sonnet nicht darunter. Weil die Kette
  über die Merkmale erklärbar bleiben soll, entscheidet Jan darüber. Sonst bleibt es bei den Merkmalen, und ein Widerspruch taugt höchstens als Hinweis, den zweiten Ablauf anzubieten.
