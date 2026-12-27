# Neue Merkmale aus Texten lesen (ab 26.12.2026)

Ziel: Die neuen Merkmale an Stunden und Abläufen bestimmen, damit GeistBERT sie lernen kann. Zuerst nur ein kleiner Test, die vollständige Beschriftung folgt, wenn
feststeht, welche Merkmale bleiben (Auswahl: `evaluation/merkmale-elemente`).

| Datei | Inhalt |
|---|---|
| `bau.py` | macht aus dem Merkmalskatalog die Aufträge; `lies_kurz` übersetzt die Kurzform der Antwort |
| `T1` bis `T5`, `-AUFTRAG.md` | 93 Merkmale der Textseite, die GeistBERT noch nicht liest, Antwort als JSON |
| `T1` bis `T5`, `-kurz-AUFTRAG.md` | dieselben Fragen, Antwort in Kurzform (Nummer, Buchstabe, Grundlage) |
| `T1` bis `T5`, `-erlaubt.json` | Merkmale und Werte in der Reihenfolge der Nummern |
| `G1` bis `G3` | endgültige Aufträge für die große Annotation: 59 Merkmale aus `merkmale-elemente/auswahl.json` („text“ ohne die 16, deren Etiketten es schon gibt) |
| `portionen.py` | Reihenfolge der Abläufe: gleich viele je Bildungsstufe, seltene Ketten zuerst |
| `lesetest.json` | Zahlen des kleinen Tests je Merkmal |
| `N1` | Nachtest: Merkmale mit mehreren Werten und zwei schärfere Abgrenzungen |
| `faelle-wlo-weitere.txt` | 515 weitere WLO-Einträge für die neuen Merkmale |
| `faelle-probe.txt` | 200 Fälle: 100 Kurzanfragen aus Abläufen (alle sieben Bildungsbereiche, ohne die Prüffälle des Nachbildungstests), 100 WLO-Stunden |
| `lesungen/` | Antworten ohne Texte |

## Messplan für den kleinen Test (festgelegt vor den Lesungen)

- **Lesungen je Block:** Sonnet lang (S1), Sonnet lang noch einmal (S2), Sonnet in Kurzform (SK, doppelt so viele Texte je Aufruf), Haiku lang (H1).
- **Je Merkmal:** Anteil der Texte mit Angabe, getrennt nach Abläufen und WLO; Übereinstimmung und Kappa für S1/S2 und S1/H1, dazu die Übereinstimmung nur dort, wo beide
  etwas angeben, und dasselbe nur mit Grundlage 2.
- **Kurzform:** Sie wird für die vollständige Beschriftung verwendet, wenn die mittlere Übereinstimmung von SK mit S1 höchstens 2 Prozentpunkte unter der von S2 mit S1 liegt, der
  Anteil gesetzter Merkmale höchstens 2 Prozentpunkte abweicht und höchstens 1 % der Angaben unlesbar ist.
- **Verbrauch:** Tokens je Fall und Merkmal in beiden Formen, daraus die Kosten für alle Fälle.
- **Nachtest (22:05, vor den Lesungen festgelegt):** Im Beispiel am Ende der langen Aufträge standen nur Merkmale mit einem Wert. Haiku ließ deshalb Merkmale mit mehreren Werten fast
  immer weg oder antwortete in falscher Form, auch Sonnet brauchte in Block T1 viele Wiederholungen. Das Beispiel ist berichtigt, und zwei Abgrenzungen (Übertragung, Aktivitätsmodus) sind
  schärfer. Block N enthält nur diese Merkmale und wird an denselben 200 Fällen einmal von Sonnet (S1) und einmal von Haiku (H1) gelesen.
- Kommt ein Merkmal an weniger als 5 % der Texte vor, sagen 200 Fälle über die Verlässlichkeit nichts aus. Solche Merkmale brauchen gezielt geschriebene Texte.

## Ergebnis des kleinen Tests (26.12.2026)

- **Kurzform verworfen.** Sie stimmt im Mittel 10 Punkte seltener mit der langen Antwort überein als eine zweite lange Lesung, setzt deutlich mehr Merkmale, und 7,7 % der Angaben
  waren unlesbar. Sie bräuchte nur etwa 45 % der Tokens.
