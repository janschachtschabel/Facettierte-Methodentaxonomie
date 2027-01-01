# Leitmethode zuerst: Messplan (1.1.2027, vor der Rechnung festgelegt)

## Anlass

- In der Rangfolge zur Stunde steht bei 65 % der WLO-Beiträge eine verwendete Methode unter den ersten fünf, im Plan nur bei 15,8 %.
- Die App verteilt zuerst die Minuten und sucht dann je Schritt eine Methode. Der häufigste Grund für zurückgestellte Methoden war die Schrittzeit.
- Alle bisherigen Messfälle trugen keine Dauer. Die App nahm überall 45 Minuten an.

## Varianten

Schalter `FMT_LEITMETHODE` und `FMT_LEIT_ANZAHL` (Kern: `schrittwahl.leitmethode`, `schrittwahl.leitAnzahl`), Code in `packages/fmt-core/src/zuordnung.ts`, Funktion `ablauf`.

1. Die App plant wie bisher.
2. Aus den Hauptschritten sammelt sie alle Methoden, die dort höchstens an der Zeit scheitern, und ordnet sie nach dem Wert am Schritt. Großformen bleiben außen vor.
3. Für die ersten K plant sie neu: Die Mindestdauer der Methode ist an ihrem Schritt reserviert, sie kommt dort zuerst dran und steht in keinem anderen Schritt.
4. Ein Versuch gilt nur, wenn er keinen Schritt mehr offen lässt, gültig bleibt, in der Zeit bleibt und nicht mehr Meldungen oder Befunde der Ablaufprüfung hat als der Plan aus 1.

| Art | welcher Plan gewinnt |
|---|---|
| aus | der Plan aus 1 |
| erste | der erste gültige Versuch in der Reihenfolge des Werts |
| summe | der Plan mit der größten Summe der Werte über alle Schritte |
| minuten | wie summe, jede Methode mit ihren Minuten gewichtet |

Nennt die Lehrkraft eine Methode für einen Hauptschritt oder wünscht sie eine, ändert sich nichts.

## Eingänge

- **Dauer:** echte Dauer, wo bekannt; bei WLO mit dem Zeitleser der App aus dem Kopftext. Sonst 45 Minuten wie in der App.
- Übrige Eingänge, Tabellen je Falte und Ziehungen wie in `../PLAN.md`.

## Wahl von Art und K

- An 2.000 zufälligen Trainingsabläufen (Seed 42, alle Bildungsstufen), K = 3, 5, 10.
- Gewählt wird die Variante mit dem größten Maß 4, deren „passt gut“ nicht gesichert unter „aus“ liegt. Bei weniger als 0,3 Punkten Abstand gewinnt die mit dem höheren „passt gut“.

## Messung der gewählten Variante gegen „aus“

Maße 1 bis 5 wie in `../PLAN.md`, dazu:
- Meldungen und Befunde der Ablaufprüfung je Plan
- Minuten je Rolle des Schritts (Einstieg, Haupt, Sicherung)
- Rechenzeit je Plan
- App-Eingänge (D2)

**Regel:** Einschalten, wenn die Variante bei Maß 1 an WLO oder bei Maß 2 bzw. 4 an den zurückgehaltenen Abläufen gesichert besser ist, nirgends gesichert schlechter und Maß 5 hält.

## Passung zur Anfrage (voll beurteilt)

Maß 2 hat an WLO nur für ein Fünftel der Planmethoden ein Urteil und misst gegen die tatsächlich gehaltene Stunde. Deshalb zusätzlich eine volle Beurteilung gegen die Anfrage.

- **Fälle:** 150 WLO-Beiträge und 150 zurückgehaltene Abläufe mit bekannter Dauer, zufällig, Seed 42.
- **Je Schritt des App-Plans ein Urteil für:**
  - die Methode heute („aus“)
  - die Methode der gewählten Variante
  - die Methode eines Plans von Opus aus denselben Angaben, demselben Schrittgerüst und demselben Katalog, als Vergleichswert
  - eine zufällige Methode aus dem Katalog mit passender Lernfunktion, als Untergrenze
- **Urteil:** Sonnet 5.5, blind und gemischt. Es sieht Anfrage, Ziel, Dauer und Aufgabe des Schritts, nicht die gehaltene Stunde. Stufen: passt gut, passt mit Anpassung, passt nicht, dazu ein Grund in höchstens zehn Wörtern.
- **Wiederholung:** 40 Fälle ein zweites Mal in anderer Mischung, zur Übereinstimmung.
- **Bericht:** Anteil „passt gut“ und „passt gut oder mit Anpassung“ je Quelle, gepaarte Unterschiede, häufigste Gründe für „passt nicht“.

Das Sprachmodell urteilt nur in der Messung. Die App ruft es nicht auf.
