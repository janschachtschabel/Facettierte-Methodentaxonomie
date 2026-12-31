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

**Kandidaten:** nur die der App, ohne die im Ablauf verwendeten Methoden, die `kandidaten.mts` zusätzlich aufnimmt. Das sind 33.671 Phasen.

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
- Den größten Teil bringt schon der gelernte Teil aus Lernfunktion und Stelle × Methodenmerkmal. Ihn kennt die App je Schritt, ein Sprachmodell braucht er nicht.
- Vorhergesagte Sozial- und Arbeitsform und die Wechselwirkungen mit den Kernmerkmalen (C1) bringen 1 bis 2 Punkte mehr.
- Die Prüfung an WLO-Phasen folgt nach dem Urteilslauf. Die Wirkung im Plan der App wird wie in A2 gemessen.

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
