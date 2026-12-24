# Sofort-Ausarbeitung ohne LLM – Design

**Auftrag (Jan, 24.12.2026):** Wo möglich schnelle Wege ohne LLM-API in Baukasten, API und MCP; der LLM-Weg bleibt überall als
zusätzliche Möglichkeit. Prüfen, ob auch die Ausarbeitung ohne LLM geht. Selbstständig umsetzen.

## Bestand
| Schritt | Ohne LLM | Mit LLM | Lücke |
|---|---|---|---|
| Freitext → Ablauf | `/api/plan`, „Ohne KI vorschlagen“, `plan_scenario` | `/api/assistant/translate` | keine; Lesegüte ist Thema des Klassifikator-Threads |
| Ausarbeitung | nur `mode:"briefing"`, MCP `elaborate_plan`, Vorschau im Baukasten | `/api/assistant/elaborate` | ohne Schlüssel 503; Text ist Platzhalter („Leitet X zu Y an“), ab Schritt 4 abgeschnitten, Lehrkraftschritte stehen bei den Lernenden |
| Binnendifferenzierung | Matrix im Baukasten, `/api/adapt`, `differentiate_plan` | `/api/assistant/differentiate` | ohne Schlüssel 503 |
| Material | `mode:"template"` | `/api/assistant/material` | Themenaufgaben bleiben Lücken zum Ausfüllen |

## Ansätze für die Ausarbeitung
1. **Regeln über die vorhandenen Schritttexte** (Wortmuster für Lehrkraft/Lernende). Billig, aber grammatisch und in der Rolle unsicher.
2. **Vorberechnete Schritttexte mit Themenplatz (gewählt).** Ein Sprachmodell formuliert einmalig je Katalogschritt, was die Lehrkraft und
   was die Lernenden tun, dazu ein Zeitgewicht. Zur Laufzeit wird nur eingesetzt: sofort, offline, immer gleich. Kein Fachinhalt.
3. **Fachinhalte aus fremden Daten** (WLO-Schlagworte, ähnliche Stunden aus den 35.000 Abläufen). Bringt echte Themennähe, aber ungeprüfte
   Inhalte. WLO-Schlagworte werden nur gemessen; die Abläufe erst nach ihrer Annotation.

## Bau
- `data/entwurf/schritttexte.json`: je Methode `basis` (Prüfwert der Schritte) und `schritte[{gewicht 0–5 (0: außerhalb der Stunde, wann: vorher/zuhause), lehrkraft, lernende}]`.
  Platzhalter `{zumThema}` → `zum Thema „…“`, ohne Thema `zum Stundenthema`. Ändert sich ein Schritt im Katalog, passt `basis` nicht mehr und es
  gilt der Rückfall (alle Schritte vollständig, ohne erfundene Rollen).
- `packages/fmt-core/src/ausgestaltung.ts`: eine Funktion für Server und Oberfläche statt zweier Kopien. Zeiten je Schritt gehen exakt in der Phasendauer auf.
- REST: `elaborate`, `differentiate`, `material` kennen `mode:"schnell"` (nie LLM). Ohne Schlüssel kommt dieselbe Antwort mit `hinweis` statt 503.
- MCP: `elaborate_plan` nutzt dieselben Texte; Verhalten sonst gleich.
- Baukasten: die Vorschau in Schritt 5 ist die Sofort-Ausarbeitung; der KI-Knopf bleibt. Nur Texte ändern.

## Nicht-Ziele
Klassifikator und Stundenleser, Annotation, Kacheln und Seitenaufbau (andere Threads); keine erfundenen Fachinhalte ohne LLM.

## Prüfung
Blindvergleich früher / sofort / LLM an festen Szenarien, je Kriterium bewertet. Was ohne LLM nicht reicht, wird so benannt.
