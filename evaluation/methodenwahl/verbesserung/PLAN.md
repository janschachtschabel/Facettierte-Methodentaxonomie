# Methodenwahl verbessern: Messplan (31.12.2026)

Auftrag Jan (31.12.2026, 10:44 und 10:47): Die Methodenwahl soll in Richtung 90 % treffen. Darin enthalten:
- Fehleranalyse der Nichttreffer,
- Merkmale je Phase integrieren,
- ein Lernverfahren mit Wechselwirkungen, ohne hohe LLM-Kosten,
- prüfen, ob Merkmale der Binnendifferenzierung in der Eingabe direkt erkannt und verarbeitet werden.

Ausdrücklich nicht gewollt: „llm sollen die vorschläge nicht bewerten“. Kein Schritt hier ruft ein Sprachmodell auf.

Grundlage ist main d3122b03. Die ausgelieferte Methodentabelle ist abl+wlo (`data/methodenwerte.json`, `elementgewichte.json`).

## Was die bisher gemeldeten Zahlen messen

68,1 % (WLO) und 65,6 % (D2) aus `evaluation/methodenwahl/nachbewertung/messung-nachbewertung.json` gehören zu dieser Messung:
- Je Fall der Anteil der im Beitrag verwendeten Einzelmethoden unter den ersten fünf einer Rangfolge.
- Die Rangfolge umfasst alle Methoden, geordnet nach Methodenwert und Elementteil der ganzen Stunde.
- Fünf Falten nach Anbieter.

Diese Rangfolge zeigt die App nicht. Sie plant je Kettenschritt: Regeln und Filter liefern Kandidaten, Methodenwert und Phasenwert ordnen sie (`nachMethodenwert`), und je Schritt wird eine Methode gewählt. Gezeigt wird die Rangfolge der Stunde nur für Großformen (drei Vorschläge neben dem Plan). Am 25.12. standen 7,0 bis 7,8 % der verwendeten Methoden im Plan (`docs/qualitaet/2026-12-25-methodenwahl-aus-merkmalen.md`). Die Fehleranalyse misst deshalb beide Ebenen.

## A. Fehleranalyse der Nichttreffer (nur Zählungen)

**Eingang:**
- Die fünf Faltentabellen abl+wlo (`einfluss_nb.py falten`). Jede ist ohne die WLO-Fälle ihrer Falte gelernt, mit allen Trainingsabläufen, wie in `messen_nb.py`.
- Die WLO-Fälle mit Merkmalen aus den Lesungen.
- Für die Planebene die WLO-Texte; sie liegen nicht im Repo.

**A1 Rangebene,** gleiche Rangfolge wie die gemeldeten Zahlen, in TypeScript mit den App-Funktionen (`methodenwert` und `elementteil`, wie `scripts/einfluss/alle_merkmale_app.mts`):
- Je verwendeter Einzelmethode der Platz: 1, 2–5, 6–10, 11–20, 21–50, später, fehlt.
- Treffer unter 1, unter 5 und unter 10, als Anteil je Fall wie bisher.
- Für jede verwendete Methode, die nicht unter den ersten fünf steht, genau eine Ursache, in dieser Reihenfolge geprüft:
  1. Methode ist im Katalog Großform oder Hilfe.
  2. Die Tabelle hat für sie keinen eigenen Grundwert (sie kam beim Lernen nicht vor).
  3. Selten: unter 20 Lernfälle, gezählt in Abläufen mit Urteil 2 und WLO-Fällen.
  4. Platz 6–10.
  5. Platz 11–20.
  6. Später.
- Zusätzlich je Nichttreffer: Steht unter den ersten fünf eine andere Methode, die das Urteil der Nachbewertung als „passt gut“ (2) führt?
- Frei benannte Methoden ohne Kennung zählen hier nicht. Die Fälle führen nur zugeordnete Kennungen; ihr Anteil wird aus den Lesungen gezählt, soweit sie ihn tragen.
- Ausgewertet wird an WLO gesamt und an der D2-Teilmenge.

**A2 Planebene:**
- Die App plant jeden WLO-Fall mit seiner Faltentabelle, mit Text und Merkmalen und Kette aus der Lesung (`scripts/methodenwahl/messen.mts wlo`, erweitert um die Schritte des Plans).
- Gezählt wird der Anteil verwendeter Methoden: im Plan, unter den Alternativen eines Schritts, sonst nicht da.
- Für „nicht da“ nachgerechnet aus Katalog und Anfrage, ohne Eingriff in die App:
  - Keine Lernfunktion der Methode passt zu einem Schritt der Kette.
  - Mindestdauer über der Stundenzeit.
  - Gruppengröße außerhalb der Spanne.
  - Raumbedarf.
  - Sonstiges (Rest).

