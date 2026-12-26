# Methoden und Großformen aus Merkmalen zuordnen (2026-12-25)

Der Messplan samt Einschaltregel stand vor dem Abschlusstest fest (`docs/superpowers/plans/2026-12-25-methodenwahl-aus-merkmalen.md`). Zahlen und Einzelurteile (ohne Texte) liegen in `evaluation/methodenwahl/`, die Skripte in `scripts/methodenwahl/`.

## 1 Ergebnis in Kürze

1. **Methodenwahl:** Eine Tabelle aus Merkmalen verbessert die Pläne. Im einmaligen Blindvergleich an echten WLO-Entwürfen gewann der neue Plan 94-mal, der alte 56-mal (p = 0,002). Sie ist damit nach der vorab festgelegten Regel eingeschaltet.
2. **Großformen:** Die App nennt jetzt neben dem Ablauf drei Großformen mit Gründen. Bei 69 % der 663 WLO-Beispiele mit Großform ist eine tatsächlich verwendete dabei (95-%-Bereich 65 bis 73 %). Immer die drei häufigsten zu nennen, träfe 33 %.
3. **Einfluss der Parameter:** Für die Methode zählt unter den Merkmalen die Sozialform am meisten. Alle anderen lassen sich einzeln fast ohne Verlust weglassen, weil sie sich überlappen.
4. **Synthetische Abläufe:** Welche Methode zu einer echten Stunde passt, lässt sich aus ihnen kaum lernen. Gut nutzbar ist, in welcher Lernphase eine Methode steht.
5. **Grenze:** Die Methode, die im WLO-Beitrag steht, trifft der Plan weiterhin selten (7,0 % vorher, 7,8 % jetzt, Unterschied nicht gesichert).

## 2 Verfahren

Der Wert einer Methode für eine Stunde ist ein Grundgewicht plus die Summe aller Paare aus Stundenmerkmal und Methodenmerkmal, etwa „Sozialform einzeln × Interaktion einzel“ (Softmax-Modell, L2-Strafe 40). Dazu kommt ein Phasenwert: wie viel häufiger als im Mittel die Methode in der Lernphase des Schritts steht. Jeder Beitrag lässt sich nennen. Auch eine neue Methode bekommt über ihre Merkmale einen Wert.

- **Gelernt an:** 3.123 ausgewerteten WLO-Beispielen von 353 Anbietern (Paare) und den 34.689 synthetischen Abläufen (Lernphase, 133 Methoden beobachtet). Die 470 echten Testfälle, Beiträge gleicher Herkunft und Einträge mit KI-Trainingsvorbehalt sind ausgeschlossen.
- **In der Planung:** In Einstiegs-, Schluss- und Hauptschritten ordnet die Summe aus bisherigem Rang und Rang nach Methodenwert die Kandidaten. Ihren Platz behalten genannte und für den Schritt typische Methoden sowie solche, die nicht in die Schrittzeit passen, eine fremde Lernhandlung verlangen, ohne Anlass spezialisiert sind oder die das Ranking aus einem harten Grund zurückstellt (vom Text ausgeschlossen, Passungswarnung, negative Evidenz, fehlender Raum, ungefragte Technik). Sicherungsschritte bleiben unverändert.
- **Voraussetzung:** mindestens drei der sieben Stundenmerkmale, gelesen vom lokalen Modell oder einem Sprachmodell oder von der Lehrkraft gewählt. Sonst plant die App wie vorher.
- **Großformen:** alle 89 Methoden ab Reichweite r3, nach demselben Wert geordnet. Vom Text ausgeschlossene, fachfremde, für die Stufe ungeeignete und am Rahmen scheiternde fallen weg. Die Stundendauer schließt keine aus, der Zeitbedarf steht dabei.
- **Gründe:** Genannt werden bis zu drei Merkmale, die für diese Methode deutlich stärker sprechen als im Mittel für die anderen.
- **Abschalten:** `FMT_METHODENWERTE=aus` am Server.

## 3 Kreuzprüfung an WLO

Anteil der verwendeten Methoden unter den ersten fünf oder zehn von rund 420. Die Falten sind nach Anbieter getrennt, Klammern sind 95-%-Bereiche.

| Modell | alle, erste 5 | alle, erste 10 | Großformen, erste 5 von 89 |
|---|---|---|---|
| immer die häufigsten | 13,3 (10,5–17,0) | 19,0 (15,3–23,7) | 40,9 (33,1–46,8) |
| nur der Ablauf (Kette) | 38,4 (33,5–46,1) | 47,6 (42,6–54,5) | 67,0 (62,7–70,9) |
| **Merkmal × Merkmal** | **50,6 (46,3–57,3)** | **61,3 (57,4–66,9)** | **76,3 (71,8–79,4)** |
| Merkmal × einzelne Methode | 50,4 (46,0–57,0) | 60,6 (56,2–66,1) | 75,9 (72,0–79,1) |

