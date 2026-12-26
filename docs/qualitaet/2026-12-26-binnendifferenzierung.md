# Binnendifferenzierung: Erkennung und Hilfen (26.12.2026)

Anlass: Jan bat darum, den Differenzierungsteil zu prüfen und zu verbessern, und nannte zwei Vorschlagslisten mit Merkmalen. Diese Notiz hält fest, was sich geändert hat, was gemessen und was gesetzt ist.

## Befund vorher

- Teilgruppen wurden nur an Stichwörtern erkannt („DaZ“, „LRS“, „leistungsstark“). Alltagssätze wie „vier Kinder brauchen mehr Zeit“ ergaben nichts.
- „dazu“ und „dazwischen“ lösten die Gruppe DaZ aus. „Keine DaZ-Kinder“ ebenfalls.
- Zahlwörter („drei schüchterne Kinder“) zählten nicht.
- Konzentrationsprobleme wurden als ADHS bezeichnet, langsames Tempo als Förderbedarf Lernen.
- Im Baukasten wurden manche erkannten Gruppen nicht übernommen (schüchtern, Dyskalkulie), weil die Matrix dafür kein Stichwort hat. API und MCP übernahmen sie.
- Hilfen waren teils nichtssagend („Kontinuierliche Evaluation“, „Moderate individuelle Förderung“). Bei geringem Vorwissen gab es in Übungsphasen keine Hilfe, für früh Fertige nirgends.

## Änderungen

- `lerngruppe.ts` liest Teilgruppen in Alltagssprache, mit Anzahl und Textstelle, und Angaben zu Ziel, Form, Zuteilung und Lernstand. App, API und MCP nutzen dieselbe Funktion (`teilgruppenAusText`).
- Verneinung, Lernziele, Inhalte und Aussagen über die ganze Klasse erzeugen keine Teilgruppe.
- Neue Vorlagen: arbeitet langsamer, früh fertig, braucht klare Schritte.
- Neue Hilfen je Methode: Lösungsbeispiel mit Tippkarten, Schrittkarte, Pflichtkern, weiterführende Aufgabe, angepasstes Werkzeug. Unspezifische Maßnahmen stehen nicht mehr in der Hilfenliste, bleiben aber in der Matrix.
- Schritt „Teilgruppen“ zeigt, was aus dem Text gelesen wurde. Steht dort nur „heterogen“, fragt er, worin sich die Lernenden unterscheiden. Nichts wird von selbst hinzugefügt. API und MCP geben dieselbe Rückfrage als Hinweis zurück.

## Gemessen: Erkennung

Prüfsatz: 54 kurze Texte mit 41 erwarteten Teilgruppen, von Claude geschrieben, bevor die Regeln entstanden (`packages/fmt-core/test/fixtures/teilgruppen/pruefsatz.json`).

| Stand | erkannt | zu viel | Texte ganz richtig | Anzahl richtig |
|---|---|---|---|---|
| vorher | 1 von 41 | 3 | 16 von 54 | |
| erste Fassung der Regeln | 21 von 41 | 3 | 35 von 54 | 11 von 11 |
| nach 86 weiteren eigenen Übungssätzen | 24 von 41 | 3 | 38 von 54 | 13 von 13 |

Weitere Prüfung an vorhandenen Texten:

- 490 Texte mit Sonnet-Lesung dienten beim Schreiben der Regeln. In 38 von 51 Texten, die Sonnet als „verschieden“ gelesen hat, finden die Regeln eine Teilgruppe oder einen Unterschied.
- In 610 übrigen Texten fand die neue Alltagserkennung beim ersten Durchlauf eine eindeutig falsche Teilgruppe. Dieser Fehler ist behoben.

Grenzen:

- Der Prüfsatz stammt vom selben Modell wie die Regeln und enthält keine echten Anfragen. Zwei seiner 54 Texte waren beim Schreiben der Regeln kurz sichtbar.
- Rund vier von zehn umschriebenen Teilgruppen bleiben unerkannt. Der Prüfsatz wird nicht zum Nachstellen benutzt.
- Die Angaben zu Ziel, Form, Zuteilung und Lernstand sind nur mit Beispielsätzen geprüft. Sie erscheinen als Hinweis und verändern keinen Vorschlag.

## Gesetzt, nicht belegt

- Zeile `arbeitet-schnell` in `data/teilgruppen.json` (Grundlage S).
- Alle neuen Hilfen je Methode und die Liste der unspezifischen Maßnahmen.
- Welche Bedarfe die Rückfrage anbietet.

Ob die neuen Hilfen besser sind, wurde nicht gemessen, nur an drei Methoden durchgesehen.

## Offen

- Merkmale für das nächste Training: Thread „Merkmale für alle Elemente auswählen“.

## Nachtrag: Teilgruppe „Braucht Anschauung“