Das sind Hinweise auf den Filter, keine Gewissheit. Die Bedingungen der App sind mehr und hängen voneinander ab.

## B. Merkmale je Phase

Heute nutzt die Wahl je Schritt nur die Lernfunktion (Phasenwert) und das Schrittprofil. Sozialform und Arbeitsform gelten für die ganze Stunde.

**Messort:** Nur die Abläufe haben Phasen mit Urteilen je Phase. Die WLO-Fälle tragen ein Urteil für die ganze Stunde. B und C werden deshalb an den Phasen der 6.863 zurückgehaltenen Abläufe gemessen (nur Messung), gelernt an den Phasen der Trainingsabläufe.

**Maße:** Je Phase mit mindestens einer Methode mit Urteil 2 und mehr als drei Kandidaten. Die Kandidaten sind die beurteilten Methoden der Phase ohne die Kontrollmethode.
- Anteil der Methoden mit Urteil 2 unter den ersten drei, wie der Phasenwert in `messen_nb.py`.
- Treffer unter 1: Die erste Methode hat Urteil 2.

Bereich: 2.000 Ziehungen über Abläufe.

**Grundwert:**
- Stundenwert (Methodenwert und Elementteil der ausgelieferten Tabelle, aus der App gerechnet) plus Phasenwert der Lernfunktion der Phase (Funktion des Datensatzes, wie der Kettenschritt in der App).
- Die ausgelieferte Tabelle kennt die Trainingsabläufe. Für das Lernen des Phasenteils dient deshalb als Stundenwert die Tabelle nur aus WLO (`wlo-passt`, ohne Abläufe), sonst lernte der Phasenteil gegen einen geschönten Wert.
- Gemessen wird mit beiden Stundenwerten.

**Phasenteil,** gleiche Form wie die Methodentabelle:
- Gewicht je Phasenangabe × Methodenmerkmal des Katalogs, bilinear, mit L2-Strafe.
- Gelernt als bedingtes Logit über die Kandidaten der Phase: Ziel Urteil 2 voll, 1 halb, Stundenwert und Phasenwert mit je einem gelernten Faktor.
- Erklärbar wie die Tabelle: Jeder Beitrag ist „Angabe der Phase spricht für Merkmal der Methode“.
- Lückenfest: Jede Phase geht ein zweites Mal ohne die neuen Angaben ein.
- Die Strafe wird an einem Fünftel der Trainingsabläufe gewählt (5, 20, 100).

**Varianten:**
- **B0 Grundwert:** ohne Phasenteil.
- **B1 Obergrenze (Orakel):** Phasenangaben sind Funktion und Stelle (erste, mittlere, letzte) und die beurteilten lf, sf und af der Phase.
- **B2 echt, ohne LLM:**
  - Sozialform und Arbeitsform der Phase werden aus Funktion, Stelle und den Merkmalen der Stunde vorhergesagt: multinomiales Logit, gelernt an den Trainingsphasen, lückenfest, alle Köpfe.
  - Die Verteilung geht als Gewicht in den Phasenteil.
  - lf geht nicht ein: Die App kennt die Funktion des Schritts.
- **B-ohne:** Phasenteil nur mit Funktion und Stelle. Das trennt, was die Form des Lernens bringt, von dem, was die Vorhersage bringt.

## C. Wechselwirkungen ohne LLM

- **C1:** Wie B2, dazu Kreuzungen Funktion des Schritts × Kernmerkmal der Stunde (feld=wert der sieben Kernfelder, Zielart und Handlung) als weitere Phasenangaben, in derselben bilinearen Form.
- **C2:** C1 zusammen mit B2 ist die Variante B+C.

Paarweise Kreuzungen aller 85 Köpfe sind zu viele für die Daten. Ohne Glättung gehen sie nicht ein.

## Regel

- Einbau von B oder C in die App, wenn an den zurückgehaltenen Phasen gesichert besser und an keinem gemessenen Satz gesichert schlechter.
- Gemessene Sätze sind die zurückgehaltenen Phasen, zusätzlich die WLO-Stunden auf Rangebene als ganze Stunde: Stundenwert plus Phasenteil, gemittelt über die Schritte der Kette.
- WLO und D2 tragen keine Urteile je Phase. Dort wird nur geprüft, dass nichts schlechter wird. Der Auftrag nannte „an WLO oder D2 gesichert besser“, das ist mit diesen Daten nicht messbar und wird so berichtet.
- Die App-Wirkung (Einflusstabellen) wird erst danach am dann gültigen Stand gerechnet.

## WLO je Phase (Ergänzung 31.12.2026, 11:20, vor dem Lauf)

Auftrag Jan (über den Projektassistenten, 10:56 und 10:57): die WLO-Beiträge je Phase nachbewerten, damit B und C auch an echten Stunden geprüft werden, für alle 3.124 Beiträge mit Nachbewertung.

