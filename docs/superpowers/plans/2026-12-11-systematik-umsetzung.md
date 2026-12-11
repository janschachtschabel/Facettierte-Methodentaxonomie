# Systematik nach Literaturprüfung umsetzen – Implementierungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native, von Jan am 2026-12-11 13:18/13:19 freigegeben: „setze die verbesserungen um … gesamte plan samt besseren auszeichnungen, verbesserungen der systematik und app“). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Die Vorschläge der Literaturprüfung (Bericht und Nachtrag vom 11.12.2026) in Daten, Systematik und App umsetzen und jede Änderung an der Planung messen.

**Architecture:** Neue Auszeichnungen entstehen, wo möglich, regelbasiert aus vorhandenen Daten (ICAP je Schritt aus act.*-Handlungen, Herkunftsvermerk aus quelle/review, Qualitätsdimension aus Risikotexten) in fmt-core und werden über REST/App gezeigt; sie wirken nicht auf die Planung. Echte Datenänderungen (Widersprüche, Register, Ablaufmuster) laufen über ein Konsistenzskript, das als Test die Endbedingungen hält. Jede Etappe: 300er vorher/nachher; geänderte Pläne blind von zwei Modellen beurteilt, sonst Nachweis „unverändert“.

**Tech Stack:** TypeScript (fmt-core, vitest), Node-Skripte, React (apps/web), JSON-Daten.

**Spec:** /mnt/project-files/systematik-pruefung/2026-12-11-systematik-gegen-literatur.md (P1–P21) und …/2026-12-11-nachtrag-evidenz-facetten-herkunft.md (Facettentabelle, Herkunftsgruppen, Evidenzentscheid).

## Global Constraints

- Evidenzgewicht im Ranking bleibt (Entscheid nach blindem LLM-Urteil).
- Keine Facette verschwindet aus Export/API, solange sie in Deutschland gebräuchlich ist; „abgeleitet“ heißt: bleibt sichtbar, wird nicht mehr von Hand gepflegt.
- Neue Auszeichnungen sind „regelbasiert, ungeprüft“ gekennzeichnet; sie wirken nicht auf Suche und Planung, solange keine Messung das rechtfertigt.
- Abbruchkriterium je Etappe: steigen unpassende Einsätze im blinden Urteil, wird die Änderung zurückgenommen.
- Systematik-Texte: „passend/geeignet/empfohlen“ und „N Methoden“ sind per Test verboten (bestehende Regel).
- Schrittbezug immer über `komposition.schritte[].nr` (wie die Materialauszeichnung).

## Review Focus

- Methoden ohne `komposition.schritte` (oder Schritte ohne `handlungen`): ICAP je Schritt muss leer bleiben, nicht raten.
- Aussagen mit unbekannter `quelle` (neue Präfixe): Vermerk „unbekannt“ statt Absturz.
- Ablaufmuster im Stand „entwurf“: Regeln für Nachweis/Zielart gelten nur für aktive Muster.
- Methoden mit uniform und Gegenstand: Anzeige „selbst gewählt“, nicht „vorab zugeteilt“.
- Registeränderungen dürfen Projektion (data/bausteine) nicht verändern, außer wo gemessen.

---

### Task 1: Konsistenzprüfung (P1) und Datenwidersprüche

**Files:** Create `packages/fmt-core/src/fmt4/konsistenz.ts`, `scripts/fmt4/konsistenz.mts`, Test `packages/fmt-core/test/fmt4/konsistenz.test.ts`; Modify Daten (`data/fmt4/ablaufmuster.json`, `data/fmt4/facetten.json`).

**Interfaces:** Produces `pruefeKonsistenz(d: { profile: Profil[]; facetten: Facette[]; muster: Muster[] }): KonsistenzBefund[]` mit `{ regel: string; schwere: 'fehler' | 'hinweis'; kennung: string; text: string }`.

Regeln: K1 aktive Aussage nutzt Wert des Vokabulars; K2 jede Methode hat genau eine Hauptlernfunktion (rang 1) oder nur eine Funktion → hinweis; K3 Gerüst ohne Plätze → hinweis; K4 aktives Muster ohne Nachweisereignis/Zielart → fehler; K5 spezialisiert ohne Anlass/Fach → hinweis; K6 Reichweite passt zur Handlungsebene (erlaubte Paare) → fehler; K7 Facette mit Pflege „abgeleitet“ widerspricht ihrer Ableitung → fehler (ab Task 3); K8 uniform + Gegenstand ist erlaubt und heißt „selbst gewählt“ (Definition im Register).

