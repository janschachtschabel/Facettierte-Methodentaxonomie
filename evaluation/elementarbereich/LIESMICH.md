# Elementarbereich als siebte Bildungsstufe

Stand 2027-01-01. Jan hat entschieden, dass die App vor der Fertigstellung sieben Bildungsstufen unterstützt (ersetzt die Entscheidung vom 2026-11-25, bei sechs Stufen zu bleiben).

## Was eingebaut ist

- **Vokabular** (`data/vocab.json`, Schema `bildungsstufe`): neuer erster Wert `elementar` „Elementarbereich“, `rang` 0, `klasseBis` 0, `skos:closeMatch` auf OpenEduHub `educationalContext/elementarbereich`. API, MCP (Enums, `describe_vocabulary`), SKOS-Export und Vokabularverzeichnis lesen das Vokabular und führen die Stufe damit von selbst.
- **Planungsprofil** `kita` (`data/planungsprofile.json`): Einheit „Bildungsangebot“, Dokument „Planung eines Bildungsangebots“, pädagogische Fachkraft und Kinder, Module Situationsanalyse, Bildungsbereich, Beobachtung. Grundlage: Gemeinsamer Rahmen der Länder für die frühe Bildung (JMK/KMK 2004). Das Profil steht nicht im FMT-2-Regelsatz; der Test vergleicht nur die übrigen fünf wörtlich.
- **Texterkennung** (`zuordnung.ts`, Muster `KITA`): Kita, Kindertagesstätte/-einrichtung/-pflege, Kindergarten, Krippe, Vorschule, Elementarbereich, Frühpädagogik, „frühe Bildung“, „Kinder unter drei“, „im Alter von 3 bis 6 Jahren“. Altersangaben zählen nur für Kinder: „4- bis 6-jährige Kinder“ oder „mit Dreijährigen.“, nicht „vierjährige Amtszeit“ oder „einjährige Pflanzen“. Die Regel steht als letzte der Stufenregeln und gilt nicht im Vorrang des ersten Satzes: „Sprachförderung in der Kita. Fortbildung für Erzieherinnen“ bleibt Erwachsenenbildung, „Praktikum in der Kita. Erzieherausbildung“ bleibt Berufsbildung. „U3“ (nicht „Ü3“) wählt das Angebot für Kinder unter drei. Fälle: `packages/fmt-core/test/elementarbereich.test.ts`.
- **Eignung** (`eignung.json`, eingetragen von `einbau.py`):
  - Methoden: 26 Kern, 48 möglich, 229 ungeeignet in sechs Gruppen (Lesen/Schreiben, abstrakt, digital, Prüfung/Leistung, Organisation, stilles Arbeiten), je Gruppe ein Grund. Methoden, die schon für die Primarstufe ausgeschlossen sind, gelten auch im Elementarbereich als ausgeschlossen (Regel, 86 Methoden). Zusammen 315 für `elementar` ungeeignet, 37 ohne Urteil (neutral).
  - Der Grund steht unter `eignungsgrund.stufeElementar`, damit der Grund der Primarstufe nicht überschrieben wird. Ohne eigenen Grund nimmt die App den der Primarstufe, wenn die Methode auch dort ausgeschlossen ist.
  - Ansätze (7 Kern, 21 möglich, 23 unpassend) und Ablaufmuster (6 Kern, 10 möglich, 12 unpassend) gehen als Wert `elementar` in `data/elementmerkmale.json` ein (Merkmal `bildungsstufe`). Ein Kernwert wird nur gesetzt, wenn die Liste schon einen Kernwert hat, sonst „+elementar“: so ändern sich die Passungen der übrigen Stufen nicht.
  - Urteil von Claude Opus 5.5, nicht menschlich geprüft. Aussagen in `data/fmt4/methoden` tragen `review: entwurf` und die Quellen `entscheidung:claude:elementar-2027-01-01` bzw. `regel:elementar-wie-primar-2027-01-01`.
- **Zeit und Ablauf**: Standardzeit 30 Minuten („ein Angebot“). Ohne Zielangabe nimmt die App ein spielbasiertes Angebot an, bei Kindern unter drei das Ablaufmuster „Angebot unter drei“. Ist der Plan damit nicht vollständig oder länger als die Zeit, weicht sie auf „Erkundung“ aus.
- **WLO und Material**: WLO-Filter mit `educationalContext/elementarbereich`, Stufenerkennung in WLO-Treffern, Phasentext-Modell (Trainingsbereich „Elementarbereich“ → `elementar`).
- **Oberfläche**: Stufenauswahl und Beschriftungen, Planungsprofil „Kita“.

## Messung

- Planvergleich mit 698 Fällen (Szenarien 100, 430 synthetische, WLO-Prüf- und -Frischsatz, 12 Themen × Stufen × ohne Zeit/45 min) vor und nach der Änderung: **0 Pläne der sechs bisherigen Stufen anders**. Anders sind nur die 31 Fälle, deren Text jetzt als Elementarbereich gelesen wird.
- Ablaufmuster für Kita-Themen (12 Themen): spielbasiert vollständig erst ab 45 min, „Angebot unter drei“ ab 20 min, Erfahrung und Erkundung immer. Mit Standardablauf und Ausweichen: 10 Themen bei 20 bis 35 min vollständig, bei 15 min 8 von 10.
- Synthetische Kita-Abläufe dauern im Median 15 min, 99,8 % höchstens 45 min (`evaluation/methodenwahl/schrittwahl/gewichte/h1/h1a-dauern.json`).

## Grenzen

- Lernzustände im Katalog sind auf Schulstunden zugeschnitten (etwa verlangt ein Schritt des spielbasierten Ablaufs eine Wissensart, die Kita-Methoden nicht liefern). Die Mindestdauern sind seit dem 2.1.2027 für die Kita eigens gemessen: `data/stufendauern.json`, Bericht `docs/qualitaet/2027-01-02-mindestdauern.md`. Die Messungen oben stammen aus der Zeit davor.
- Die gelernten Tabellen (Methodenwerte, Schrittwerte, Kettenwerte) haben keine Zeilen für `elementar` und bleiben dort neutral.
- Der Stundenleser (GeistBERT) kennt nur die sechs bisherigen Stufen: rund 4.400 Trainingsabläufe, meist Elementarbereich, hatten ein leeres Stufenetikett (`evaluation/kettenfix/setfit/PROTOKOLL.md`). Die App liest die Stufe aber mit Textregeln, die Modellstufe ist nur Kontrollanzeige. Beim nächsten Training das Etikett `elementar` setzen.

## Befehle

```
python3 evaluation/elementarbereich/einbau.py            # Eignung eintragen
python3 evaluation/elementarbereich/einbau.py --zurueck  # wieder entfernen
node scripts/fmt4/projektion.mjs && npm run build:data
```

Nach Änderungen an `data/fmt4/methoden` durch andere Threads `einbau.py` erneut laufen lassen (es ist wiederholbar) und danach projizieren.
