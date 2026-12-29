# Hilfen nach den Merkmalen der Stunde (Messplan, 29.12.2026)

Jans Frage (29.12.): Gehen die Merkmale an allen Elementen in die Wahl ein? Bei den Hilfen (172 Maßnahmen der Binnendifferenzierung) bisher nicht:
Die App ordnet sie nur nach der Punkte-Matrix (Teilgruppe × Maßnahme, −2 bis +2). Die Merkmale der Hilfen in `data/elementmerkmale.json`
(etwa Zielstruktur, Art der Differenzierung, Unterschiede, Anforderungsbereich, Vorwissen) blieben ungenutzt.

## Was sich ändert

Liest der Stundenleser die Stunde (`merkmalsverteilung`), bekommt jede Hilfe eine Passung zu den gelesenen Merkmalen (`hilfePassung` in
`packages/fmt-core/src/elementgewichte.ts`): je Merkmal +1 für Treffer am Kern (+0,5 für „möglich“), −1 für Widerspruch, gelesene Werte anteilig.
Die Passung ordnet nur Hilfen mit gleicher Matrixwertung; die Matrix bleibt maßgeblich. Gewichte ließen sich nicht lernen: Es gibt keine Daten
dazu, welche Hilfe in einer Stunde gewählt wurde. Die gleichen Gewichte für alle Merkmale sind deshalb eine Setzung.

## Messung (vorab festgelegt)

- Fälle: 200 geschriebene Texte zur Binnendifferenzierung (BE) und die 400 Prüffälle (D2), Stundenleser Dev-Modell.
- Je Text: Teilgruppe aus dem Text, erste drei Hilfen ohne und mit Passung (`scripts/differenzierung/hilfen_paare.mts`). Nur Fälle, in denen
  sich die drei unterscheiden, gehen ins Urteil.
- Urteil: blind, Reihenfolge zufällig, Opus 5.5: „Welche drei Hilfen passen besser zu dieser Stunde und dieser Teilgruppe?“ (A, B oder gleich).
- Regel: Bleibt eingebaut, wenn die Passung im Vorzeichentest nicht gesichert verliert (zweiseitig, 5 %). Verliert sie gesichert, wird sie
  abgeschaltet und das hier vermerkt.
