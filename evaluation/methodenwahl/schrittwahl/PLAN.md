# Schrittwahl: wie die Schritte die Methodenwerte nutzen (Messplan, 31.12.2026)

Anlass: Fehleranalyse (`evaluation/methodenwahl/verbesserung/fehler.json`). In der Rangfolge zur Stunde steht die
verwendete WLO-Einzelmethode bei 65 % unter den ersten 5, im fertigen Plan aber nur bei 4,9 %. Schritte wählen vor allem
nach Regeln; die Methodenwerte ordnen nur in Einstiegs- und Hauptschritten über eine Rangsumme nach, typische Methoden des
Schritts behalten ihren Platz.

## Varianten (Schalter `FMT_SCHRITTWAHL`, Code in `packages/fmt-core/src/zuordnung.ts`)

| Art | Ordnung | typische Methoden des Schritts | Schritte |
|---|---|---|---|
| heute | Rangsumme Regelplatz + Wertplatz | fest | Einstieg (rand), Haupt |
| v1 | nur Wert | fest | Einstieg, Haupt |
| v2 | nur Wert | frei | Einstieg, Haupt |
| v3 | nur Wert | frei | alle, auch Sicherung |

Immer fest bleiben: genannte Methoden, Zeit des Schritts, Raum, Technik, Warnungen, negative Belege, Taxonomiekonflikte,
fremde Handlung, spezialisiert ohne Anlass, verneinte Methoden und die didaktischen Schranken in `stark()` (Vorprodukt,
passive Methode im Hauptschritt, Kurzmethode in langer Arbeitsphase, Diagnose).

## Maße (gepaart gegen heute, gleiche Merkmale, Tabellen je Falte ohne den Fall)

1. Plan trifft verwendete Methode: Anteil der WLO-Beiträge (5 Falten) und D2-Fälle, deren verwendete Einzelmethode im Plan steht.
2. Passung des Plans: Anteil der Planmethoden, die in der Nachbewertung des Falls „passt gut“ sind, unter den beurteilten.
   Dazu Anteil unbeurteilter Planmethoden (Deckung).
3. Vielfalt: Anteil der Pläne mit blitz-anwendung, partnerarbeit, stummer-impuls; Zahl verschiedener Methoden über alle Pläne.
4. Zurückgehaltene Abläufe: Anteil der Phasen, deren Planmethode im Ablauf vorkommt.
5. Schutz: Testsuite (`wlo-real`-Grenzen, 300er-Szenarien) bleibt grün; Zeitdeckung unverändert.

## Regel (vor der Rechnung festgelegt)

Einbauen: die Variante mit dem größten Gewinn bei Maß 1 an WLO, wenn Maß 1 an WLO gesichert besser ist und Maß 2 an WLO
und D2 nicht gesichert schlechter, und Maß 5 hält. Bei Gleichstand die einfachere (v1 vor v2 vor v3). Sonst bleibt heute.

## Nachtrag vor der Rechnung (31.12., 12:40): gelesene Stundenmerkmale

Befund beim Messen: Die Methodenwerte greifen nur, wenn mindestens drei Stundenmerkmale als einzelner Wert in der Anfrage
stehen. In der App setzt der Stundenleser einen Wert nur, wenn er sicher genug ist; seine Verteilung (`merkmalsverteilung`)
zählt für diese Schwelle nicht mit. Bei unsicher gelesenen Texten wirken die Methodenwerte deshalb gar nicht.

Zweiter Schalter `FMT_WERTE_GELESEN=an`: Die Verteilung zählt für die Mindestzahl mit und füllt fehlende Felder der Tabelle mit
ihrem Gewicht (Rangfolge zur Stunde und Schritte). Gemessen wird er mit und ohne die beste Schrittwahl, mit Eingängen wie in der
App: gesetzte Werte nur über der Schwelle des Stundenlesers, dazu die Verteilung. Gleiche Regel wie oben; zusätzlich darf die
Rangfolge zur Stunde (unter 5, WLO und D2) nicht gesichert schlechter werden.

## Phasenteil B-ohne (31.12., 15:10, vor der Rechnung)