**Vorprüfung:**
- Die gekürzten Texte (4.000 Zeichen) zeigen bei 196 der 1.675 Messfälle mehrere Phasen.
- Die Volltexte aus `fmt-wlo-praxis/.superpowers/wlo-praxis/texte*.jsonl` zeigen es bei 595, mit zwei Phasen bei 866. Gezählt sind Phasenwörter, Zeitangaben und Verlaufspläne.
- Probe an 30 zufälligen Messfällen (Seed 42): Sonnet und Opus finden bei 18 von 30 einen Ablauf, im Mittel 6 Phasen, und sind sich bei allen 30 einig. Bei 97 % der Phasen nennt der Text eine Methode oder Tätigkeit.
- Hochgerechnet sind das rund 1.000 Messfälle mit Ablauf.
- Kosten der Probe: rund 8.000 Eingabetokens je Text.

**Ablauf:**
1. **Gliedern:** `scripts/methodenwahl/verbesserung/wlo_phasen.py gliedern`, mit Sonnet 5.5, Aufwand low, Volltext bis 40.000 Zeichen.
   - Ausgabe je Phase: Lernfunktion (neun Werte wie bei den Abläufen) und ein kurzer Text nahe am Wortlaut.
   - Höchstens zwölf Phasen; bei mehreren Stunden die erste ausführlich beschriebene.
2. **Eingänge:** `wlo_phasen.py bauen` übernimmt nur Beiträge mit Ablauf und mindestens zwei Phasen.
   - Merkmale und verwendete Methoden je Beitrag kommen aus `faelle-wlo.jsonl`. Verwendete Methoden je Phase sind nicht bekannt, sie gelten für jede Phase.
3. **Kandidaten** mit `kandidaten.mts` wie bei den Abläufen: Sie kommen aus der ausgelieferten Tabelle (Stand d3122b03) mit dem Phasenwert der gegliederten Funktion, dazu eine Kontrolle je Phase.
4. **Urteil** je Phase mit `urteile.py` und derselben Anweisung wie bei den Abläufen (lf, sf, af, ma, „passt“ 0/1/2 je Kandidat).
   - Sonnet 5.5, bis 9 Aufrufe zugleich, Halt bei 99 % des Wochenkontingents, CPU-Last 50.
5. **Probe zuerst:** Schritte 1 bis 4 an denselben 30 Messfällen. Opus 5.5 urteilt blind über dieselben Eingaben.
   - Berichtet werden Übereinstimmung und gewichtetes Kappa je Feld, wie `gegenlesung.py`.
   - Der volle Lauf folgt, wenn die Übereinstimmung bei „passt“ nicht deutlich unter der Gegenlesung der Abläufe liegt.

Die Testfälle (`scripts/wlo-praxis/daten/auswertung-auswahl.csv`, Teil test) werden nicht gelesen. Die Volltexte werden nur für die 3.124 Beiträge der Nachbewertung geöffnet. Alle Texte, Gliederungen und Urteile liegen im privaten Datenordner. Ins Repo kommen nur Zählungen.

**Ergänzung 31.12.2026, 11:25 (vor dem Urteilslauf):**
- Auftrag Jan, 10:57: „für alle … wlo daten“. Dazu kommen die 1.553 offenen Beiträge ohne sicher zugeordnete Methode (`wlo_ohne.py`, gleiche Köpfe und Merkmale wie `bau.py`).
- 792 davon hat die Auswertung vom 25.12. als nicht brauchbar verworfen, meist weil kein Vorgehen beschrieben ist. Sie haben keine Merkmale und damit keinen Stundenwert und werden nicht gegliedert.
- Die übrigen 761 werden gegliedert und beurteilt wie die 3.124.
- Testfälle und Lücken (153) bleiben ungelesen.
- Die Art jedes Beitrags (Stunde, Reihen-Stunde, Aktivität, Reihe, Methode) wird mitgeführt.
- **Hauptsatz** sind Stunden und Reihen-Stunden, dort ist eine Phase ein Teil einer Stunde.
- Reihen, Aktivitäten und Methoden werden nur als eigene Zeilen ausgewiesen, weil bei Reihen eine „Phase“ oft eine ganze Stunde ist.
- Die Regel für den Einbau gilt am Hauptsatz.

**Verwendung in B und C:**
- Die WLO-Phasen kommen als zweiter Messsatz hinzu: Phasen mit Urteil 2 und mehr als drei Kandidaten, Bereich über Anbieter.
- Gelernt wird nicht an WLO.
- Damit gilt die ursprüngliche Regel: Einbau, wenn an WLO-Phasen oder an den zurückgehaltenen Phasen gesichert besser und nirgends gesichert schlechter.
- D2-Beiträge mit Ablauf werden getrennt ausgewiesen.

