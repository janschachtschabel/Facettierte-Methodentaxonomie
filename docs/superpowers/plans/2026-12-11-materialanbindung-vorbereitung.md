# Materialanbindung vorbereiten (Entwurfsstand) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Methoden als Entwurf mit Materialangaben auszeichnen (M1–M4) und die Vokabulare vollständig, SKOHub-geprüft und dokumentiert ausliefern (U1–U3), ohne die Planung zu verändern.

**Architecture:** Quelle der neuen Vokabulare und der Auszeichnung ist `data/entwurf/` (das Docker-Image kopiert nur `data/`). `build-artefacts.ts` erzeugt daraus SKOS unter `dist-data/vocabs/entwurf/`, legt beides ins Katalog-Bundle (`materialEntwurf`) und vervollständigt die bestehenden 77 SKOS-Exporte. Ein Skript schreibt die eingecheckten Abbilder `vokabulare/entwurf/*.ttl` und das Verzeichnis `docs/vokabulare/`; ein Test hält sie aktuell. Die Web-App zeigt Vokabulare mit Herkunft, Prüfstand, Nutzung, Download und auf der Methodenseite den Materialentwurf. Suche, Baukasten und WLO-Suche lesen die Auszeichnung nicht.

**Tech Stack:** TypeScript, Node 22, Vitest, React (apps/web), Python 3 + pyshacl 0.40.2 nur im CI-Prüfschritt.

**Spec:** `docs/konzepte/materialanbindung/2026-12-11-vorabkonzept-materialanbindung.md` (Abschnitte 4, 5, 9) und `docs/konzepte/materialanbindung/2026-12-11-umsetzungsvorschlag-vokabulare.md` (U1–U3).

## Global Constraints

- Alles Neue ist **Entwurf**: Status-Feld `"status": "entwurf"` in beiden Datendateien, `dct:description` der Entwurfsvokabulare endet mit „Status: Entwurf, ungeprüft.“, UI-Kennzeichnung „Entwurf“.
- Namensraum `https://w3id.org/fmt/vocab/`; Entwurfsvokabulare unter `https://w3id.org/fmt/vocab/<id>/` wie die übrigen.
- Lizenz und w3id bleiben offen; Exporte behalten `D.license`.
- Keine Wirkung auf Planung: der 300er-Lauf (`npx tsx scripts/fmt4/messung-300.mts materialentwurf`) muss dieselben Kennzahlen und Pläne liefern wie `evaluation/fmt4/app-etappe2.json`; Ausnahme nur durch geänderten Materialfreitext (M2), der nicht in die Suche eingeht (vorher prüfen).
- Vokabularwerte (Spec 4.1–4.5): materialbedarf 4, materialfunktion 11, materialherkunft 6, materialanforderung 8; Kennungen wie in `vokabulare/entwurf/materialvokabulare.json`.
- Höchstens 2 Anforderungen je Materialplatz; `aus_schritt` nur bei Herkunft `lernprodukt`; `je` ∈ {plan, person, gruppe, teilthema, teilgruppe}.
- Deutsch in Texten, keine Halbgeviertstriche als Satzzeichen in UI-Texten.

## Review Focus

1. Methode mit Platzhalter-Freitext, deren Text in M2 geändert wird: Methodenseite, KI-Briefing und E5-Index dürfen nicht brechen; der neue Freitext muss zur Durchführung passen.
2. Methode, die per Weiterleitung umbenannt wurde (`data/weiterleitungen.json`): die Auszeichnung nutzt nur aktuelle Kennungen; der Test weist alte zurück.
3. Schrittnummer in `plaetze`, die es in `komposition.schritte` nicht gibt, oder `aus_schritt` ≥ `schritt`: Prüffunktion meldet Fehler.
4. SKOS-Literale mit Anführungszeichen, Zeilenumbrüchen oder Backslash (Gegenbeispiele): Turtle bleibt gültig (Test parst alle Dateien mit dem SHACL-Prüfschritt in der CI; lokal mit pyshacl).
5. Bundle ohne `materialEntwurf` (alte Cache-Version im Browser, `fmt_catalog_bundle_v2`): Methodenseite und Systematik rendern ohne Fehler.