Anlass: Phasenteil B-ohne aus `../verbesserung/ERGEBNIS.md` (B und C), eingebaut in PR 192 (`packages/fmt-core/src/phasenteil.ts`,
Schalter `FMT_PHASENTEIL=an`, Standard aus). Gemessen am Stand main 9239a68a (Schrittwahl v3 Standard):

- **Varianten:** ohne (`FMT_PHASENTEIL` aus) gegen mit (`an`); sonst alles wie ausgeliefert.
- **Maße 1 bis 4** wie oben, mit denselben Fällen und Eingängen (`messen.mts --phase`, `auswerten.py --phase`).
- **Eingänge wie in der App** an D2 (`messen_leser.mts … phase`), dabei jeweils gelesen aus und an.
- **Maß 5:** `vitest` für @fmt/core und @fmt/server mit `FMT_PHASENTEIL=an`. Fehler werden gegen den Lauf ohne gelistet, nicht geändert.

**Regel:** Der Phasenteil wird Standard, wenn

- der Plan an WLO die verwendete Methode gesichert öfter trifft (Maß 1) **oder** die Planschritte an den zurückgehaltenen Abläufen gesichert öfter gut passen (Maß 2 dort),
- kein Maß an WLO, D2 oder den zurückgehaltenen Abläufen gesichert schlechter wird (Maße 1, 2 und 4, Rangfolge zur Stunde),
- und Maß 5 hält.

Sonst bleibt er aus.

## Sozialform je Schritt (31.12., 16:20, vor der Rechnung)

Anlass: Feld `sozialformSchritt` aus PR 194 (main fca116d5).
- Ein Schritt mit gewählter Form nimmt zuerst Methoden mit passender Interaktion.
- Mit `FMT_PHASENTEIL=an` rechnet er dazu mit `data/entwurf/phasenteil-sf.json`.

Skripte: `sozialform_faelle.py`, `messen_sf.mts`.

**Fälle:**
- 6.860 zurückgehaltene Abläufe mit der ausgelieferten Tabelle.
- WLO-Beiträge mit Phasen aus der Gliederung, mit der Tabelle der Falte ohne den Fall.

**Zuordnung Schritt → Phase:** Zuerst wird ohne Wahl geplant. Schritt i von n gehört zur Phase round(i·(P−1)/(n−1)) des Ablaufs mit P Phasen. Ein einzelner Schritt gehört zur ersten Phase.

**Varianten**, je mit `FMT_PHASENTEIL` aus und an:
- **keine:** ohne Wahl.
- **urteil:** Sozialform der Phase aus dem Urteil der Nachbewertung, als Wahl einer Lehrkraft.
  - Diese Variante ist zirkulär, weil die Form im Urteil die verwendete Methode beschreibt. Sie ist eine **Obergrenze**.
- **regel:** Sozialform nach Wortregeln aus dem Text der Phase, nur wo die Regeln etwas finden.
  - Auch der Text beschreibt die Phase, wie sie stattfand. Diese Variante ist deshalb ebenfalls eher eine Obergrenze.

**Maße** je Schritt, gepaart gegen keine/aus, Bereich über Abläufe bzw. Anbieter:
- (a) Die Methode des Schritts ist im Urteil der Phase „passt gut“, unter den beurteilten.
- (b) Die Methode des Schritts ist in der Phase verwendet. Bei WLO zählt der Beitrag, weil die Gliederung je Phase keine verwendeten Methoden kennt.

Gezählt wird an den Schritten mit gesetzter Form und an allen Schritten.

**Regel:** Die Wahl ist für die Lehrkraft gedacht und bleibt freiwillig. Gemeldet wird, ob sie in den Schritten mit gesetzter Form gesichert besser ist. Für den Phasenteil gilt die Regel wie oben: an nur, wenn gesichert besser und nirgends gesichert schlechter.

## Fehlersuche am Phasenteil (31.12., 17:05, vor der Rechnung)

Nur Messung. Kein App-Code wird geändert, nichts entfernt. Jede Variante ist eine Tabelle im Format von `data/phasenteil.json`, die die App mit `FMT_PHASENTEIL=an` rechnet. Erzeugt werden sie mit `phasenteil_varianten.py`, gemessen mit `messen.mts --tafeln=…`.

