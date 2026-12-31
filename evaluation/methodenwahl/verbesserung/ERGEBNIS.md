# Methodenwahl verbessern: Ergebnisse (31.12.2026)

Messplan: [PLAN.md](PLAN.md). Nur Zählungen.

## A. Fehleranalyse der Nichttreffer

Zahlen: `fehler.json`. Skripte: `werte_je_fall.mts`, `fehler_rang.py`, `plan_faelle.py`, `plan_umordnen.mts`.

### A1. Rangfolge der Einzelmethoden zur Stunde

Gemessen an den WLO-Beiträgen mit verwendeter Einzelmethode. Jeder Beitrag ist mit der Tabelle der Falte gerechnet, die ihn nicht kennt (fünf Falten nach Anbieter).

| | Beiträge | Platz 1 | unter 5 | unter 10 |
|---|---:|---:|---:|---:|
| WLO | 1.572 | 30,3 % | 64,8 % | 76,9 % |
| Prüffälle (D2) | 302 | 28,3 % | 62,4 % | 74,6 % |
| WLO, ausgelieferte Tabelle (kennt die Beiträge) | 1.572 | 33,2 % | 68,2 % | 81,4 % |

Die 912 Nichttreffer bei WLO verteilen sich so:

| Ursache | Nichttreffer |
|---|---:|
| Platz 6 bis 10 | 287 |
| Platz 11 bis 20 | 236 |
| Platz 21 bis 50 | 212 |
| Platz über 50 | 94 |
| seltene Methode (unter 20 Lernfälle) | 83 |

- Bei 745 der 912 Nichttreffer (82 %) steht unter den ersten 5 eine andere Methode, die Sonnet als „passt gut“ beurteilt hat.
- Nicht gewertet sind 220 verwendete Großformen (eigene Liste) und 27 verwendete Methoden, die nicht unter den wählbaren Methoden stehen.

### A2. Treffer im Plan der App

> **Berichtigung (31.12., nach der Schrittwahl-Messung):** Diese Messung lief ohne Methodenwerte.
> - Die Stundenmerkmale standen in den Fällen nur unter `merkmale` oder als Listen. Die App braucht mindestens drei als einzelnen Wert, sonst ordnet sie ohne Methodenwerte.
> - Mit richtigen Eingängen steht die verwendete Einzelmethode bei heute in 6,3 % der Pläne, bei der Schrittwahl v3 in 8,7 % (`../schrittwahl/ERGEBNIS.md`).
> - Die Gegenproben unten zeigen weiterhin, wie viel eine Umordnung höchstens bringt. Sie sind aber ebenfalls ohne Methodenwerte gerechnet.

- Gemessen mit `messen.mts wlo`, Tabellen der Falten und denselben Merkmalen.
- Werte, die die App als Anfrage ablehnt, sind entfernt; die Zählung steht in `fehler.json`.
- Gezählt ist der Anteil der verwendeten Einzelmethoden, die im fertigen Plan stehen. Es sind 1.578 Beiträge mit 2.364 verwendeten Einzelmethoden.

| Wahl je Schritt | im Plan | verschiedene Methoden in allen Plänen |
|---|---:|---:|
| App, wie ausgeliefert | 4,9 % | 109 |
| Kandidaten der Regeln nur nach dem Stundenwert geordnet | 17,9 % | 151 |
| Rangsumme mit doppeltem Gewicht des Wertplatzes | 11,8 % | 141 |

- Die beiden Gegenproben ordnen in allen Schritten über `messHaken.umordnen`, ohne feste Plätze.
- In 45 % der Schritte steht eine verwendete Methode unter den Kandidaten der Regeln. Mehr kann eine Umordnung nicht erreichen.
- Der Plan hat im Median 4 Schritte.
- Bei der App stehen Blitzanwendung, Partnerarbeit und stummer Impuls je in rund einem Drittel der Pläne.

**Folgerung:**
- Die Rangfolge trifft oft, im Plan kommt davon wenig an.
- Der Hebel liegt in der Wahl je Schritt in `zuordnung.ts`: Rangsumme mit dem Regelplatz und `werteFest`. Mit weiteren Merkmalen der Stunde ist dort wenig zu holen.

