# Frischer WLO-Testsatz (200–300 Verlaufspläne) – Arbeitsschritte auf Jans PC

Zweck (Jan, 2026-12-11 20:31/20:32): Der Prüfsatz ist zweimal für Entscheidungen genutzt und nicht mehr unabhängig.
Für eine ehrliche Schlusszahl braucht es einen frisch gezogenen Satz aus WLO, der noch nie angesehen wurde,
gezielt aus dünn belegten Fächern, Stufen und Dauern. Jan hat Abruf und Aufbereitung auf seinem PC für diesen Zweck
freigegeben („du kannst auch 200-300 alternativen datensätze von wlo extrahieren und aufbereiten“).

Es gelten dieselben Regeln wie in `AUFTRAG-PC.md` (Lizenz, Ablage, JSON-Format, Extraktionsregeln) und wie beim
Prüfsatz (`daten/LIESMICH.md`: Reihenabläufe ohne abgrenzbare Stunde verwerfen, Texte einer anderen Einheit verwerfen).
Rohdaten und Volltexte bleiben lokal unter `.superpowers/wlo-frischsatz/` (gitignored). Ins Repo nur abgeleitete Struktur.

**Den Planer nicht auf diesen Fällen laufen lassen und keine Planer-Ergebnisse ansehen.** Gemessen wird erst danach in der Cloud.

## Schritt 1: Ausschlussliste

Belegt sind alle `wlo_id` aus `daten/faelle/`, `daten/pruefsatz/`, `daten/verworfen.csv`, `daten/pruefsatz-verworfen.csv`.
Zusätzlich Dubletten über URL (ohne Query/Fragment) und über normalisierten Titel ausschließen.

## Schritt 2: Pool

1. Die 106 ungenutzten Kandidaten aus `daten/korpus-uebersicht.csv` (kandidat=1, nicht belegt).
2. Neuer Abruf aus WLO (edu-sharing ngsearch wie beim ersten Korpus, feste Sortierung `sortProperties`, sonst fehlen Treffer):
   Einträge, die **nicht** in `korpus-uebersicht.csv` stehen und wahrscheinlich einen Stundenverlauf enthalten:
   - weitere Inhaltstypen (new_lrt) neben Unterrichtsplan, die Stundenabläufe tragen können, z. B. Unterrichtsbaustein,
     Unterrichtseinheit, Handreichung/Lehrkräftematerial; Werte im WLO-Vokabular `new_lrt` nachsehen;
   - Volltextsuche nach Verlaufsplan, Stundenverlauf, Unterrichtsverlauf, Stundenentwurf, Unterrichtsentwurf, Ablaufplan, Stundenplanung;
   - dabei gezielt die dünnen Zellen (Schritt 3) abfragen (Fach- und Stufenfilter).
3. Unterrichtspläne aus `korpus-uebersicht.csv` mit kandidat=0, deren Text fehlte (zeichen klein), noch einmal tiefer abrufen
   (verlinkte PDFs der wwwurl-Seite, eine Ebene weiter). lehrer-online-Download-Links laufen nach ~25 h ab: zeitnah laden.

Text holen wie beim ersten Korpus (Modus „links“, `konvertiere.py`), Signale wie `uebersicht.py`
(Kandidat = `phasen >= 2` und (`zeiten >= 2` oder `verlauf`)). Übersicht nur mit Metadaten und Zählwerten nach
`daten/frischsatz-korpus.csv` (gleiche Spalten wie `korpus-uebersicht.csv`).

## Schritt 3: Ziehen mit Vorrang für dünne Zellen

Bisher (178er + Prüfsatz, 278 Pläne) dünn belegt:
- Fächer: Mathematik (7), Deutsch (14), Fremdsprachen (Englisch 6, Spanisch 1, Französisch 0, Latein 0), Kunst (5), Musik (5),
  Sport (5), Religion/Ethik/Philosophie (8), berufliche Fächer (Pflege, Metall, Elektro, Hauswirtschaft, Rechnungswesen), Chemie (8).
- Stufen: Sek II (49), Berufsbildung (25), Primar (40), Hochschule/Erwachsenenbildung/Förder (zusammen 4).
- Dauer: bis 30 Minuten (2), 46–60 Minuten (3), über 90 Minuten (2).
- Stark belegt (höchstens je 15 neue Pläne): Informatik, Biologie, Physik, Sachunterricht, Wirtschaft, Medienbildung.

Lesereihenfolge: Kandidaten aus dünnen Zellen zuerst (Fach × Stufe), innerhalb der Zelle gemischt mit Startwert 20261214.
Lesen, bis **250 Verlaufspläne** vorliegen (mindestens 200; höchstens 300), oder der Pool erschöpft ist.
Die Reihenfolge vorher festlegen und mit `daten/frischsatz-reihenfolge.txt` ablegen (nur IDs).

## Schritt 4: Extraktion

Je Fall wie `AUFTRAG-PC.md` Schritt 3 (nur aus dem Text, Ziele in eigenen Worten, nichts erfinden, erste vollständige Stunde).
Ablage `daten/frischsatz/<wlo_id>.json`. 10 zufällige Fälle unabhängig doppelt extrahieren, Abweichungen in
`daten/frischsatz-doppelextraktion.md`.

## Schritt 5: Zusammenführen und Übergabe

- `apps/server/test/wlo-real/frischsatz.json`: alle Verlaufspläne, gleiches Format wie `faelle.json`, sortiert nach wlo_id
  (analog `pruefsatz.py zusammen`, Ziel und Ordner angepasst).
- `daten/frischsatz-verworfen.csv` (wlo_id, titel, fachbereich, stufe, kategorie, grund).
- Abschnitt „Frischer Testsatz“ in `daten/LIESMICH.md`: Pool, Abruf, Reihenfolge, Zahlen je Fach/Stufe/Dauer, Verworfene nach Kategorie.
- Branch `claude/wlo-frischsatz` (git pull), nur `scripts/wlo-testsatz/**` und `apps/server/test/wlo-real/frischsatz.json` committen,
  vorher prüfen, dass `git diff --stat` keine Datei aus `.superpowers/` und keine Datei über 2 MB enthält, pushen.