**Vermutete Ursachen:**
1. **Gewicht des Stundenwerts.** Gelernt wurde an den ersten 8 nach dem Wert, dort streut der Stundenwert kaum (β 0,18). Im Plan fehlt dann das Signal der Stunde.
2. **Ziel „passt gut“.** Es belohnt Allzweckmethoden.
3. **Merkmalsanzahl.** Die Summe über die Methodenmerkmale ohne Normierung bevorzugt Methoden mit vielen Merkmalen.

**Varianten**, mit β = 1 und γ = 1, also Stundenwert und Phasenwert wie ohne Phasenteil:
- **A_λ:** wert = L + PW + λ · Phasenteil.
- **B_λ:** wie A, der Phasenteil je Methode zentriert. Das Mittel der Methode über alle Funktionen und Stellen ist 0. Eine Allzweckneigung kann er dann nicht mehr tragen (zu Ursache 2).
- **C_λ:** wie B, zusätzlich durch die Wurzel der Merkmalsanzahl der Methode geteilt (zu Ursache 3).
- λ aus dem Gitter 0,05 / 0,1 / 0,2 / 0,5 / 1. λ = 0 ist „ohne“.

**Wahl von λ**, nur an Trainingsabläufen (`--zsatz=train`, die ersten 1.000), gepaart gegen ohne:
- Je Variante das λ mit dem größten Maß 4 (Planschritte im Ablauf), unter denen mit „passt gut“ nicht unter ohne (Punktwert).
- Erfüllt kein λ das, gilt λ = 0.

**Messung der gewählten A, B, C**, je gegen ohne, gepaart, 2.000 Ziehungen:
- WLO (5 Falten), D2, Eingänge wie in der App (D2) und die zurückgehaltenen Abläufe
- Maße 1, 2, 3, 4, dazu stummer Impuls und Vielfalt

**Regel wie oben:** gesichert besser bei Maß 1 an WLO oder Maß 2 an den zurückgehaltenen Abläufen, und nirgends gesichert schlechter.

**Ursache 3** wird direkt geprüft: Korrelation des Phasenteils (Mittel je Methode) mit der Merkmalsanzahl (`ursache3.json`).

**D** (neu lernen an den Regelkandidaten des Schritts, Ziel „verwendet“) folgt nur, wenn A bis C nichts finden und die Zeit reicht.

### D: Wahl des Gewichts (31.12., 20:40, vor der Messung)

- **Gelernt** an den Kandidaten der App je Schritt (`spur_d.mts`, erste 15 nach dem Wert):
  - Trainingsabläufe 1.001 bis 9.000
  - 10.856 Schritte mit mindestens einem verwendeten Kandidaten
  - Stundenwert und Phasenwert fest (β = γ = 1)
  - Lernprogramm: `lernen_d.py`, L2-Gewicht c aus 0,1 / 0,01 / 0,001 / 0,0001
- **Gewählt** an den Trainingsabläufen 1 bis 1.000, gegen ohne:
  - Maß 4: 5,9 % → 7,7 / 8,7 / 8,6 / 8,6 %, alle gesichert besser
  - passt gut: −0,2 / −0,5 / −1,1 / −0,8, keines gesichert
- **Abweichung von der Regel für A bis C:** Nach ihr erfüllt kein c die Bedingung „passt gut nicht unter ohne (Punktwert)“, D wäre also λ = 0.
  - Weil D auf „verwendet“ lernt, messe ich trotzdem zwei Tabellen:
    - c = 0,01, größtes Maß 4
    - c = 0,1, kleinster Verlust bei passt gut
  - Beide sind ausdrücklich als Abweichung markiert. Die Regel für die Messung bleibt unverändert.

## Ideen testen (31.12., 20:35, vor der Rechnung; Jan: „Teste die Ideen“)

Nur Messung. App-Code bleibt unverändert, die Messpunkte sind lokal und werden nicht committet. Entschieden wird an WLO und den Prüffällen (D2).

