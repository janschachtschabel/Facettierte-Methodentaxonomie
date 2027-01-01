# Methodennamen und ähnliche Ausdrücke im Text

Die App erkennt, wenn eine Anfrage eine Methode nennt. Dieser Bericht misst zwei Erweiterungen:

- **Weitere Namen und Geräte:** andere Namen derselben Methode (Erklärfilm, Schülerversuch, Escape-Spiel) und genannte Geräte (ein Smartphone je Gruppe). Ein Name gilt als fester Wunsch.
- **Ähnliche Ausdrücke:** Wörter, die für eine Methode sprechen, sie aber nicht nennen (Poster, Karikaturen, Podcast). Sie geben einen Zuschlag auf den Wert der Methode am Schritt und erzwingen nichts. Er wirkt, sobald mindestens drei Stundenmerkmale bekannt sind.

## Ergebnis

Anteil der Fälle mit der verwendeten Methode im Plan, in Prozent. Alle Fassungen bekommen den Anfragetext. Unterschiede gepaart, in Klammern der 95-%-Bereich.

| Satz | vorher | weitere Namen | dazu Zuschlag | Namen gegen vorher | Zuschlag gegen Namen |
|---|---|---|---|---|---|
| WLO-Stunden ohne die 300 der Lückenanalyse (1.375) | 17,7 | 18,7 | 18,9 | +0,9 (0,3; 2,5) | +0,3 (0,0; 0,6) |
| Prüffälle (325) | 19,1 | 21,0 | 21,2 | +1,9 (0,5; 4,3) | +0,2 (0,0; 0,7) |
| Zurückgehaltene Abläufe (6.863) | 17,3 | 17,3 | 17,3 | 0,0 | 0,0 |

Die Passung zur Anfrage bleibt gleich (300 Fälle, „passt gut“ 52,3 % in allen Fassungen). Vielfalt, Meldungen je Plan und Rechenzeit ändern sich nicht nennenswert.

**Deutung:** Die weiteren Namen helfen gesichert. Der Zuschlag schadet nirgends gesichert, sein eigener Nutzen ist klein und liegt am Rand des Gesicherten. Er ist eingeschaltet, weil er die Wahl in der Begründung nachvollziehbar macht und keine Methode erzwingt.

## Wie genau die Namen treffen

| Satz | neu erkannt | davon wirklich verwendet |
|---|---|---|
| WLO-Stunden ohne die 300 | 40 | 35 |
| Zurückgehaltene Abläufe | 9 | 3 |

Die sechs Fehltreffer der zurückgehaltenen Abläufe betreffen alle das Experiment. Sie ändern dort keinen Plan messbar.

## Höhe des Zuschlags

Gewählt an 926 WLO-Trainingsbeiträgen, ohne Messfälle und ohne die 300 Beiträge, aus denen die Ausdrücke stammen. Zuschlag 0 / 0,25 / 0,5 / 1 / 2 / 4 ergibt 17,6 / 17,6 / 17,7 / 17,7 / 17,7 / 17,8 % verwendete Methoden im Plan. Gewählt ist 4. Mit dem Zuschlag ändern sich 0,6 % der Pläne.

Fünf Ausdrücke sind nicht aufgenommen, weil die Methode mit ihnen nicht häufiger verwendet wird: Parcours, Dokumentarfilm, Hypothese, Werturteil und „diskutieren im Plenum“. Zählung je Ausdruck: `evaluation/methodenwahl/schrittwahl/hinweis/hinweise-zaehlung.json`.

## Grenzen

- Die WLO-Stunden überschneiden sich zum Teil mit den Beiträgen, an denen die Höhe gewählt wurde. Unabhängig sind nur die Prüffälle und die zurückgehaltenen Abläufe.
- Die Höhe 4 ist der größte geprüfte Wert. Ob mehr besser wäre, ist offen.
- Fünf Ausdrücke kamen in keiner Anfrage vor (Sachurteil, Rallye, Computerspiel, Browser-Lernspiel, eingefrorenes Bild). Sie sind aufgenommen, aber ungeprüft.

Abschalten: `FMT_HINWEIS_GEWICHT=0`.
