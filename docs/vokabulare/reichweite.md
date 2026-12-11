# Reichweite

Kennung: `reichweite` · Datei: `dist-data/vocabs/reichweite.ttl` · Abruf in der App: `/vocabs/reichweite.ttl`

Größe einer didaktischen Einheit; inklusive Hierarchie in Anlehnung an Baumgartner (2011): Interaktion, Szenario, Ensemble, Modul, Curriculum. Die Unterrichtsstunde ist keine eigene Stufe: Mit einem durchgehenden Szenario ist sie R2, aus mehreren Szenarien gebaut ein kleines Ensemble (R3).

| Notation | Bezeichnung | Definition | Abbildungen |
|---|---|---|---|
| `r1` | Interaktion | Sekunden bis Minuten |  |
| `r2` | Szenario | Minuten bis eine Stunde | `closeMatch http://w3id.org/openeduhub/vocabs/didacticPlanningTools/41`<br>`relatedMatch http://w3id.org/openeduhub/vocabs/didacticPlanningTools/42` |
| `r3` | Ensemble / Reihe | Stunden bis Wochen | `closeMatch http://w3id.org/openeduhub/vocabs/didacticPlanningTools/43`<br>`relatedMatch http://w3id.org/openeduhub/vocabs/didacticPlanningTools/42` |
| `r4` | Modul / Kurs | Halbjahr bis Jahr | `closeMatch http://w3id.org/openeduhub/vocabs/didacticPlanningTools/44` |
| `r5` | Curriculum | Bildungsgang |  |

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