## Sozial- und Arbeitsform je Schritt (Ergänzung 31.12.2026, 13:00, vor der Rechnung)

Frage Jan (12:54, 12:56): Bringt es mehr, wenn die Sozial- und Arbeitsform einer Phase bekannt ist, und lässt sie sich ohne Sprachmodell gewinnen?

**(a) Lesung aus dem Text ohne Sprachmodell.**
- Regeln auf Wörter der Sozialform: Einzelarbeit, Partnerarbeit, zu zweit, Gruppenarbeit, Kleingruppe, arbeitsteilig, Expertengruppe, Stationen, Lernzirkel, Plenum, Klassengespräch, Unterrichtsgespräch, Sitzkreis.
- Gezählt wird, wie oft eine Eingabe solche Angaben zu einer Phase macht: die Kurzanfrage der zurückgehaltenen Abläufe und die Anfrage der WLO-Beiträge.
- Treffergenauigkeit der Regeln: an den Phasentexten der zurückgehaltenen Abläufe gegen die Sozialform im Urteil der Nachbewertung, als Anteil gleich und je Wert.
- Die Arbeitsform hat zu viele Werte für Wortregeln. Sie wird nur als Obergrenze gemessen.

**(b) Wahl je Schritt, simuliert.** Wie B (`phasen_b.py`, nur Kandidaten der App), dazu je Phase eine Angabe zur Sozialform:
- **b-sf-regel:** Sozialform aus den Regeln auf den Phasentext, nur wo die Regeln etwas finden. Die Quelle ist der Text des Ablaufs, nicht das Urteil. Die Angabe beschreibt aber, was in der Phase geschah, und ist deshalb nur teils unabhängig von der verwendeten Methode.
- **b-sf:** Sozialform aus dem Urteil. Obergrenze, weil sie zum großen Teil die verwendete Methode beschreibt.
- **b-sfaf:** Sozial- und Arbeitsform aus dem Urteil. Obergrenze.
- Gegen B-ohne und B0 gepaart, Bereich über Abläufe.
- **Kennzeichnung:** Gemessen wird an den Phasen mit Angabe und an allen Phasen. Zur Vorhersage aus den Merkmalen der Stunde (B2) wird die Treffergenauigkeit für Sozial- und Arbeitsform mit angegeben.

Ergebnis als Abschnitt in `ERGEBNIS.md`. Für einen Einbau gilt dieselbe Regel wie für B.

## D. Binnendifferenzierung aus der Eingabe (nur Zählungen)

**Texte:**
- 1.600 geschriebene Texte BD (`modellvergleich-lokal/.../DS/erg-text-BD.jsonl`, Etiketten `DS/BD.jsonl`).
- 200 Texte BE (`NM6/texte-be.jsonl`, Etiketten `evaluation/merkmale-texte/lesungen/BE.jsonl`).

Etiketten von Sonnet für die sechs Köpfe, in Werten der App wie `scripts/differenzierung/lesen_messen.mts`. Die Texte bleiben außerhalb des Repos.

**Wege:**
- **D1 Regeln allein,** wie eine Anfrage ohne Lesung:
  - `leseDifferenzierung(text)` gegen das Etikett, je Feld bestätigt und gefunden.
  - `teilgruppenAusText(text)`: Anteil der Texte mit erkannter Teilgruppe, nach Etikett mit oder ohne Unterschied.
  - `frageNachUnterschied(text)`: Anteil mit Rückfrage, und ob sie dort kommt, wo das Etikett Unterschiede nennt, aber keine Teilgruppe erkannt ist.
- **D2 Verarbeitung bei richtiger Lesung:** Die Etiketten gehen als Lesung ein, also das, was ein fehlerfreier Stundenleser liefern würde. Dieselben Zählungen, dazu, ob der Plan der App die Differenzierung trägt: Hilfen je Teilgruppe im angepassten Plan und Rückfrage.
- **D3 mit dem Stundenleser:** Er liegt nicht auf dem Laptop. Die Messung der Workstation steht in `evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md`.

BD diente dem Training des Stundenlesers. Für D1 und D2 spielt das keine Rolle, beide nutzen ihn nicht.

## Ergebnisse

`evaluation/methodenwahl/verbesserung/`: `fehler.json` (A), `phasen.json` (B, C), `differenzierung.json` (D), Bericht `ERGEBNIS.md`. Keine Texte, keine Urteile je Fall.

## Grenzen

- Alle Urteile und Etiketten stammen von Sonnet.
- Die Urteile je Phase bewerten nur die Kandidaten der Phase, die zum Teil aus der App kamen.
- Die Rang- und die Planebene messen verschiedene Dinge. Die Planebene entspricht der Nutzung, die Rangebene der Güte der Tabelle.
