# WLO voll ausschöpfen: Praxisabläufe erschließen – Etappe 1 (Bestand, Abruf, Haiku-Vorprüfung) auf Jans PC

Zweck (Jan, 2026-12-19): Aus WLO (enthält z. T. schon OERSI, ZUM, KITAHUB) Szenariobeschreibung, Ablaufkette, Ablauf und
Methoden echter Praxisquellen erschließen oder, wo kein Ablauf vorhanden ist, anreichern. Erst prüft ein kleines Modell
(Haiku), ob ein Eintrag ein Unterrichtsszenario mit Ablauf und methodischem Vorgehen beschreibt; ein starkes Modell (Fable)
bewertet danach nur die guten Treffer (Etappe 2, eigener Auftrag). Danach Lückenanalyse des Katalogs und Golddaten.

Diese Etappe holt nur Bestand und Text und lässt Haiku vorprüfen. **Keine Extraktion, keine Golddaten, Planer nicht laufen lassen.**

## Regeln (wie `scripts/wlo-testsatz/AUFTRAG-PC.md`)

- Rohdaten und Volltexte bleiben lokal unter `.superpowers/wlo-praxis/` (gitignored). Ins Repo nur Metadaten (ID, Titel,
  Anbieter, Lizenz, URL, Typ, Fach, Stufe), Zählwerte und Haiku-Urteile (Klasse, kurze Begründung in eigenen Worten, keine
  wörtlichen Absätze).
- Rechner schonen: Abruf und Konvertierung mit höchstens 50–60 % CPU (z. B. 2–3 Worker, `nice`/niedrige Priorität),
  sonst friert Jans Oberfläche ein.
- Ausgelassen: OER Commons (AGB verbieten Scraping/Mining), YouTube und reine Video-/Bild-/Audio-Einträge, GeoGebra, Serlo-Übungen.
- Höflich abrufen: höchstens 2 Anfragen je Sekunde und Host, `robots.txt` beachten, Fehler protokollieren statt wiederholen.

## Schritt 1: Bestand je Inhaltstyp

edu-sharing ngsearch wie bei den bisherigen Korpora (feste Sortierung `sortProperties`, sonst fehlen ~25 %).
Inhaltstypen (new_lrt, Kennung = letzter Pfadteil von `http://w3id.org/openeduhub/vocabs/new_lrt/…`):

| Inhaltstyp | new_lrt |
|---|---|
| Unterrichtsbaustein | 5098cf0b-1c12-4a1b-a6d3-b3f29621e11d |
| Unterrichtsreihe | 962560fe-d8d0-43e2-ad60-97f070b935c6 |
| Unterrichtseinheit und -sequenz | ef58097d-c1de-4e6a-b4da-6f10e3716d3d |
| Unterrichtsplanung | 7381f17f-50a6-4ce1-b3a0-9d85a482eec0 |
| Unterrichtsidee | 94222751-6c90-4623-9c7e-09e21d885599 |
| Methode / Pädagogische Methode, Konzept | 0a79a1d0-583b-47ce-86a7-517ab352d796, 477115fd-5042-4174-ac39-7c05f8a24766 |
| Experiment (+ Lehr- und Lernmaterial) | fe298cb9-fe5e-400e-8319-9b5b2e77352e, 4735c61a-429b-4909-9f3c-cbf975e2aa0e |
| Lernspiel, Lernspiel-Umgebung | b0495f44-b05d-4bde-9dc5-34d7b5234d76, 975e6e9c-807d-4cc5-93eb-d4d7cb9eedef |
| Recherche- und Lernauftrag | 1cac68e6-dafe-4ce4-a52f-f33cde26da59 |
| Lernpfad, Lernobjekt | ad9b9299-0913-40fb-8ad3-50c5fd367b6a |
| Entdeckendes Lernen (+ Lehr- und Lernmaterial) | 55e55bef-c93f-462f-9163-7731e130a94d, 9a86beb5-1a65-48ca-99c8-e8c789cfe2f8 |
| Rollenspiel (+ Lehr- und Lernmaterial) | abfd1f4c-c649-4086-a985-5d5567d0980f, ac82dc13-3be1-464d-9cdc-88e608d99c39 |
| Projekt (+ Lehr- und Lernmaterial) | 85b94e6e-3246-4371-a0dc-36f309901625, 22823ca9-7175-4b24-892e-19ebbf5fe0e7 |
| Unterrichtsgerüst (edu-pattern) | 67b7cd56-d98b-4731-baec-465fb03703e7 |

Bitte die Kennungen gegen das Vokabular in WLO prüfen (Abfrage mit Facette `ccm:oeh_lrt_aggregated` bzw. dem Feld, das die
bisherigen Abrufe genutzt haben). Je Typ zählen: alle Einträge, davon schon in `scripts/wlo-testsatz/daten/korpus-uebersicht.csv`
oder `frischsatz-korpus.csv`, davon neu; dazu Verteilung nach Anbieter (Top 15), Fach, Stufe und Lizenz.
Ergebnis: `scripts/wlo-praxis/daten/bestand.md`.

## Schritt 2: Abruf und Text

