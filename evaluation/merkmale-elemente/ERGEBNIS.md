# Helfen die annotierten Merkmale? (26.12.2026)

## Ergebnis

1. **Die Annotation trägt.** Allein aus den Angaben an unseren Elementen und den Merkmalen einer Stunde werden die passenden Elemente deutlich
   besser gefunden, wenn mehr als die neun Merkmale der Kettenwahl bekannt sind. Gesichert ist das für Ketten, Ansätze und Einzelmethoden.
2. **71 der 90 messbaren Merkmale reichen.** Damit ist das Ergebnis nicht gesichert schlechter als mit allen 90. Die übrigen 19 sind vor allem
   Angaben zu Rahmen und Lerngruppe.
3. **Liest Haiku die Stunden, bleibt der Gewinn bei Ansätzen und Einzelmethoden.** Bei Ketten ist er nicht mehr gesichert. Das passt zu den
   Messungen mit gelernten Tabellen.

| Treffer in % (95-%-Bereich des Gewinns gegen neun) | Kette, erster Vorschlag | Ansatz unter 3 | Großmethode unter 3 | Einzelmethode unter 5 |
|---|---:|---:|---:|---:|
| immer die häufigsten | 8,0 | 32,0 | 36,6 | 13,1 |
| neun Merkmale | 64,3 | 71,2 | 69,4 | 43,7 |
| neun und zwölf gesetzte | 69,2 (+3,3 bis +7,0) | 79,9 (+6,9 bis +10,3) | 72,2 (−2,8 bis +6,4) | 50,8 (+5,2 bis +9,5) |
| Auswahl, 71 | 71,5 (+5,6 bis +9,0) | 82,8 (+9,6 bis +13,4) | 78,5 (+3,3 bis +13,6) | 53,3 (+7,5 bis +12,6) |
| alle 90 | 71,4 (+5,4 bis +9,2) | 83,4 (+10,5 bis +14,1) | 75,6 (−1,5 bis +11,2) | 53,8 (+8,0 bis +13,3) |
| Haiku liest, neun | 63,0 | 73,9 | 61,4 | 42,3 |
| Haiku liest, Auswahl | 65,5 (−2,1 bis +7,6) | 82,5 (+4,4 bis +12,6) | 69,3 (−4,0 bis +17,4) | 52,6 (+7,0 bis +16,1) |

Fälle: 2.518, 2.427, 209 und 1.577, mit Haiku 400, 395, 44 und 302.

## Verfahren

- Element: erste Lesung aller Elemente (Sonnet 5.6). Stunde: vorhandene Lesungen der Kurzanfragen (Sonnet). Ketten und Ansätze hat Opus getrennt
  gelesen, die verwendeten Methoden stammen aus den vollständigen WLO-Beiträgen. Kein Testfall verwendet.
- Je Merkmal zählt, ob der Wert der Stunde zum Element passt (Kern 1, möglich 0,5) oder ihm widerspricht. Jedes Merkmal hat für alle Elemente
  dieselben zwei Gewichte. Dadurch misst der Test die Annotation. Die gelernten Tabellen der App haben eigene Gewichte je Element und sind
  deshalb nicht direkt vergleichbar.
- Fünf Falten nach Anbieter, Bereiche aus gezogenen Anbietern. `nutzen.py`, Zahlen in `nutzen.json` und `nutzen-gelesen.json`.
- Der Beitrag eines fehlenden Merkmals (`fehlt`) ist genähert, ohne neu zu lernen.

## Verlässlichkeit der Annotation

- Zwei Lesungen von Sonnet: Kappa im Median 0,79 (100 Elemente). Sonnet gegen Haiku: 0,50. Echte Widersprüche sind 2,5 % der Angaben, meist legt sich
  nur ein Modell fest.
- Vorhandene Katalogangaben mit gleichen Werten trifft Sonnet als Kern in 85 bis 94 % der 424 Methoden (Ansatz, Lernhandlung, Aktivitätsmodus,
  Funktion, Weltbezug, Darstellungsebene, Anleitung, Fachbereich), Widerspruch 0 bis 8 %.
- Oft anders als der Katalog: Reihenfolge (52 % Widerspruch) und Problemstruktur (30 %). Ein Teil kommt aus verschiedenen Begriffen, ein Teil
  sind wohl Vorgabewerte im Katalog.

## Vorschlag

`AUSWAHL.md` ordnet alle 126 Merkmale einem Platz zu. Keines wird gelöscht.

## Grenzen

- Die Auswahl ist an denselben Fällen getroffen, an denen sie gemessen ist. Ihr Vergleich mit allen 90 ist dadurch etwas zu günstig.
- Alle Lesungen und Musterlösungen stammen von Claude-Modellen.
- Bei Großmethoden gibt es nur 209 Fälle, einzelne Merkmale sind dort nicht zu beurteilen.
- Für die Merkmale der Binnendifferenzierung und elf weitere gibt es noch keine Lesungen an Texten.