Die erklärbare Fassung ist also so gut wie eine eigene Tabelle je Methode.

**Einfluss der Parameter.** Ohne dieses Merkmal bleiben unter den ersten fünf (voll: 50,6 %):

| weggelassen | Anteil | weggelassen | Anteil |
|---|---:|---|---:|
| alle sieben Stundenmerkmale | 44,6 | Fachbereich | 50,1 |
| Sozialform | 47,5 | Zielart | 50,3 |
| Kette | 49,6 | Produkt | 50,4 |
| Lernhandlung | 49,6 | Ausgangspunkt | 50,5 |
| Hauptarbeitsform | 49,7 | Planungsprofil | 50,5 |
| Bildungsstufe | 49,9 | Vorlauf | 50,6 |
| Arbeitsgegenstand | 50,0 | Funktion | 50,7 |

Weglassen unterschätzt überlappende Merkmale (siehe `2026-12-25-einflussanalyse.md`). Die Bereiche der einzelnen Zeilen überlappen sich, die Reihenfolge ist deshalb nur ein Hinweis.

**Synthetisch gegen echt.** Innerhalb der synthetischen Abläufe erreicht das Modell 51,4 %, auf WLO übertragen nur 14,2 %; umgekehrt 12,3 %.

## 4 Blindvergleiche der Pläne

Sonnet 5.6 sah je Szenario beide Pläne ohne Kennzeichnung in zufälliger Reihenfolge, nur Fälle mit geändertem Plan.

| Runde | Fälle | neu | alt | p |
|---|---|---:|---:|---:|
| Entwicklung 1, erste Fassung | 100 API-Szenarien | 56 | 44 | 0,27 |
| Entwicklung 2, mit Phasenwert | 120 weitere | 65 | 55 | 0,41 |
| Entwicklung 3, mit festen Plätzen | 143 geänderte | 90 | 52 | 0,002 |
| **Abschluss, einmalig** | 150 WLO-Entwürfe | **94** | **56** | **0,002** |

- Nach Runde 2 zeigte sich die Ursache der Verluste: zu lange Methoden drückten spätere Schritte zusammen (Gruppenpuzzle 0:11), und unpassende verdrängten bewährte (Lösungsbeispiele 1:6). Daraus entstanden die festen Plätze in Abschnitt 2. In Runde 3 kommen Szenarien der Runden 1 und 2 erneut vor.
- Im Abschluss las GeistBERT die Merkmale, wie in der App. Alle drei Teilsätze zeigen in dieselbe Richtung (Prüfsatz 23:15, Frischsatz 35:18, WLO-Grundsatz 36:23). Insgesamt ändert sich der Plan bei 365 von 470 Entwürfen.
- **Nach dem Abschluss geändert:** Aus der Code-Prüfung kamen die harten Gründe des Rankings als weitere feste Plätze dazu, und PR 118 änderte die Kettenwahl. Bei 125 der 150 beurteilten Fälle ist der neue Plan gleich geblieben; dort steht es 79:46 (p = 0,004). Die übrigen 25 wurden nicht neu beurteilt.
- Methoden-Gold (259 Schritte, ausgelieferter Stand): akzeptabel 61,4 → 64,1 %, ungeeignet 2,7 → 1,5 %. Der Satz diente schon der Auswahl und ist kein unabhängiger Beleg.

## 5 Großformen

- **Treffer in der App** (Tabelle je Falte ohne den eigenen Anbieter): 69,4 % von 663 Beispielen nur mit Merkmalen. Mit Text waren es 62,7 % von 209 (Stand vor der Code-Prüfung). Im Ablauf selbst standen Großformen vorher fast nie (0,7 %), weil sie länger dauern als ein Schritt.
- **Blind** an 100 API-Szenarien gegen die drei häufigsten (Exkursion, Stationenlernen, Planspiel): besser 54, schlechter 24, gleich 22 (p < 0,001). Im Mittel passen 1,9 von 3 Vorschlägen, bei den häufigsten 1,4.
- **Schwäche:** Interview und Exkursion kommen häufig, Planspiel eher zu selten.

## 6 Methoden ohne hinterlegte Lernhandlung

18 Methoden haben keine Lernhandlung, darunter Meldekette, Partnerarbeit und Einzelarbeit. Sozialformen sind seit Bericht 4.11 bewusst neutral. In den 770 geprüften Plänen kommt die Meldekette dreimal vor. Gehäuft tritt sie nur auf, wenn Merkmale ohne Text geschickt werden. Es wurde deshalb nichts geändert.

