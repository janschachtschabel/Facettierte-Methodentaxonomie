# Weiterleitungen der REST-API

Seit FMT 4.1 stehen alle Endpunkte ohne Versionsnummer unter `/api/…`. Die früheren Pfade unter `/api/v1/…` und
`/api/v3/…` antworten weiter: Sie hängen denselben Handler ein (kein Redirect, POST-Aufrufe brechen also nicht) und
schicken zusätzlich die Header `Deprecation: true` und `Link: <neuer Pfad>; rel="successor-version"`. Alter und neuer
Pfad teilen sich das Ratenlimit. Quelle der Tabelle ist `apps/server/src/routes/aliasse.ts` (`WEITERLEITUNGEN`,
`VERALTET`); der Test `apps/server/test/api-pfade.test.ts` prüft, dass beide Pfade gleich antworten.

`GET /api/openapi` beschreibt nur die neuen Pfade.

**Nach PR 3 (Umzug der FMT-3-Daten nach `data/fmt4`) können die Pfade unter `/api/v1` und `/api/v3` entfernt werden**;
`/api/v3/*` antwortet dann mit `410 Gone` und einem Verweis auf den neuen Pfad.

## Gleich antwortende Pfade (Alias)

| Neuer Pfad | Früherer Pfad |
|---|---|
| `GET /api/meta` | `/api/v1/meta` |
| `GET /api/catalog` | `/api/v1/catalog` |
| `GET /api/methods` | `/api/v1/methods` |
| `GET /api/methods/:kennung` | `/api/v1/methods/:kennung` |
| `GET /api/fields` | `/api/v1/fields` |
| `GET /api/schema` | `/api/v1/schema` |
| `GET /api/openapi` | `/api/v1/openapi` |
| `GET /api/match` | `/api/v1/match` |
| `POST /api/match` | `/api/v1/match` |
| `POST /api/validate` | `/api/v1/validate` |
| `POST /api/replacements` | `/api/v1/replacements` |
| `POST /api/terms` | `/api/v1/begriffe` |
| `POST /api/classify` | `/api/v1/classify` |
| `POST /api/text-signals` | `/api/v1/textsignale` |
| `POST /api/plan` | `/api/v1/plan` |
| `POST /api/adapt` | `/api/v1/adapt` |
| `GET /api/differentiation/meta` | `/api/v1/differentiation/meta` |
| `POST /api/differentiation/score` | `/api/v1/differentiation/score` |
| `POST /api/assistant/translate` | `/api/v1/assistant/translate` |
| `POST /api/assistant/briefing` | `/api/v1/assistant/briefing` |
| `POST /api/assistant/elaborate` | `/api/v1/assistant/elaborate` |
| `POST /api/assistant/differentiate` | `/api/v1/assistant/differentiate` |
| `POST /api/assistant/material` | `/api/v1/assistant/material` |
| `GET /api/oer/vorschau` | `/api/v1/oer/vorschau` |
| `POST /api/oer/wlo-search` | `/api/v1/oer/wlo-search` |
| `GET /api/contact/address` | `/api/v1/kontakt/adresse` |
| `GET /api/openapi` | `/api/v3/openapi` |
| `GET /api/bundle` | `/api/v3/katalog` |
| `GET /api/bundle/version` | `/api/v3/version` |
| `GET /api/typisierung` | `/api/v3/typisierung` |
| `GET /api/search/examples` | `/api/v3/beispiele` |
| `POST /api/search` | `/api/v3/suche` |
| `POST /api/checks/differentiation` | `/api/v3/differenzierung/pruefen` |
| `POST /api/checks/plan` | `/api/v3/baukasten/pruefen` |
| `POST /api/checks/order` | `/api/v3/auftrag/pruefen` |

`GET /api/bundle/version` nennt im Feld `katalog` jetzt `/api/bundle?v=<Hash>` (früher `/api/v3/katalog?v=<Hash>`);
beide Pfade liefern dasselbe Bündel.

## Frühere Pfade ohne gleich antwortende Entsprechung

