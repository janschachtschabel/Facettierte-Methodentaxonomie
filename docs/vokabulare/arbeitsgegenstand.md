# Arbeitsgegenstand der Stunde

Kennung: `arbeitsgegenstand` · Datei: `dist-data/vocabs/arbeitsgegenstand.ttl` · Abruf in der App: `/vocabs/arbeitsgegenstand.ttl`

Woran arbeiten die Lernenden hauptsächlich? Szenario-Merkmal der Stunde (Anfragefeld, Kettenfix 2026-12-17): beschreibt die Hauptarbeit der geplanten Stunde, nicht Methoden. Ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Ablaufkette über eine feste Gewichtstabelle (data/kettenwerte.json). Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten. Fassung 3 (2026-12-17): vierzehn Werte, an allen Methoden und 960 Szenarien auf Abdeckung geprüft (evaluation/arbeitsgegenstand-v3).

| Notation | Bezeichnung | Definition | Abbildungen |
|---|---|---|---|
| `sachinformation` | Sachinformation | Texte, Erklärungen, Vorträge oder Medien dienen nur als Informationsquelle zu einer Sache. |  |
| `werk-medium` | Werk oder Medium | Ein Text, Kunstwerk, Musikstück, Film oder Medienprodukt ist selbst Gegenstand: es wird gedeutet, analysiert oder einstudiert und aufgeführt. |  |
| `quelle-daten` | Quellen oder Daten | Historische Quellen, Daten, Statistiken, Karten oder Primärmaterial werden ausgewertet. |  |
| `fall-problem` | Fall oder Problemsituation | Ein konkreter realer oder simulierter Fall, ein Problem oder eine Handlungssituation (auch im Planspiel oder Rollenspiel), für den die Lernenden eine Lösung, Entscheidung oder Handlung entwickeln; nicht reine Übungsaufgaben. |  |
| `positionen` | Positionen zu einer Streitfrage | Eine strittige Frage mit Positionen, Argumenten und Gegenargumenten, die ausgetauscht und abgewogen werden. |  |
| `versuch` | Versuch | Versuche, Messungen, Beobachtungen oder der Umgang mit Geräten am Gegenstand. |  |
| `ort-umgebung` | Ort oder Umgebung | Ein realer Ort, Betrieb, Lebensraum oder die Umgebung, die vor Ort erkundet wird. |  |
| `aufgaben` | Aufgaben | Übungs-, Rechen- oder Problemaufgaben mit bestimmter Lösung. |  |
| `sprache` | Sprache | Kommunikation in einer (Fremd-)Sprache als Übungsgegenstand. |  |
| `koerper` | Körper | Bewegung, Belastung, Körperwahrnehmung, Bewegungsabläufe. |  |
| `eigenes-produkt` | Eigenes Produkt | Ein Produkt, das die Lernenden selbst herstellen oder gestalten. |  |
| `produkte-anderer` | Arbeiten anderer | Arbeiten von Mitlernenden werden begutachtet oder besprochen. |  |
| `eigenes-erleben` | Eigenes Erleben | Eigene Erfahrungen, Gefühle, Einstellungen und das Miteinander in der Gruppe. |  |
| `eigenes-lernen` | Eigenes Lernen | Der eigene Lernstand, das Vorwissen, Lernstrategien oder der eigene Lern- und Arbeitsprozess. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/metakognition` |

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
