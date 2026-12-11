# WLO-Testsatz: abgeleitete Daten (Stand 2026-12-11)

Nur Struktur- und Metadaten; Rohdaten und Volltexte bleiben lokal unter `.superpowers/wlo-planungen/`.

- `korpus-uebersicht.csv`: alle 4.716 abgerufenen Einträge mit Metadaten und Verlaufsplan-Signalen (617 Kandidaten).
- `faelle/<wlo_id>.json`: 309 bearbeitete Fälle (180 Stichprobe + 65 Ersatz Runde 1 + 64 Ersatz Runde 2), davon 178 Verlaufspläne.
  Ersatz zuerst aus derselben Zelle Fachbereich × Stufe (ersatz.txt, dann weitere Kandidaten, Startwerte 20261211/20261212).
- `verworfen.csv`: 131 Fälle ohne Verlaufsplan mit Grund.
- `../../../apps/server/test/wlo-real/faelle.json`: die 178 Verlaufspläne, sortiert nach wlo_id; titel/anbieter/lizenz/url aus den WLO-Metadaten.
- `doppelextraktion.md`: 10 Fälle zweimal unabhängig extrahiert.
- `methoden-abgleich.csv`: 1.868 Einträge vom Inhaltstyp „Methoden“ gegen `data/fmt4/methoden` (treffer/aehnlich/fehlt/sammlung/keine_methode).
- `methoden-in-plaenen.csv`: Methodenangaben aus `referenz.phasen[].methode` mit Häufigkeit und Abgleich (treffer/aehnlich/fehlt/umschreibung).

Bekannte Einschränkungen:
- Bei 8 der 178 Fälle gehört der abgerufene Text zu einer anderen Einheit als WLO-Titel/URL (im Feld `unsicher` vermerkt):
  06a3d231, 0c9bb1d9, 2a5cadb3, 3e20a072, 81b4d3b3, 8340e1db, b356644e, f9ecc702. Eingabe und Referenz passen zueinander, Titel/URL nicht.
- Die erste Runde hat Abläufe über eine ganze Reihe ohne Stundengrenze uneinheitlich behandelt (teils erster Block übernommen, teils verworfen);
  ab Runde 1 der Ersatzfälle wurde einheitlich verworfen („nur Reihenablauf“). Betroffene übernommene Fälle tragen einen Hinweis in `unsicher`.
- `methode` ist oft eine freie Umschreibung; Benennungen schwanken zwischen zwei Extraktionen (s. doppelextraktion.md).

## Zurückgehaltener Prüfsatz (Stand 2026-12-11)

Zweck: nach Änderungen am Planer messen, ob Verbesserungen über die 178 Fälle hinaus tragen. Erst nach Abschluss der Planer-Änderungen auswerten.

- Kandidaten: die 308 Unterrichtsplan-Kandidaten aus `korpus-uebersicht.csv`, die weder in `faelle/` noch in `verworfen.csv` vorkommen.
- `../pruefsatz.py ziehen`: Lesereihenfolge geschichtet nach Fachbereich × Stufe (Startwert 20261213, jede Zelle gemischt und gleichmäßig über die Reihenfolge verteilt).
  Gelesen wurden die ersten 202 Einträge der Reihenfolge, bis 100 Verlaufspläne vorlagen.
- `pruefsatz/<wlo_id>.json`: alle 202 gelesenen Fälle; `pruefsatz-verworfen.csv`: 102 Verworfene mit Kategorie
  (nur Reihenablauf 49, kein Ablauf 27, Text fehlt 16, anderer Text 10).
- `../../../apps/server/test/wlo-real/pruefsatz.json`: die 100 Verlaufspläne, gleiches Format wie `faelle.json`, sortiert nach wlo_id.
- Regeln einheitlich: Reihenabläufe ohne abgrenzbare Stunde verworfen; Texte, die zu einer anderen Einheit gehören, ebenfalls verworfen
  (im Unterschied zu den 8 übernommenen Fällen des Testsatzes).

## Frischer Testsatz (Stand 2026-12-11)

Zweck: eine ehrliche Schlusszahl auf Plänen, die vorher nie angesehen wurden (der Prüfsatz wurde zweimal für Entscheidungen genutzt).
Der Planer ist auf diesen Fällen nicht gelaufen. Ablauf und Regeln: `../AUFTRAG-FRISCHSATZ.md`, Skript `../frischsatz.py`.

- **Ausschluss:** alle `wlo_id` aus `faelle/`, `pruefsatz/`, `verworfen.csv`, `pruefsatz-verworfen.csv` und die 14 beim Prüfsatz
  zusätzlich gelesenen Fälle (`frischsatz-ausschluss-zusatz.txt`); Dubletten über URL (ohne Query/Fragment) und normalisierten Titel.
- **Abruf (edu-sharing ngsearch, feste Sortierung):** Unterrichtsidee, Unterrichtsbaustein/-reihe, Unterrichtsplan und Volltextsuche
  (Verlaufsplan, Stundenverlauf, Unterrichtsverlauf, Stundenentwurf, Unterrichtsentwurf, Ablaufplan, Stundenplanung); Serlo, YouTube,
  GeoGebra und OER Commons ausgelassen. 3.621 neue Einträge geholt (Seite + bis zu 3 verlinkte Dokumente). Dazu 752 Unterrichtspläne
  aus `korpus-uebersicht.csv` ohne Text (< 2.000 Zeichen) eine Ebene tiefer abgerufen: nur 9 lieferten danach mehr Text, 2 wurden Kandidaten.