Diese Pfade liefern Daten der FMT-3-Taxonomie. Sie antworten bis PR 3 unverändert, mit `Deprecation: true` und einem
`Link` auf den Pfad, der ihren Inhalt in FMT 4.1 trägt.

| Früherer Pfad | Inhalt jetzt unter |
|---|---|
| `GET /api/v3/vertrag` | `/api/facets` |
| `GET /api/v3/vertrag/ergaenzung` | `/api/facets` |
| `GET /api/v3/merkmale` | `/api/facets` |
| `GET /api/v3/sichten` | `/api/facets` |
| `GET /api/v3/texte` | `/api/facets` |
| `GET /api/v3/vokabulare` | `/api/vocabularies` |
| `GET /api/v3/vokabulare/:id` | `/api/vocabularies` |
| `GET /api/v3/methoden` | `/api/methods` |
| `GET /api/v3/methoden/:kennung` | `/api/profiles/:kennung` |

## Neue Pfade ohne Vorgänger

| Pfad | Inhalt |
|---|---|
| `GET /api/vocabularies` | Übersicht: Anfragefelder und Facetten mit Vokabular-ID und Anzahl der Werte |
| `GET /api/vocabularies/:id` | Werte eines Vokabulars (`id` = Anfragefeld, Facetten-ID oder Vokabular-ID) mit Bezeichnung, Definition, `altLabels`, Verweisen; Parameter `suche`, `seite`, `proSeite` |
| `GET /api/facets` | Facettenregister (Methoden- und Szenariofacetten) und Anfragevertrag |
| `GET /api/profiles/:kennung` | Methodenprofil FMT 4.1 |

## Frühere MCP-Werkzeuge

Der MCP-Server hat neun Werkzeuge. Die früheren Werkzeuge sind darin aufgegangen; die Argumente heißen wie bisher,
dazu kommt das Steuerfeld in Klammern. Die Seite „API & MCP“ der Web-App zeigt dieselbe Tabelle.

| Früher | Jetzt |
|---|---|
| `list_vocabularies` | `describe_vocabulary` (`feld: "katalog"` oder ein Schema) |
| `fmt3_contract` | `describe_vocabulary` (`feld: "suchvertrag"`) |
| `fmt3_features` | Ressource `fmt://facets` |
| `list_differentiation_options` | `describe_vocabulary` (`feld: "differenzierung"`) |
| `classify_scenario_text` | `resolve_terms` (`text`) |
| `fmt3_search` | `search_methods` (`modus: "lernhandlung"`) |
| `get_method`, `compare_methods`, `fmt3_method` | `get_methods` |
| `build_scenario_plan` | `plan_scenario` |
| `match_scenario` | `plan_scenario` (`umfang: "kandidaten"`) |
| `validate_arrangement` | `check_plan` (`pruefen: ["regeln"]`) |
| `suggest_replacements` | `check_plan` (`pruefen: ["ersatz"]`) |
| `fmt3_check_plan` | `check_plan` (`pruefen: ["ablauf"]`) |
| `fmt3_check_order` | `check_plan` (`pruefen: ["auftrag"]`) |
| `adapt_scenario` | `differentiate_plan` (`art: "anpassen"`) |
| `score_differentiation_matrix` | `differentiate_plan` (`art: "matrix"`) |
| `fmt3_check_differentiation` | `differentiate_plan` (`art: "pruefen"`) |
| `elaborate_scenario` | `elaborate_plan` (`teil: "ausarbeitung"`) |
| `generate_phase_material` | `elaborate_plan` (`teil: "material"`) |
| `search_wlo_oer` | `search_oer` |

Ressourcen: `fmt://catalog/summary`, `fmt://method/{kennung}`, `fmt://vocab/{id}`, `fmt://facets`, `fmt://differentiation/options`.

Nicht unter `/api` und unverändert: `/vocab/*`, `/vocabs/*`, `/ns`, `/ontologie.ttl`, `/context.jsonld`, `/schema/*`,
`/bausteine/*`, `/baustein/*`, `/beispiele/*`, `/felder`, `/schema`, `/zuordnung`, `/healthz`, `/mcp`.