- **Berichtigtes Beispiel wirkt.** Mit einem Merkmal mit mehreren Werten im Beispiel hatte Sonnet keinen Verstoß mehr (vorher bis zu 66 von 200 Fällen wiederholt), Haiku 14.
- **Gleicher Wert, wenn beide etwas angeben,** ist zwischen Sonnet und Haiku meist häufig (80 bis 100 %). Uneins sind sie darüber, ob der Text genug sagt. Haiku setzt mehr.
  Fürs Training zählen nur gesetzte Merkmale, ein fehlender Wert wird nicht gelernt.
- Welche Merkmale bleiben, steht mit Begründung in `evaluation/merkmale-elemente/LESETEST.md`.

## Große Annotation (Plan vom 26.12.2026, 22:15)

Freigegeben von Jan am 26.12.2026 um 21:53 („setze es wie vorgeschlagen um“), Kosten von bis zu 55 % eines Wochenkontingents waren ihm genannt.

1. **Echte Stunden und geschriebene Anfragen:** alle 2.712 Trainingsfälle, G1 bis G3 mit Sonnet 5.6, 15 Texte je Aufruf. Die 710 Testfälle bleiben draußen.
2. **Haiku** liest 1.400 dieser Fälle mit denselben Aufträgen (die 400 Entwicklungsfälle und die 1.000 aus Teil B der Parameterlisten). Das zeigt die Verlässlichkeit
   seltener Merkmale und erlaubt, Gewichte an zwei Lesern zu lernen. Es ersetzt die noch offenen Lesungen mit den alten Fragen.
3. **Weitere echte Texte:** 515 brauchbare WLO-Einträge zu einzelnen Stunden, die nicht im Training sind (228, weil zwei Lesungen bei der Kette oder zentralen Merkmalen abwichen, 287 ohne
   passende Kette). Sie lernen nur die neuen Merkmale, Kette und alte Merkmale bleiben leer. Nicht dabei: 1.228 Unterrichtsreihen und 82 Methodenbeschreibungen (die Merkmale
   beschreiben eine Stunde), 32 mit unpassendem Text, 125 mit Bezug zum Testsatz und 18 mit KI-Vorbehalt.
4. **Abläufe, Trainingsteil:** alle 27.826, soweit das Kontingent reicht (Jan, 26.12., 22:19). Der erste Plan waren 14.000 zufällige. Reihenfolge aus `portionen.py`.
5. **Abläufe, Auswahl- und Testteil:** alle 6.863 mit denselben Aufträgen, getrennt abgelegt, nie im Training.

**Warum nicht zufällig?** Der Bestand hat 206 Verbindungen aus Bildungsstufe und Kette. Bei 14.000 zufällig gezogenen Abläufen fehlten im Mittel 14 davon ganz, und nur 114 hätten
20 oder alle ihre Fälle. In der neuen Reihenfolge enthält schon die erste Portion jede Verbindung, und ab der vierten haben alle 206 wenigstens 20 oder alle ihre Fälle. Jede Portion hat gleich
viele Fälle je Bildungsstufe. Seltene Verbindungen sind dadurch vorn zu häufig. Wird vor dem Ende ausgewertet, stellt `gewichte()` die wahren Anteile wieder her.

**Aufteilung der Abläufe.** Sie ist nach Bildungsstufen schon fast gleichmäßig und bleibt, damit Vergleiche mit dem veröffentlichten Modell gültig sind. Gezählt mit den Daten der
Einflussanalyse; 46 Testfälle sind dort nicht gekennzeichnet und stehen in dieser Tabelle noch beim Training.

| Teil | B1 | B2 | B3 | B4 | B5 | B6 | B7 | zusammen |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Training | 4.021 | 3.942 | 3.981 | 3.961 | 3.976 | 3.988 | 4.003 | 27.872 |
| Auswahl | 472 | 515 | 490 | 488 | 488 | 502 | 467 | 3.422 |
| Test | 484 | 500 | 488 | 502 | 482 | 470 | 469 | 3.395 |

Der Anteil jeder Kette weicht in keinem Teil um mehr als 0,7 Punkte vom Gesamtbestand ab. Im Auswahlteil fehlt die Kette Prüfungsvorbereitung (30 Abläufe im ganzen Bestand).

Erwarteter Verbrauch: rund 2.100 Tokens je Fall. Am 26.12. ließen sich mindestens 3,5 Mio. Sonnet-Tokens je Prozentpunkt des Wochenkontingents messen. Höchstens nötig sind also etwa
2 Punkte für die echten Stunden samt der 515 weiteren, 17 für den Trainingsteil und 4 für Auswahl und Test, zusammen 23.

