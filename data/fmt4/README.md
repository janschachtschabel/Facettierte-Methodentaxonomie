# FMT 4.x – kanonischer Datenkern

FMT 4.0 hat FMT 2.1 (`data/bausteine`) und FMT 3 (früher `data/fmt3/methoden`) in **einem** Methodenprofil je Methode zusammengeführt.
Seit 2026-12-08 ist `data/fmt3` aus dem Betrieb: Suche und Prüfungen leiten ihre Daten aus den Profilen und den Ordnern
unten ab. Der frühere Stand liegt nur noch in der Git-Historie (Migrationsstand `3d3d7fc`, letzter Stand `a3c6086`, der
Elternteil des Löschcommits); die Pflegeskripte lesen ihn über `scripts/fmt4/archiv.mjs`.
Jede fachliche Eigenschaft ist genau einmal definiert (`facetten.json`) und wird als Aussage im FMT-3-Aussagemodell gespeichert.

| Pfad | Inhalt | Quelle der Wahrheit |
|---|---|---|
| `facetten.json` | Facettenregister: ID, Definition, Werttyp, Vokabular, Rolle, Kraft, Wirkung im Matching, Herkunft (2.1-Feld, FMT-3-Code) | ja |
| `methoden/<kennung>.json` | Methodenprofile: `beschreibung`, `ausfuehrung`, `aussagen[]`, `komposition`, `evidenz`, `quellen`, `kuration`, `provenienz` | ja |
| `ablaufmuster.json` | Ablaufmuster mit Pflichtereignissen, Zeitregeln und Zuordnung der 16 bisherigen Ketten | ja |
| `ansatzregister.json` | 50 didaktische Ansätze, typisiert (Ansatzfamilie, Prinzip, Bildungsaufgabe, Rahmen) | ja |
| `kompetenzrahmen.json` | Register der Kompetenz- und Qualifikationsrahmen (ohne erfundene Kompetenz-IDs) | ja |
| `zielarchitektur.json` | Soll-Ist-Verzeichnis der Zielgliederung (FMT 4.1): Elemente je Ebene mit Status, Fundstelle, Änderungsbedarf und benannten Beziehungen | ja |
| `vokabulare/` | Begriffsvokabulare der Suche und Prüfungen (Bezeichnung, Definition, `altLabels`, Verweise) | ja |
| `suche/` | Suchvertrag (`vertrag.json`, `vertrag-ergaenzung.json`), Merkmale in der Suche, JSON-Schemas und Beispiele | ja |
| `regeln/` | Regeln der Suche, Ablauf- und Auftragsprüfung, Projektion, Kuration, Oberflächentexte, Differenzierungsfälle | ja |
| `uebergang/` | Übergangsdaten aus FMT 3 (Datenkorrekturen, Merkmalsliste), solange Engines sie lesen | ja |
| `migration/bericht.json` | Zählung und Streichliste der Migration | Bericht |
| `migration/fmt3-merkmale.json` | Migrationsstatus je FMT-3-Merkmal, Kompositionsmerkmal und Typisierungsteil (erzeugt von `scripts/fmt4/migrationsregister.mjs`) | Bericht |
| `freigabe/` | Datenänderungen, die fachlich freigegeben werden müssen, bevor sie wirken: FMT-3-Vorschläge, Regelwissen aus E3–E8, Typisierung 3.2.9, Datenkorrekturen | Bericht |
| `../bausteine/*.json` | **erzeugt** per `node scripts/fmt4/projektion.mjs` – nicht von Hand bearbeiten | nein |

## Aussagen

```json
{ "facette": "requirements.space", "wert": "stellflaeche", "rolle": "bedingung", "kraft": "hart",
  "stand": "aktiv", "review": "kuratiert", "quelle": "fmt2.1" }
```

- `stand`: `aktiv` wirkt in Projektion und Zuordnung; `vorschlag` wirkt erst nach Freigabe.
- `eignung`: fehlt = Methode bietet das an; `not_recommended` = für diesen Wert ungeeignet (mit `grund`).
- `quelle`: `fmt2.1` oder `fmt3:<Herkunft>`; `review`: `kuratiert`, `entwurf` (2.1-Status) bzw. `unreviewed` (FMT 3).

## Regelwissen (FMT 4.1)

Was die Planung über eine Methode wissen muss (Einstieg oder Abschluss, Positionierung vor der Gruppe, Anlass, Kanal,
Mindestklasse, schulgeprägt, Gerätearbeit, Methodenfamilie), steht als Facette am Profil – nicht als Kennung im Code.
Merkmale der Anfrage, auf die sich diese Facetten beziehen, sind Situationssignale im Schema `situationssignal` von
`data/vocab.json` (Textmuster, Felder, Bereich, Stufe, Verweise). Gewichte tragen die Vokabularwerte (`gewicht`,
`gesperrtBei`). Muster schreibt man mit Umlauten; sie werden wie der Anfragetext gefaltet.

## Arbeitsablauf

```bash
node scripts/fmt4/projektion.mjs            # data/bausteine aus den Profilen erzeugen
node scripts/fmt4/projektion.mjs --pruefen  # Abweichungen erkennen (läuft auch als Test)
node scripts/fmt4/verlusttest.mjs           # Rundlauf gegen den Ausgangsstand 3d3d7fc
npm run build:data                          # Artefakte bauen
npx tsx scripts/fmt4/messung-300.mts <label> # Erkennungs- und Planungsleistung auf 300 Szenarien (vorher bauen)
node scripts/fmt4/register.mjs --pruefen    # Register aktuell?
node scripts/fmt4/regelwissen.mjs --pruefen # Regelwissen vollständig in den Profilen?
node scripts/fmt4/migrationsregister.mjs    # Migrationsstatus FMT 3 neu schreiben
node scripts/fmt4/archiv-heben.mjs          # Typisierung und Schritte aus kuration.fmt3 heben (idempotent)
```

`scripts/fmt4/migrate.mjs` lief einmalig gegen Commit `3d3d7fc`; erneut ausführen nur mit `--quelle <Verzeichnis mit bausteine/ und fmt3/ des Ausgangsstands>`.

Änderungen von FMT 2.1 bis zum aktuellen Stand: `docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md`.
