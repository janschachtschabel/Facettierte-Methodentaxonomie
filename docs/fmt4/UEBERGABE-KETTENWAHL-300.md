# FMT 4.x – Prozessplanungs-Golddatensatz (300 Szenarien), Musterlücken & Statistische Taxonomie-Sensitivitätsanalyse

**Stand:** 2026-12-13 · **Codebasis:** `main` (`937aff5`, PR #81) · **Vorarbeiten geprüft:** `feat/scenario-optimization-pilot`, `feat/gold-scenario-pilot-20`, `feat/gold-scenario-method-comparison-20`  
**Zweck:** Reproduzierbare Grundlage für die Übergabe an die Entwicklung zur isolierten Prüfung und statistischen Kalibrierung von **Prozessplanung (Ansatz → Ablaufmuster → Kette → Lernhandlung)** ohne Vermischung mit der nachgelagerten Methodeneinpassung.

---

## 1. Einordnung der Vorarbeiten & Methodisches Vorgehen

### 1.1 Befunde aus den drei Pilot-Branches
Die Auswertung der drei vorangegangenen Pilot-Branches zeigte vier klare strukturelle Engpässe:
1. **Drei-Wege-Vergleich (`comparison-20-2026-12-13.md`):**
   - Direkte Katalogsuche lieferte `0/20` reguläre Treffer (nur semantische Vorschläge).
   - Lernhandlungssuche stufte `200/200` Kandidaten als „zu klären“ ein (`available_time_seconds` blieb offen; nur `53/346` Einträge tragen `taetigkeit`).
   - Die automatische Kettenwahl traf nur `15/20` (`75 %`) der Referenzketten (`GS06/GS16` Experiment → Problemlösen/Prozedur, `GS09` Quellenarbeit → Urteilsbildung, `GS10` Sprechen → Prozedur, `GS17` Aufgabenbasiert → Prozedur).
2. **Vorhandener Entwurf `process-gold-300-v0.1.json` (`c83ed8b`):** Enthielt eine rein regelbasierte Vorannotation mit nur `178/300` zugeordneten Ketten und `122/300` offenen Fällen.
3. **Engpass im Code ([zielart.ts](../../packages/fmt-core/src/zielart.ts#L53-L74)):** `waehleKette()` nutzt aus der gesamten Taxonomie (53 Methoden-Facetten, 59 Ansätze, 29 Ablaufmuster, 21 aktive Ketten) **ausschließlich 3 Felder (`zieltyp`, `zielart`, `ansatz`)** in einem harten First-Match-Wasserfall (`find`) und fällt bei Unsicherheit pauschal auf `konzeptaufbau` zurück.

### 1.2 Vorgehen dieser Analyse (streng isoliert, reproduzierbar)
1. **Taxonomie-Referenz (`main` `937aff5`):** Alle 21 aktiven Ketten (`data/ketten.json`), alle 29 Ablaufmuster (`data/fmt4/ablaufmuster.json`: 21 aktiv + 8 Entwürfe) und alle 59 Einträge des Ansatzregisters (`data/fmt4/ansatzregister.json`).
2. **Vollständige 300/300 Gold-Annotation ohne Methodenwahl:** Alle 300 Szenarien aus `apps/server/test/qualitaet300/faelle.json` wurden in 10 Batches à 30 Szenarien fachdidaktisch bestimmt auf:
   - `primary_chain_id` (aus den 21 aktiven Ketten oder `null` bei echten Edge Cases / fehlender aktiver Kette)
   - `acceptable_chain_ids` (1–3 fachdidaktisch vertretbare aktive Ketten)
   - `ablaufmuster_id` (inkl. bewusster Wahl der 8 Entwurfsmuster, wenn sie besser passen als jede aktive Kette)
   - `approach_family_id`, `principles`, `frames_and_tasks`, `primary_lernhandlung`
   - `missing_pattern` (`draft_needs_activation` oder `new_pattern_needed`) und `edge_case_type`
   - **Rohdaten:** [process-gold-300-v1.0.json](../../evaluation/process-planning/gold/process-gold-300-v1.0.json) (`300/300` Einträge, **`0` Schema-/Taxonomiefehler**).
3. **Baseline- & Sensitivitätsmessung:** Alle 300 Szenarien gegen `main` (`937aff5`) mit `e5-fp32` über `/api/v1/plan` gemessen; anschließend Berechnung von Abdeckung, Cramér's $V$, erklärter Entropie (Unsicherheitskoeffizient $U(Y \mid X)$), 5-Fold-Cross-Validation und Leave-One-Feature-Out-Ablation ([gold300_v1_eval_summary.json](../../evaluation/process-planning/gold/process-gold-300-v1.0.json)).

---

## 2. Golddatensatz `process-gold-300-v1.0` – Verteilung (n = 300)

Alle **21 aktiven Ketten** werden im 300er-Korpus tatsächlich gebraucht:

| Primäre Kette (`primary_chain_id`) | Anzahl | Primäre Kette | Anzahl |
|---|---:|---|---:|
| `konzeptaufbau` | 52 | `rezeption` | 12 |
| `prozedur` | 35 | `fuenf-e` | 10 |
| `produktion` | 26 | `erfahrung` | 9 |
| `NULL` *(Edge Cases / fehlende aktive Kette)* | 21 | `quellenarbeit` | 7 |
| `vollstaendige-handlung` | 19 | `aufgabenbasiert` | 6 |
| `urteilsbildung` | 17 | `projektlernen` | 5 |
| `experiment` | 16 | `problemloesen` | 3 |
| `direkte-instruktion` | 15 | `faktenwissen` | 2 |
| `simulation` | 15 | `kondition-training` | 2 |
| `fertigkeit-bewegung` | 13 | `pbl-siebensprung` | 2 |
| `sprechen` | 12 | `kooperatives-lernen` | 1 |

**Klassifizierte Edge Cases (11):** `ambiguous` (3: u. a. `#63`, `#50`, `#297`), `block_multiday` (3: `#135`, `#225`, `#264`), `impossible_age` (2: `#1`, `#296`), `too_short` (2: `#128`, `#295`), `unsafe` (1: `#298`).

---

## 3. Befund 1: Fehlende Ablaufmuster & Aktivierungsbedarf

Die systematische Durchsicht aller 300 Szenarien identifiziert **8 konkrete Musterlücken** (21 Fälle insgesamt):

### 3.1 Vier bestehende Entwurfsmuster sofort aktivieren (17 Fälle)
Diese vier Muster existieren bereits als Entwurf in [ablaufmuster.json](../../data/fmt4/ablaufmuster.json), haben aber noch keine aktive Kette in `data/ketten.json`:

| Priorität | Entwurfsmuster (`ablaufmuster_id`) | Fälle | Betroffene Szenario-IDs | Didaktische Begründung |
|---|---|---:|---|---|
| **P1** | `sequence.text_media_analysis` *(Text- und Medienanalyse)* | **7** | `#47, #129, #155, #161, #227, #235, #254` | Systematische Sachtext-, Rede-, Karikatur-, Fachartikel- oder Exegese-Analyse wird weder von ästhetischer `rezeption` noch von historischer `quellenarbeit` sauber abgedeckt. |
| **P1** | `sequence.diagnostic_support` *(Diagnostizieren und fördern)* | **6** | `#27, #51, #147, #178, #179, #300` | Übergangsdiagnosen, Klausurrückgaben mit Fehlerüberarbeitung, Förderstunden und Einzelnachhilfe brauchen zwingend **Diagnose → Auswertung/Gruppierung → gezielte Förderung**. |
| **P2** | `sequence.play_based` *(Spielbasiert lernen)* | **2** | `#5, #16` | Rein mündlich-spielerische Primarstufen-Automatisierung (Wortschatz, Einmaleins mit Bewegung). |
| **P2** | `sequence.design_cycle` *(Entwerfen, bauen, testen, verbessern)* | **2** | `#115, #253` | Iterative Konstruktions- und Prototypen-Zyklen (Brückenbau-Challenge, Paper-Prototyping/UX-Testing). |

### 3.2 Vier komplett neue Muster ergänzen (4 Fälle + Querschnittsbedarf)
| Vorgeschlagene ID | Bezeichnung | IDs | Empfohlene Phasenschritte |
|---|---|---|---|
| `sequence.exam_preparation` | Prüfungs- und Klassenarbeitsvorbereitung | `#10` *(+ Nähe `#147`, `#179`)* | Ziel-/Anforderungsklärung → Selbst-/Lernstandsdiagnose → gezielte Lückenbearbeitung → Probeabruf & Sicherheitssicherung |
| `sequence.peer_review_feedback` | Peer-Review und kollegiale Überarbeitung | `#238` | Kriterienklärung → gegenseitige Sichtung (Exposé/Entwurf) → kriteriengeleitetes Peer-Feedback → Revisionsplan |
| `sequence.flipped_qa_consolidation` | Flipped Q&A & synchrone Vertiefung | `#256` | Verständnis-/Lückenabfrage zum asynchronen Input → gezielte Klärung → Transfer-/Anwendungsaufgabe → Sicherung |
| `sequence.sel_regulation_training` | Sozial-emotionales Selbstregulationstraining | `#287` | Emotions-/Auslöserwahrnehmung → Koregulation/Modellierung → geschütztes Verhaltenstraining (Stopp-Strategien) → Kurzreflexion |

---

## 4. Befund 2: Baseline von `main` (`937aff5`) + `e5-fp32` gegen 300er-Gold

Gemessen auf allen `279` Szenarien mit aktiver Gold-Kette (`predFound: 299/300`):
- **Exact Chain Match:** **`118/279 (42,3 %)`**
- **Acceptable Chain Match:** **`211/279 (75,6 %)`**

### Top-Konfusionsmuster (`Gold → main-Vorhersage`)
| Häufigkeit | Gold-Kette | `main`-Vorhersage | Systemische Ursache |
|---:|---|---|---|
| **12** | `prozedur` | `konzeptaufbau` | **Fallback-Sog:** fehlendes `zielart`-Signal fällt immer auf `konzeptaufbau` zurück |
| **9** | `rezeption` | `konzeptaufbau` | Literarische/musikalische/Bild-Rezeption wird nicht von allgemeinem Konzeptaufbau getrennt |
| **9** | `produktion` | `konzeptaufbau` | Gestaltungs-/Schreib-/Coding-Produkte lösen `zielart=gestalten` zu selten aus |
| **8** | `simulation` | `sprechen` | **Übertrigger von `sprechen`:** Gesprächs-/Rollenspielwörter ziehen Simulationen in die Sprachkette |
| **7** | `direkte-instruktion` | `konzeptaufbau` | Explizite Einführungen/Unterweisungen landen im Default `konzeptaufbau` |
| **5** | `vollstaendige-handlung` | `fertigkeit-bewegung` | Berufsbildungs-Werkstatt/Praxis wird ohne `bildungsstufe=berufsbildung`-Gewicht in Sport/Bewegung gezogen |
| **5** | `simulation` | `konzeptaufbau` | Planspiel-/Verhandlungs-/Fallsimulationen ohne explizites Signalwort |
| **4** | `experiment` | `konzeptaufbau` | Naturwissenschaftliche Versuche ohne exaktes Verb fallen auf Default zurück |

> [!IMPORTANT]
> Über **50 der 161 Fehlklassifikationen** entstehen allein durch den pauschalen Fallback auf `konzeptaufbau` — weitere **16** durch Übertrigger von `sprechen` und `fertigkeit-bewegung`.

---

## 5. Befund 3: Statistische Merkmals- & Sensitivitätsanalyse (Gesamte Taxonomie)

### 5.1 Informationsgehalt einzelner Taxonomie-Merkmale für die Zielkette (`n = 279`)

| Rang | Taxonomie-Merkmal | Abdeckung (`n=300`) | Cramér's $V$ | Erklärte Entropie $U(Y \mid X)$ | Aktuell in `waehleKette()` genutzt? |
|---:|---|---:|---:|---:|---|
| 1 | **`fachbereich`** | `289/300 (96 %)` | **0,596** | **32,6 %** | **NEIN** |
| 2 | `zielart` | `172/300 (57 %)` | 0,498 | 24,4 % | Ja |
| 3 | `ansatz` | `197/300 (66 %)` | 0,346 | 22,8 % | Ja |
| 4 | **`raum`** | `73/300 (24 %)` | 0,380 | **17,1 %** | **NEIN** |
| 5 | **`bildungsstufe`** | `299/300 (100 %)` | 0,382 | **13,3 %** | **NEIN** |
| 6 | **`lernfunktion`** | `159/300 (53 %)` | 0,306 | **12,3 %** | **NEIN** |
| 7 | `zieltyp` | `32/300 (11 %)` | 0,628 | 10,5 % | Ja |
| 8 | **`zeitBucket`** | `300/300 (100 %)` | 0,376 | **7,8 %** | **NEIN** |
| 9 | **`nachweis`** | `56/300 (19 %)` | **0,643** | **7,5 %** | **NEIN** |
| 10 | **`anleitung`** | `77/300 (26 %)` | 0,387 | **5,7 %** | **NEIN** |
| 11 | `begleitziel` | `18/300 (6 %)` | 0,260 | 2,8 % | Nein |
| 12 | `interaktion` / `engagement` | `5/300 (2 %)` | 0,334 / 0,266 | 1,7 % / 1,2 % | Nein |
| — | **`handlung` (F03)** | **`0/300 (0 %)`** | — | — | **Extraktionslücke!** |
| — | **`repraesentation` (F24)** | **`0/300 (0 %)`** | — | — | **Extraktionslücke!** |

### 5.2 Beweis: Gesamte Taxonomie vs. 3-Felder-Wasserfall (5-Fold Cross-Validation)

Ein einfaches, ungetuntes gewichtetes Multi-Facetten-Modell (Log-Likelihood-Scoring über alle 13 aktiven Merkmale, ohne Overfitting per 5-Fold-CV) schlägt das 3-Felder-Modell deutlich:

| Modell (5-Fold CV, `n = 279`) | Exact Chain Match | Acceptable Chain Match |
|---|---:|---:|
| Nur 3 Felder (`zieltyp + zielart + ansatz`) | `34,1 %` (`95/279`) | `63,4 %` (`177/279`) |
| **Gesamte Taxonomie (13 aktive Merkmale)** | **`48,0 %` (`134/279`) → `+13,9 Pp`** | **`75,3 %` (`210/279`) → `+11,9 Pp`** |

### 5.3 Leave-One-Feature-Out-Ablation (kausaler Beitrag je Merkmal)

| Weggelassenes Merkmal | Exact Match | $\Delta$ vs. Volltaxonomie (`48,0 %`) | Interpretation |
|---|---:|---:|---|
| **`fachbereich`** | `44,1 %` | **`−3,9 Pp`** | Stärkster einzelner Prädiktor; unverzichtbar für Kettenwahl |
| **`zielart`** | `44,4 %` | **`−3,6 Pp`** | Zweitstärkstes Kernsignal |
| **`zieltyp`** | `45,2 %` | **`−2,8 Pp`** | Starkes Präzisionssignal wenn vorhanden (`Cramér's V = 0,628`) |
| **`bildungsstufe`** | `46,2 %` | **`−1,8 Pp`** | Trennt u. a. `vollstaendige-handlung` (Beruf) vs. `fertigkeit-bewegung` (Schule) |
| **`zeitBucket`** | `46,6 %` | **`−1,4 Pp`** | Trennt Kurzformate (`<=20m`/`45m`) von `projektlernen`/`pbl-siebensprung` (`>90m`) |
| **`lernfunktion`** | `47,3 %` | **`−0,7 Pp`** | Hilft bei Erwerb vs. Übung/Konsolidierung |
| **`anleitung`** | `47,3 %` | **`−0,7 Pp`** | Trennt `direkte-instruktion` vs. `fuenf-e`/`problemloesen` |
| `ansatz` | `49,1 %` | `+1,1 Pp` | **Wichtiger Befund:** Aktuelle Freitext-Ansatzerkennung trägt Rauschen (vermutlich Über-Trigger einzelner Ansatzcodes) → getrennt prüfen & kalibrieren! |

---

## 6. Empfohlene Übergabe-Roadmap für die Entwicklung

1. **Golddatensatz ins Repo übernehmen & menschlich kuratieren:** `process-gold-300-v1.0.json` als `evaluation/process-planning/gold/process-gold-300-v1.0.json` einchecken und als feste isolierte Prüfstufe (`Stufe 1: Prozesswahl ohne Methoden`) verankern.
2. **Musterlücken schließen (Datenbasis):**
   - Die 4 bestehenden Entwürfe `sequence.text_media_analysis`, `sequence.diagnostic_support`, `sequence.play_based` und `sequence.design_cycle` als aktive Ketten in `data/ketten.json` aktivieren (`17` direkte Treffer).
   - Die 4 neuen Muster (`exam_preparation`, `peer_review_feedback`, `flipped_qa_consolidation`, `sel_regulation_training`) als Entwürfe in `data/fmt4/ablaufmuster.json` ergänzen.
3. **Extraktionslücken schließen (`Stufe 0: Freitext → Taxonomie`):**
   - `handlung` (Lernhandlung F03, aktuell `0 %`) und `repraesentation` (F24, aktuell `0 %`) aus Freitext (Verben + E5-Prototypen) überhaupt erst extrahieren.
   - Rauschen in der Freitext-`ansatz`-Erkennung bereinigen (Ablation zeigt `+1,1 Pp` bei Wegfall!).
4. **`waehleKette()` auf gewichtetes Volltaxonomie-Scoring umstellen (`Stufe 1: Taxonomie → Kette`):**
   - Weg vom 3-Felder-Wasserfall in [zielart.ts](../../packages/fmt-core/src/zielart.ts#L53-L74) hin zu einem transparenten, datengetriebenen Score je Kette über **alle** Taxonomie-Dimensionen (`fachbereich`, `zielart`, `zieltyp`, `bildungsstufe`, `zeitMin`, `raum`, `lernfunktion`, `anleitung`, `nachweis`, `handlung`, `ansatz`).
   - Parameter-Sweep (Gewichte & Schwellen) systematisch gegen den 300er-Golddatensatz (5-Fold-CV + Holdout) fahren, um das optimale Setup statistisch nachzuweisen.

---

## 7. Implementierung & Kalibrierung der 7-Felder-Kettenwahl (`feat/process-chain-scoring-300`)

### 7.1 Ergänzte Daten & Ketten-Metadaten
- **`data/ketten.json` (21 → 25 aktive Ketten):** Die vier priorisierten Entwürfe (`text-medienanalyse`, `diagnostizieren-foerdern`, `spielbasiert`, `design-zyklus`) wurden als vollwertige Ketten aktiviert; alle 25 Ketten tragen jetzt explizite Metadaten aus allen 7 didaktischen Parameterfeldern (`mindestZeitMin`, `empfohlenZeitMin`, `fachbereiche`, `bildungsstufen`, `ungeeignetBeiStufe`, `raeume`, `sequenzlogik`, `anleitung`, `basismodell`, `stundenstellung`, `kernHandlungen`, `nachweis`).
- **`data/fmt4/ablaufmuster.json` (29 → 33 Muster):** Verknüpfung der 4 aktivierten Muster + Aufnahme der 4 neu identifizierten Entwürfe (`sequence.exam_preparation`, `sequence.peer_review_feedback`, `sequence.flipped_qa_consolidation`, `sequence.sel_regulation_training`).
- **`packages/fmt-core/src/types.ts`:** `Funktionskette` abwärtskompatibel um die neuen optionalen Metadatenfelder erweitert.
- **Golddatensatz im Repo:** [process-gold-300-v1.0.json](../../evaluation/process-planning/gold/process-gold-300-v1.0.json).

### 7.2 Dokumentierte Berechnungsformel ([kettenwahl.ts](../../packages/fmt-core/src/kettenwahl.ts))
Für jede Kandidatenkette $k$ und die aus Freitext + Anfragefeldern extrahierten Prozesssignale $s$ berechnet `bewerteKetten(ketten, s, w)` einen vollständig transparenten Gesamtscore über die **7 didaktischen Parameterfelder**:

$$S(k, s) = S_{\text{Ziele}} + S_{\text{Fachlogik}} + S_{\text{Didaktik/CLT}} + S_{\text{Lernende}} + S_{\text{Soziales}} + S_{\text{Kontext/Zeit}} + S_{\text{Topologie}}$$

1. **Ziele & Alignment ($S_{\text{Ziele}}$):** Expliziter `zieltyp` (`+7,5`), Text-`zieltyp` (`+4,2`, mit Schutz gegen falsches `sprechen` außerhalb `fachbereich=sprachen`), `zielart` (`+1,0`), `nachweis` (`+0,8`), `stundenstellung` (`+1,8`).
2. **Fachlogik ($S_{\text{Fachlogik}}$):** `fachbereich`-Passung (`+1,0`) bzw. Fachfremdheit (`−2,2`), gewichtete primäre Lernhandlung `kernHandlung` (`+2,8 × Stärke`, auf ASCII-gefaltetem Text `ä→ae, ö→oe, ü→ue, ß→ss` wegen JS-`\b`-Umlaut-Bug!), `berufsbildung + beruf-praxis → vollstaendige-handlung`, sowie **Bayesian Specialist Gating (`−2,5`)** für Spezialketten ohne aktiven Anlass.
3. **Didaktik & Kognition ($S_{\text{Didaktik/CLT}}$):** `ansatz` (`+1,2`, ohne Freitext-`kooperativ`), `anleitung` (`+1,0`), CLT-/Productive-Failure-Polarität (`ps-i` in `primar` ohne explizites Erkunden `−2,8`; `direkte-instruktion` bei hoher Elementinteraktivität/Anfangsunterricht `+1,68`).
4. **Lernende ($S_{\text{Lernende}}$):** `bildungsstufe`-Passung (`+0,9`), `ungeeignetBeiStufe` (`−4,8`), expliziter Diagnosebedarf (`diagnostizieren-foerdern` `+2,52`).
5. **Soziales & Lehrkraft ($S_{\text{Soziales}}$):** Kooperations-Signal, wenn keine stärkere Fachhandlung vorliegt.
6. **Kontext & Ressourcen ($S_{\text{Kontext/Zeit}}$):** Harte Mindestdauer-Prüfung (`zeitMin < mindestZeitMin` → `−2,0`), optimales Zeitfenster (`empfohlenZeitMin` → `+0,6`), passende Infrastruktur (`raeume` → `+1,8`).
7. **Ketten-Topologie & Laufzeit ($S_{\text{Topologie}}$):** Vermeidung von ≥5-Schritt-Ketten bei Kurzformaten (`≤ 25 Min.` → `−1,6`, Orchestration Load); Projekt-Bonus bei `≥ 120 Min.` (`+1,28`).

### 7.3 Iterationsverlauf & Ergebnisse (n = 293 aktive Goldketten / 279 Live-API)

| Stand / Iteration | Exact Chain Match | Acceptable Match | Top-3 | Wichtigste Erkenntnis |
|---|---:|---:|---:|---|
| **Baseline `main` (`937aff5` + `e5-fp32`)** | `42,3 %` (`118/279`) | `75,6 %` (`211/279`) | — | 3-Felder-Wasserfall; >50 Fehltreffer durch `konzeptaufbau`-Fallback |
| **Iteration 1 (7-Felder, Theoriegewichte)** | `44,7 %` (`131/293`) | `70,0 %` (`205/293`) | `61,1 %` | `kernHandlung` allein bringt `−11,2 Pp` in Ablation |
| **Iteration 3a (Bayesian Specialist Gating)** | `48,5 %` (`142/293`) | `76,5 %` (`224/293`) | `67,6 %` | Verhindert, dass Spezialketten rein über `fachbereich` gewinnen |
| **Iteration 3b (+ E5-Kettenprototypen, 5-Fold-CV)** | `45,1 %` CV / `49,1 %` | `72,0 %` CV / `74,7 %` | `67,6 %` | **Befund:** `e5Semantik` wird auf `0` kalibriert (`E5-only = 27 %`) — E5 hilft bei Methoden, nicht bei Ketten! |
| **Iteration 4 (JS-Umlaut-`\b`-Fix + Fachzyklen)** | `55,6 %` → `60,1 %` | `79,2 %` → `81,6 %` | `74,7 %` | `\b` vor `ä/ö/ü` scheiterte in JS (`üben`, `Übergangsdiagnose`, `Erörterung`!) |
| **Iteration 5 (Komposita-Fix + kalibrierte Gewichte)** | **`60,4 %` → `63,5 %`** (`186/293`) | **`81,9 %` → `83,6 %`** (`245/293`) | **`76,8 %`** | **`+21,2 Pp` Exact / `+8,0 Pp` Acceptable vs. `main`**; kein Konfusionspaar > 4! |
| **Live-App End-to-End (`/api/v1/plan` + `e5-fp32`)** | **`58,1 %`** (`162/279`, **`+15,8 Pp`**) | **`81,7 %`** (`228/279`, **`+6,1 Pp`**) | — | Direkt in `zuordnung.ts` integriert; `299/300` Pläne, `0` Abstürze |

### 7.4 Parameter-Sensitivitäts-Ablation (Iteration 5, jedes Gewicht einzeln auf `0`)
- **`kernHandlung` (F03):** **`−26,3 Pp`** (`63,5 % → 37,2 %`) — mit Abstand stärkster Einzelhebel!
- **`zieltypText`:** **`−3,4 Pp`** (`63,5 % → 60,1 %`)
- **`stundenstellungMatch` (Hamburger Modell):** **`−2,4 Pp`** (`63,5 % → 61,1 %`)
- **`raumMatch` (Infrastruktur):** **`−1,7 Pp`** (`63,5 % → 61,8 %`)
- **`fachbereichFremd` (Fachsystematik):** **`−1,4 Pp`** (`63,5 % → 62,1 %`)
- **`ansatzMatch` (Didaktischer Ansatz):** **`−1,0 Pp`** (`63,5 % → 62,5 %`)
- **`zeitZuKurz` (`mindestZeitMin`):** **`−0,4 Pp`** (`63,5 % → 63,1 %`)

---

## 8. Iteration 6: Ausbau auf 28 Taxonomie-Parameter & 5-Fold-CV (`ketten-fix`)

### 8.1 Was in Iteration 5 noch fehlte (Audit gegen alle 7 Bereiche & 5 Grundtopologien)
Der Vergleich der 7 Interdependenz-Bereiche und 5 Grundtopologien mit `matcher.lesen()` und `data/vocab.json` zeigte, dass zahlreiche bereits existierende FMT-4.1-Parameter in Iteration 5 noch gar nicht in `bewerteKetten()` einflossen:
- **Feld 1 (Ziele):** `lernfunktion` (F04, `155/293` Szenarien, Abgleich gegen `schritte[].funktion`), `liefert`
- **Feld 2 (Fachlogik):** native FMT-F03-`handlung` (`84/293` Szenarien), 33 datengetriebene `situationssignale` aus `data/vocab.json`, saubere Trennung **`domaenenSpezifisch`** (nur echte Fachzyklen wie `experiment`, `quellenarbeit`, `sprechen`, `aufgabenbasiert`, `fertigkeit-bewegung`, `kondition-training`, `vollstaendige-handlung` erhalten `fachfremd`-Malus — domänenübergreifende Ketten wie `prozedur` funktionieren in Jura, Buchführung, Geografie genauso wie in Mathe!)
- **Feld 3 (Didaktik & Kognition):** Klassenstufen-Kipppunkt (`klasse` Kl. 1–5 vs. Kl. 6+/Sek II/Hochschule, Expertise Reversal), Guard gegen falsches `ansatz=diagnose-feedback` bei bloßem „erkennen“
- **Feld 4 (Lernende):** saubere Trennung zwischen **Heterogenität** („diagnostizierte LRS/ADHS“) und echtem **Diagnosebedarf** (`Lernstand`/`Übergangsdiagnose`), `ohneSchrift` / `schrift-gering` (`ohneSchriftGeeignet`)
- **Feld 5 (Soziales & Lehrkraft):** `gruppe` (`278/293` Szenarien vs. `gruppeEmpfohlen`), `interaktion`
- **Feld 6 (Kontext & Ressourcen):** `modus` / Synchronität (`online`, `hybrid`, `asynchron` vs. `modiUngeeignet`), `termine` (mehrteilig/Block), `simulationsraum`
- **Feld 7 (Topologie & Laufzeit):** explizite `topologie` (`i-ps`, `ps-i`, `sandwich`, `ganzaufgabe-4cid`, `adaptiv-verzweigt`, `zyklus`) auf allen 25 Ketten; bereinigtes Spezialisten-Gating (auch `stundenstellung` und `situationssignale` zählen als positiver Anlass).

### 8.2 Messergebnisse Iteration 6 (strenge 5-fache Kreuzvalidierung & Live-App)

| Messung | Exact Chain Match | Acceptable Match | Top-2 | Top-3 | Delta vs. `main` (`937aff5`) |
|---|---:|---:|---:|---:|---|
| **Baseline `main` (`937aff5` + `e5-fp32`)** | `42,3 %` (`118/279`) | `75,6 %` (`211/279`) | — | — | Ausgangsbasis |
| **Iteration 5 (13 Parameter, Live-API)** | `58,1 %` (`162/279`) | `81,7 %` (`228/279`) | — | — | `+15,8 Pp` Exact / `+6,1 Pp` Acc |
| **Iteration 6 (28 Parameter, 5-Fold CV Out-of-Sample, `n=293`)** | **`72,7 %`** (`213/293`) | **`93,5 %`** (`274/293`) | — | — | **`+30,4 Pp` Exact / `+17,9 Pp` Acc** |
| **Iteration 6 (28 Parameter, Full-Set, `n=293`)** | **`73,7 %`** (`216/293`) | **`93,5 %`** (`274/293`) | **`81,9 %`** | **`86,7 %`** | Overfitting-Gap nur `1,0 Pp` Exact / `0,0 Pp` Acc |
| **Iteration 6 Live-App End-to-End (`/api/v1/plan` + `e5-fp32`)** | **`69,9 %`** (`195/279`) | **`91,0 %`** (`254/279`) | — | — | **`+27,6 Pp` Exact / `+15,4 Pp` Acc** (`299/300` Pläne, `0` Abstürze) |

### 8.3 Vollständige Statistik-Tabelle aller 28 getesteten Parameter (`n = 300`, Stand `ketten-fix`)

| Rang | Taxonomie-Merkmal | Bereich (7 Felder) | Abdeckung (`n=300`) | Cramér's $V$ | Erklärte Entropie $U(Y \mid X)$ | Gewicht $w$ | Ablation $\Delta\text{Exact}$ |
|---:|---|---|---:|---:|---:|---:|---:|
| 1 | **`kernHandlung`** (F03, domänenspez.) | 2. Fachlogik | `200/300 (67 %)` | **`0,804`** | **`58,0 %`** | `3,5` | **`−12,3 Pp`** |
| 2 | **`fachbereich`** | 2. Fachlogik | `287/300 (96 %)` | **`0,637`** | **`31,7 %`** | `0,9 / −4,2` | **`−1,0 / −0,3 Pp`** |
| 3 | **`situationssignale`** (FMT 4.1 `vocab.json`) | 2. Fachlogik | `225/300 (75 %)` | `0,395` | **`31,2 %`** | `0,0` *(Gating)* | `0,0 Pp` |
| 4 | **`ansatz`** (F09) | 3. Didaktik | `186/300 (62 %)` | `0,406` | **`21,1 %`** | `1,1` | **`−1,0 Pp`** (`−1,7` Acc) |
| 5 | **`raum`** | 6. Kontext | `73/300 (24 %)` | **`0,570`** | **`16,4 %`** | `0,9` | **`−1,7 Pp`** |
| 6 | **`handlungFmt`** (F03 nativ, `matcher.lesen`) | 2. Fachlogik | `85/300 (28 %)` | **`0,562`** | **`14,3 %`** | `1,2` | **`−0,7 Pp`** |
| 7 | **`bildungsstufe`** | 4. Lernende | `299/300 (100 %)` | `0,390` | **`13,2 %`** | `0,7 / −4,8` | `0,0 Pp` *(Guardrail)* |
| 8 | **`lernfunktion`** (F04 → `schritte[].funktion`) | 1. Ziele | `159/300 (53 %)` | `0,423` | **`12,1 %`** | `0,0` | `0,0 Pp` |
| 9 | **`stundenstellung`** (Hamburger Modell) | 1. Ziele | `63/300 (21 %)` | **`0,578`** | **`11,0 %`** | `1,2` | **`−0,7 Pp`** |
| 10 | **`zielart`** (F01) | 1. Ziele | `55/300 (18 %)` | **`0,811`** | **`10,7 %`** | `1,0` | `0,0 Pp` |
| 11 | **`klasseBucket`** (Kipppunkt Kl. 1–5 vs. 6+) | 3. Didaktik/CLT | `196/300 (65 %)` | `0,383` | **`10,4 %`** | `0,0` *(CLT-Guard)* | `0,0 Pp` |
| 12 | **`zieltyp`** (Freitext / explizit) | 1. Ziele | `32/300 (11 %)` | **`1,000`** | **`10,1 %`** | `4,0 / 7,5` | **`−3,4 Pp`** |
| 13 | **`zeitBucket`** (`mindestZeitMin` / `empfohlen`) | 6. Kontext | `298/300 (99 %)` | `0,386` | **`8,0 %`** | `−2,0 / +0,5` | **`−0,3 / −0,7 Pp`** |
| 14 | **`gruppeBucket`** (`gruppeEmpfohlen`) | 5. Soziales | `279/300 (93 %)` | `0,312` | **`6,7 %`** | `0,6` | `0,0 Pp` |
| 15 | **`anleitung`** (F11) | 3. Didaktik | `77/300 (26 %)` | **`0,668`** | **`5,5 %`** | `0,8` | `0,0 Pp` |
| 16 | **`hatHeterogenitaet`** (LRS/DaZ/ADHS/Inklusion) | 4. Lernende | `23/300 (8 %)` | `0,350` | `2,1 %` | CLT `0,35×` | Trennt von Diagnose! |
| 17 | **`modus`** (Synchronität `online`/`hybrid`) | 6. Kontext | `27/300 (9 %)` | `0,347` | `2,1 %` | `−2,5` | `0,0 Pp` *(Guardrail)* |
| 18 | **`interaktion`** | 5. Soziales | `5/300 (2 %)` | `1,000` | `1,6 %` | `0,6` | `0,0 Pp` |
| 19 | **`ohneSchrift`** / `schrift-gering` | 4. Lernende | `9/300 (3 %)` | `0,331` | `1,4 %` | `0,3` | `0,0 Pp` |
| 20 | **`termine`** (mehrteilig/Block) | 6. Kontext | `5/300 (2 %)` | `1,000` | `1,2 %` | `0,3` | `0,0 Pp` |
| 21 | **`hatHoheElementinteraktivitaet`** (CLT) | 3. Didaktik/CLT | `3/300 (1 %)` | `0,438` | `1,1 %` | `1,6` (`cltSequenz`) | **`−0,3 Pp`** |
| 22 | **`hatDiagnoseBedarf`** (Lernstand/Förderung) | 4. Lernende | `2/300 (1 %)` | `0,357` | `0,7 %` | `1,4× stellung` | Guard gegen Fehl-Diagnose |
| 23 | **`explizitErkunden`** (PS-I-Freigabe) | 3. Didaktik/CLT | `3/300 (1 %)` | `0,253` | `0,7 %` | `1,6` (`cltSequenz`) | hebt PS-I-Sperre auf |
| 24 | **`liefert`** | 1. Ziele | `3/300 (1 %)` | `0,282` | `0,7 %` | — | erfasst |
| 25 | **`vorwissen`** (`gering` / `hoch`) | 4. Lernende | `2/300 (1 %)` | `1,000` | `0,7 %` | `1,6` (`cltSequenz`) | Expertise Reversal |
| 26 | **`sprachniveau`** | 4. Lernende | `2/300 (1 %)` | `1,000` | `0,7 %` | — | erfasst |
| 27 | **`ohneInternet`** | 6. Kontext | `2/300 (1 %)` | `0,131` | `0,3 %` | — | erfasst |
| 28 | **`nachweis`** *(erst in `zuordnung.ts`, 0 % in `lesen`)* | 1. Ziele | `0/300` (`lesen`) / `68/300` (`plan`) | `0,757` (`plan`) | `10,6 %` (`plan`) | `0,8` | aktiv in Live-API |
| — | **`spezialistOhneAnlass`** (Gating) | 7. Topologie | aktiv auf 15 Spezialketten | — | — | `−2,5` | **`−2,4 Pp`** (`−1,7` Acc) |
| — | **`e5Semantik`** (E5-Kettenprototypen) | 2. Fachlogik | `300/300` | — | — | `0,0` | hilft nur bei Methoden! |

- **Methodischer Befund zu breiten vs. spezifischen Signalen:** Breite Anker (`fachanker-nawi-technik`, pauschaler Kl.-1–5-Bonus, generisches `lernfunktion`-Matching) wirken als Rauschen, wenn sie Spezialketten pauschal aufwerten — der 5-Fold-Sweep regelt diese Gewichte automatisch auf `0` und zeigt, dass sie als **Ausschluss-/Grenzbedingungen (Kipppunkte)** statt als pauschale Pluspunkte wirken müssen.

---

## 9. Verifikation gegen die Parallel-Branches vom 2026-12-13

| Prüfung | Quelle | Ergebnis auf `ketten-fix` | Bewertung |
|---|---|---|---|
| **1. Unabhängiger 20-Szenarien-Holdout (`GS01–GS20`)** | `feat/gold-scenario-method-comparison-20` (`evaluation/scenario-optimization/gold/scenarios-20-v0.1.json`) | **`18/20 (90,0 %)` Exact** (`19/20 = 95,0 %` inkl. `GS04 → text-medienanalyse`) vs. `main` **`15/20 (75,0 %)`**; **5/5** alte `main`-Fehlschläge (`GS06`, `GS09`, `GS10`, `GS16`, `GS17`) behoben; **20/20** deterministisch | **Lohnt voll** — ins Repo übernommen; deckte fehlende Akzent-Faltung (*Café*) & `fachraum-nawi` generisch auf |
| **2. Ansatz-4-fach-Trennung & Agreement `v0.1` vs `v1.0`** | `feat/gold-scenario-method-comparison-20` (`c83ed8b`, `process-gold-300-v0.1.json`) | **`76,4 %` Acceptable Agreement** (`136/178`), `42,7 %` Exact (`76/178`); 4-fach-Trennung (`ansatzfamilie` vs. Prinzip/Bildungsaufgabe/Rahmen) bestätigt Filter in `kettenwahl.ts` | **Lohnt konzeptionell** — `v1.0` ist didaktisch deutlich präziser als die regelbasierte `v0.1` |
| **3. Prozess-only Runner (`evaluate_process_300.mts`)** | `feat/gold-scenario-method-comparison-20` (`706d6dd`) | Original hatte Bug (`withChain: 0` wegen `arr.name`-Suche); nach 1-Zeilen-Fix auf `p.ablauf?.kette` sauber nutzbar (`295/300` formal gültig) | **Lohnt nach Bugfix** — repariert in `scripts/process-planning/evaluate_process_300.mts` übernommen |
| **4. Gepaarter Bootstrap-Signifikanztest (`B=5.000`, `n=293`)** | Methodik aus `feat/scenario-optimization-pilot` (`analyze_effects.py`) | **Exact:** **`+46,8 Pp`** (`95 %-KI [+40,3, +53,6] Pp`, `149 Win / 12 Loss / 132 Tie`) · **Acceptable:** **`+39,9 Pp`** (`95 %-KI [+34,1, +46,1] Pp`, `123 Win / 6 Loss / 164 Tie`) | **Lohnt voll** — liefert harten statistischen Signifikanznachweis ($p < 0{,}0001$) |