### Stand: echte Stunden und geschriebene Anfragen (26.12.2026)

2.712 Fälle, G1 bis G3 mit Sonnet, 2 Verstöße, 1.824 Tokens je Fall. Lesungen `GE-G1` bis `GE-G3`. Dazu die 515 weiteren WLO-Stunden (`GW-G1` bis `GW-G3`, 1 Verstoß).

- Am häufigsten genannt: Facharbeitsweise (92 %), Anlass (91 %), Stoffumfang (89 %), Kompetenzbereich (85 %), Material (78 %).
- Selten genannt: Sicherung (4,5 %), Rückmeldeform (5,5 %), Unterstützung (6,8 %), Beurteilung (7,7 %), Vorliebe (8,1 %). Hier entscheiden die Abläufe und die Lesung von Haiku, ob
  GeistBERT sie lernen kann.
- Nie gewählt: „vergleich-dann-einzeln“ (Sicherung), „keine“ (Rückmeldung), „zufall“ und „frei“ (Gruppenbildung), „keiner“ (Aufhänger), „freispiel“ (Spielform).

### Stand: Abläufe (27.12.2026)

Alle 27.826 Abläufe des Trainingsteils und die 6.863 aus Auswahl und Test sind gelesen (Sonnet, G1 bis G3), 46 und 14 Verstöße, 67,2 Mio. Tokens. Die Etiketten der Abläufe liegen
nicht im Repo. Häufigkeiten: `haeufigkeit-neue-merkmale.json`, Trainingspakete: `bericht-neue-merkmale.json`, `bericht-neue-merkmale-maske.json` und `paket-sha256.txt`.

Von 352 Werten (mit „keine-angabe“) kommen 23 in weniger als 100 Trainingsfällen vor, sechs davon höchstens zwanzigmal: Aufhänger „keiner“ (3), Gruppenbildung „zufall“ (1) und
„frei“ (12), Bewegung „aufstellen“ (10), Rückmeldung „keine“ (7), Unterstützung „gering“ (20). Dafür schreiben wir keine eigenen Texte: „keiner“, „keine“ und
„gering“ heißen, dass nichts Besonderes geplant ist, die anderen drei liest das Sprachmodell oder später ein festes Muster („auslosen“, „frei wählen“, „stellen sich auf“). Ob ein Merkmal ohne Sprachmodell gelesen werden
darf, entscheidet weiter die Regel aus `AUFTRAG-GPU-ALLES.md`.

Alle Lesungen sind Urteile eines Sprachmodells, nicht von Menschen geprüft.

Haiku hat 1.400 dieser Fälle ebenso gelesen (`GH-G1` bis `GH-G3`). Wie verlässlich es liest und was die neuen Merkmale bei Kette und Ansatz bringen, steht in `KETTE-UND-ANSATZ.md`.

## Binnendifferenzierung: sechs Merkmale mit geschriebenen Texten (Plan vom 27.12.2026, vor den Lesungen)

Etwa 90 % der Anfragen sagen nichts über Unterschiede in der Gruppe. Damit GeistBERT die sechs Merkmale trotzdem lernt, bekommt es geschriebene Texte dazu (Freigabe wie oben).

| Datei | Inhalt |
|---|---|
| `differenzierung.py` | zieht zu vorhandenen Texten Vorgaben, alle Werte etwa gleich oft, höchstens drei Merkmale je Text |
| `DS-AUFTRAG.md` | Schreibauftrag: neue Fassung des Textes, die das Vorgegebene in Alltagssprache sagt |
| `D1-AUFTRAG.md` | Leseauftrag für die sechs Merkmale |

1. **Schreiben** (Sonnet): `BD`, 1.600 Texte fürs Training aus 1.000 Trainingsabläufen (gleich viele je Bildungsstufe) und 600 WLO-Trainingsstunden, die nicht im Entwicklungssatz sind. `BE`, 200
   Texte aus dem Auswahlteil der Abläufe, nur zum Messen.
2. **Lesen** (Sonnet, eigener Aufruf ohne Vorgabe): BD, BE, alle 3.227 echten Trainingsstunden und 4.000 Trainingsabläufe (2.000 zufällig, 2.000 mit Wörtern wie „Niveau“, „Förder“, „leistungs“,
   „heterogen“, „Differenzier“). Etikett ist die Lesung, nicht die Vorgabe. Die übrigen Abläufe bleiben bei diesen Merkmalen ohne Etikett.
