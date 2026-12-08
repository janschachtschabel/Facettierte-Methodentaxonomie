# Schritt 4 – Oberfläche und Code-Pfade auf FMT 4.1 – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Subagenten-Budget bis 2026-12-09 20:00 UTC leer). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Web-App zeigt Methoden, Katalog, Vergleich, Systematik und Baukasten nach den Facetten von FMT 4.1 (W-Felder, Aussageart) und nennt nirgends mehr FMT 2/3, „2.1“, „3.0“ oder F-Codes; Code-Pfade und Namen tragen keine Versionsnummer.

**Architecture:** Der Server liefert ein kompaktes Profilbündel (`GET /api/profiles`: Facettenregister + aktive Aussagen je Methode mit Klartext). Ein `ProfileProvider` in der Web-App ersetzt die Anzeige-Teile von `Fmt3Context`; Such- und Prüfdaten (Bündel `/api/bundle`) bleiben als `SuchdatenProvider` für Baukasten und Prüfungen. Danach werden Ordner und Namen neutral umbenannt (`components/fmt3` → `components/profil`, Kern `src/fmt3` → `src/suche`, `store.fmt3` → `store.suche`, `fmt3.data.json` → `suche.data.json`).

**Tech Stack:** TypeScript, React/Vite, Fastify, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-07-fmt41-umstellung-design.md` (Abschnitt „PR 4 – Oberfläche und Code-Pfade“).

## Global Constraints

- Sprache der Oberfläche Deutsch; keine sichtbaren Texte „FMT 2“, „FMT 3“, „2.1“, „2.2“, „3.0“, „3.2“, `F\d\d` in `apps/web/src` (außer API-&-MCP-Seite, Tabelle „Frühere Namen“).
- Keine Datenänderung an Methoden; nur Anzeige, Namen, Pfade.
- Alte URL-Filter-Schlüssel des Katalogs (`lernhandlung`, `stand3`, `klasse`, `zweck`, `ebene`) bleiben lesbar.
- Vorschläge bleiben als „Vorschlag (ungeprüft)“ erkennbar und filtern nie in der Methodensuche.
- REST-Pfade aus PR 45 bleiben (`/api/bundle`, `/api/search`, `/api/checks/*`); neu nur `GET /api/profiles`.
- Tests mit `FMT_E5_MODEL_DIR=none`; nach jeder Aufgabe alle drei Suiten grün.

## Review Focus

1. Methode ohne Aussagen in einem W-Feld: Abschnitt fehlt, kein leerer Kasten.
2. Hilfen (4 Einträge ohne Methodenprofil-Facetten): Detailseite rendert ohne Fehler.
3. Alter Katalog-Link mit `?lernhandlung=…&stand3=…`: Filter wirkt weiter.
4. Bündel lädt nicht (Netzfehler): Seiten zeigen Kernkatalog und eine neutrale Meldung ohne Versionsnummer.
5. Facette mit `eignung: not_recommended`: erscheint als „ungeeignet für …“, nicht als Angebot.

## Dateistruktur (Ziel)

- `packages/fmt-core/src/profil/anzeige.ts` – `profilAnzeige(profil, facetten, vokabulare)`: aktive Aussagen nach W-Feld und Aussageart mit Klartext.
- `apps/server/src/routes/api.ts` – `GET /api/profiles` (kompakt, `?v=` cachebar).
- `apps/web/src/data/ProfileContext.tsx` – `ProfileProvider`, `useProfile()`.
- `apps/web/src/components/profil/` – `EigenschaftenNachWFeldern.tsx`, Grafiken (W-Felder statt Sichten).
- Umbenennungen in Aufgabe 6.

### Task 1: Profilbündel im Kern und Server

**Files:** Create `packages/fmt-core/src/profil/anzeige.ts`, export in `src/index.ts`; Modify `apps/server/src/routes/api.ts`, `catalog-store.ts`; Test `packages/fmt-core/test/profil/anzeige.test.ts`, `apps/server/test/api-profiles.test.ts`.

**Interfaces (Produces):**
- `type ProfilEintrag = { facette: string; label: string; wert: unknown; wertLabel: string; rolle: 'angebot'|'bedingung'|'hinweis'; kraft?: 'hart'|'weich'; ungeeignet?: boolean; vorschlag?: boolean }`
- `type ProfilAnzeige = { kennung: string; name: string; felder: { wFeld: string; label: string; eintraege: ProfilEintrag[] }[] }`
- `profilAnzeige(p: Fmt4Profil, reg: FacettenRegister, vok: VokabularDienst): ProfilAnzeige` – nur `stand: aktiv` und `stand: vorschlag` (letztere mit `vorschlag: true`); Reihenfolge der W-Felder fest: methode, lernziele, lerninhalte, lernende, lernbegleitung, zeit, medien, lernumgebung, ueberpruefung.
- `GET /api/profiles` → `{ versionHash, wFelder: {id,label}[], facetten: {id,label,definition,aussageart,w_felder}[], methoden: ProfilAnzeige[] }`; `GET /api/profiles/version` → `{ versionHash }`.

- [ ] Tests: `tps` hat W-Feld `methode` mit Eintrag `method.approach`; Werte tragen Klartext aus dem Vokabular; `not_recommended` → `ungeeignet: true`; leere W-Felder fehlen; Antwort < 1,5 MB; zweimal gleicher `versionHash`.
- [ ] Umsetzen, Suiten grün, Commit `feat(api): Profilbündel nach W-Feldern`.

### Task 2: ProfileProvider und Methodenseite

**Files:** Create `apps/web/src/data/ProfileContext.tsx`, `apps/web/src/components/profil/EigenschaftenNachWFeldern.tsx`; Modify `App.tsx`, `pages/MethodDetailPage.tsx`; Tests `apps/web/test/methode-profil.test.tsx` (neu), bestehende Detailtests.

- [ ] Tests: Abschnitt „Eigenschaften der Methode“ mit Überschriften je W-Feld; kein Text „FMT“, „2.1“, „3.0“, „Sicht“ auf der Seite; Vorschläge im Kurationsteil als „Vorschlag (ungeprüft)“; Altbestand heißt „Weitere Angaben des Bausteins“; Hilfe-Seite ohne Fehler; Ladefehler → „Die Eigenschaften der Methode sind gerade nicht verfügbar.“
- [ ] Umsetzen; `MerkmaleNachSichten` wird auf der Seite nicht mehr benutzt. Commit `feat(web): Methodenseite nach W-Feldern`.

### Task 3: Vergleich und Katalog

**Files:** Modify `pages/ComparePage.tsx`, `components/fmt3/grafik/ProfilVergleichGrafik.tsx`, `pages/CatalogPage.tsx`, `data/katalogFilter.ts`; Tests der Seiten.

- [ ] Vergleich: Zeilen = Facetten gruppiert nach W-Feld. Katalog: Kennzeichen „2.1/3.0“ ersetzt durch „Vorschlag“ bzw. keins; Filterlabels ohne Versionen und ohne F-Codes; Lernhandlung aus `performance.action`; `FMT3_FILTER_SCHLUESSEL` heißt `SUCHDATEN_FILTER_SCHLUESSEL`, Schlüsselwerte unverändert.
- [ ] Tests: alter Link mit `lernhandlung` filtert; keine Versionsstrings. Commit `feat(web): Vergleich und Katalog nach Facetten`.

### Task 4: Systematik

**Files:** Modify `pages/SystematikPage.tsx`, `components/fmt3/systematik/*`, `components/fmt3/grafik/{SichtenGrafik,TaxonomieUebersicht,GesamtbildGrafik,AussageGrafik,BestandGrafik}.tsx`.

- [ ] Abschnitte: „Neun W-Felder“ (statt Sichten), „Aussagen: Rolle und Aussageart“, Verträge, Zusageklasse, Binnendifferenzierung, Ablaufplanung, „Alle 65 Methodenfacetten und 9 Szenariofacetten“ (statt Merkmale), Vokabulare, Bestand, Grenzen – ohne Versionsnummern; Sprungmarken `#sichten`/`#merkmale` leiten auf `#w-felder`/`#facetten`.
- [ ] Tests der Systematik anpassen; Commit `feat(web): Systematik nach Facetten und W-Feldern`.

### Task 5: Baukasten, Planer, Prüfungen – sichtbare Texte

**Files:** `components/fmt3/{Baukasten3,MethodeFmt3,Typisierung,Fmt3Bestand}.tsx`, `components/baukasten/*`, `components/matrix/SzenarioPruefung.tsx`, `pages/PlannerPage.tsx`, `planner/fmt3*.ts`, `pages/DifferentiationPage.tsx`.

- [ ] Merkmalsnamen statt F-Codes über `merkmalKlartext` bzw. Facettenlabel; Tab „fmt3“ heißt intern `suche`; alle sichtbaren Versionstexte raus.
- [ ] Wächtertest `apps/web/test/ohne-versionen.test.ts`: Quelltext-Scan von JSX-Text und String-Literalen in `apps/web/src` (ohne Kommentare, ohne `FRUEHERE_*`/`BEENDETE_PFADE`) auf `/FMT ?[23]|\b[23]\.[0-9]\b|\bF[0-5][0-9]\b/`. Commit `feat(web): keine Versionsnamen in der Oberfläche`.

### Task 6: Code-Pfade und Namen neutral

- [ ] `git mv`: `apps/web/src/components/fmt3` → `components/profil`, `data/Fmt3Context.tsx` → `data/SuchdatenContext.tsx` (`Fmt3Provider` → `SuchdatenProvider`, `useFmt3` → `useSuchdaten`), `planner/fmt3*.ts` → `planner/suche*.ts`, Kern `src/fmt3` → `src/suche` (Namensraum-Export `fmt3` → `suche`), `store.fmt3` → `store.suche`, `dist-data/fmt3.data.json` → `suche.data.json`, Testdateien `api-v3*`/`mcp-fmt3`/`test/fmt3` neutral.
- [ ] Wächter: kein Dateiname und kein Bezeichner `fmt3`/`Fmt3` mehr in `apps/*/src`, `packages/*/src` (Ausnahmen: Archivverweise in Kommentaren, `kuration.fmt3` als Datenfeld).
- [ ] Suiten, `npm run build`, Commit `refactor: neutrale Namen für Suche und Profile`.

### Task 7: Doku, Review, Push

- [ ] README-Einleitung (FMT 4.1 statt „FMT 3.0 aktueller Stand“), AENDERUNGEN §17; Review des Branches; Push in PR 45.

## Nicht in diesem Plan

`data/fmt4/uebergang/` abbauen und Suchvertrag auf Facetten-IDs statt F-Codes (ändert Anfragen von außen; eigener Schritt nach Rückmeldung), `/api/v1`-Aliasse entfernen.

## Umsetzungsnotizen (2026-12-08)

- `profilAnzeige` liegt in `packages/fmt-core/src/fmt4/anzeige.ts` (nicht `src/profil`); die Reihenfolge der W-Felder kommt aus `data/vocab.json → wfelder`.
- Ausgeschlossene Werte heißen „nicht für …“ statt „ungeeignet für …“: „geeignet“ ist in den Prüfbereichen ein verbotenes Passungswort.
- Namensraum `fmt3` heißt `suchkern` (nicht `suche`: `suche` ist dort schon Funktion und Variable); Kontext `SuchdatenProvider`/`useSuchdaten`.
- Das Profilbündel trägt zusätzlich `werttyp` je Facette und `szenarioFacetten` (für die Systematik).
