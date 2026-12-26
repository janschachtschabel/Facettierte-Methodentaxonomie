# Merkmale an unseren Elementen annotieren (ab 26.12.2026)

Ziel: Alle interessanten Merkmale (Taxonomie und neue Vorschläge) zuerst an den eigenen Elementen bestimmen und dann prüfen, was hilft.
Unterrichtsabläufe und Trainingstexte folgen erst in kleinen Tests und vollständig erst, wenn grob feststeht, was bleibt.

| Datei | Inhalt |
|---|---|
| `merkmale.txt` | Quelle: 126 Merkmale mit Frage an den Text, Frage an das Element, Werten, Erklärungen. Hier wird geändert. |
| `zuordnung.txt`, `zuordnung-taxonomie.txt` | jede Zeile der Vorschlagslisten (486) und jeder Eintrag der Taxonomie (153) mit den zugehörigen Merkmalen |
| `katalog.json` | erzeugt: alles zusammen, maschinenlesbar |
| `elemente.jsonl` | erzeugt: Methoden, Großmethoden, Ketten, Ansätze, Hilfen und Teilgruppen als Text |
| `E1` bis `E4`, `H` | erzeugt: Aufträge und erlaubte Werte. E für Methoden, Ansätze und Ketten, H für Hilfen und Teilgruppen |
| `probe-E.jsonl`, `probe-H.jsonl` | Stichprobe für den ersten Durchgang (13 und 4 bekannte Vertreter, Rest Zufall) |
| `zweit-E.jsonl`, `zweit-H.jsonl` | 100 und 40 Elemente für die zweite Lesung im vollen Lauf (Probe und Zufall, Seed 44) |
| `lesungen/` | Antworten des Sprachmodells mit Protokoll und Auswertung |
| `abgleich.py` | vergleicht die Lesungen der Methoden mit den Angaben im Katalog |
| `ERGEBNIS.md`, `AUSWAHL.md` | Helfen die Merkmale, und welches gehört wohin (`nutzen.py`, `auswahl.py`) |
| `lesetest.py`, `LESETEST.md` | entscheidet Merkmale ohne messbaren Nutzen danach, ob Texte etwas dazu sagen und verschiedene Modelle es gleich lesen |
| `endstand.py`, `S-AUFTRAG.md` | führt beide Lesungen zusammen und legt Opus 5.6 nur die strittigen Angaben vor (`strittig.jsonl`, 1.556 von 77.723); 60 Elemente zweimal (`strittig-zweit.txt`) |
| `einbau.py` | schreibt den geprüften Endstand nach `data/elementmerkmale.json` (Infoseiten, API, MCP) |
| `ABWEICHUNGEN.md` | wo die Lesungen und das Urteil dem Katalog widersprechen |
| `messwerte.json` | bisher gemessene Zahlen je Merkmal, soweit vorhanden |
| `auswerten.py` | prüft Lesungen, zählt Festlegung, Trennschärfe und Übereinstimmung |

`python3 bau.py` baut alles neu und bricht ab, wenn eine Listenzeile, ein Taxonomieeintrag oder ein Merkmal fehlt.
`einfrieren.py` lief einmalig und übernahm Listentitel und die Werte aus Block M.

## Antwortformat

`{"fall": "methode:blitzlicht", "m": {"beteiligung": ["reihum"], "ausdruck": ["muendlich", "+schriftlich"], "lernort": []}}`

Wert ohne Zeichen: Kern. `+`: möglich. `-`: unvereinbar oder ungünstig. Leere Liste: Das Element legt sich nicht fest.

## Vorgehen

1. Probe: 60 Elemente, zwei getrennte Lesungen. Merkmale mit Kappa unter 0,6 oder ohne Trennschärfe bekommen eine schärfere Frage. Erledigt, siehe unten.
2. Alle 784 Elemente einmal lesen, ein Teil zweimal.
3. Prüfen: Welche Merkmale unterscheiden Elemente, stimmen mit vorhandenen Angaben im Katalog überein und finden bei bekannten Werten die
   tatsächlich verwendeten Methoden, Ansätze und Ketten?