## B und C. Merkmale je Phase und Wechselwirkungen

Zahlen: `phasen.json`. Skript: `phasen_b.py`.

**Aufbau:**
- Gelernt an 80.000 Phasen der Trainingsabläufe, gemessen an den Phasen der 6.860 zurückgehaltenen Abläufe.
- Gezählt sind Phasen mit mindestens einem Urteil 2 und mehr als drei Kandidaten.
- Der Stundenwert kommt aus der Tabelle wlo-passt (ohne die Abläufe) oder aus der ausgelieferten Tabelle (data).
- Der Bereich ist eine Ziehung über Abläufe.

**Kandidaten:** die ersten 8 Methoden der App nach Stunden-, Phasenwert und Elementteil aus dem ganzen Katalog (`kandidaten.mts`), ohne die im Ablauf verwendeten Methoden und ohne die Kontrollmethode. Es sind nicht die Kandidaten der Regeln eines Schritts. Das sind 33.671 Phasen.

| Variante | Stundenwert data: unter 3 | erster passt gut | Stundenwert wlo-passt: unter 3 | erster passt gut |
|---|---:|---:|---:|---:|
| B0: Stundenwert und Phasenwert der Tabelle | 75,5 % | 50,8 % | 69,3 % | 43,8 % |
| B-ohne: dazu Lernfunktion und Stelle × Methodenmerkmal | 86,5 % (+11,1) | 62,1 % (+11,3) | 86,0 % (+16,8) | 61,6 % (+17,8) |
| B2: dazu vorhergesagte Sozial- und Arbeitsform | 87,7 % (+12,2) | 64,1 % (+13,4) | 87,4 % (+18,1) | 63,8 % (+19,9) |
| C1: Lernfunktion × Kernmerkmal der Stunde × Methodenmerkmal | 88,5 % (+13,0) | 65,3 % (+14,5) | 88,2 % (+19,0) | 65,2 % (+21,4) |
| B1 (Orakel): lf, sf, af aus dem Urteil | 92,8 % (+17,4) | 74,2 % (+23,4) | 92,6 % (+23,3) | 73,2 % (+29,4) |

- Alle Zuwächse gegen B0 sind gesichert. Der Bereich ist höchstens ±0,6 Punkte.
- Mit den verwendeten Methoden unter den Kandidaten (55.240 Phasen) liegen die Zuwächse noch höher, für B-ohne bei +20 bis +23 Punkten unter 3.
- λ liegt bei allen Varianten mit Lernteil am unteren Rand des Gitters (10⁻⁴, bei C1 10⁻³).

**Folgerung:**
- **Nachtrag 31.12., 16:00:** Im Plan der App ist der Phasenteil gesichert schlechter (`../schrittwahl/ERGEBNIS.md`, Abschnitt Phasenteil). Die Zuwächse unten gelten nur für die Ordnung unter den ersten 8 nach dem Wert, gezählt als „eine gut passende unter 3“.
- Den größten Teil bringt schon der gelernte Teil aus Lernfunktion und Stelle × Methodenmerkmal. Ihn kennt die App je Schritt, ein Sprachmodell braucht er nicht.
- Vorhergesagte Sozial- und Arbeitsform und die Wechselwirkungen mit den Kernmerkmalen (C1) bringen 1 bis 2 Punkte mehr.

### B und C an WLO-Phasen

**Daten:**
- Alle 3.885 WLO-Beiträge mit Merkmalen sind von Sonnet in Phasen gegliedert worden.
- 2.332 davon haben einen Ablauf mit mindestens zwei Phasen. 2.289 sind beurteilt, mit 13.954 Phasen, wie bei den Abläufen.
- Gelernt ist an den Trainingsabläufen, gemessen an den WLO-Phasen. Kandidaten wie oben (die ersten 8 nach dem Wert, plus 2 bei WLO), ohne die verwendeten Methoden: 9.356 Phasen.
- Der Hauptsatz sind Stunden und Stunden aus Reihen: 5.118 Phasen aus 1.076 Beiträgen.
- Mit „falten“ ist der Stundenwert aus der Faltentabelle ohne den Beitrag gerechnet. Das sind 4.985 Phasen, weil die Faltentabelle nur die ausgewerteten Beiträge kennt.