3. **Prüfung der Texte:** Anteil der vorgegebenen Werte, die die Lesung nennt, und Anteil der gelesenen Merkmale ohne Vorgabe. Bei „ganze-klasse“ und „nur-thema“ soll die Lesung keinen
   Unterschied nennen. Findet sie weniger als 70 % der Vorgaben, wird der Schreibauftrag geändert, bevor weitere Texte entstehen. Dafür zuerst nur 100 Texte schreiben und lesen.
4. **Haiku** liest BE und die 400 Entwicklungsfälle, damit GeistBERT einen Vergleich hat. Dazu kommt die feste Erkennung der App (`packages/fmt-core/src/lerngruppe.ts`).
5. **Regel:** Ein Merkmal darf ohne Sprachmodell gelesen werden, wenn an BE mindestens 70 % der behaupteten Werte bestätigt sind und an den Entwicklungsfällen ebenso, sofern dort mindestens
   20 Angaben vorliegen. Geschriebene Texte sind leichter als echte. Ergebnisse an BE und an echten Stunden stehen deshalb immer getrennt.

**Schreibprobe (27.12.2026, 100 Texte).** Die Lesung nennt 270 von 271 vorgegebenen Werten, die Schwelle von 70 % ist erreicht. Bei „nur-thema“ las sie nie einen Unterschied (10 Texte), bei
„ganze-klasse“ einmal (4 Texte). 26 % der gelesenen Merkmale waren nicht vorgegeben. In den zehn angesehenen Beispielen folgen sie meist aus dem Text, etwa „wählt selbst, ob er die Anleitung in
einfachem Deutsch nimmt“ und Zuweisung durch die Lernenden. Die Texte sagen das Vorgegebene aber sehr deutlich, meist in einem eigenen Satz. Echte Anfragen sind knapper. Ab Text 101 und in
ganz `BE` ist deshalb etwa die Hälfte kurz (Feld `form`).

**Erste Lesung aller Texte (27.12.2026, `GD-E-1`, `HD-1`, `BE-1`, `HBE-1`) und berichtigter Auftrag.** Die Vorgaben fand die Lesung zu 98 % (BD ab Text 101, kurz und normal). An zwei Stellen war
der Auftrag zu großzügig. „Gemeinsames Ziel“ stand bei 1.706 von 3.227 echten Stunden, fast immer nur gefolgert. Und in der Gegenprobe „ganze-klasse“ nannte die Lesung in 35 von 96
Texten einen Unterschied, obwohl die Aussage für alle galt (ohne Leistung, Interesse und Alter, dort ist die Aussage über die Klasse selbst ein Unterschied). GeistBERT hätte beides gelernt.
`D1` grenzt jetzt fünf Merkmale schärfer ab, und alle D1-Texte werden neu gelesen (`GD-E`, `GD-A`, `HD`, `BD`, `BE`, `HBE`). Festgelegt vor der zweiten Lesung: Der Auftrag gilt, wenn bei „ganze-klasse“ höchstens
20 % dieser Texte einen Unterschied bekommen, „gemeinsam“ bei höchstens 10 % der echten Stunden steht und weiter mindestens 90 % der Vorgaben gefunden werden.

`GD-A` umfasst 2.607 statt 4.000 Abläufe: Nur 652 von 27.826 enthalten eines der Wörter.

**Zweite Lesung (27.12.2026).** Alle drei Grenzen hält der Auftrag, in der Probe und an allen Texten: Bei „ganze-klasse“ nennt die Lesung noch in 5 von 96 Texten einen Unterschied (vorher 36), „gemeinsam“ steht
bei 19 von 3.227 echten Stunden (vorher 1.706), und 98 % der Vorgaben werden gefunden. Haiku findet an `BE` 92 bis 94 %. Am schwächsten bleibt die Kenntnis des Lernstands (Sonnet 88 bis
94 %, Haiku 62 bis 76 %). Mindestens eines der sechs Merkmale nennen 788 der 3.227 echten Stunden.

Die Pakete haben jetzt 32.653 Trainingsfälle und 85 Merkmale. Unter den 400 Entwicklungsfällen haben nur „Was verschieden ist“ (106) und „Wer teilt zu“ (43) mindestens 20 Angaben. Für die übrigen vier Merkmale
gibt es also keine Prüfung an echten Stunden. Sie werden deshalb ohne Sprachmodell nur als Vorschlag mit Rückfrage gezeigt, auch wenn sie an `BE` die 70 % erreichen.
