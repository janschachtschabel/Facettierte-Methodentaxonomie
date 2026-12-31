# Methodenwahl verbessern: Ergebnisse (31.12.2026)

Messplan: [PLAN.md](PLAN.md). Nur Zählungen.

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