| Variante, Hauptsatz | Stundenwert wlo-passt: unter 3 | data | falten |
|---|---:|---:|---:|
| B0 | 52,7 % | 52,1 % | 52,9 % |
| B-ohne | 62,4 % (+9,7) | 60,5 % (+8,4) | 60,6 % (+7,7) |
| B2 | 62,4 % (+9,7) | 61,5 % (+9,4) | 61,9 % (+9,0) |
| C1 | 62,6 % (+9,9) | 61,2 % (+9,1) | 61,5 % (+8,6) |

- Der gelernte Teil trägt auch an echten Stunden. B-ohne bringt gegen B0 gesichert +8 bis +10 Punkte unter 3.
- B2 und C1 bringen an WLO gegen B-ohne höchstens gut 1 Punkt mehr.
- An WLO liegt die Trefferquote tiefer als an den Abläufen. Ein Grund: Die WLO-Phasen sind aus freiem Text gegliedert, und ihre Methoden sind oft frei benannt.
- Reihen und Aktivitäten stehen getrennt in `phasen-wlo.json`.

**Vorschlag für die App:** B-ohne (`phasenteil-b-ohne.json`, 13 Phasenangaben, β 0,18, γ 0,25).
- Er braucht nur, was die App je Schritt kennt: Lernfunktion und Stelle.
- Der Einbau gehört zu `zuordnung.ts`. Gemessen wird danach wie in der Schrittwahl.

## Sozial- und Arbeitsform je Schritt

Plan: `PLAN.md`, Abschnitt „Sozial- und Arbeitsform je Schritt“. Zahlen: `sozialform.json`, `phasen-wlo.json`. Skripte: `sozialform.py`, `phasen_b.py`.

### (a) Lesung aus dem Text ohne Sprachmodell

| | Anteil |
|---|---:|
| Kurzanfragen der zurückgehaltenen Abläufe mit einer Angabe zur Sozialform (6.863) | 57,8 % |
| Anfragen der WLO-Beiträge mit einer Angabe (3.124) | 41,4 % |
| Phasentexte der zurückgehaltenen Abläufe mit einer Angabe (67.792) | 28,2 % |
| Phasentexte an WLO mit einer Angabe (9.356) | 28,8 % |
| davon gleich der Sozialform im Urteil (19.023 Phasen mit Urteil) | **80,2 %** |

- Die Anfrage nennt eine Sozialform oft für die Stunde und nicht für einen Schritt. Die Zahl oben zählt jede Angabe.
- **Mit Bezug auf eine Phase** (Nachtrag 31.12., 15:00): Phasenwort und Sozialform stehen im selben Satz.

  | | Kurzanfragen (6.863) | WLO-Anfragen (3.124) |
  |---|---:|---:|
  | Sozialform mit einem Zeit- oder Phasenwort im Satz („dann in Partnerarbeit …“, „am Ende im Plenum“) | 26,5 % | 15,7 % |
  | davon mit benannter Phase („Erarbeitung in Gruppen“, „Einstieg im Plenum“) | 2,2 % | 2,1 % |
  | Sozialformen für zwei oder mehr Phasen | 0,3 % | 0,1 % |

  - Die häufigsten Wörter sind „dann“, „am Ende“ und „danach“. Benannte Phasen wie Einstieg, Erarbeitung oder Sicherung kommen selten vor.
  - Eine Zeitangabe ordnet den Satz keinem bestimmten Schritt zu, nur ungefähr einer Stelle.
  - Eine Lesung nach Regeln aus der Anfrage trifft damit nur einen kleinen Teil der Schritte.
