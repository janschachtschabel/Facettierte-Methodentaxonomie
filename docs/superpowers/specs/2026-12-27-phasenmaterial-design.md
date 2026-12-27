# Material automatisch für alle Phasen vorschlagen

Auftrag (Jan, 27.12.2026): Die App soll für alle Phasen eines Plans Material vorschlagen, Phasen auslassen, bei denen es keinen Sinn hat, und je Phase in der Regel ein Material anhängen, höchstens zwei. Dieselbe Auswahl nutzt der Massendurchlauf für das Phasentext-Modell.

## Ausgang

- Baukasten: Der Knopf „OER automatisch für alle Phasen vorschlagen“ hängt an jede leere Phase einen Treffer, ohne Bedarf und Themenbezug zu prüfen.
- API und MCP: `wlo` liefert je Phase bis zu n Treffer, ebenfalls ohne Prüfung.
- Vorhanden, aber dafür ungenutzt: Bedarf und Herkunft des Materials je Methode (`data/entwurf/materialauszeichnung.json`).

## Geprüfte Wege

1. **Auswahl als reine Funktion im Kern, Suche im Server (gewählt).** Baukasten, API, MCP und Massendurchlauf wählen gleich aus; ohne Netz prüfbar.
2. Auswahl in der Weboberfläche ergänzen: kleiner, aber API, MCP und Massendurchlauf bräuchten sie ein zweites Mal.
3. Ein Sprachmodell wählen lassen: könnte die didaktische Eignung beurteilen, kostet aber Zeit und Geld und fehlt ohne Schlüssel.

## Regeln der Auswahl (`waehlePhasenmaterial`)

1. **Bedarf:** Eine Phase bekommt Material, wenn der Bedarf ihrer Methode „vorzubereiten“ oder „speziell“ ist und sie Material zum Thema braucht (Herkunft „thema“ oder Materialrolle). Ausgenommen sind Methoden, deren Themenmaterial die Lerngruppe oder die Lehrkraft selbst einbringt (`ohneVorschlag` in `wlo-materialrollen.json`, mit Grund).
2. **Thema:** Mindestens die Hälfte der Themenwörter muss in Titel oder Schlagworten stehen. Sonst bleibt die Phase leer; ein fremdes Material ist schlechter als keines. Ohne Thema gibt es keine Vorschläge.
3. **Reihenfolge:** Themennähe, Bildungsstufe, Materialart der Methode, Reihenfolge der Suche.
4. **Anzahl:** ein Material; zwei nur bei Methoden, die mehrere nebeneinander brauchen (`mehrere` in `wlo-materialrollen.json`, etwa Stationenlernen). Erst bekommt jede Phase eines, dann folgen die zweiten.
5. **Einmal je Plan:** Ein Material erscheint nur in einer Phase.
6. **Alternativen:** je Phase bis zu drei der nächstbesten Treffer zum Austauschen (Jan, 27.12.2026, 17:20 Uhr UTC).
7. **Von selbst nur Sicheres** (Befund an 657 Plänen mit echten Treffern: ein einzelnes Themenwort in den Schlagworten führt oft in die Irre): Titel und Schlagworte nennen das ganze Thema (bis drei Themenwörter alle, darüber drei von fünf, bei Untertiteln der Titelteil); steht ein einzelnes Themenwort nur im Schlagwort, muss es auch die Beschreibung nennen und der Fachbereich gleich sein. Ein gemeinsames Grundwort genügt nicht („Erster“ und „Zweiter Weltkrieg“); kein anderer Fachbereich (außer das ganze mehrteilige Thema steht im Titel), höchstens die Nachbarstufe. Alles andere zum Thema steht nur zur Wahl.
8. Leere Phasen tragen einen Grund: kein Bedarf, kein Treffer zum Thema, kein Thema.

## Schnittstellen

- `POST /api/oer/phasenmaterial`: Phasen, Thema, Fach und Stufe hinein; je Phase Material oder Grund heraus. Der Baukasten nutzt diesen Weg.
- `/api/plan` und `plan_scenario`: `wlo: true` liefert diese Auswahl, leere Phasen tragen `wloGrund`, und das Material steht in Tabelle und Briefing des Plans. `wlo: { proPhase: n }` bleibt die ungefilterte Trefferliste je Phase, Voreinstellung 1 statt 3.
- Einarbeiten: Die Phasentexte ohne LLM nennen das Material bei der Lehrkraft; das LLM bekommt Art und Kurzbeschreibung und soll es in die Phase einarbeiten.
- Suchen nur für Phasen mit Bedarf, eine je Materialrolle, bis zu acht gleichzeitig (bisher drei; gemessen: 8 gleichzeitig Median 0,25 s, kein Ausfall).
- Stundentitel mit Untertitel („Wildbienen – kleine Helfer der Pflanzen“): Der Titelteil genügt als Themenbezug und ist bei langen Titeln der Suchbegriff.

## Grenze

Ob ein Material didaktisch zur Methode passt, prüft weiterhin niemand; WLO hat dafür keine Metadaten. Die Oberfläche sagt das.