- **`frischsatz-korpus.csv`:** Metadaten und Signale der neu bzw. tiefer abgerufenen Einträge (gleiche Spalten wie `korpus-uebersicht.csv`).
- **Reihenfolge (`frischsatz-reihenfolge.txt`, nur IDs, vor dem Lesen festgelegt):** Rang dünnes Fach × dünne Stufe, eines von beiden,
  übrige, stark belegte Fächer; innerhalb des Rangs Zellen gemischt und gleichmäßig verteilt.
  - Runde 1 (Startwert 20261214): 341 Kandidaten (92 ungenutzte aus `korpus-uebersicht.csv`, 249 neue). Ergab nur rund ein Drittel Pläne.
  - Runde 2 (Startwert 20261215): Pool erweitert um Lehrer-Online (alle Inhaltstypen außer News/Artikel/Video/Bild/Blog/Audio) und
    die Suchwörter Doppelstunde, Unterrichtsstunde, Stundenablauf, Sozialform, „Einstieg Erarbeitung Sicherung“, Unterrichtsskizze,
    Stundenbild, Verlaufsskizze (958 Einträge geholt): +91 Kandidaten, an die Reihenfolge angehängt.
  - Runde 3 (Startwert 20261216): zusätzlich schwächere Signale (`frischsatz.py`, `locker()`: Phasen ≥ 2 und Sozialformen ≥ 2,
    oder Phase ≥ 1, Zeiten ≥ 2 und Sozialform ≥ 1; ohne Methoden/Lernobjekte): +173 Kandidaten, angehängt.
  - Alle 605 Einträge der Reihenfolge wurden gelesen; der Pool ist damit erschöpft.
- **`frischsatz/<wlo_id>.json`:** 600 gelesene Fälle; 5 weitere Pläne aus stark belegten Fächern über der Grenze von 15
  (Biologie 4, Informatik 1) liegen nur lokal (`frischsatz-ueberzaehlig.txt`, nur IDs).
- **Vereinheitlicht** (`frischsatz.py vereinheitlichen`, in Lesereihenfolge): Blöcke über 180 Min. verworfen (8, v. a. Fortbildungstage);
  inhaltsgleiche Pläne nur einmal (2 als „anderer Text“); stark belegte Fächer höchstens 15.
- **`../../../apps/server/test/wlo-real/frischsatz.json`:** 192 Verlaufspläne, gleiches Format wie `faelle.json`, sortiert nach wlo_id
  (Runde 1: 114, Runde 2: 28, Runde 3: 50).
  - Stufe: sek1 91, sek2 34, primar 22, erwachsenenbildung 17, berufsbildung 13, hochschule 3, foerder 2, ohne Angabe 10.
  - Fächer (eingabe.fach, Auswahl): Politik 37, Informatik 15, Biologie 15, Religion/Ethik/Philosophie rund 25, Sport 13, Chemie 11, Physik 9,
    Deutsch 6, Sachunterricht 6, Mathematik 4, Kunst 4, Englisch 2, Französisch 2, Musik 1, berufliche Fächer etwa 13.
  - Dauer (dauer_min, sonst summe_min): bis 30 Min. 1, 31–45 Min. 42, 46–60 Min. 9, 61–90 Min. 93, über 90 Min. 13, unbekannt 34.
    Minuten im Text bei 108 Plänen.
- **`frischsatz-verworfen.csv`:** 408 Verworfene: kein Ablauf 204, nur Reihenablauf 123, anderer Text 45, Text fehlt 36.
- **`frischsatz-doppelextraktion.md`:** 10 zufällige Pläne (Startwert 20261214) unabhängig zweimal extrahiert.

Bekannte Einschränkungen:
- Ziel 250 (mindestens 200) nicht erreicht: WLO enthält außerhalb der bisherigen Sätze kaum weitere Stundenverläufe. Unterrichtsideen
  und -bausteine sind überwiegend Materialsammlungen oder Reihenabläufe; viele Lehrer-Online-Adressen leiten auf Übersichtsseiten
  oder fremde Einheiten um („anderer Text“, „Text fehlt“).
- Dünne Fächer bleiben dünn (Mathematik 4, Englisch 2, Französisch 2, Musik 1, Spanisch/Latein 0). Politik (vor allem bpb-Bausteine)
  ist stark vertreten. 17 Pläne sind Lehrkräftefortbildungen (überwiegend ComeIn, MLLdigital) mit Stufe erwachsenenbildung.
- Bei 10 Plänen nennen weder Text noch WLO-Metadaten eine Stufe (`stufe: null`), bei einem kein Fach.
- Runden 2/3 lasen mit ergänzten Regeln (Fortbildungsblöcke ≤ 180 Min., Minutenspannen mit Untergrenze, textgleiche Einträge);
  für Runde 1 wurden die ersten beiden über `vereinheitlichen` nachgezogen. Grenzfälle stehen je Fall in `unsicher`.
