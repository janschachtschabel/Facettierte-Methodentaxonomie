# Genannte Ziele und Wünsche verändern den Differenzierungsvorschlag

**Ziel:** Nennt die Lehrkraft „Mindestziel“, „Tippkarten“, „Zusatzaufgaben“ usw., steht die passende Hilfe bei der passenden Teilgruppe vorn. „Ohne Tippkarten“ nimmt sie heraus.

**Wege:** (a) nur umsortieren: wirkt nicht, wo die Methode bisher „passt so“ ergibt. (b) Tausch oder Hilfe neu entscheiden: greift in belegte Zeilen ein. (c) *gewählt:* Entscheidung bleibt, die gewünschte Hilfe kommt nach vorn oder wird ergänzt, wenn Bedarf der Gruppe und Methode dazu passen.

**Regeln**
- Es gibt keine neuen Hilfen und keine neuen Werte; es werden vorhandene Hilfen je Methode und Maßnahmen der Matrix genutzt.
- Ein Wunsch wirkt nur bei Gruppen mit passendem Bedarf und nur, wo die Lernenden selbst arbeiten (Wortspeicher auch im Plenum).
- Ein Methodentausch bleibt ein Vorschlag; die gewünschte Hilfe steht dann unter „Sonst“.
- Wunsch ohne Teilgruppe: nachfragen, für wen; nichts annehmen.
- Zieldifferentes Lernen bleibt ein Hinweis (amtliche Feststellung), „gemeinsames Ziel“ ist der Normalfall.

**Schritte (je Test zuerst)**
1. `lerngruppe.ts`: Formen feiner lesen (Sprachhilfen, Zusatz), Verneinung als `ausgeschlossen`.
2. `wuensche.ts`: Wunsch aus Text, Hilfen je Wunsch; `methodAdjustments.ts` wendet beides in `teilgruppenAntworten` an.
3. App, `/api` und MCP geben den Wunsch aus dem Text weiter; geänderter Wunsch macht eine Prüfung im Baukasten ungültig.
4. Rückfrage „Für wen?“ in `frageNachUnterschied`, Anzeige „aus deinem Text“ an der Hilfe.