### 6.1 Alltagsmethoden, die nie im Plan standen

Hinweis aus dem Nachbildungstest: „Ergebnissicherung im Plenum“ ist in echten Stunden die häufigste Methode und stand in keinem Plan. Abgestimmt wurde an den 300 Kurzanfragen (Satz q), nicht an dessen Fällen. Die 710 Testfälle blieben unberührt.

**Verlauf der Blindvergleiche** (neu : alt, Bezug ist jeweils der Stand vor PR 124, außer Zeile 3)

| Fassung | Merkmale gelesen | geändert | beurteilt | neu : alt |
|---|---|---:|---:|---:|
| 1 Vier Methoden freigegeben | nein | 34 | 34 | 19 : 15 |
| 2 PR 124: drei Methoden freigegeben, Regel für die Wiederkehr | nein | 42 | 42 | 34 : 8 |
| 3 nur die Lernfunktionen aus Abschnitt 7 (Bezug PR 124) | nein | 5 | 5 | 4 : 1 |
| 4 PR 124 und Lernfunktionen | ja | 121 | 100 | 61 : 39 |
| 5 **Endfassung** | ja | 85 | 85 | **62 : 23** (p < 0,001) |

- **Korrektur an PR 124:** Dessen Vergleich lief ohne gelesene Merkmale. In der App liest das Textmodell sie mit, dann ändert PR 124 rund dreimal so viele Pläne. Zeile 4 zeigt zwei Fehlgriffe: Ergebnissicherung verdrängte im Schritt „Konsolidieren“ die Nummerierten Köpfe (5 gewonnen, 14 verloren), Klassendiskussion diente dem Wissenserwerb (1 zu 7). Vermutungen sammeln brachte nichts (6 zu 7).
- **Endfassung:** Klassendiskussion steht wieder wie zuvor im Katalog. Ergebnissicherung und Vermutungen sammeln werden wieder nur mit Anlass vorgeschlagen, jetzt mit fachlicher statt pauschaler Begründung. Ergebnissicherung gilt dafür als typisch für den Schritt „Ergebnis sichern und Lernstand prüfen“ nach dem Experiment (20 zu 3).
- **Regel für die Wiederkehr in Folgestunden:** Methoden, deren Sequenz nur „massiert“ ist, kommen zuletzt. An ihre Stelle treten meist Abrufquiz, Freier Abruf und Nummerierte Köpfe; Letztere verloren in Zeile 5 in 7 von 8 Fällen.
- **Wie oft steht sie im Plan?** In 25 von 300 Plänen mit gelesenen Merkmalen, 17 ohne. Die frühere Angabe „4 von 300“ galt nur für PR 124 ohne gelesene Merkmale.
- **Warum seltener als in echten Stunden?** Im Schritt „Konsolidieren“ zieht die App Methoden vor, die alle aktivieren oder besser belegt sind (Abrufquiz Grad A, Ergebnissicherung Grad C). In Übungsketten ist sie ausgeschlossen, weil dort Verfahren wiederholt werden und sie laut Katalog Konzepte sichert. Viele Ketten enden mit Reflexion statt mit Sicherung. Das Blindurteil stützt die Zurückhaltung im Schritt „Konsolidieren“.
- **Grenze:** Alle Fassungen wurden am selben Satz ausgewählt und beurteilt. Die Merkmale las dabei ein Sprachmodell, nicht GeistBERT. Eine unabhängige Bestätigung steht aus.
- **Methoden-Gold:** 64,1 → 62,9 % akzeptabel, ungeeignet unverändert 1,5 %. Der Goldsatz vom 17.12. kennt die am 24.12. ergänzten Methoden nicht und wertet sie immer als falsch.

### 6.2 Vorgegebene Kette

Gab der Aufrufer über API oder MCP die Kette vor (`zieltyp`), las der Server den Text nicht mit dem Stundenleser. Ohne Stundenmerkmale griff die Methodenwahl aus Merkmalen dort nicht, in der Web-App schon. Aufgefallen ist das im Nachbildungstest. Seit dem 26.12. liest der Server auch dann. Die vorgegebene Kette bleibt (300 von 300 Plänen), Zielart und Wahrscheinlichkeiten der Lesung bleiben außen vor, angegebene Merkmale gehen vor.

An den 300 Kurzanfragen mit vorgegebener Kette ändern sich 228 Pläne. Blind beurteilt sind 100 davon: 56 neu, 44 alt (p = 0,27). Der Vorteil ist damit nicht gesichert. Übernommen ist die Änderung, damit App, API und MCP bei gleicher Angabe dieselben Methoden wählen.

