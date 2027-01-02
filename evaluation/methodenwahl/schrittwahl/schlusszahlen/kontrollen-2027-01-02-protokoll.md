# Einmalige Kontrollen K1c (Kita) und D-A neu (übrige sechs Stufen): Protokoll vorab

Festgelegt am 2.1.2027, bevor Kontrolldaten gelesen werden. Jede Kontrolle läuft genau einmal.

## Stand des Codes

- main 365f5361 (Mindestdauer je Stufe im Kern: `stufendauer.ts`, `data/stufendauern.json`), dazu die lokalen Messpatches
  aus `scripts/methodenwahl/schrittwahl/schlusszahlen/messpatch-main-365f5361.diff`. Die Patches ändern die Planung nicht. Ausnahme ist
  `FMT_KETTE_METHODEN`: Es ersetzt die Methodenliste eines Kettenschritts, hier nur für K1c.
- Heute: dieselben Läufe mit `FMT_STUFENDAUERN=aus` (Katalogdauern), ohne Änderung an der Kette.
- Planung wie in der App: planeAblauf (`FMT_PLANE=1`). Elementar mit Profil aus der Stufe. Falten `einfluss/falten-a2`.
  Leitmethode M1+text, Schrittwerte T1-m0.1-n0, Dauern wie angegeben (dauer3).

## Tafeln (nur Trainingswissen)

Beide Tafeln stammen aus den Phasenminuten der Trainingsabläufe (`faelle.jsonl`, Phasenminuten aus dem Train-Teil des Pakets).
Die 3.000 Messabläufe der Stufe 0 sind ausgenommen. Gezählt wird der 25-%-Punkt der Minuten von Phasen, in denen die Methode allein
verwendet und mit „passt gut“ beurteilt ist, ab 30 Fällen. **Weder zurückgehaltene Abläufe noch D2-Prüffälle sind in die Dauern
eingegangen.** Die Testfälle werden nicht geöffnet.

| Datei | Inhalt | sha256 |
|---|---|---|
| kontrolle-k1c-stufendauern.json | elementar: 35 gemessene Methoden, Verhältnis 0,4, mindestens 2 | 907af45c…1df2b |
| kontrolle-da-stufendauern.json | primar, sek1, sek2, berufsbildung, hochschule, erwachsenenbildung (D-A2) | 608fa043…1084 |
| ukd2-Liste K1c | stummer-impuls, anfangs-abschlussritual, aufwaermen, bewegungslied-geschichte, figurenimpuls, gespraechskreis, sinneserkundung, storytelling | 7f9516d9…8116 |

K1c = K1b ohne vermutungen-sammeln, bild-leitfrage und vorhersage-aufgabe in ukd2. Diese drei kommen in der Zählung unter drei
höchstens 3-mal vor; die Schwelle ist mindestens 5-mal. An den 418 Messabläufen sind die Pläne von K1c und K1b identisch (418 von 418).

## Kontrolle 1: K1c, Kita

- Daten: alle 969 zurückgehaltenen Elementar-Abläufe (sha256 64f49962…de2e). Bekannte Werte wie in Stufe 0 (Form A1).
  Kette aus der App (keine Kettenvorgabe).
- Läufe: heute und K1c.
- Beurteilung: alle Methoden beider Pläne je Ablauf in einem Aufruf, gemischt (Seed 42), claude-sonnet-5-5, Aufwand low.
- Maße je Anfrage:
  - Anteil der verwendeten Methoden im Plan;
  - Methoden mit „passt gut“ je Plan;
  - Anteil nur Vorschläge für eine einzelne Phase.
- Weitere Maße: passt gut (gepoolt), stummer Impuls (Anteil Pläne), getrennt nach Schritt ukd2 und übrigen Schritten.
- Bereich: gepaart über Abläufe, 2.000 Ziehungen, Seed 42, 95 %.
- **Bestanden**, wenn alle vier Bedingungen erfüllt sind:
  - beide Maße je Anfrage (Anteil verwendeter Methoden, passt gut je Plan) gesichert besser;
  - passt gut nicht gesichert schlechter;
  - stummer Impuls mit K1c insgesamt höchstens 15 % der Pläne;
  - übrige Stufen plangleich (an 2.582 von 2.582 Trainingsabläufen gezeigt).

## Kontrolle 2: D-A neu, übrige sechs Stufen

Vier Messungen, je heute gegen D-A:

1. D2 bekannt: 325 D2-Prüffälle, Variante C (lesen_probe, wie bisherige Kontrollen). Maß 1.
2. D2 Betrieb: dieselben, Variante D. Maß 1.
3. Zurückgehalten bekannt: die 857 Abläufe ohne Elementar aus auswahl-1000 (Umfang der Kontrolle zu PR 226, Lesung Art b). Maß 4 und 4s.
4. Zurückgehalten Betrieb: dieselben 857, GeistBERT-Lesung (Art c). Maß 4 und 4s.

Gemeinsame Beurteilung: je Fall alle Methoden beider Pläne in einem Aufruf (Seed 42, claude-sonnet-5-5, low), gleiche Pläne eingeschlossen.
Gemessen werden außerdem passt gut, stummer Impuls und nur einzelne Phase, gesamt und je Stufe. Bereich: D2 über Anbieter,
Abläufe über Abläufe, 2.000 Ziehungen, Seed 42, 95 %.

**Bestanden**, wenn alle drei Bedingungen erfüllt sind:

- in keiner der vier Messungen ist verwendete Methode (Maß 1 bzw. Maß 4) oder passt gut gesamt gesichert schlechter;
- mindestens eines dieser Maße ist in mindestens einer Messung gesichert besser;
- der stumme Impuls steigt in keiner der vier Messungen gesamt um mehr als 2 Punkte (Punktschätzung). Werte je Stufe werden berichtet.

Zusatzregel je Stufe: Ist passt gut in einer Stufe an den zurückgehaltenen Abläufen (Messung 3 oder 4) gesichert schlechter, behält
diese Stufe die Katalogdauern. Ihre Zeile fällt dann aus der Tafel.
