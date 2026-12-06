# FMT 4.0 – kanonischer Datenkern

FMT 4.0 führt FMT 2.1 (`data/bausteine`) und FMT 3 (`data/fmt3/methoden`) in **einem** Methodenprofil je Methode zusammen.
Jede fachliche Eigenschaft ist genau einmal definiert (`facetten.json`) und wird als Aussage im FMT-3-Aussagemodell gespeichert.

| Pfad | Inhalt | Quelle der Wahrheit |
|---|---|---|
| `facetten.json` | Facettenregister: ID, Definition, Werttyp, Vokabular, Rolle, Kraft, Wirkung im Matching, Herkunft (2.1-Feld, FMT-3-Code) | ja |
| `methoden/<kennung>.json` | Methodenprofile: `beschreibung`, `ausfuehrung`, `aussagen[]`, `komposition`, `evidenz`, `quellen`, `kuration`, `provenienz` | ja |
| `ablaufmuster.json` | Ablaufmuster mit Pflichtereignissen, Zeitregeln und Zuordnung der 16 bisherigen Ketten | ja |
| `ansatzregister.json` | 50 didaktische Ansätze, typisiert (Ansatzfamilie, Prinzip, Bildungsaufgabe, Rahmen) | ja |
| `kompetenzrahmen.json` | Register der Kompetenz- und Qualifikationsrahmen (ohne erfundene Kompetenz-IDs) | ja |
| `migration/bericht.json` | Zählung und Streichliste der Migration | Bericht |
| `freigabe/` | Datenänderungen, die fachlich freigegeben werden müssen, bevor sie wirken | Bericht |
| `../bausteine/*.json` | **erzeugt** per `node scripts/fmt4/projektion.mjs` – nicht von Hand bearbeiten | nein |

## Aussagen

```json
{ "facette": "requirements.space", "wert": "stellflaeche", "rolle": "bedingung", "kraft": "hart",
  "stand": "aktiv", "review": "kuratiert", "quelle": "fmt2.1" }
```

- `stand`: `aktiv` wirkt in Projektion und Zuordnung; `vorschlag` wirkt erst nach Freigabe.
- `eignung`: fehlt = Methode bietet das an; `not_recommended` = für diesen Wert ungeeignet (mit `grund`).
- `quelle`: `fmt2.1` oder `fmt3:<Herkunft>`; `review`: `kuratiert`, `entwurf` (2.1-Status) bzw. `unreviewed` (FMT 3).

## Arbeitsablauf

```bash
node scripts/fmt4/projektion.mjs            # data/bausteine aus den Profilen erzeugen
node scripts/fmt4/projektion.mjs --pruefen  # Abweichungen erkennen (läuft auch als Test)
node scripts/fmt4/verlusttest.mjs           # Rundlauf gegen den Ausgangsstand 3d3d7fc
npm run build:data                          # Artefakte bauen
npx tsx scripts/fmt4/messung-300.mts <label> # Erkennungs- und Planungsleistung auf 300 Szenarien
```

`scripts/fmt4/migrate.mjs` lief einmalig gegen Commit `3d3d7fc`; erneut ausführen nur mit `--quelle <Verzeichnis mit bausteine/ und fmt3/ des Ausgangsstands>`.