Alle Lesungen sind Urteile eines Sprachmodells, nicht von Menschen geprüft.

## Probe vom 26.12.2026

60 Elemente, zwei getrennte Lesungen von Sonnet 5.6 (`lesungen/`, Fassung 21a8fa98).

- Methoden, Ansätze, Ketten: strenges Kappa im Median 0,81, abgestuft nach Kern, möglich, unpassend im Median 0,88. Beide Lesungen stammen vom selben
  Modell, die Werte sind also eine Obergrenze.
- Dort, wo der Katalog dieselben Werte kennt, stimmen Lesung und vorhandene Angabe meist überein (24 Methoden, Katalogwert ist Kern):
  Ansatz 22, Lernhandlung, Aktivitätsmodus und Fachbereich je 21, Funktion im Lernprozess und Weltbezug je 20.
- Uneinig waren die Lesungen vor allem dort, wo der Normalfall gilt (Vorlauf, Vorgaben, Rolle einer KI, Personal), und bei der Bildungsstufe.

Danach geändert, vor dem vollen Lauf:

- Regel für den Normalfall (`keine`, `nichts`, `allein`) in den Aufträgen E, engere Regel für Maßnahmen im Auftrag H.
- Schärfere Fragen: Entdeckbarkeit, Lernhandlung, Bildungsstufe, Fachbereich, Personal, Vorwissen, Vorgaben.
- `unterschied`: `sprache` geteilt in `deutsch-gering` und `fachsprache`, weil andere Hilfen folgen. `leistung` nur ohne genannte Richtung,
  `ausdruck` nur für eigenes Sprechen und Schreiben.
- In `handlungsfolge` darf ein Schritt wiederkehren. `personal` entfällt bei Hilfen und Teilgruppen.

Nur etwa 10 % der Anfragen sagen etwas über Unterschiede in der Gruppe (51 von 490, Thread Binnendifferenzierung). Für ein Training braucht es
dort gezielt geschriebene Texte.

Kontrolle der geschärften Fassung (zweite Lesung, 100 und 40 Elemente): Die Merkmale legen sich an den 42 Elementen der Probe öfter fest (im Mittel
69 statt 54 %), und die Übereinstimmung mit vorhandenen Katalogangaben ist an jetzt 69 Methoden überwiegend höher als in der Probe an 24
(`abgleich.py`, etwa Darstellungsebene 97 statt 75 %, Anforderungsbereich 78 statt 62 %). Die Fassung bleibt deshalb für den vollen Lauf.
Reihenfolge und Problemstruktur weichen oft vom Katalog ab (47 und 24 % Widerspruch). Dort ist zu klären, ob die Lesung oder die alte Angabe stimmt.

## Lesetest an 200 Texten (26.12.2026)

Quelle: `evaluation/merkmale-texte/lesungen` (Lauf T mit fünf Blöcken, Nachtest N1). Ergebnis in `LESETEST.md`, Folgen in `AUSWAHL.md`.

- Von den elf offenen Merkmalen kommen sieben zum Lesen und Trainieren dazu, vier bleiben an den Elementen.
- N1 las dreizehn Merkmale neu: Bei mehreren Werten fehlte im ersten Auftrag das Beispiel, Haiku antwortete ungültig. `transfer` und `aktivitaet` bekamen
  eine schärfere Abgrenzung und stimmen jetzt zu 81 und 73 % überein (vorher 47 und 69 %).
- Zwei Festlegungen kamen erst nach dem Blick auf Zahlen dazu. Was fast immer denselben Wert hat, scheidet aus (betrifft `themenwahl`, 95 % „Lehrkraft“).
  Bei mehreren Werten zählt der gemeinsame Anteil statt genauer Gleichheit (betrifft `wissensquelle`: 56 % genau gleich, 75 % Deckung).
- Die bestätigten Merkmale bleiben alle in der Liste. Knapp ist dort `begleitziel` (69 % Deckung). Selten, aber nützlich sind `sicherung`, `beurteilung`,
  `rueckmeldeform` und `vorliebe` (4 bis 8 % der Texte); ihre Zuverlässigkeit ist mit unter zehn gemeinsamen Angaben nicht belegt.

