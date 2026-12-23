# FMT 4.1 – Auswertung 18

Dieser vollständige Projektstand baut auf dem Quellstand 3001f1709d6375cf0451d0533570654bc75b70a1 und der Erweiterung aus Auswertung 16 auf. 18 ist die Nummer der Auswertung. Die Software und die Datenstrukturen bleiben auf FMT 4.1. Die früheren Notizen in FMT16-ENTWICKLUNG.md beziehen sich ausschließlich auf die Vorgängerversion.

## Integration

Im Projektstamm wie im README beschrieben mit npm ci installieren. npm run build erstellt die Daten, das Web-Frontend und den Server. npm test prüft den Stand. node scripts/fmt4/projektion.mjs --pruefen vergleicht die Profile mit der eingecheckten Projektion. Die fünf zusätzlichen Methodenprofile stehen in data/fmt4/methoden. Änderungen dort mit der Projektion, den Schrittpassungen, dem Materialregister und den Typisierungsvorschlägen synchronisieren. Bei geänderten Ketten auch das Musterregister und die Tests der Planervorlagen aktualisieren.

| Ergänzung nach Stand 16 | Bedeutung und Abgrenzung | Kandidaten im Korpus |
|---|---|---:|
| ablaufkarten | Zeitlich oder logisch abhängige Schritte rekonstruieren. Bei einer Sortierung in Kategorien fehlt diese Abhängigkeit. | 1852 |
| partnerabgleich | Zwei bereits vorhandene Lösungswege vergleichen und eine Abweichung klären. Allgemeine Partnerarbeit reicht nicht. | 1599 |
| revision-zweitversuch | Eine konkrete Rückmeldung in einen zweiten Versuch überführen und die Veränderung prüfen. | 118 |
| parallelgruppen-synthese | Stabile Teams mit Teilfragen. Gefordert ist eine gemeinsame Antwort aus mehreren Beiträgen. | 766 |
| fall-in-etappen | Der gleiche Fall wird mit neuen Informationen erneut beurteilt. Besonders schwach belegt, daher vor Freigabe mit Fallstudie und Case-Based Learning abgleichen. | 9 |
| approach.kontrastbildung | Bewusst variierte Vergleichsfälle, ein entscheidendes Merkmal und eine anschließende Prüfung. | 1038 |
| approach.rueckmeldegestuetzte-revision | Ein Leistungsversuch, kriteriale Rückmeldung und wirksame Überarbeitung. | 1127 |

Die Zahlen zählen heuristische Vorkommensvorschläge einschließlich möglicher Teiltreffer. Bei den sieben Profilen kamen gezielte Merkmalsabfragen zum Einsatz. Vergleiche der Häufigkeiten mit Bestandsprofilen wären dadurch verzerrt. Weitere Hinweise zu Treffern und Fehlzuordnungen stehen in der Stichprobe des Auswertungspakets. Die Zuordnung zu einer eigenen Grundmethode oder einer Variante bleibt eine fachliche Entscheidung.

## Ketten und ihre Muster

- abgleich-einzelpruefung gehört zu sequence.comparison_individual_check. Nach der Orientierung und dem Erwerb oder Verstehen folgen Anwendung, Abgleich und ein eigenständiger Nachweis. Es ist kein neuer Transferfall vorgeschrieben. 1030 Pläne sind funktional kompatibel.
- diagnose-nachsteuerung gehört zu sequence.diagnosis_follow_up. Der Nachweis liegt vor der abschließenden Korrektur. Die Lernenden bearbeiten den diagnostizierten Punkt anschließend erneut. 280 Pläne sind funktional kompatibel.

97 Pläne sind mit beiden kompatibel. Von den 1213 verschiedenen Plänen mit neuem Pfad hatten 567 zuvor keinen kompatiblen Pfad. Funktionale Kompatibilität bedeutet noch keine inhaltlich belegte Durchführung. Die Muster sind technisch aktiv, damit sie im Planer getestet werden können. Ihre Zeitanteile, Gruppengrößen und Facetten sind Entwurfsannahmen. Die beiden neuen Ansätze und alle neuen Methodenprofile sind Entwürfe. Die Verweise zwischen Ansatz und Muster sind Vorschläge zur Kombination. Keine fachliche Freigabe. Die Gewichte der bestehenden Kettenwahl wurden nicht nachtrainiert. Die Profile können gezielt aufgerufen werden. Der Stand ist für Prüfung im Entwicklungszweig vorgesehen.

## Gesamtstand seit der ursprünglichen FMT

36 Funktionsketten, 40 Muster, 62 Registereinträge zu Ansätzen und verwandten Arten sowie 372 Methoden-, Großform- oder Hilfsprofile. Darunter sind seit der Ausgangsfassung 3 Ketten, 3 Muster, 3 Ansätze, 6 Methoden und 3 Großformen hinzugekommen. Die Zuordnungsschlüssel für den Austausch sind art:id, da unterschiedliche Register dieselbe lokale ID verwenden können. Die passenden Tabellen heißen fmt18_register, fmt18_elemente, fmt18_pfade, fmt18_gruppen und fmt18_facetten.

## Vor einer Freigabe

An den Originalen vor allem die individuelle Zurechenbarkeit, die tatsächliche Nutzung einer Rückmeldung, die zeitliche Freigabe zusätzlicher Informationen und die Synthese der Teilbeiträge prüfen. Die Analyse verwendet synthetische Daten und erlaubt keine Aussagen über Wirksamkeit oder Einsatzhäufigkeit in realen Schulen. Gruppennamen, Vorschlagslisten und Katalogtreffer sind keine Goldlabels. Angaben zum Ablauf und zum Vorgehen der Lehrkraft können im Szenario fehlen.
