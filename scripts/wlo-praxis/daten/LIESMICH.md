# WLO-Praxisabläufe, Etappe 1 (Abruf 2026-12-19)

Bestand, Text und Vorprüfung der WLO-Einträge, die Unterrichtsabläufe enthalten könnten (Auftrag: `../AUFTRAG-ERSCHLIESSUNG.md`).
Volltexte liegen nur lokal unter `.superpowers/wlo-praxis/`; hier stehen Metadaten, Zählwerte und Urteile.

## Ergebnis

- 8.911 Einträge beurteilt, 3.733 (42 %) mit Ablauf: 1.227 `stunde`, 1.307 `reihe` (583 mit abgrenzbarer Stunde), 1.199 `aktivitaet`.
  Dazu 312 `methode` und 4.866 `kein`.
- Neue Einträge tragen häufiger Abläufe (50 %) als der frühere Frischsatz (27 %); die früheren Planungen liegen ebenfalls bei 50 %.
- Für Etappe 2 kommen nach `../PLAN.md` 3.321 Einträge infrage (`stunde`, `reihe` mit abgrenzbarer Stunde, `methode`, `aktivitaet`).
  Ohne die 131 segu-Seiten in `methode` (siehe Auffälligkeiten) sind es 3.190.

## Dateien

| Datei | Inhalt |
|---|---|
| `bestand.md` | Einträge je Inhaltstyp, bekannt/neu/ausgelassen, Anbieter, Fach, Stufe, Lizenz |
| `korpus.csv` | 15.156 Einträge: Metadaten, Textquelle, Zeichenzahl, Stichwortsignale, `ki_vorbehalt`, `url`, `url_ursprung` |
| `vorpruefung-haiku.jsonl` | ein Urteil je Eintrag (Felder siehe `../anleitung-vorpruefung.md`) |
| `vorpruefung-uebersicht.md` | Klassen je Korpus, Typ, Fachbereich, Stufe und Textquelle; Ketten, Großformen, Methoden |
| `vorpruefung-stichprobe.md` | Vergleich mit Fable an 60 Einträgen |

Skripte in `..`, in Reihenfolge: `meta.py` (Metadaten), `bestand.py`, `holen.py` (Abruf), `texte.py` (Text, Signale, `korpus.csv`),
`pakete.py bauen|pruefen`, `vertauscht.py` (vertauschte Antworten suchen), `stichprobe.py ziehen|auswerten`, `uebersicht.py`.

## Abrufweg

1. edu-sharing ngsearch ohne Anmeldung, Feld `ccm:oeh_lrt`, 20 Kennungen, feste Sortierung: 23.364 Einträge, davon 16.121 neu.
2. Nicht abgerufen: 9.441 (Serlo 8.014, OER Commons 914, Video/Bild/Audio 439, GeoGebra 74). Bleiben 6.680.
3. Seite und bis zu drei verlinkte Dokumente, in WLO gespeicherte Dateien, sonst die Beschreibung; höchstens 2 Anfragen je Sekunde
   und Host, `robots.txt` beachtet, Fehler nicht wiederholt.
4. Haiku las jeden Text ab 600 Zeichen (höchstens 8.000 Zeichen: Anfang und ablaufreichster Abschnitt). 8.232 Texte in 734 Paketen,
   679 textgleiche Einträge übernehmen das Urteil ihres Zwillings.

| Korpus | Einträge | ab 600 Zeichen | beurteilt |
|---|---:|---:|---:|
| neu | 6.680 | 3.910 | 3.816 |
| planungen | 4.716 | 2.651 | 1.947 |
| frischsatz | 3.760 | 3.581 | 3.148 |

Die 1.231 nicht beurteilten Einträge ab 600 Zeichen sind schon verwendete Testfälle oder nach dem Entfernen von Füllzeichen kürzer.
2.123 neue Einträge haben nur eine kurze Beschreibung und blieben ungelesen.

**Laufzeiten:** Abruf 60 min (4 Arbeiter, niedrige Priorität), Textwandlung 4 min, Ursprungsadressen 10 min, Vorprüfung rund 2 h
(12 Subagenten gleichzeitig, je 3 Pakete in 80–160 s und rund 190.000 Token).