---

### Task 1: Datenquelle und Prüfung der Materialauszeichnung (Kern)

**Files:**
- Create: `data/entwurf/materialvokabulare.json` (aus `vokabulare/entwurf/materialvokabulare.json`, Feld `status` = „Entwurf, ungeprüft (2026-12-11)“)
- Create: `data/entwurf/materialauszeichnung.json` (zunächst Gerüst aus Beilage A: `bedarf` und `herkunft` je Methode)
- Create: `packages/fmt-core/src/materialentwurf.ts`
- Modify: `packages/fmt-core/src/load-data.ts`, `packages/fmt-core/src/types.ts`, `packages/fmt-core/src/index.ts`
- Test: `packages/fmt-core/test/materialentwurf.test.ts`

**Interfaces:**
- Produces: Typen `MaterialVokabulare { status; ns; version; oeh; vokabulare: Array<{ id; titel; beschreibung; werte: Array<{ id; label; definition; beispiel; oeh?: string[] }> }> }`, `MaterialPlatz { schritt: number; funktion: string; herkunft: string; je?: 'plan'|'person'|'gruppe'|'teilthema'|'teilgruppe'; anforderung?: string[]; aus_schritt?: number; pflicht?: boolean; hinweis?: string }`, `MaterialAuszeichnung { titel; status: 'entwurf'; stand; methoden: Record<string, { bedarf: string; herkunft: string[]; plaetze?: MaterialPlatz[]; pruefen?: string }> }`; `FmtData.materialEntwurf?: { vokabulare: MaterialVokabulare; auszeichnung: MaterialAuszeichnung }`; `pruefeMaterialEntwurf(D: FmtData): string[]` (leere Liste = gültig).

- [ ] **Step 1: Test schreiben** `materialentwurf.test.ts`: lädt `loadFmtData(DATA)`; erwartet `D.materialEntwurf` gesetzt; `pruefeMaterialEntwurf(D)` = `[]`; jede der 345 Kennungen aus `D.bausteine` hat einen Eintrag und keine andere; `herkunft.length === beschreibung.material.length` je Methode; jede Wertkennung in den vier Vokabularen; Negativfälle auf einer Kopie: unbekannte Funktion, `schritt: 99`, `aus_schritt` bei Herkunft `thema`, drei Anforderungen, Kennung aus `weiterleitungen` → je ein Fehlertext.
- [ ] **Step 2: Test laufen lassen, schlägt fehl** (`npx vitest run packages/fmt-core/test/materialentwurf.test.ts`).
- [ ] **Step 3: Laden (optional wie `wloMaterialrollen`) und `pruefeMaterialEntwurf` implementieren.** Schritte einer Methode kommen aus dem Methodenprofil (`data/fmt4/methoden/<kennung>.json` → `komposition.schritte[].nr`); `loadFmtData` liest sie dafür nicht neu, sondern die Prüfung nimmt `D.bausteine[].komposition` falls vorhanden, sonst liest der Test das Profil (Entscheidung beim Implementieren nach dem vorhandenen Bausteintyp).
- [ ] **Step 4: Gerüst `materialauszeichnung.json` aus Beilage A erzeugen** (Skript `scripts/entwurf/materialauszeichnung-geruest.mjs`, einmalig; Bedarf nach Tabelle Spec 4.1, Herkunft je Angabe aus der Einstufung).
- [ ] **Step 5: Tests grün, Commit.**

### Task 2: Datenpflege M1–M3 (Bedarf, Platzhalter, Herkunft)

**Files:**
- Modify: `data/entwurf/materialauszeichnung.json`
- Modify: `data/fmt4/methoden/*.json` (nur `beschreibung.material` der 99 Methoden mit Platzhalterpaar)
- Create: `docs/konzepte/materialanbindung/2026-12-11-datenpflege-protokoll.md`