- Die Tabelle der Variante b-sf-regel mit den Zeilen `sf=…` liegt als Entwurf in `data/entwurf/phasenteil-sf.json`: β 0,168, γ 0,242, 19 Angaben.
- Genauigkeit je Wert:

  | Wert | gleich |
  |---|---:|
  | Plenum | 88,6 % |
  | einzeln | 88,1 % |
  | arbeitsteilige Gruppen | 85,8 % |
  | gleiche Gruppen | 78,3 % |
  | Partner | 76,4 % |
  | Stationen | 27,6 % |

- Die häufigste Verwechslung ist „Partner statt Plenum“ (1.387-mal). Sie entsteht, wenn der Text Partner nennt, die Phase aber im Plenum endet.
- Die Arbeitsform lässt sich mit Wortregeln nicht lesen. Sie ist nur als Obergrenze gemessen.
- Aus den Merkmalen der Stunde sagt das gelernte Modell die Sozialform der Phase in 69,8 % richtig voraus. Der häufigste Wert allein trifft 47,7 %. Bei der Arbeitsform sind es 60,3 % gegen 25,2 %.

### (b) Wahl je Schritt, simuliert

Phasen-Lernteil wie B-ohne, dazu je Phase eine Angabe zur Sozialform. Nur Kandidaten der App. Gezeigt ist unter 3, mit dem Stundenwert der ausgelieferten Tabelle bei den Abläufen und dem der Faltentabelle bei WLO.

| Variante | Abläufe, alle Phasen | Abläufe, Phasen mit Regelangabe (9.101) | WLO, alle Phasen | WLO, mit Regelangabe (1.391) |
|---|---:|---:|---:|---:|
| B-ohne | 86,5 % | 87,4 % | 60,7 % | 62,4 % |
| b-sf-regel: Sozialform nach Regeln, wo gefunden | 87,5 % (+0,9) | 90,2 % (+2,8) | 62,5 % (+1,8) | 66,8 % (+4,4) |
| b-sf: Sozialform aus dem Urteil (Obergrenze) | 89,7 % (+3,2) | 91,2 % (+3,8) | 68,2 % (+7,5) | 69,3 % (+6,9) |
| b-sfaf: Sozial- und Arbeitsform aus dem Urteil (Obergrenze) | 92,4 % (+5,9) | 93,0 % (+5,6) | 74,0 % (+13,4) | 75,8 % (+13,4) |

Die Werte in Klammern stehen gegen B-ohne. Alle Zuwächse sind gesichert, die Bereiche stehen in `phasen-wlo.json`.

**Zirkularität:**
- **b-sf-regel** nimmt die Angabe aus dem Text der Phase, nicht aus dem Urteil. Der Text beschreibt aber, was in der Phase geschah, auch mit der verwendeten Methode. Die Zahl ist darum eher eine Obergrenze dafür, was eine Angabe der Lehrkraft vorab bringt.
- **b-sf und b-sfaf** nehmen die Formen aus dem Urteil. Dieses beschreibt zum großen Teil die verwendete Methode. Das sind Obergrenzen.

**Folgerung:**
- **Wo es wirkt:** Nennt die Eingabe für einen Schritt die Sozialform, trifft die Wahl dort bis zu 3 (Abläufe) und 4 (WLO) Punkte öfter.
- **Über alle Schritte** bleibt es bei rund 1 bis 2 Punkten, weil nur gut ein Viertel der Phasentexte eine Sozialform nennt.
- **Die Arbeitsform** bringt als Obergrenze noch einmal so viel. Aus dem Text lässt sie sich ohne Sprachmodell aber nicht gewinnen.
- **Fürs Paper:** Die Organisation einer Phase (Sozial- und Arbeitsform) entscheidet viel über die passende Methode. Aus den Merkmalen der Stunde lässt sie sich nur zum Teil vorhersagen.
- **Für die App:**
  - eine Wahl der Sozialform je Schritt, freiwillig
  - die Lesung nach Regeln aus der Anfrage lohnt kaum: Nur rund 2 % der Anfragen nennen eine Sozialform für eine benannte Phase.
  - Lohnend ist die Wahl durch die Lehrkraft im Baukasten, ohne Sprachmodell.