Alle neuen Einträge der Typen aus Schritt 1 abrufen: Metadaten, wwwurl-Seite und bis zu 3 dort verlinkte Dokumente
(PDF/DOCX/ODT/PPTX, Modus „links“, `scripts/wlo-testsatz/konvertiere.py`). Eine Ebene tiefer nur, wenn die Seite < 2.000 Zeichen
liefert. ZUM-Unterrichten-Seiten bevorzugt als Wikitext holen (`/wiki/<Seite>?action=raw`), weil Verlaufstabellen dort strukturiert
sind. lehrer-online-Downloads zeitnah laden (Tokens laufen nach ~25 h ab).
Die schon lokal vorliegenden Texte der bisherigen Korpora (`.superpowers/wlo-planungen/`, `.superpowers/wlo-frischsatz/`) werden
**nicht** neu geholt, sondern in Schritt 3 mit vorgeprüft.

Signale je Text wie `scripts/wlo-testsatz/konvertiere.py signale()` (phasen, sozial, zeiten, verlauf) plus Zeichenzahl und Sprache.
Übersicht nur mit Metadaten und Zählwerten: `scripts/wlo-praxis/daten/korpus.csv`
(Spalten wie `korpus-uebersicht.csv` + `typ`, `sprache`, `quelle_korpus` = neu|planungen|frischsatz).

## Schritt 3: Haiku-Vorprüfung

Alle Einträge mit mindestens 600 Zeichen Text (neue und alte Korpora; ohne die schon als Testfälle verwendeten IDs aus
`daten/faelle/`, `daten/pruefsatz/`, `daten/frischsatz/`, `apps/server/test/wlo-real/*.json`). Subagenten mit Modell **haiku**,
je Subagent etwa 20 Einträge. Jeder Eintrag bekommt Titel, Typ, Fach, Stufe und höchstens 8.000 Zeichen Text (wenn länger:
Anfang plus der Abschnitt mit den meisten Ablauf-Signalen). Haiku liest selbst und entscheidet, kein Skript zur Entscheidung.

Hauptziel ist (Jan, 2026-12-19 09:05), den Katalog auf Vollständigkeit zu prüfen; Golddaten sind der zweite Schritt.
Abläufe stehen in Unterrichtsideen oft **nicht als Tabelle oder Phasenliste**, sondern verdeckt im Fließtext
(„Zunächst … danach … die Gruppen stellen vor …“, Arbeitsaufträge in Reihenfolge, Materialfolge M1–M4). Solche erkannten
Abläufe zählen wie ausdrückliche: Haiku soll sie aktiv suchen und `ablauf_form` angeben.

Frage: Beschreibt der Text ein Unterrichtsszenario mit Ablauf und methodischer Vorgehensweise (ausdrücklich oder erkennbar)? Klassen:

- `stunde` – abgrenzbare Stunde/Sitzung (bis etwa 180 min) mit mindestens zwei Ablaufschritten in Reihenfolge
- `reihe` – Ablauf über mehrere Stunden; eine einzelne Stunde ist daraus abgrenzbar (`reihe_stunde_abgrenzbar: true/false`)
- `methode` – allgemeine Beschreibung einer Methode/Großform mit Ablaufschritten, ohne konkretes Thema oder Lerngruppe
- `aktivitaet` – konkrete Lernaktivität mit Thema und Ziel (z. B. Experiment, Rollenspiel, Rechercheauftrag, Lernspiel,
  Erkundung), Ablauf aber nur angedeutet oder lückenhaft → Kandidat zum Anreichern
- `kein` – Material, Arbeitsblatt, Sachtext, App/Tool, Übersicht oder Linkliste ohne didaktisches Vorgehen; auch Fremdsprache
  ohne Bezug, Login-/Fehlerseiten

Ausgabe je Eintrag eine JSON-Zeile in `scripts/wlo-praxis/daten/vorpruefung-haiku.jsonl`:

```json
{"wlo_id":"…","klasse":"stunde|reihe|methode|aktivitaet|kein","reihe_stunde_abgrenzbar":null,
 "ablauf_form":"tabelle|phasenliste|fliesstext|aufgabenfolge|materialfolge|keine",
 "methoden_genannt":["Namen von Methoden/Großformen, die im Text vorkommen oder erkennbar angewandt werden"],
 "sicher":"hoch|mittel|niedrig","dauer_min":45,"stufe":"primar|sek1|sek2|berufsbildung|hochschule|erwachsenenbildung|foerder|null",
 "kette_hinweis":"eine der 33 Ketten aus data/ketten.json oder null","grossform":"z. B. Experiment, Planspiel, Stationenlernen oder null",
 "grund":"ein Satz in eigenen Worten"}
```

Stichprobe zur Güte: 60 zufällige Einträge (Startwert 20261219, je Klasse etwa gleich viele) zusätzlich von einem Subagenten
mit Modell **fable** blind einordnen lassen; Übereinstimmung (Konfusionsmatrix) in `daten/vorpruefung-stichprobe.md`.

## Schritt 4: Übergabe

- `scripts/wlo-praxis/daten/bestand.md`, `korpus.csv`, `vorpruefung-haiku.jsonl`, `vorpruefung-stichprobe.md`
- `scripts/wlo-praxis/daten/LIESMICH.md`: Abrufweg, Zahlen je Typ und Klasse (Typ × Klasse-Tabelle), Anteil `stunde`+`reihe`+`aktivitaet`
  je Fach und Stufe, Laufzeiten, Fehler, Auffälligkeiten (z. B. Typ trägt fast nie Abläufe).
- Skripte unter `scripts/wlo-praxis/` (Abruf, Signale, Paketbau für Haiku), ohne Zugangsdaten.
- Branch `claude/project-thread-25mo9e` (git pull), nur `scripts/wlo-praxis/**` committen; vorher prüfen, dass `git diff --stat`
  keine Datei aus `.superpowers/` und keine Datei über 5 MB enthält; pushen.