**Fehler beim Abruf** (Anfragen beider Läufe): durch `robots.txt` gesperrt 3.505, Seite fehlt (404) 659, Datei zu groß 306, Host nicht
erreichbar 236, Zugriff verweigert (403) 109, Zertifikat 43, Name nicht auflösbar 32, Zeitüberschreitung 18.

## WLO-Typ × Klasse

Ein Eintrag kann mehrere Typen tragen. Tabellen je Fachbereich und Stufe: `vorpruefung-uebersicht.md`.

| WLO-Typ | stunde | reihe | methode | aktivitaet | kein | beurteilt | mit Ablauf |
|---|---:|---:|---:|---:|---:|---:|---:|
| Unterrichtsplanung | 444 | 778 | 61 | 254 | 1206 | 2743 | 54 % |
| Unterrichtsbaustein | 274 | 182 | 162 | 215 | 1525 | 2358 | 28 % |
| Unterrichtsidee | 217 | 103 | 43 | 170 | 656 | 1189 | 41 % |
| Unterrichtseinheit | 147 | 313 | 9 | 171 | 482 | 1122 | 56 % |
| Experiment | 130 | 33 | 3 | 314 | 343 | 823 | 58 % |
| nur Suchtreffer früherer Korpora | 61 | 47 | 15 | 63 | 574 | 760 | 22 % |
| Lernspiel | 59 | 11 | 5 | 105 | 355 | 535 | 33 % |
| Lernpfad/Lernobjekt | 74 | 68 | 6 | 60 | 184 | 392 | 52 % |
| Methode | 50 | 60 | 29 | 55 | 123 | 317 | 52 % |
| Projekt | 17 | 55 | 15 | 42 | 86 | 215 | 53 % |
| Entdeckendes Lernen | 13 | 26 | 9 | 26 | 84 | 158 | 41 % |
| Recherche-/Lernauftrag | 7 | 33 | 2 | 23 | 55 | 120 | 52 % |
| Unterrichtsreihe | 10 | 22 | 3 | 12 | 46 | 93 | 47 % |
| Rollenspiel | 5 | 1 | 2 | 8 | 6 | 22 | 64 % |
| Unterrichtsgerüst | 5 | 2 | 0 | 3 | 4 | 14 | 71 % |

- **Viele Abläufe:** Experiment, Unterrichtseinheit, Unterrichtsplanung, Projekt. Rollenspiel und Unterrichtsgerüst liegen höher, aber
  bei nur 22 und 14 Einträgen.
- **Wenige:** Unterrichtsbaustein (28 %) und Lernspiel (33 %), in absoluten Zahlen trotzdem 671 und 175 Treffer.
- **Nach Fach:** gesellschaft 49 %, nawi-technik 46 %; am wenigsten uebergreifend 24 % und sprachen 30 %.
- **Nach Stufe:** berufsbildung 54 %, sek2 51 %, sek1 44 %, primar 27 %, erwachsenenbildung 18 % (92 Einträge).
- **Nach Textquelle:** Dokumente 68 %, Webseiten 31 %. Der Ablauf steht oft erst im verlinkten Dokument.

## Wie verlässlich die Urteile sind

Fable las 60 Einträge blind (je Klasse 12). Fable ist die Vergleichsmeinung, keine geprüfte Wahrheit.

- Ablauf ja oder nein: 55 von 60 gleich. Gleiche Klasse: 42 von 60.
- `reihe` und `kein` stimmten immer überein, `aktivitaet` in 8, `stunde` in 7, `methode` nur in 3 von 12 Fällen.
- Keiner der 12 `kein`-Einträge war für Fable ein Ablauf; bei so wenigen Fällen könnten trotzdem bis zu 22 % übersehen sein.
- Urteile mit Sicherheit `niedrig` stimmten in 2 von 8 Fällen. Das betrifft vor allem `aktivitaet` (410 von 1.199).
- Der Kettenhinweis war in 19 von 33 Fällen gleich und taugt nur als grobe Richtung.

