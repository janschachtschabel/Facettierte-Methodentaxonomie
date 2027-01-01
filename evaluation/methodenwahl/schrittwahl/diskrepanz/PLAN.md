# Abstand zwischen App und LLM-Bewertung: Plan (2.1.2027)

## Frage

Die Methoden der App gelten nach dem Urteil eines Sprachmodells in gut der Hälfte der Schritte als „passt gut zur Anfrage“, die eines
Plans von Opus 5.6 in knapp 90 % (52,3 gegen 89,7 %, 300 Fälle, Bericht `docs/qualitaet/2027-01-01-schrittwerte-lehrlisten.md`).
Woher kommt der Abstand, und welcher Teil lässt sich mit allgemeinen, nachvollziehbaren Regeln schließen?

Die App selbst ruft weiterhin kein Sprachmodell auf. Urteile und Vergleichspläne dienen nur der Messung und dem Lernen von Gewichten.

## Leiter

Jede Stufe ändert gegenüber der vorigen genau eine Sache. Der Unterschied zweier Stufen ist der Anteil dieser Ursache am Abstand.

| Stufe | Schritte und Kette | Auswahl aus | Wer wählt | Sieht | Unterschied misst |
|---|---|---|---|---|---|
| S0 | App | freie Kandidaten | App | Merkmale, Text | Ausgang |
| S1 | App | freie Kandidaten | Opus 5.6 | Anfrage und Schritt | S1 − S0: Wertordnung |
| S2 | App | ganzer Katalog | Opus 5.6 | Anfrage und Schritt | S2 − S1: Regeln, die Kandidaten ausschließen |
| S2m | App | ganzer Katalog | Opus 5.6 | nur Merkmale der Stunde und des Schritts | S2 − S2m: was im Text steht, aber nicht in den Merkmalen |
| S3 | Opus 5.6 | ganzer Katalog | Opus 5.6 | Anfrage | S3 − S2: Ablauf und Schritte |
| F1 | App | freie Kandidaten | additive Gewichte, kreuzvalidiert an Urteilen gelernt | Merkmale | F1 − S0: was bessere Gewichte allein bringen |
| F2 | App | freie Kandidaten | Modell mit Wechselwirkungen, kreuzvalidiert | Merkmale | F2 − F1: was Regeln mit zwei Merkmalen zusätzlich bringen |

F1 und F2 sind Messgeräte, keine Kandidaten für die App. Falten nach Anbieter, damit kein Beitrag zugleich lernt und misst.

## Maße je Stufe

- „passt gut“ und „gut oder mit Anpassung“ je Schritt, blind geurteilt wie bisher (claude-sonnet-5-5, gleiche Eingabe).
- Maß 1: tatsächlich verwendete Methode im Plan. Das ist das einzige Maß ohne Sprachmodell.
- Vielfalt: Zahl verschiedener Methoden und Anteil der zehn häufigsten. Ein Sprachmodell kann gut abschneiden, weil es wenige
  Allzweckmethoden nimmt.
- Je Lernphase und Bildungsstufe getrennt; 95-%-Bereiche aus Ziehen nach Anbieter.

## Prüfung des Urteils selbst

Ein Abstand zum Urteil ist nur so aussagekräftig wie das Urteil.

1. Anteil „passt gut“ der tatsächlich verwendeten Methoden als Vergleichswert aus der Praxis.
2. Zweites Urteil von Opus 5.6 über 300 zufällige Paare aus S0 bis S3: Übereinstimmung und ob beide dieselbe Rangfolge der Stufen sehen.
3. Dieselben 200 Paare noch einmal von Sonnet 5.5: Wie stabil ist das Urteil?
4. Bevorzugt das Urteil häufige oder kurze Methoden? Anteil „passt gut“ nach Häufigkeit und Mindestdauer, bei gleicher Stufe.

## Ursachen und Regeln

1. Schritte, an denen S1 oder S2 gut passt und S0 nicht: Merkmale vergleichen, in denen sich die beiden Methoden unterscheiden.
   Gezählt wird Merkmal der Methode × Merkmal des Schritts oder der Stunde, nie die einzelne Methode.
2. Ein Muster gilt erst, wenn es in beiden Hälften der Anbieter in dieselbe Richtung zeigt, nach Korrektur für viele Vergleiche
   (Benjamini-Hochberg, 5 %) bestehen bleibt und mindestens acht Anbieter und fünf Methoden trägt.
3. Aus den Mustern entsteht je eine allgemeine Regel mit didaktischer Begründung. Ohne Begründung keine Regel.

## Von der Regel in die App

1. Stufe 0 an beiden Trainingsquellen: 1.113 WLO-Beiträge und 3.000 zufällige Trainingsabläufe (Seed 42).
2. Weiter kommt, was an beiden nirgends gesichert schlechter und irgendwo gesichert besser ist.
3. Einmalige Kontrolle an 6.863 zurückgehaltenen Abläufen und 325 Prüffällen (Text, GeistBERT, Betrieb), höchstens zwei Fassungen je Thema.
4. Einbau nach derselben Regel. Auch verworfene Fassungen stehen mit Zahlen im Bericht.

## Daten und Grenzen

- Leiter und Ursachen: 200 der 400 WLO-Trainingsbeiträge aus der Stichprobe für nicht gewählte Kandidaten (Seed 42). Prüffälle, gesperrte
  Testfälle und zurückgehaltene Abläufe bleiben unberührt.
- Urteil und Vergleichspläne stammen von Modellen desselben Herstellers. Unabhängig ist nur Maß 1.
- Ins Repo kommen nur Zählungen, Maße und Gewichte, keine Texte und keine Urteile je Fall.
