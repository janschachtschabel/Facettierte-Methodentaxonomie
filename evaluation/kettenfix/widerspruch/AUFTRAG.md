# Auftrag: Widerspruchsfälle blind beurteilen (26.12.2026)

In 119 von 704 Testfällen nennt Opus 5.6 eine Kette, die in der Musterlösung weder als beste noch als auch gut steht. Ein Modell mit sauberem Kontext beurteilt 40 zufällig gezogene Fälle davon.

- Fälle: `faelle.jsonl` (`fall`, `A`, `B`). Ketten: `ketten.json` (Name und Schritte). Text der Stunde: derselbe wie bei TK.jsonl, liegt nur lokal.
- **Ein eigener Aufruf je Fall**, ohne Werkzeuge, ohne Projektanweisungen, ohne Gedächtnis und ohne weitere Fälle. Der Aufruf enthält nur die Anweisung unten, den Text und die zwei Ketten.
  Weder Musterlösung noch Opus noch die Kennung des Falls kommen darin vor.
- Zwei Durchgänge: `claude-fable-5-2` (`urteile/fable.jsonl`), danach zum Vergleich `claude-sonnet-5-6` (`urteile/sonnet.jsonl`). Aufwand jeweils `high`. Fable nur für diese 40 Aufrufe
  (dazu höchstens eine Wiederholung bei ungültiger Antwort), für nichts anderes.
- Ins Repo: je Zeile `{"fall":"…","wahl":"A|B|gleich|keine","sicher":1-3}`. Den Satz mit dem Grund nur lokal behalten, er kann aus dem Text zitieren.
- Es bleibt eine Messung an Testfällen: keine Änderung an Tabellen, Etiketten oder Training.

## Anweisung an das Modell

Du bist Fachdidaktikerin oder Fachdidaktiker. Unten steht die Planungseingabe einer Lehrkraft und zwei mögliche Abläufe, A und B. Welcher trägt diese Stunde besser: Welche Schrittfolge
würde eine gute Lehrkraft mit diesem Ziel, dieser Lerngruppe und dieser Zeit eher durchlaufen? Ein einzelnes Wort oder das Material allein entscheidet nicht. Wähle `gleich`, wenn beide
gleich gut passen, und `keine`, wenn keiner der beiden die Stunde trägt. Die Reihenfolge von A und B ist zufällig.

Antworte nur mit einer JSON-Zeile: {"wahl":"A" | "B" | "gleich" | "keine", "sicher": 1 (unsicher) bis 3 (sicher), "grund": "ein Satz"}

Danach folgen, in dieser Reihenfolge: `Planungseingabe:` mit dem Text, `Ablauf A:` und `Ablauf B:` mit Name und nummerierten Schritten.
