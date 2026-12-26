# Welche Merkmale der Taxonomie erkennt die App aus der Eingabe? (26.12.2026)

Grundlage sind die damals 54 Anfragefelder in `data/fmt4/facetten.json` und der Programmstand main 503f02e2 (`zuordnung.ts`, `textsignale.ts`,
`stundenleser.ts`). „Regeln“ sind feste Wortmuster. Wie treffsicher ein Muster ist, sagt die Tabelle nicht. Ein Sprachmodell kann alle Felder füllen.

| Stand ohne Sprachmodell | Felder |
|---|---|
| GeistBERT, für die Kette genutzt (9) | ausgangspunkt, arbeitsgegenstand, hauptarbeitsform, stundenprodukt, stundenfunktion, sozialform, vorlauf, zielart (auch Regeln), handlung (auch Regeln) |
| GeistBERT liest es, die App nutzt es nicht, und es gibt keine Regeln (3) | lernzielniveau, weltbezug, repraesentation |
| GeistBERT liest es, die App nutzt aber Regeln oder das Textmodell (6) | ansatz, anleitung, vorwissen, bildungsstufe, fachbereich, planungsprofil |
| nur Regeln (24) | modus, zieltyp, liefert, begleitziel, handlung2, lernfunktion, engagement, interaktion, reichweite, zeitMin, termine, raumzeit, gruppe, lehrende, komplexitaet, sprachniveau, ohneSchrift, thema, einheit, maxTechnik, ohneInternet, ohneKI, maxVorbereitung, raum |
| nur Regeln, Überprüfung (2) | nachweis, bewertet |
| nichts (7) | feedback, sequenz, rolle, dqr, vorhanden, raumBietet, fachausstattungArt |
| keine Eigenschaft der Eingabe (3) | text, variante, bevorzugt |

Acht weitere Merkmale (lernprozess, wissensart, kompetenzbereich, facharbeitsweise, strittigkeit, diskurs, praxis, verfahren) stehen als „vorgesehen“ im Register. Sie sind
keine Eingabefelder, weil ihr Gewinn am Testsatz nicht gesichert ist (`testsatz-aenderung2.txt`).

Dazu kommen Angaben, die die Taxonomie für Anfragen vorsieht, aber noch nicht oder nur teilweise als Feld führt (`szenario_vorgesehen`): Auftrag zu
Test oder Benotung, Grenze für Offenlegung, Teilgruppen mit Bedarf, Wahlmöglichkeiten der Lernenden, Handlung der Lehrkraft, Zweck des Nachweises,
Maßstab oder Rubrik, erlaubte Hilfen, Risiko und Ausschluss, Absicht der Planung.

## Wie gut GeistBERT die bisher ungenutzten Merkmale liest

710 Testfälle, nur Fälle, in denen zwei Sonnet-Lesungen genau gleich sind. Bei Listen muss die ganze Liste stimmen.

| Merkmal | Lesungen gleich | GeistBERT gleich | immer der häufigste Wert |
|---|---:|---:|---:|
| lernzielniveau | 89 % | 76 % | 33 % |
| repraesentation | 91 % | 82 % | 46 % |
| weltbezug | 79 % | 76 % | 44 % |
| ansatz | 84 % | 73 % | 51 % |
| vorwissen | 95 % | 91 % | 62 % |
| anleitung | 92 % | 93 % | 91 % |

Der Anleitungsgrad ist fast immer „geleitet“, der hohe Wert sagt deshalb wenig. Die Zahlen beschreiben nur den Stand, sie dienen nicht der Auswahl.
