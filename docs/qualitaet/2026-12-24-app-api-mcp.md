# App, API und MCP im gemeinsamen Test (2026-12-24)

Frage: Kommen die Verbesserungen aus den PRs 92, 93, 95, 96 und 99 in App, REST-API und MCP gleich an, mit und ohne Sprachmodell?

## Ergebnis

| Vergleich (478 Texte: 300 Prüftexte, 178 WLO-Fälle) | vorher (main 071b49f) | nachher |
| --- | --- | --- |
| REST und MCP: gleicher Plan (kompakte Antwort) | alle gleich | Code gemeinsam, nicht erneut gemessen |
| Baukasten und API: gleicher Plan, ohne Modelle | 340 von 477 | 478 von 478 |
| Baukasten und API: gleicher Plan, Klick vor der Antwort des Servers | 267 von 477 | der Baukasten wartet auf die Antwort, höchstens 4 s |
| Baukasten und API: gleicher Plan, mit nachgestelltem Stundenleser | nicht gemessen | 478 von 478 |

Die Zeilen vorher und nachher zählen gleiche Ansätze nicht völlig gleich: vorher wurden nur ganze Abläufe verglichen, nachher auch Vorschläge für einzelne Phasen. Der nachgestellte Stundenleser liefert für jeden Text dieselben festen Merkmale. Er prüft, ob beide Wege die Merkmale gleich verwenden, nicht, ob das Modell gut liest.

## Ursachen und Änderungen

- Die App kennzeichnete eine aus dem Text erschlossene Zielart nicht als erschlossen. Sie überging außerdem die Wertetabelle der Ketten (`kettenwerte`), sodass die Merkmale des Stundenlesers dort nichts bewirkten.
- App und API entschieden verschieden, wann ein Text nur nach einer Phase fragt.
- Die gemeinsamen Schritte stehen jetzt an einer Stelle: `packages/fmt-core/src/planung.ts` (`planungsDaten`, `mitTextsignalen`, `planeAblauf`). Der Test `apps/server/test/app-gleich-api.test.ts` vergleicht jeden zehnten Prüftext auf beiden Wegen.
- Der KI-Weg der App schickte eigene Vermutungen mit, die das Verständnis des Sprachmodells überstimmten. Das entfällt. Antwortet das Sprachmodell nicht, plant die App nach den Regeln und sagt es.
- Der lokale MCP-Start (`stdio`) lud den Stundenleser nicht, auch wenn er bereitlag.
- Ein gescheitertes Laden des Stundenlesers steht jetzt im Protokoll.
- Teilgruppen („4 davon mit DaZ“) und „Fach + Klassenzahl“ geraten nicht mehr ins Thema.

## Weg mit Sprachmodell

Zwölf echte Prompts der App wurden von Claude Sonnet 5.6 beantwortet und über einen Ersatzdienst durch den Server geschickt: Anfrage verstehen, Ausarbeiten, Differenzieren und Material (auch gestreamt) funktionieren. In 3 von 6 Anfragen führte das Sprachmodell nach eigener Durchsicht zu einer passenderen Kette als die Regeln. Das ist eine kleine Stichprobe ohne Urteil von Lehrkräften.

## Nicht getestet

- Start des Docker-Abbilds mit echtem Download der Modelle. Das Abbild wurde vor diesen Änderungen gebaut und gestartet und läuft ohne Modelle weiter.
- Das tatsächlich eingerichtete Sprachmodell mit seinem Schlüssel und seiner Antwortzeit.
- Die Suche bei WirLernenOnline. Sie war aus der Testumgebung gesperrt; die App zeigt dann eine verständliche Meldung.