## Auffälligkeiten

- **`methode` ist unzuverlässig.** 131 der 312 Einträge sind segu-Seiten. Deren Dokument enthält oft angehängte Standardblätter
  (Zeittafel, Anleitung zur Quellenanalyse), die Haiku statt des eigentlichen Moduls beurteilt hat. Vor Etappe 2 aussortieren oder den
  Seitentext ohne Dokument neu lesen.
- **Stichwortsignale übersehen die meisten Abläufe.** Nur 544 der 3.733 Einträge mit Ablauf (15 %) erfüllen die frühere Kandidatenregel
  (`kandidat` in `korpus.csv`). Umgekehrt tragen 544 von 628 Kandidaten einen Ablauf.
- **Form der Abläufe:** 1.374 im Fließtext, 957 als Aufgabenfolge, 860 als Phasenliste, nur 153 als Tabelle.
- **Keine passende Kette** nannte Haiku bei 538 Einträgen. 335 davon sind `aktivitaet`, oft mit zu knappem Text. Für die Lückenprüfung
  sind die 203 aus `stunde` und `reihe` der bessere Einstieg, zuerst die 47 mit Sicherheit `hoch`.
- **Selten belegte Ketten** (höchstens 6 Einträge): pruefungsvorbereitung, auftakt, kondition-training, vollstaendige-handlung,
  peer-review-feedback, pbl-siebensprung, flipped-qa.
- **Methodennamen:** 3.913 Schreibweisen, 3.325 nur einmal. Sie sind nicht zusammengeführt und nicht mit dem Katalog abgeglichen.
- **Fremde Textteile (nachträglich gefunden, 2026-12-19).** Tote Adressen leiten oft auf eine Sammelseite um, deren Inhalt und Dokumente dann
  als Text beim Eintrag landeten. 1.394 der 8.911 beurteilten Einträge enthalten solche Teile (862 `kein`, 158 `reihe`, 136 `methode`,
  135 `aktivitaet`, 103 `stunde`); bei 784 bleibt ohne sie weniger als 600 Zeichen eigener Text. Deren Haiku-Urteile gelten dem fremden Text und
  sind nicht verlässlich, die Zahlen oben enthalten sie noch. Für Etappe 2 sind die Teile entfernt (`bewerten.py`, `texte_sauber`):
  371 Einträge betroffen, 88 entfallen (`bewertung-ausschluss.txt`).
- **Titel und Text passen nicht immer zusammen.** Einzelne Texte enthalten zwei Beiträge oder den Text eines anderen.
- **Vertauschte Antworten:** Einige Subagenten hatten Antworten zweier Pakete vertauscht. Die gefundenen Fälle sind neu gelesen oder
  zurückgetauscht. `vertauscht.py` nennt noch neu-076, neu-255, neu-294 und alt-374; die Titel dieser drei `neu`-Pakete passen zu den
  Antworten, bei alt-374 ist es ein Gleichstand mit dem nur zwei Einträge großen alt-375, dessen Antworten passen.

## Etappe 2: Bewertung durch Fable (läuft, fortsetzbar)

Auftrag: `../AUFTRAG-BEWERTUNG.md`, Anleitung für die Subagenten: `../anleitung-bewertung.md`. Aktuelle Zahlen und der Weg zum Fortsetzen stehen in
`bewertung-stand.md`.

- `bewertung-reihenfolge.txt`: Paket und wlo_id in fester Reihenfolge. Zuerst Stunden und Reihen ohne passende Kette, dann Stunden, abgrenzbare
  Reihen, Aktivitäten, Methoden ohne segu, zuletzt Reihen ohne abgrenzbare Stunde; seltene Ketten jeweils vorn, unsichere Haiku-Urteile hinten.
- `bewertung/<paket>.jsonl`: eine Zeile je Eintrag. Eine vorhandene gültige Datei heißt: Paket erledigt.
- `bewertung-ausschluss.txt`: 88 Einträge ohne genug eigenen Text.
- `text_passt` gibt es ab Paket b021; davor steht ein Hinweis nur in `luecke`.
- Fortsetzen: `python -X utf8 scripts/wlo-praxis/bewerten.py stand` nennt die nächsten offenen Pakete.

