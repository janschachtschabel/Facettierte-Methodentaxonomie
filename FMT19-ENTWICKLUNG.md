# FMT 4.1 – Erweiterungen aus der Clusterprüfung 19

Das Archiv enthält das vollständige Projekt. Die Auswertungsnummer 19 kennzeichnet den Bearbeitungsstand. Die Produkt- und Schemaversionen bleiben unverändert. Ausgangspunkt ist [Stand 18](FMT18-ENTWICKLUNG.md). Die bisherigen Kennungen bleiben erhalten.

## Lokal starten

Das ZIP in ein leeres Verzeichnis entpacken. Im Ordner mit package.json die folgenden Befehle mit Node.js 22 und npm ausführen.

    npm ci
    npm run build
    npm start

Die Testbefehle sind npm test und node scripts/fmt4/projektion.mjs --pruefen. In den Build gehen die kanonischen Profile unter data/fmt4/methoden und ihre eingecheckten Projektionen unter data/bausteine ein. Die App liefert die zusätzlichen Einträge über ihre bisherigen Katalogwege aus. Ein Datenbankimport oder ein Git-Patch ist nicht nötig.

## Welche Struktur wurde ergänzt?

Die Kette `sicherung-vor-anwendung` und das Ablaufmuster `sequence.consolidate_before_practice` modellieren fünf Ereignisse. Zunächst klärt die Lerngruppe die Ausgangsfrage und erarbeitet eine Regel. Sie sichert diese gemeinsam, wendet sie anschließend selbstständig an und gibt zum Schluss einen individuellen Nachweis. Die Reihenfolge unterscheidet den Ablauf von `abgleich-einzelpruefung`, wo die erste Anwendung dem Abgleich vorausgeht. Ein Transfer auf einen veränderten Fall bleibt optional.

| Schritt | Aufgabe | Richtwert |
|---|---|---:|
| sva1 | Ausgangsfrage und Vorwissen klären | 10 % |
| sva2 | Regel aus Beispielen erarbeiten | 25 % |
| sva3 | Regel und Geltungsbereich festhalten | 20 % |
| sva4 | Selbstständig anwenden | 30 % |
| sva5 | Einzeln nachweisen und begründen | 15 % |

Die Kette ist für den Planer aktiviert. Die Gewichte der automatischen Kettenwahl sind unverändert. Zur Prüfung die Kette gezielt auswählen. Die Beispiele B2-04896, B5-00434 und B6-02992 zeigen die gesuchte Reihenfolge. B5-01287 dient als Gegenbeispiel mit späterer Sicherung.

## Entscheidungen zu den elf Entwürfen

Die Nummern entsprechen den Entwürfen aus der Sichtung von 600 Clustern. Die Plan-IDs dienen als Fundstellen für die redaktionelle Prüfung. Eine Übereinstimmung einzelner Merkmale belegt keinen vollständigen Ablauf.

| Entwurf | Eintrag im Projekt | Fachliche Abgrenzung | Beispiel |
|---|---|---|---|
| E01 | `sicherung-vor-anwendung` und zugehöriges Muster | Gemeinsame Regel vor Anwendung | B2-04896 |
| E02 | Großform `input-anwendungs-wechsel` | Zwei Input-Aufgaben-Paare und gemeinsame Auswertung. Ein Zwischenabgleich ist optional. | B7-00706, B7-02729 |
| E03 | `referenz-selbstabgleich` | Erst Eigenversuch, dann Freigabe und Korrektur anhand einer Referenz | B6-00500 |
| E04 | `codierendes-lesen` | Mindestens zwei definierte Codes. Der markierte Text ist selbst das Ergebnis. | B6-03485 |
| E05 | `bild-leitfrage` | Die Frage lenkt bereits die erste Betrachtung. Beim stummen Impuls fehlt sie zunächst. | B1-02046 |
| E06 | `soll-ist-folgerung` | Die Abweichung führt zu einer begründeten Entscheidung. | B4-03726 |
| E07 | Variante von `einzelarbeit-uebung` | Die Wortbank ist eine Aufgabenhilfe, die auch in anderen Methoden vorkommen kann. | B2-04490 |
| E08 | `wenn-dann-planung` | Eine Auslösesituation ist mit einer ausführbaren eigenen Reaktion verknüpft. | B3-02911 |
| E09 | Prinzip `approach.didaktische-reduktion` | Die Komplexität wird unter Erhalt der Kernstruktur reduziert. Keine Bindung an eine bestimmte Kette. | B5-00744 |
| E10 | Ansatz `approach.konzeptwechsel-konflikt` | Eine frühere Vorstellung wird durch einen widersprechenden Befund überprüft und revidiert. | B5-00616 |
| E11 | Ansatz `approach.schrittweise-verhaltensformung` | Ein beobachtbares Verhalten wird selektiv verstärkt und das Kriterium angehoben. Besonders dünne Beleglage. | B4-04709 |

Die Großform ist für mindestens 35 Minuten ausgelegt. Zwei fünfminütige Impulse, zwei zehnminütige Teilaufgaben und fünf Minuten für die gemeinsame Auswertung ergeben eine mögliche Mindestbelegung. Die übrigen Zeitfenster und Gruppengrößen sind ebenfalls Vorschläge.

## Freigabe und Datenstand

Die neuen Methodenprofile und Ansatzeinträge sind Entwürfe. Der technische Status des Musters ermöglicht die Vorschau. Die Vorschläge zu Klasse, Zweck und Handlungsebene sind offen. Die Registerverweise zeigen mögliche Kombinationen, keine zwingenden Beziehungen. Der Katalog enthält jetzt 378 Bausteine einschließlich fünf Hilfen. Von den 373 Methodeneinträgen sind 44 als Großform eingeordnet. Dazu kommen 37 Ketten, 41 Muster und 65 Einträge im Ansatzregister.

Die zugrunde liegenden Unterrichtsverlaufsdaten sind synthetisch. Zur Prüfung der Beispiele stehen die [Originalplanungen](https://huggingface.co/datasets/JanSchachtschabel/synthetic-german-lesson-plans) und [Annotationen](https://huggingface.co/datasets/JanSchachtschabel/synthetic-german-lesson-plan-annotations) zur Verfügung. Die früheren FMT18-Annotationen wurden in diesem Schritt nicht neu klassifiziert. Die Kandidaten dürfen nicht ungeprüft als Trainingslabels übernommen werden.