- [ ] Test: `pruefeKonsistenz` auf heutigen Daten liefert 0 Befunde der Schwere „fehler“.
- [ ] Rot sehen, Regeln implementieren, Daten berichtigen (8 Nachweisereignisse, 3 Zielarten, Reichweite/Handlungsebene), grün.
- [ ] 300er nachher; Commit.

### Task 2: Herkunftsvermerk je Aussage (P12/Nachtrag)

**Files:** Create `packages/fmt-core/src/fmt4/vermerk.ts`; Modify `apps/server/src/routes/api.ts` (Profil liefert `vermerk`), `apps/web/src/components/EintragPruefstand.tsx`; Test `packages/fmt-core/test/fmt4/vermerk.test.ts`.

**Interfaces:** `vermerk(kennung: string, a: Aussage): { id: string; herkunft: HerkunftGruppe; art: 'ki' | 'regel' | 'kuration' | 'person'; beleg: boolean }`; `HERKUNFT_GRUPPEN` (8 Gruppen, Labels aus dem Nachtrag). `id` = erste 10 Hex des SHA-1 aus `kennung|facette|JSON(wert)`.

- [ ] Tests: fmt2.1/entwurf → ki-ersterfassung; fmt2.1/kuratiert → kuratiert; freigabe:K41-* → freigabeliste; regel:e3-e8 → regelwissen; unbekannte quelle → unbekannt; id stabil.
- [ ] Implementieren, Methodenseite zeigt Herkunftsverteilung; Commit.

### Task 3: Facettenregister bereinigen (Nachtrag-Tabelle)

**Files:** Modify `data/fmt4/facetten.json` (Feld `pflege`: gepflegt | abgeleitet | zusammengelegt | kennzeichen | entfaellt, `pflege_regel`, `aufgehen_in`), `packages/fmt-core/src/fmt4/typen.ts`, Systematik-Seite; Test `packages/fmt-core/test/fmt4/register-pflege.test.ts`.

- [ ] Test: 49 gepflegt, Rest mit Regel; jede abgeleitete Facette hat `pflege_regel`; Projektion unverändert (`node scripts/fmt4/projektion.mjs --pruefen`).
- [ ] Ableitungsprüfung K7 (z. B. requirements.ai ⇔ ai.role ≠ ki-keine; Anforderungsbereich ⇔ Bloom-Stufe der Handlungen).
- [ ] `learner.prior_knowledge` und `workflow.repetition` als Methodenfacette entfallen (Vorwissen bleibt Regel); 300er messen; Commit.

### Task 4: ICAP je Schritt und Potenzial (P9/P10)

**Files:** Create `packages/fmt-core/src/fmt4/schritte.ts`; Modify MethodDetailPage (Ablauf mit Modus je Schritt); Register `aussageart: potenzial` für engagement.icap und method.function; Test `packages/fmt-core/test/fmt4/schritte.test.ts`.

**Interfaces:** `icapSchritt(handlungen: string[]): 'passiv' | 'aktiv' | 'konstruktiv' | 'interaktiv' | null` (höchster Modus); `schrittAuszeichnung(p: Profil): SchrittMarke[]` mit `{ nr, icap, beteiligte, quelle: 'regel' }`; Regel K9: Methoden-ICAP ⊆ Schritt-ICAP ∪ {niedriger} → hinweis.

### Task 5: Alignment-Hinweis (P13) und Ablaufmuster (P14)

**Files:** Modify `packages/fmt-core/src/fmt4/konsistenz.ts` (K10 Ziel ↔ Hauptschritt-Handlung ↔ evidence.method), `data/fmt4/ablaufmuster.json` (Ereignis `bindung`: konstitutiv | begruendet | ueblich, regelbasiert erstbefüllt), Ablaufmuster-Seite.

### Task 6: Qualitätshinweise (P20)

**Files:** Create `packages/fmt-core/src/fmt4/qualitaet.ts` (`qualitaetsDimension(text): 'klassenfuehrung' | 'unterstuetzung' | 'aktivierung' | 'sonstiges'`), MethodDetailPage gruppiert Hinweise.

### Task 7: Systematik-Seite, Doku, Messbericht

- [ ] Systematik-Abschnitt „Wie Merkmale gepflegt werden“; `docs/datenpflege/2026-12-11-systematik-umsetzung.md` mit Messungen; Volle Suiten core/server/web; PR.

Nicht in diesem Plan (Ausbau, eigener Schritt): Differenzierung Zuteilung/Gruppenregel (P15), Schleifen über workflow_operators (P19), braucht/erzeugt je Schritt (P17), Plätze für 28 Gerüste (Kuration).
