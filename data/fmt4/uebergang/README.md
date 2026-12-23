# Übergangsdaten (entfällt mit Schritt 4)

Was hier liegt, braucht nur die bisherige Anzeige der FMT-3-Schicht (Merkmale F01–F55, Sichten, Kennungen, Katalogstand).
Es ist **kein** Teil des Datenkerns FMT 4.1 und kein öffentlicher Vertrag. Die Dateien sind inhaltsgleich mit dem
Ausgangsstand (Archiv: Commit `3d3d7fc`, `data/fmt3/…`); nur der Dateiname verliert den Versionssuffix.
Alles hier entfällt mit Schritt 4 (Oberfläche auf Facetten statt Merkmale und Sichten).

| Datei | früher | Leser |
|---|---|---|
| `merkmale.json` | `taxonomie/merkmale_3.2.json` | `ladeFmt3Statisch` → `Fmt3Data.merkmale` (Anzeige, Systematik, MCP `describe_vocabulary`, Texte des Textmodells); entfällt mit Schritt 4 |
| `sichten.json` | `taxonomie/sichten_3.2.json` | `ladeFmt3Statisch` → `Fmt3Data.sichten` (Methodenseite, Systematik); entfällt mit Schritt 4 |
| `kennungen-historie.json` | `taxonomie/kennungen_historie_3.0.json` | `Fmt3Data.taxonomie.kennungenHistorie` (Systematik); entfällt mit Schritt 4 |
| `kompatibilitaet.json` | `taxonomie/kompatibilitaet_3.2.json` | `Fmt3Data.taxonomie.kompatibilitaet` (Systematik); entfällt mit Schritt 4 |
| `katalogstand.json` | `katalog/katalogstand_3.0.json` | `Fmt3Data.katalog.katalogstand` (Systematik); entfällt mit Schritt 4 |
| `datenkorrekturen.json` | `katalog/datenkorrekturen_3.0.json` | `Fmt3Data.katalog.datenkorrekturen` (Systematik, Test der Korrekturen); entfällt mit Schritt 4 |
| `stand.json` | `VERSION` | `Fmt3Data.version` (sichtbarer Stand „3.2.9“ bis Schritt 4); entfällt mit Schritt 4 |
| `schemas/dokument.schema.json` | `schemas/document_3.0.schema.json` | `Fmt3Data.schemas['document_3.0.schema.json']` (Systematik: Status eines Plans); entfällt mit Schritt 4 |