**1. Verlustanalyse der Kandidatenliste** (`verlust.mts`):
- Schrittwahl wie ausgeliefert. Gemessen an allen WLO-Beiträgen (5 Falten) und den ersten 2.000 Trainingsabläufen.
- Ziel je Fall: die im Ablauf verwendeten Methoden, bei WLO die Einzelmethoden ohne r3/r4.
- Je Schritt und Ziel wird festgehalten:
  - ob die Methode in der Versuchsfolge des Schritts steht
  - wenn ja, ihr Platz, der Grund, aus dem sie verworfen wurde, falls sie vor der gewählten lag, und die Gründe, aus denen sie zurückgestellt war: genannt, Schrittzeit, Zeit, stark, spezialisiert ohne Anlass, fremde Handlung, verneint, Warnung, Gegenbeleg, Taxonomie, Raum, Technik, schon im Plan, vom Kontext zurückgestellt, fremdes Fach
- Ausgewertet wird je Ziel der beste Stand über alle Schritte:
  - gewählt
  - vor der gewählten verworfen
  - nach der gewählten, frei: Platz 2 bis 5, 6 bis 15, ab 16
  - nach der gewählten, zurückgestellt, mit Grund
  - in keinem Schritt Kandidat; geteilt danach, ob die Lernfunktion der Methode zu einem Schritt passt
- Dazu je Schritt: steht irgendein Ziel unter den ersten 15?

**2. Reichweite der Methodenwerte:**
- Gezählt wird der Anteil der Anfragen, bei denen `stundeFuerWerte` in mindestens einem Schritt nicht null ist.
  - WLO mit vollen Merkmalen: aus dem Messpunkt
  - D2 mit den Eingängen der App: Feld `rangfolge` von `messen_leser.mts`
- Maß 1 wird getrennt nach erreicht und nicht erreicht ausgewiesen.

**3. Abfolge zwischen Schritten:**
- Aus den Trainingsabläufen 1.001 bis 9.000 wird gezählt, welche Interaktion und Sozialform auf welche folgt.
- Getestet wird das als Angabe „vorher=…“ im Phasenteil, im Format von `data/phasenteil.json` (eine Zeile je Interaktion oder Sozialform des vorigen Schritts), mit β = γ = 1.
- **Ausnahme:** Diese Angabe braucht einen lokalen Messpunkt. Die App gibt dem Phasenteil den vorigen Schritt nicht mit.
- λ wird an den Trainingsabläufen 1 bis 1.000 gewählt, nach der Regel für A bis C. Gemessen wird wie oben, auch Vielfalt und stummer Impuls.

**4. Alternativen:** erst nach dem Merge der Änderung an den Alternativen, mit dem Hash des Koordinators.
- Maß: mindestens eine gut passende Methode unter der Wahl und 3 Alternativen je Schritt.
- Gemessen an den zurückgehaltenen Abläufen und an WLO, main vorher gegen nachher.
- Nicht beurteilte Kandidaten werden getrennt ausgewiesen. Kein Sprachmodell wird nachgefragt.

### 1b: Regeln lockern (31.12., 21:00, vor der Rechnung)

Aus der Verlustanalyse. Nur Messung, mit lokalen Messpunkten in `zuordnung.ts`, die nicht committet werden.

**Varianten** (`messen.mts --regeln=…`):
- S1,5: Eine Methode passt in den Schritt, wenn ihre Mindestdauer höchstens das 1,5-Fache der Schrittzeit beträgt.
- S2: wie S1,5, mit dem Doppelten der Schrittzeit.
- S99: Die Schrittzeit-Regel entfällt.
- X: „spezialisiert ohne Anlass“ entfällt.
- S1,5X: S1,5 und X zusammen.
- Die Neuverteilung der Zeit über die Schritte wird nicht gerechnet, das wäre Code der App. S2 und S99 stehen als stärkere Stufen dafür.

**Gemessen** wird wie oben: WLO, D2, Eingänge der App, zurückgehaltene Abläufe. Dazu Minuten des Plans und Pläne über der Stundenzeit.

**Kein Wählen an Training**, weil es nur feste Stufen gibt. Die Regel wie oben entscheidet.