- [ ] **Step 1: Vorher prüfen, wo `beschreibung.material` gelesen wird** (`grep -rn "\.material\b" packages apps`), und im Protokoll festhalten, ob Suche/E5/Planung es nutzen.
- [ ] **Step 2: Für die 99 Platzhalter-Methoden Freitext aus Kurzbeschreibung und Durchführung neu schreiben** (1–3 Angaben, nur was die Methode wirklich braucht; „Kein besonderes Material“ wo zutreffend) und Herkunft je Angabe neu setzen.
- [ ] **Step 3: Die 12 „unklar“ und alle `bedarf` „prüfen“ entscheiden**; Feld `pruefen` entfernen.
- [ ] **Step 4: Stichprobe 30 der übrigen 234 Methoden gegen die Einstufung prüfen**, Fehler korrigieren, Quote ins Protokoll.
- [ ] **Step 5: Task-1-Test grün, Commit.**

### Task 3: Materialplätze M4 für die 50 meistgenutzten Methoden

**Files:**
- Modify: `data/entwurf/materialauszeichnung.json`
- Modify: `docs/konzepte/materialanbindung/2026-12-11-datenpflege-protokoll.md`
- Test: `packages/fmt-core/test/materialentwurf.test.ts`

- [ ] **Step 1: Test ergänzen:** die ersten 50 Kennungen aus `evaluation/fmt4/app-etappe2.json` → `haeufigste_methoden` haben `plaetze`, sofern `bedarf` ∈ {vorzubereiten, speziell}; Methoden mit `bedarf` ∈ {keins, standardausstattung} haben keine Plätze.
- [ ] **Step 2: Test schlägt fehl.**
- [ ] **Step 3: Plätze je Schritt setzen** (Funktion, Herkunft, je, höchstens 2 Anforderungen, `aus_schritt` bei Lernprodukt), aus Schrittext, Handlungen und Freitext.
- [ ] **Step 4: Test grün; Verteilung der Funktionen ins Protokoll; Commit.**

### Task 4: SKOS-Export vervollständigen (U1)

**Files:**
- Modify: `packages/fmt-core/scripts/build-artefacts.ts`
- Create: `scripts/vokabulare/skohub.shacl.ttl` (skohub-io/shapes, Apache-2.0, Kopf mit Herkunft)
- Create: `scripts/vokabulare/pruefe_skos.py`
- Modify: `.github/workflows/ci.yml` (Schritt „SKOS gegen SKOHub-Regeln prüfen“ nach dem Build: `pip install pyshacl==0.40.2` und `python3 -I scripts/vokabulare/pruefe_skos.py dist-data/vocabs`)
- Test: `packages/fmt-core/test/artefacts.test.ts`

**Interfaces:**
- Produces: `materialVokabularTtl(D: FmtData, v: MaterialVokabulare['vokabulare'][number], meta: MaterialVokabulare): string`; Dateien `dist-data/vocabs/entwurf/<id>.ttl`.

