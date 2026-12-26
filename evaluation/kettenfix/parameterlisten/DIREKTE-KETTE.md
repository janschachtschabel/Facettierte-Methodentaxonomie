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

## Ergebnis (26.12.2026)

Anteil der 400 Stunden, in denen die erste vorgeschlagene Kette passt, in Prozent, in Klammern der Unterschied zu den Merkmalen mit 95-%-Bereich. Zahlen: `direkte-kette.json`.

| Sprachmodell | Maßstab | Merkmale | direkt genannt | je zur Hälfte |
|---|---|---:|---|---|
| Haiku | Opus | 87,5 | 76,2 (−11,2; −16,3 bis −6,2) | 89,2 (+1,8; −1,2 bis +4,7) |
| Haiku | Sonnet, frühere Lesung | 88,0 | 69,4 (−18,5; −23,9 bis −13,2) | 87,7 (−0,3; −3,2 bis +2,7) |
| Sonnet | Opus | 88,8 | 95,5 (+6,8; +3,5 bis +10,0) | 94,0 (+5,2; +2,8 bis +7,7) |
| Sonnet | Sonnet, frühere Lesung | 88,0 | 94,7 (+6,8; +3,2 bis +10,4) | 93,5 (+5,5; +3,2 bis +7,9) |

- **Es hängt vom Sprachmodell ab.** Haiku liest die Merkmale gut genug, wählt die Kette aber deutlich schlechter als die Tabelle. Sonnet wählt sie besser als die Tabelle.
- **Übereinstimmung ist ein gutes Zeichen.** Nennt Haiku dieselbe Kette wie die Merkmale (191 von 400 Stunden), passt sie in 98 %. Bei Sonnet sind es 287 Stunden und 99 %.
- **Zwei Vorschläge.** Steht bei einem Widerspruch die direkt genannte Kette an zweiter Stelle, passt einer von zweien mit Haiku in 95,5 %, mit Sonnet in 98,0 % (Maßstab Opus). Die zwei
  besten Ketten der Tabelle erreichen 95,2 und 94,8 %.

**Entscheidung nach der Regel oben:** Die Mischung wird nicht eingebaut, denn mit Haiku ist der Gewinn nicht gesichert und verschwindet beim zweiten Maßstab. Die Merkmale entscheiden, die direkt
genannte Kette wird bei einem Widerspruch als zweiter Ablauf angeboten.

**Vorsicht:** Opus hatte denselben Auftrag wie die direkte Nennung, und Sonnet wird im zweiten Maßstab an sich selbst gemessen. Der Vorsprung von Sonnet ist deshalb eher zu groß. Das in der App
voreingestellte Sprachmodell ist hier nicht gemessen.