Von Jan am 26.12.2026 entschieden: aufnehmen, aber nur zum Anklicken. Aus freiem Text wird der Bedarf nicht gelesen.

- **Taxonomie:** Die Differenzierungsmatrix hat die neue Kategorie `anschauung` mit dem Wert `anschauung-noetig` (jetzt 116 Ausprägungen). Ihre Zeile folgt aus `data/elementmerkmale.json`: Bilder, Videos und Modelle +2, alle anderen Maßnahmen 0. Dazu kommt die Zeile `anschauung` in `data/teilgruppen.json` (Antwort „Hilfe“, Grundlage S).
- **Hilfe je Methode**, abhängig davon, wie die Methode arbeitet:
  - Lernende handeln schon am Gegenstand (`repraesentation: enaktiv`): Gesehenes in eine Skizze und dann in Begriff oder Formel übersetzen.
  - Lernende arbeiten allein, zu zweit oder in Gruppen, aber nicht am Gegenstand: Material zum Anfassen oder ein Modell an den Platz geben.
  - Die Methode läuft ganz oder teilweise im Plenum: Bild, Skizze oder Modell mitzeigen.
- **Behobener Fehler:** Unter „Szenario prüfen“ blieben die Knöpfe für klare Schritte, langsames und schnelles Arbeiten, Sehen, Hören und Motorik ohne Markierung, und die meisten dieser Textbausteine wurden nicht als Teilgruppe gelesen. Jeder Baustein steht jetzt für genau seine Vorlage.

Die Hilfen sind gesetzt. Ob sie Lernenden nützen, ist nicht gemessen.

## Nachtrag: Ziele und Wünsche verändern den Vorschlag

Bisher zeigte die App „Mindestziel“ oder „Tippkarten“ nur an. Jetzt steht die passende Hilfe bei der passenden Teilgruppe vorn, mit dem Hinweis „aus deinem Text“.

| Im Text | Wirkung in Arbeitsphasen | Bei Bedarf |
|---|---|---|
| Mindestziel, weniger Aufgaben | Pflichtkern kennzeichnen | geringes Vorwissen, arbeitet langsam |
| Aufgaben in Niveaus | gestufte Aufgaben | Vorwissen, Tempo, Sprache, Leistungsstarke |
| Tipp- oder Hilfekarten | Lösungsbeispiel mit Tippkarten oder gestufte Hilfen | Vorwissen, Tempo, klare Schritte, Anschauung |
| Satzanfänge, Wortlisten | Schreibhilfe, Redemittel oder Wortspeicher, je nach Methode | Sprache, Schreiben |
| Zusatzaufgaben | weiterführende Aufgabe | schnell fertig, leistungsstark |
| Mehr Zeit, eigenes Tempo | mehr Bearbeitungszeit oder eigenes Tempo | Tempo, Sprache, Schreiben, Vorwissen, Motorik, Sehen |
| Wahlaufgaben, Lerntheke | halboffene Aufgaben mit Wahl | geringe Motivation, leistungsstark, schnell fertig |
| Fördergruppen | zeitweise Kleingruppenförderung | Vorwissen, Tempo, Sprache, klare Schritte |
| Vereinfachtes Material | einfache, klar gegliederte Materialien | Vorwissen, Sprache, Lesen |

- Ausgeschlossenes („ohne Tippkarten“, „auf Fördergruppen verzichten“) schlägt die App nicht vor.
- Ob eine Methode passt, eine Hilfe braucht oder getauscht wird, entscheidet weiter die Tabelle in `teilgruppen.json`. Passt eine Methode, kommt die gewünschte Hilfe dazu.
- Nennt der Text einen Wunsch, aber keine Teilgruppe, fragt die App, für wen er gedacht ist.
- Zieldifferentes Lernen bleibt ein Hinweis. „Alle erreichen dasselbe Ziel“ ist der Normalfall und ändert nichts.
- Es gibt keine neuen Hilfen und keine neuen Werte. Die Zuordnung in der Tabelle ist gesetzt, ihr Nutzen nicht gemessen.

**Vergleich vorher und nachher** an 1.100 vorhandenen Texten (überwiegend geschrieben oder aus WLO, keine echten Anfragen), je mit Einzelarbeit, Partnerabgleich und Lehrervortrag: 19 Texte nennen einen Wunsch, bei 12 ändern sich die Hilfen, bei 11 fragt die App neu nach. In zwei der 12 Fälle ist die Lesung zweifelhaft: „Leistungsgruppen“ beim Laufen im Sport und „Satzanfänge“ als Gegenstand einer Rückmeldung. Texte ohne Wunsch ändern sich nicht.

**Behobener Fehler:** Nach „Klasse 6.“ am Satzende ging die folgende Teilgruppe verloren („Mathe Klasse 6. Fünf Kinder haben große Lücken …“). In den 1.100 Texten kommt der Fall nicht vor.
