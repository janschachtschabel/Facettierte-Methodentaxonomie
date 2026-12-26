# Merkmale der Elemente in der App: Umsetzungsplan

> **Für ausführende Agenten:** Mit superpowers:executing-plans Aufgabe für Aufgabe umsetzen.

**Ziel:** Die geprüften Angaben zu den 784 Elementen stehen auf den Infoseiten, in der API und über MCP zur Verfügung.

**Aufbau:** `einbau.py` baut aus dem Endstand der Lesungen eine Datei `data/elementmerkmale.json`. Der Datenkern übersetzt sie in Klartext, der Server
liefert sie je Element aus. Die Datei gehört nicht in das Katalogbündel der Web-App (zu groß), die Seite lädt nur ihr Element.

**Technik:** Python 3 (Aufbereitung), TypeScript, Fastify, MCP, React, Vitest.

**Vorgabe:** `evaluation/merkmale-elemente/AUSWAHL.md`, Zustimmung von Jan am 26.12.2026.

## Vorgaben für alle Aufgaben

- Nur geprüfte Angaben: Was nach der Zusammenführung strittig und noch nicht entschieden ist, fehlt in der Datei.
- Reine Anzeige. Suche, Planung, Ketten- und Methodenwahl ändern sich nicht. Ob die Angaben dort helfen, wird eigens gemessen.
- Jede Ausgabe sagt, dass Sprachmodelle die Angaben bestimmt haben und kein Mensch sie geprüft hat.
- Ohne Datei läuft alles wie bisher: Die Seite zeigt nichts Zusätzliches.
- Auf der Methodenseite erscheint kein Merkmal, dessen Facette dort schon Werte hat.

## Woran es scheitern könnte

- Alte Kennung einer zusammengeführten Methode: Die Weiterleitung führt zum heutigen Element (Aufgabe 3).
- Element ohne Angaben: 404 mit klarer Meldung, die Seite bleibt ohne Abschnitt (Aufgaben 3, 4).
- Großmethode und Methode teilen sich den Kennungsraum, haben aber eigene Vorsilben: `grossmethode:` und `methode:` (Aufgabe 3).
- Wert, den das Vokabular nicht kennt: Der Aufbau bricht ab (Aufgabe 1).
- Merkmal mit nur unpassenden oder keinen Werten: Leere Merkmale stehen nicht in der Datei (Aufgabe 1).

## Aufgabe 1: Datei bauen

**Dateien:** `evaluation/merkmale-elemente/einbau.py`, `einbau_test.py`; Ergebnis `data/elementmerkmale.json`

**Schnittstelle:** `baue(endstand, katalog) -> {"hinweis", "merkmale": [{"id","name","frage","gruppe","facette"?,"werte":{code:label}}], "elemente": {element: {merkmal: ["a","+b","-c"]}}}`

- [ ] Test: strittige und leere Merkmale fehlen, unbekannter Wert wirft `ValueError`, Reihenfolge Kern, möglich, unpassend
- [ ] Umsetzen, Test grün, Commit

## Aufgabe 2: Datenkern

**Dateien:** `packages/fmt-core/src/elementmerkmale.ts`, `index.ts`, `scripts/build-artefacts.ts` (schreibt `elementmerkmale.data.json`), Test `test/elementmerkmale.test.ts`

**Schnittstelle:** `elementAngaben(daten: Elementmerkmale, element: string): ElementAngabe[] | undefined`, `ElementAngabe = {id, name, frage, gruppe, facette?, kern, moeglich, unpassend}` mit Werten `{code, label}`

- [ ] Test, Umsetzen, Commit

## Aufgabe 3: API und MCP

**Dateien:** `apps/server/src/elementmerkmale.ts`, `catalog-store.ts`, `routes/api.ts`, `routes/openapi.ts`, `mcp/werkzeuge/get_methods.ts`, `mcp/werkzeuge/describe_vocabulary.ts`, Test `test/elementmerkmale.test.ts`

- `GET /api/elementmerkmale`: Merkmale mit Fragen und Werten. `GET /api/elementmerkmale/:element`: Angaben zu einem Element (`methode:abc-liste` oder nur `abc-liste`).
- MCP: `get_methods` nennt mit `umfang: "merkmale"` die Angaben, `describe_vocabulary` kennt `feld: "elementmerkmale"`.
- [ ] Test, Umsetzen, Commit

## Aufgabe 4: Infoseiten

**Dateien:** `apps/web/src/components/ElementMerkmale.tsx`, `MethodDetailPage.tsx`, `AblaufmusterPage.tsx`, Test `test/element-merkmale.test.tsx`

- `<ElementMerkmale element="methode:abc-liste" ohneFacetten={Set} />`: zugeklappter Abschnitt „Weitere Merkmale“, geordnet nach Gruppen, Kernwerte zuerst, „auch möglich“ und „passt nicht“ dahinter.
- [ ] Test, Umsetzen, Sichtprüfung breit und schmal, Commit

## Aufgabe 5: Prüfen und einspielen

- [ ] Wenn beide Lesungen und die Urteile von Opus 5.6 vorliegen: `endstand.py`, `einbau.py`, Stichprobe von 20 Elementen selbst lesen, alle Tests, Durchsicht, zusammenführen
