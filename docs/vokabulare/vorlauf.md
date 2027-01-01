# Vorlauf vor der Stunde

Kennung: `vorlauf` · Datei: `dist-data/vocabs/vorlauf.ttl` · Abruf in der App: `/vocabs/vorlauf.ttl`

Arbeiten die Lernenden vor der Stunde selbst Inhalt auf? Szenario-Merkmal der Stunde (Anfragefeld, Kettenfix 2026-12-17): beschreibt die Hauptarbeit der geplanten Stunde, nicht Methoden. Ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Ablaufkette über eine feste Gewichtstabelle (data/kettenwerte.json). Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten.

| Notation | Bezeichnung | Definition | Abbildungen |
|---|---|---|---|
| `keiner` | Kein Vorlauf | Nein, oder nur übliche Hausaufgaben und Vorwissen aus früheren Stunden. |  |
| `selbstlernphase` | Selbstlernphase | Die Lernenden haben den Input vor der Stunde selbstständig aufgenommen (Video, Text, Lernmodul); die Stunde baut darauf auf. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/raumzeit/distanz`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/raumzeit/asynchron` |

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