## Endstand (26.12.2026)

- 784 Elemente, 77.723 Angaben aus zwei Lesungen von Sonnet 5.6. 1.556 davon (2,0 %) waren strittig, Opus 5.6 hat sie entschieden.
- Bei 60 Elementen urteilte Opus zweimal: Der Kern stimmt in 169 von 194 Angaben überein (87 %).
- An 446 Stellen waren sich beide Lesungen einig, widersprachen aber dem Katalog. Opus gab in 424 davon den Lesungen recht, in 6 dem Katalog.
  Das belegt Fehler im Katalog nur eingeschränkt: Beide Modelle stammen vom selben Anbieter, und die Angabe des Katalogs war im Auftrag daran zu erkennen,
  dass sie kein `+` enthielt. Am häufigsten betrifft es Reihenfolge, Offenheit des Ergebnisses, Rückmeldung und Vorgabe des Wegs.
- Kein Mensch hat die Angaben geprüft. Suche und Planung lesen sie nicht.

## Berichtigung des Katalogs

`korrektur.py` prüft die 440 Stellen aus ABWEICHUNGEN.md gegen die Bedeutung der Katalogwerte und trägt echte Fehler in `data/fmt4/methoden` ein (KORREKTUREN.md). Die alten Aussagen stehen in `provenienz.korrekturen_4_0` jedes Profils, `python3 korrektur.py --zurueck` stellt sie wieder her.

Vor dem Blindvergleich festgelegt (26.12.2026), damit das Ergebnis die Regel nicht bestimmt:

- Verglichen werden die 300 Kurzanfragen mit gelesenen Merkmalen (Entwicklungssatz, die 710 Testfälle bleiben unberührt). Sonnet 5.6 urteilt, ohne zu wissen, welcher Plan neu ist.
- Durchgang x: alle Berichtigungen ohne den Raumbedarf des Zickzack-Dialogs. Übernommen, wenn neu mindestens so oft gewinnt wie alt. Verliert ein einzelnes Merkmal oder eine einzelne Methode bei mindestens acht Urteilen zwei Drittel oder mehr, bleibt dort der alte Wert.
- Durchgang y: zusätzlich der Raumbedarf des Zickzack-Dialogs (Stellfläche statt Bewegungsfläche). Er allein setzt die Methode in 48 von 300 Plänen neu ein. Übernommen nur, wenn neu öfter gewinnt als alt.

Ergebnis (115 Paare, Urteile in `lesungen/blind-x.jsonl` und `blind-y.jsonl`, Sonnet 5.6, kein Mensch):

| Durchgang | neu : alt | Folge |
|---|---|---|
| x, alle Berichtigungen außer drei zurückgehaltenen Stellen | 32 : 27 (p = 0,60) | übernommen, aber ohne Problemstruktur (3 : 9) und Rolle der Lehrkraft (1 : 9) |
| y, Zickzack-Dialog zusätzlich | 19 : 37 (p = 0,02) | nicht übernommen |

- Endstand: 42 von 300 Plänen ändern sich. 40 davon standen so schon im Vergleich, dort steht es 27 : 13. Das ist zu günstig, weil am selben Satz ausgewählt wurde.
- Den Ausschlag gibt eine Stelle: Nummerierte Köpfe gelten nicht mehr als verteiltes Üben (18 : 4) und stehen seltener in der Wiederkehr in Folgestunden, meist kommt dafür das Abrufquiz.
- Zwei Stellen fielen schon in den Qualitätstests auf (Stationenlernen, Beobachtungsbogen) und wurden zurückgehalten, bevor die Urteile vorlagen.
- Methoden-Gold (259 Schritte): akzeptabel 62,9 → 63,7 %, ungeeignet 1,5 → 1,9 % (ein Schritt).
- Die zurückgehaltenen Angaben zu Problemstruktur und Rolle halten wir weiter für falsch. Sie zu berichtigen hilft erst, wenn die Methodenwahl sie anders gewichtet. In „Weitere Merkmale“ stehen die geprüften Werte.
