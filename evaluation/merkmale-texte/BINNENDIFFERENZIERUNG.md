# Binnendifferenzierung aus den sechs gelesenen Merkmalen (29.12.2026)

Bis zum 29.12. las die App die Binnendifferenzierung (Teilgruppen, Hilfen, Rückfrage nach Unterschieden) nur mit Textregeln
(`leseDifferenzierung` in `packages/fmt-core/src/lerngruppe.ts`). Die sechs Köpfe des Stundenlesers dazu (differenzierungsart,
heterogenitaet, unterschied, zielstruktur, zuweisung, lernstandskenntnis) gingen nicht ein. Seit diesem Stand gehen sie ein, über das
Feld `merkmalsverteilung` der Anfrage (App, API, MCP), mit den Schwellen und der Zuordnung unten.

## Zuordnung

| Feld der App | Kopf des Stundenlesers | Schwelle | Vorrang |
|---|---|---:|---|
| formen (Art der Differenzierung) | differenzierungsart | 0,5 | Leser; was der Text ausschließt, bleibt weg |
| spannweite, dimensionen | heterogenitaet, unterschied | 0,5 | Leser |
| grundlage (Kenntnis des Lernstands) | lernstandskenntnis | 0,5 | Leser |
| ziel | zielstruktur | 0,5 | Text; Leser füllt, wenn der Text nichts sagt |
| steuerung (wer teilt zu) | zuweisung | 0,7 | Text; Leser füllt, wenn der Text nichts sagt |

Werte ohne Gegenstück in der App (etwa „keine-angabe“) bleiben weg. Angaben aus dem Leser tragen `quelle: 'stundenleser'`; die Hinweise im
Briefing zitieren dann keinen Satz, sondern sagen „vom Stundenleser gelesen“.

## Messung

Gemessen auf der Workstation mit `scripts/differenzierung/lesen_messen.mts`, GeistBERT-Dev-Modell (nicht Fassung 4, die D2 im Training sah).
Vergleich gegen Sonnet-Etiketten derselben Felder. „bestätigt“: Anteil der Behauptungen, die das Etikett trägt. „gefunden“: Anteil der
Etiketten, die die Variante behauptet. Die Texte bleiben auf der Workstation; hier nur Zahlen. Testsatz nicht gelesen.

- D2: 400 echte WLO-Stunden (Prüffälle der Parameterlisten), sehr wenige Etiketten (1 bis 29 je Feld).
- BE: 200 eigens geschriebene Texte zur Binnendifferenzierung. BE diente bei der Wahl der Epoche des Dev-Modells, ist also nicht ganz unabhängig.
- Prüfsummen und Zählungen: [`binnendifferenzierung-d2.json`](binnendifferenzierung-d2.json), [`binnendifferenzierung-be.json`](binnendifferenzierung-be.json).

Bestätigt % / gefunden %, Stand der App (Commit 81533995, Messung 8fbf8856):

| Feld | D2 Regeln | D2 Regeln und Leser | D2 Leser allein | BE Regeln | BE Regeln und Leser | BE Leser allein |
|---|---|---|---|---|---|---|
| formen | 12,5 / 4,3 | 83,3 / 43,5 | 83,3 / 43,5 | 33,3 / 6,3 | 90,4 / 78,1 | 90,4 / 78,1 |
| spannweite | – / 0 | 80,0 / 53,3 | 80,0 / 53,3 | 88,2 / 10,5 | 96,3 / 90,2 | 96,3 / 90,2 |
| dimensionen | – / 0 | 87,5 / 53,8 | 87,5 / 53,8 | 56,3 / 5,1 | 90,8 / 88,8 | 90,8 / 88,8 |
| ziel | 50,0 / 20,0 | 66,7 / 40,0 | 100 / 20,0 | 91,3 / 34,4 | 94,8 / 90,2 | 96,4 / 86,9 |
| steuerung | 20,0 / 3,4 | 58,3 / 48,3 | 70,0 / 48,3 | 100 / 45,5 | 93,2 / 93,2 | 92,9 / 88,6 |
| grundlage | – / 0 | 33,3 / 100 | 33,3 / 100 | 63,6 / 16,3 | 79,5 / 81,4 | 79,5 / 81,4 |

So kam es zu diesem Stand, in drei Messungen mit denselben Dateien:

1. Commit e8b40059, der Text ging überall vor: formen an BE 77,1 / 66,7, dimensionen 86,1 / 79,8. Die Regeln überschrieben richtige Lesungen.
2. Commit ce95446f, der Leser geht bei Art, Unterschieden und Lernstand vor: formen an BE 86,2 / 78,1, an D2 55,6 / 43,5. Die Regeln fügten noch
   Angaben hinzu, wo der Leser das Feld gelesen, aber nichts gefunden hatte: an D2 6 Formen, an BE 4 Formen, 2 Spannweiten und 2 Dimensionen.
   Keine davon trägt ein Etikett.
3. Commit 81533995: Hat der Leser ein solches Feld gelesen, gilt nur er. Ohne Lesung (etwa eine API-Anfrage ohne `merkmalsverteilung`) bleiben
   die Regeln. Bei formen, spannweite und dimensionen ist „Regeln und Leser“ jetzt gleich „Leser allein“, gefunden wird gleich viel.

Bei ziel und steuerung finden Regeln und Leser zusammen mehr als der Leser allein (BE: ziel 90,2 statt 86,9 %, steuerung 93,2 statt 88,6 %),
deshalb geht dort der Text vor. An D2 ist die Genauigkeit dafür geringer (ziel 66,7 statt 100, steuerung 58,3 statt 70,0), bei nur 5 bzw. 29
Etiketten.

## Grenzen

Etiketten von Sonnet, nicht von Menschen. D2 trägt kaum Etiketten der Binnendifferenzierung; dort sind die Prozente sehr unsicher (ein Etikett bei
grundlage). Die Regeln kommen nur zum Zug, wenn kein Leser läuft; ihre Werte oben zeigen, dass sie dann wenig finden.