## 7 Lernfunktionen im Katalog

Verglichen wurde die Lernfunktion laut Katalog mit der Lernphase, in der eine Methode in den synthetischen Abläufen steht. Bei 19 von 54 Methoden mit mindestens 20 Nennungen fehlt eine Funktion mit 30 % oder mehr. Die Phase sagt aber, wann eine Methode vorkommt, nicht immer, was sie bewirkt. Korrigiert ist nur, was auch der Definition im Vokabular oder der Beschreibung der Methode widerspricht.

**Korrigiert (Funktion ergänzt):**

- Transferaufgabe: Problemlösen & Transfer. Die Definition „Wissen auf neuartige Probleme übertragen“ beschreibt sie genau, 78 % der Nennungen.
- Partnerarbeit: Anwendung. Beschreibung „lösen eine klar umrissene Aufgabe gemeinsam“, 48 % der Nennungen.
- Ergebnissicherung im Plenum: Verstehen. Sie führt laut Katalog zu „Konzept gesichert“, stand aber nur unter Konsolidierung.

**Zweifelsfälle, nicht geändert:**

| Methode | im Katalog | in den Abläufen überwiegend | Warum offen |
|---|---|---|---|
| Vorführung mit Rückmeldung | Anwendung, Diagnose | Konsolidierung 91 % | steht am Stundenende, zeigt aber Können |
| Peer-Assessment, Peer-Feedback, Zwei Sterne ein Wunsch | Diagnose, Metakognition | Konsolidierung 40 bis 62 % | Rückmeldung in der Sicherungsphase |
| Museumsgang | Anwendung, Verstehen, Diagnose | Konsolidierung 52 % | „sichert Kernaussagen“, ist aber zuerst Präsentation |
| Kontrastvergleich | Verstehen | Orientierung 63 % | dient dort als Einstieg |
| Ampelabfrage | Diagnose | Metakognition 60 % | Selbsteinschätzung oder Lernstand |
| Lückentext | Konsolidierung | Anwendung 41 %, Verstehen 34 % | uneinheitlich |
| Partnerabgleich, Prüfen mit Checkliste, Kartensortieren | Konsolidierung und andere | Anwendung 34 bis 48 % | begleitet die Anwendung, ist sie nicht |
| Begriffe mit Gesten verankern | Konsolidierung | Konsolidierung 42 %, Erwerb 31 % | beides möglich |
| Blitzlicht | Orientierung, Metakognition, Diagnose | Konsolidierung 44 %, Metakognition 42 % | Reflexion am Stundenende |
| Beobachtungsbogen, Satzmuster, Stilleübung, Silben klatschen | verschieden | Anwendung oder Konsolidierung 38 bis 49 % | begleitende Hilfen oder wenige Nennungen |

## 8 Grenzen

- Alle Etiketten und Urteile stammen von Claude-Modellen, eine Beurteilung durch Menschen fehlt.
- Merkmale und Methoden der WLO-Beispiele kommen aus derselben Lesung. Die Werte der Kreuzprüfung können dadurch zu hoch sein, der Abschlusstest ist davon nicht betroffen.
- Dass eine Methode in einem WLO-Beitrag steht, sagt nichts über ihre Wirkung.
- Anteil der verwendeten Methoden im Plan an 1.674 WLO-Fällen mit Text: 7,0 → 7,8 %, Unterschied −0,2 bis +1,6 Punkte (Stand vor der Code-Prüfung). Die App wählt je Schritt Passendes, nicht das im Beitrag Übliche.

## 9 Nachrechnen

```bash
npx tsx scripts/methodenwahl/merkmale.mts /tmp/merkmale.json
python3 scripts/methodenwahl/trainiere.py pruefen   <eingang> /tmp/merkmale.json evaluation/methodenwahl/kreuzpruefung.json
python3 scripts/methodenwahl/trainiere.py schreiben <eingang> /tmp/merkmale.json data/methodenwerte.json
python3 scripts/methodenwahl/trainiere.py falten    <eingang> /tmp/merkmale.json <ordner>
npx tsx scripts/methodenwahl/messen.mts gold data/methodenwerte.json
npx tsx scripts/methodenwahl/messen.mts wlo <ordner> mit <ausgabe.jsonl> [texte.jsonl]
```

Prüfsummen der Eingangsdaten stehen in `kreuzpruefung.json`. Ausgelieferte Tabelle: SHA-256 `49660e5b3552…`. Merkmale im Abschlusstest: `evaluation/kettenfix/setfit/vorhersagen-v5-geistbert-base-voll-s42.jsonl`.