- [ ] **Step 1: Tests:** jede Datei unter `dist-data/vocabs/**` enthält `vann:preferredNamespaceUri` und `dct:description`; Entwurfsdateien enthalten „Status: Entwurf“; Begriffe aus `data/fmt4/vokabulare` tragen Gegenbeispiel als `skos:scopeNote "Gegenbeispiel: …"@de`; die vier Entwurfsdateien existieren; Turtle-Escaping eines Literals mit `"`, `\` und Zeilenumbruch.
- [ ] **Step 2: Tests schlagen fehl.**
- [ ] **Step 3: Implementieren:** Präfix `vann:`; Beschreibung ersatzweise aus `notes_de`, Facettendefinition oder „Vokabular <Titel> der Facettierten Methodentaxonomie.“; Gegenbeispiel/Abgrenzung als `skos:scopeNote`, Prüfstatus als `fmt:pruefstatus`; Entwurfsvokabulare aus `D.materialEntwurf`. Die 53 bisher nicht exportierten Vokabulardateien bleiben ungenutzt und werden **nicht** exportiert (nur im Verzeichnis U2 als „ungenutzt“ geführt), damit kein Ungeprüftes als veröffentlicht erscheint.
- [ ] **Step 4: Tests grün; `python3 -I scripts/vokabulare/pruefe_skos.py dist-data/vocabs` meldet 0 Verstöße; Commit.**

### Task 5: Vokabularverzeichnis und eingecheckte Abbilder (U2)

**Files:**
- Create: `scripts/vokabulare/verzeichnis.mts` (`npm run build:vokabulare`, in `package.json`)
- Create/generiert: `docs/vokabulare/README.md`, `docs/vokabulare/<datei>.md`, `vokabulare/entwurf/*.ttl` (aus dist-data kopiert)
- Delete: `vokabulare/entwurf/skos_bauen.py`, `vokabulare/entwurf/materialvokabulare.json` (Quelle jetzt `data/entwurf/`)
- Modify: `vokabulare/entwurf/README.md`
- Test: `packages/fmt-core/test/vokabular-verzeichnis.test.ts`

**Interfaces:**
- Produces: `erzeugeVerzeichnis(rootDir: string): Map<string, string>` (relativer Pfad → Inhalt) aus `dist-data` und `data`.

- [ ] **Step 1: Test:** `erzeugeVerzeichnis(ROOT)` stimmt mit den eingecheckten Dateien überein (Meldung: „npm run build:vokabulare ausführen“); README listet je Vokabular Kennung, Titel, Werte, Herkunft (FMT / Abbildung auf OEH mit Anzahl Abbildungen), Prüfstand, genutzt von Facette, TTL-Pfad; Abschnitt „Entwürfe“ und „Ungenutzte Vokabulardateien“.
- [ ] **Step 2: Test schlägt fehl.** **Step 3: implementieren, Skript laufen lassen.** **Step 4: grün, Commit.**

### Task 6: Anzeige in der App (U3)

**Files:**
- Modify: `packages/fmt-core/scripts/build-artefacts.ts` (Bundle-Feld `materialEntwurf`, in den Hash), `packages/fmt-core/src/types.ts` (`CatalogBundle.materialEntwurf?`)
- Modify: `apps/web/src/components/suchkern/systematik/Vokabulare.tsx` (Prüfstand je Vokabular, Download-Link `/vocabs/<datei>.ttl` wo exportiert)
- Create: `apps/web/src/components/systematik/MaterialEntwurf.tsx` (Abschnitt „Entwurf: Materialvokabulare“ mit Kennzeichnung)
- Modify: `apps/web/src/pages/SystematikPage.tsx` (Abschnitt einbinden, Hinweis „Abbildungen auf OEH nur für Bildungsstufe, Fach, Inhaltstyp“)
- Modify: `apps/web/src/pages/MethodDetailPage.tsx` (zugeklappter Block „Material (Entwurf)“ unter der Durchführung: Bedarf, Plätze je Schritt mit Funktion, Herkunft, Menge, Anforderungen)
- Modify: `apps/server/src/routes/linked-data.ts` (`/vocabs/entwurf/:file`)
- Test: `apps/web/test/…` nach vorhandenem Muster, `apps/server/test/api.test.ts`

- [ ] **Step 1: Tests:** Systematikseite zeigt „Entwurf“ und die vier Titel; Methodenseite `gruppenpuzzle` zeigt „Material (Entwurf)“ mit Funktion „Information“ in Schritt 2; ohne `materialEntwurf` im Bundle kein Absturz; `GET /vocabs/entwurf/materialfunktion.ttl` → 200 `text/turtle`.
- [ ] **Step 2: fehlschlagen lassen. Step 3: implementieren. Step 4: grün, Commit.**

### Task 7: Kontrollmessung, Review, Abschluss

- [ ] **Step 1:** `npm run build && npm test` grün.
- [ ] **Step 2:** `npx tsx scripts/fmt4/messung-300.mts materialentwurf`; Kennzahlen und Pläne mit `evaluation/fmt4/app-etappe2.json` vergleichen; Ergebnis ins Protokoll.
- [ ] **Step 3:** Review des ganzen Zweigs durch einen frischen Prüfer (Fable 5.2), Befunde einarbeiten.
- [ ] **Step 4:** Push, CI grün, PR 67 beschreiben.