Zwischenstand 2026-12-19, angehalten bei 99 % des Wochenkontingents: 269 von 3.746 Einträgen (56 von 752 Paketen).

| Merkmal | Einträge |
|---|---|
| brauchbar | 230 |
| davon stunde / aktivitaet / reihe / reihe-stunde | 78 / 64 / 57 / 31 |
| gold_tauglich | 70 |
| angereichert (mehr als die Hälfte der Schritte ergänzt) | 0; einzelne Schritte ergänzt: 46 |
| ohne passende Kette | 47 |
| Ablaufmuster / Ansatz / Großform fehlt | 38 / 29 / 23 |

Mehrfach genannte Lücken, von Hand gruppiert. Ketten: Feier und Ritual (8), Selbstlernpfad (6), Selbsterkundung und Berufswahl (5), Raumanalyse (4),
Zukunftswerkstatt und Zukunftsentwurf (3), Stationenarbeit (3), vom Problem zum Handlungsplan (3). Großformen: digitaler Lernpfad (10),
Gottesdienst oder Andacht (9).

- **Nicht repräsentativ.** Die Reihenfolge beginnt absichtlich mit Einträgen ohne Kettenhinweis und mit seltenen Ketten. Der Anteil ohne Kette (47 von 230)
  lässt sich nicht auf den ganzen Bestand übertragen.
- **Noch keine Doppelbewertung.** Wie verlässlich die Urteile sind, ist offen; die 30 Einträge folgen beim Fortsetzen.
- **Nachgetragenes Feld.** Fehlte `ergaenzt` bei einem Ablaufschritt, setzt `bewerten.py stand` `false`. Das ist eine Annahme, kein Urteil von Fable.

## Rechte

- 945 Einträge tragen `ki_vorbehalt = 1`: Der Anbieter behält sich die Nutzung für KI-Training vor. 240 davon sind beurteilt, 12 haben
  einen Ablauf. Vor einem Training ausschließen.
- 681 Einträge mit Ablauf haben keine Lizenzangabe, 509 eine eigene (`CUSTOM`), 405 `COPYRIGHT_FREE` (kostenfrei zugänglich, nicht
  automatisch nachnutzbar). Vor Golddaten im Einzelfall prüfen.

## Ursprungsadressen (Nachweisdienste)

- Regel: Zeigt die `wwwurl` auf einen Nachweisdienst, wird die Ursprungsadresse aus den übrigen WLO-Feldern genommen und dort nach
  der eigenen `robots.txt` abgerufen.
- **rpi-virtuell** (2.124 neue Einträge): sperrt automatischen Abruf in der `robots.txt`. WLO hat dazu keine gespeicherten Dateien
  (nur Vorschaubilder); Beschreibung ab 600 Zeichen bei rund 680, ab 300 bei rund 1.420. Das Feld `ccm:metadatacontributer_provider`
  (vCard) nennt bei 1.298 Einträgen eine konkrete Adresse außerhalb von rpi-virtuell (1.292 verschiedene, 197 Hosts; RPI EKKW-EKHN 255, RPI Loccum 187,
  RPZ Heilsbronn 63); 1.296 abgerufen, 974 lieferten mindestens 600 Zeichen Text, 397 tragen Ablaufsignale.
- **twillo** (440) sperrt `/edu-sharing/` und ist selbst der Speicherort: kein Feld nennt eine andere Adresse des Materials; Links in
  117 Beschreibungen sind Literatur-DOIs. Ebenso ohne Gewinn: zoerr.de, openedu-rlp.de, OERSI-Nachweise (dort zeigt die `wwwurl` schon auf das
  Material, das Anbieterfeld auf den Nachweis).
- **LearningApps** behält sich in der `robots.txt` die Nutzung durch KI vor (`use=reference`): Seiten nicht abgerufen, nur in WLO
  gespeicherter Text.