## D. Binnendifferenzierung aus der Eingabe

Gezählt in [`differenzierung.json`](differenzierung.json), mit `scripts/methodenwahl/verbesserung/differenzierung.mts`, an 1.600 Texten BD und 200 Texten BE. Etiketten von Sonnet, die Texte liegen nicht im Repo.

**Befund:** Die Weboberfläche liest die Binnendifferenzierung nur mit Textregeln. Dort rufen `TeilgruppenAusText.tsx` und `scenarioModel.ts` (`gruppenAusText`) die Funktionen `leseDifferenzierung`, `frageNachUnterschied` und `wunschAusText` ohne die Lesung des Stundenlesers auf; der PR 189 ändert das nicht. Mit Lesung arbeitet nur das Briefing des Servers (`apps/server/src/llm/briefings.ts`), also API und MCP. `teilgruppenAusText` hat gar keinen Eingang für eine Lesung.

**Felder,** bestätigt % / gefunden %:

| Feld | BD Regeln | BD Regeln mit Etikett als Lesung | BE Regeln | BE Regeln mit Etikett als Lesung |
|---|---|---|---|---|
| formen (Art) | 35,4 / 8,4 | 97,3 / 100 | 33,3 / 6,3 | 99,0 / 100 |
| spannweite | 96,7 / 12,6 | 99,6 / 92,0 | 88,2 / 10,5 | 98,5 / 91,6 |
| dimensionen (Unterschiede) | 76,4 / 6,7 | 99,7 / 100 | 56,3 / 5,1 | 98,9 / 100 |
| ziel | 92,0 / 36,0 | 96,9 / 98,0 | 91,3 / 34,4 | 96,8 / 100 |
| steuerung | 95,6 / 29,9 | 98,6 / 100 | 100 / 45,5 | 100 / 100 |
| grundlage (Lernstand) | 48,8 / 12,4 | 99,7 / 100 | 63,6 / 16,3 | 100 / 100 |

Die rechten Spalten sind eine Obergrenze: Sie zeigen, dass die App eine richtige Lesung fast verlustfrei verarbeitet. Wie gut der Stundenleser liest, misst [BINNENDIFFERENZIERUNG.md](../../merkmale-texte/BINNENDIFFERENZIERUNG.md). An BE fand er 78 bis 90 % je Feld.

**Was daraus im Plan wird:** Gezählt sind die Texte, deren Etikett Unterschiede nennt (BD 1.052, BE 127).

| Weg | BD Teilgruppe | BD nur Rückfrage | BD nichts | BE Teilgruppe | BE nur Rückfrage | BE nichts |
|---|---:|---:|---:|---:|---:|---:|
| Regeln (Weboberfläche heute) | 58,8 % | 8,4 % | 32,8 % | 62,2 % | 7,1 % | 30,7 % |
| mit Etikett als Lesung | 58,8 % | 39,2 % | 2,0 % | 62,2 % | 35,4 % | 2,4 % |

Die Teilgruppen erkennen die Regeln gut, bei rund 60 % dieser Texte, und sie werden mit Hilfen geplant. Bei einem Drittel nennt der Text Unterschiede, die die Regeln nicht fassen. Dort geschieht heute nichts. Mit der Lesung käme bei fast allen davon die Rückfrage, worin sich die Lernenden unterscheiden.

Genannte Formen („Tippkarten“, „Wahlaufgaben“) erkennen die Regeln bei 21 % (BD) und 20 % (BE) der Texte, die eine Art der Differenzierung nennen. Mit der Lesung sind es 100 %.

Teilgruppen ohne Unterschied im Etikett: BD 28, BE 5.

**Folgerung für die App:**
- Die Weboberfläche sollte die Lesung, die sie vom Server schon bekommt (`merkmalsverteilung` in `planner/textsignale.ts`), an `leseDifferenzierung`, `frageNachUnterschied` und `wunschAusText` weitergeben, wie das Briefing es tut.
- Teilgruppen selbst legt die Lesung nicht an. Sie kommen weiter aus den Regeln oder aus der Antwort auf die Rückfrage.
