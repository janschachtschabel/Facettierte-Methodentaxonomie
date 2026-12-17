# Stundenmerkmale für eine wertebasierte, erklärbare Kettenwahl (Design)

Stand 2026-12-17. Grundlage: Bericht docs/qualitaet/2026-12-17-kettenfix-messungen.md, Abschnitte 3.7–3.10.

## Absicht
Jan will eine deterministische, erklärbare Kettenwahl (keine Blackbox) aus möglichst vielen erkannten Parametern, die
unterschiedlich gewichtet werden, damit einzelne Fehlerkennungen wenig ausrichten. Die Werte werden ohnehin gebraucht.
Messung: Ein Modell aus Zielart, Lernhandlung und sieben Stundenmerkmalen wählt auf neuen Fällen 79–80 % akzeptable Ketten
(main 66–68 %), seltene Ketten 70 % (main 27 %), und verliert bei falsch gelesener Zielart nur 9 Punkte (ohne Merkmale 41).
Jan hat die Aufnahme am 2026-12-17 10:18 freigegeben.

## Ziele
- Sieben Stundenmerkmale als Anfragefelder mit festen Wertelisten und Definitionen (Fassung 2, evaluation/kettenfix/llm/
  neue-merkmale-v2-AUFTRAG.md): ausgangspunkt, arbeitsgegenstand, hauptarbeitsform, stundenprodukt, stundenfunktion,
  sozialform, vorlauf.
- Kettenwahl aus diesen Werten mit einer festen Gewichtstabelle (logistische Regression, als Daten versioniert), Begründung
  im Plan: welche Werte mit welchem Gewicht die Kette getragen haben.
- MCP/API: Das LLM der Nutzenden kann die Werte setzen; die Werkzeugbeschreibung nennt sie.

## Nicht-Ziele
- Kein LLM-Aufruf im Server. Der Weg ohne LLM bleibt, solange keine Merkmale gesetzt sind, unverändert.
- Keine direkte LLM-Kettenwahl im Plan (nur Vergleichsgröße; „zweite Meinung“ später).
- Methoden bekommen die Merkmale nicht (erst messen, ob es hilft).

## Anti-Ziele
- Ein Einzelwert entscheidet die Kette (Wortauslöser). Die Gewichte bleiben verteilt.
- Eine genannte Kette (zieltyp) wird überstimmt.

## Ansätze
- A (empfohlen, Karte an Jan): eigene Szenario-Merkmale mit Übersetzungstabelle zu Methodenmerkmalen (stundenfunktion →
  lernfunktion, sozialform → interaktion, stundenprodukt → nachweisform, vorlauf → raumzeit, hauptarbeitsform → Lernhandlungen).
  Methodendaten bleiben unverändert.
- B: Werte in lernfunktion, interaktion, nachweisform einfügen. Mischt Bedeutungen (Methode vs. Stunde); ~400 Methoden müssten
  geprüft werden.
- Gewichtung: LR-Tabelle (gewählt) gegen Entscheidungsbaum (gemessen 73,5 % statt 80 %) und Handregeln (nicht robust).

## Entscheidungen
- Schemas in data/vocab.json; Facetten und Anfragevertrag in scripts/fmt4/facetten.mjs (szenario_facetten), Felder im
  Vokabulardienst.
- Gewichte: data/kettenwerte.json, trainiert mit scripts/kettenmodell/trainiere_werte.py auf allen Gold-Fällen inkl.
  Zusatzfällen; Merkmale = Zielart, Handlung(en) und die sieben Werte (gelesen von Haiku, Fassung 2).
- Greift, wenn mindestens drei der sieben Merkmale gesetzt sind und kein zieltyp; dann vor Zielart-Regel und Textmodell.
  Ketten, die der Rahmen nicht füllen kann, weichen wie bisher.
- Begründung: die drei Werte mit dem größten Beitrag zur gewählten Kette, als Annahme mit feld zieltyp.
- Schalter FMT_KETTENWERTE=aus.

## Dem Umsetzenden überlassen
Namen interner Funktionen, Testzuschnitt, Wortlaut der Begründung.
