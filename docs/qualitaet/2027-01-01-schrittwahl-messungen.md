# Wahl der Methode je Schritt: Messungen (Stand 1.1.2027)

**Frage:** Wie wählt die App je Schritt eines Plans die Methode? Welche Bestandteile dieser Wahl verbessern den Plan?
- Gemessen wurde an echten Unterrichtsbeiträgen und an zurückgehaltenen künstlichen Abläufen.
- Vor jeder Rechnung stand eine Regel fest, nach der entschieden wird.

**Quellen:**
- Messpläne: `evaluation/methodenwahl/schrittwahl/PLAN.md`
- Einzelergebnisse: `evaluation/methodenwahl/schrittwahl/ERGEBNIS.md`
- Summenwerte: `evaluation/methodenwahl/schrittwahl/messung.json` und `evaluation/methodenwahl/schrittwahl/fehlersuche/*.json`
- Skripte: `scripts/methodenwahl/schrittwahl/`
- Hier stehen nur Anteile und Zählungen, keine Texte und keine Urteile einzelner Fälle.

## Entscheidungen im Überblick

| Bestandteil | Entscheidung | Grundlage |
|---|---|---|
| Schrittwahl v3: nur nach Methodenwert, typische Methoden frei, alle Schritte | übernommen | Maß 1 an WLO +2,4 (0,8 bis 3,5) |
| Gelesene Verteilung für die Methodenwerte (`FMT_WERTE_GELESEN`) | aus | kein gesicherter Gewinn, kein Schaden |
| Phasenteil, wie zuerst gelernt (B-ohne) | aus | überall gesichert schlechter |
| Phasenteil A, B, C (Stundenwert voll gewichtet) | aus | A an den App-Eingängen gesichert schlechter, B und C wirkungslos |
| Phasenteil D (neu gelernt auf „verwendet“) | aus, bis echte Abläufe mit Phasen vorliegen | Regel knapp erfüllt, verwendete Methode an WLO an der Grenze (−0,8; −1,4 bis 0,0); Abschnitt 2 |
| Sozialform je Schritt, freiwillig | übernommen | „passt gut“ der Phase +6,5 bis +6,8 |
| Abfolge der Sozialformen als Zusatz zum Wert | nicht übernommen | kein Maß bewegt sich |
| Alternativen in der Ordnung der Wahl | übernommen | gesichert öfter eine gut passende dabei |
| Zeitregel: Schrittzeit × 1,5 | übernommen | überall gesichert besser |
| Regel „spezialisiert ohne Anlass“ | nur noch für vier Methoden („eng4“) | Gegenprobe; Maß 1 WLO 8,7 → 15,8 % zusammen mit × 1,5 |
| Sozialform aus Gruppengröße und Raum | keine Regel | erklärt zusätzlich 0,0 % |

## Daten und Verfahren

**Sätze**
- **WLO**
  - 1.675 Unterrichtsbeiträge mit verwendeten Einzelmethoden.
  - Die Merkmale stammen aus einer Lesung durch Sonnet 5.5.
  - Dazu kommen Urteile der Nachbewertung je Phase (Sonnet 5.5, 29. und 30.12.2026). Jeweils die ersten acht Kandidaten der App sind mit 0, 1 oder 2 beurteilt.
  - Die Fälle gehören zu fünf Falten nach Anbieter. Methodenwerte und Elementgewichte sind je Falte ohne die Fälle der Falte gelernt (`einfluss_nb.py falten`).
- **D2:** 325 der 400 Prüffälle liegen unter den WLO-Beiträgen. Sie werden mitgelesen und gesondert ausgewiesen.
- **Eingänge wie in der App:** 303 der D2-Fälle, mit den Ausgaben des Stundenlesers statt der Sonnet-Merkmale.
  - Ein Wert gilt als gesetzt ab p ≥ 0,5.
  - Die Verteilung geht als `merkmalsverteilung` mit.
  - Bildungsstufe, Fachbereich und Kette kommen aus dem Fall.
  - Gesetzt sind 2.033 von 2.275 Feldern, im Mittel 6,3 Stundenmerkmale je Fall.
- **Zurückgehaltene Abläufe**
  - 6.863 künstliche Abläufe des Datensatzes v2.0, an denen nichts gelernt wurde.
  - Sie tragen je Phase die verwendete Methode und Urteile der Nachbewertung (6.860 Abläufe).
- **Trainingsabläufe:** Sie dienen nur zur Wahl von Gewichten, nie zur Messung.
- **Testfälle (710):** in keinem Satz, nicht gelesen.

**Maße**
1. **Maß 1:** Anteil der WLO- bzw. D2-Fälle, deren verwendete Einzelmethode im Plan steht.
2. **Maß 2:** Anteil der Planmethoden mit Urteil „passt gut“ unter den beurteilten, gepaart je Fall. Dazu kommt die Deckung, also der Anteil der Planmethoden mit Urteil.
3. **Maß 3:** Vielfalt, gemessen als Zahl verschiedener Methoden über alle Pläne und Anteil der Pläne mit stummem Impuls.
4. **Maß 4:** Anteil der Planschritte, deren Methode im zurückgehaltenen Ablauf vorkommt.
5. **Maß 5:** Testsuite der App (Qualitätstests, `wlo-real`-Grenzen, 300er-Szenarien, Goldszenarien).

**Vergleich**
- Jede Variante ist gegen ihre Grundlage gepaart: gleiche Fälle, gleiche Eingänge, gleiche Tabellen je Falte.
- Die Bereiche sind 95-%-Perzentile aus 2.000 Ziehungen, gezogen nach Anbieter (WLO, D2) bzw. nach Ablauf.
- Seeds: 42 in `auswerten.py`, 1 in `auswerten_leser.py` und `auswerten_gegenprobe.py`.
- „Gesichert“ heißt: Der Bereich schließt null aus.

**Regel**, vor jeder Rechnung festgelegt: Ein Bestandteil wird übernommen,
- wenn er gesichert besser ist, bei Maß 1 an WLO oder bei Maß 2 bzw. Maß 4 an den zurückgehaltenen Abläufen,
- wenn kein Maß an WLO, D2, den App-Eingängen oder den zurückgehaltenen Abläufen gesichert schlechter wird,
- und wenn Maß 5 hält.

Wo ein Plan davon abweicht, ist es unten vermerkt.

## 1. Schrittwahl v3

Die App ordnet die Kandidaten eines Schritts nach Regeln und nach dem Methodenwert der Stunde.

**Varianten:**

| Variante | Ordnung | typische Methoden des Schritts | Schritte |
|---|---|---|---|
| heute (bis 31.12.) | Rangsumme aus Regelplatz und Wertplatz | fest | Einstieg, Haupt |
| v1 | nur nach Wert | fest | Einstieg, Haupt |
| v2 | nur nach Wert | frei | Einstieg, Haupt |
| v3 | nur nach Wert | frei | alle Schritte |

| | heute | v1 | v2 | v3 |
|---|---:|---:|---:|---:|
| Maß 1 WLO | 6,3 % | 7,5 % | 8,2 % | **8,7 % (+2,4; 0,8 bis 3,5)** |
| Maß 1 D2 | 5,6 % | 6,0 % | 6,6 % | 7,5 % (+1,9; −0,8 bis 4,2) |
| Maß 2 WLO, je Fall gegen heute | | +0,7 | +1,4 | +1,6 (−0,2 bis 3,1) |
| Maß 2 D2, je Fall gegen heute | | −1,7 | −2,6 | −2,0 (−5,9 bis 4,3) |
| Maß 4 zurückgehaltene Abläufe | 7,3 % | 11,4 % | 11,6 % | **12,0 % (+4,7; 4,4 bis 5,0)** |
| Maß 2 dort, je Ablauf | 49,6 % | 57,1 % | 57,5 % | **57,9 % (+8,4; 7,6 bis 9,2)** |
| Pläne mit stummem Impuls (WLO) | 42,3 % | | | 14,9 % |
| Verschiedene Methoden (WLO) | 122 | | | 124 |

- **App-Eingänge (D2):** v3 gegen heute +0,6 (−1,0 bis 2,5). Mit der gelesenen Verteilung (`FMT_WERTE_GELESEN`) +0,9 (−0,9 bis 2,7). Die Rangfolge zur Stunde ändert sich nicht.
- **Entscheidung:** v3 ist übernommen. Die gelesene Verteilung bleibt aus.

## 2. Phasenteil der Methodenwerte

Der Phasenteil ergänzt den Wert einer Methode um einen Anteil je Lernfunktion und Stelle der Phase:
- Wert = β · Stundenwert + γ · Phasenwert + Phasenteil
- Tabelle: `data/phasenteil.json`
- Schalter: `FMT_PHASENTEIL`

**B-ohne, wie zuerst gelernt** (an den ersten acht Kandidaten nach dem Wert, Ziel „passt gut“, β = 0,18), gegen ohne, Schrittwahl v3:

| Maß | ohne | mit | Unterschied |
|---|---:|---:|---|
| Maß 1 WLO | 8,7 % | 4,7 % | −4,0 (−5,3 bis −2,5) |
| Maß 1 D2 | 7,5 % | 3,4 % | −4,1 (−6,5 bis −1,6) |
| Maß 4 zurückgehaltene Abläufe | 12,0 % | 7,7 % | −4,3 (−4,6 bis −4,1) |
| Maß 2 dort | 57,9 % | 54,0 % | −3,2 (−3,9 bis −2,5) |
| App-Eingänge D2 | 4,7 % | 1,9 % | −2,8 (−3,9 bis −1,4) |
| Pläne mit stummem Impuls (WLO) | 14,9 % | 37,9 % | |

**A, B, C mit vollem Stundenwert** (β = γ = 1):
- **Varianten:**
  - A: Phasenteil × λ
  - B: Phasenteil je Methode zentriert
  - C: wie B, zusätzlich durch die Wurzel der Merkmalszahl geteilt
- **λ gewählt** an den Trainingsabläufen 1 bis 1.000: A 1,0, B 0,05, C 0,1.

| Maß | ohne | A | B | C |
|---|---:|---:|---:|---:|
| Maß 1 WLO | 8,7 % | 7,9 % (−0,8; −1,5 bis 0,0) | 8,8 % | 8,7 % |
| App-Eingänge D2, gelesen an | 5,0 % | 3,7 % (−1,3; −3,2 bis −0,3) | 5,0 % | 5,0 % |
| Maß 4 zurückgehaltene Abläufe | 12,0 % | 12,3 % (+0,3; 0,2 bis 0,4) | 12,0 % | 12,0 % |
| Maß 2 dort | 57,9 % | 59,0 % (+1,1; 0,8 bis 1,4) | 57,8 % | 57,8 % |
| Pläne gleich ohne (WLO) | 100 % | 55,5 % | 96,5 % | 98,9 % |

- Der Schaden von B-ohne lag vor allem am kleinen Gewicht des Stundenwerts.
- Was über eine Konstante je Methode hinausgeht, hilft nicht. Die Abweichung nach Funktion und Stelle trägt nichts.
- Methoden mit vielen Merkmalen haben im Mittel einen kleineren Phasenteil, nicht einen größeren: Pearson −0,35.

**D, neu gelernt auf „verwendet“:**
- Bedingtes Logit über die Kandidaten der App je Schritt, β = γ = 1 fest.
- Gelernt an 10.856 Schritten der Trainingsabläufe 1.001 bis 9.000.
- L2-Gewicht c = 0,01, gewählt an den Trainingsabläufen 1 bis 1.000 nach dem größten Maß 4.
- Abweichung vom Plan: Nach der Regel für A bis C hätte kein c die Bedingung „passt gut nicht unter ohne“ erfüllt.

| Maß, gegen ohne | Schrittwahl v3, Zeitregel wie bis 31.12. | mit Zeitregel × 1,5 | mit Zeitregel × 1,5 und Spezialregel „eng“ |
|---|---|---|---|
| Maß 1 WLO | −0,5 (−1,1 bis 0,2) | −0,2 (−0,8 bis 0,6) | −0,8 (−1,4 bis 0,0) |
| Maß 2 WLO, je Fall | +1,9 (0,0 bis 3,5) | +2,9 (1,3 bis 4,2) | +2,1 (0,7 bis 3,4) |
| Maß 2 D2, je Fall | | +3,9 (0,0 bis 6,7) | +4,1 (1,4 bis 6,7) |
| App-Eingänge D2, gelesen an | −0,7 (−1,2 bis 0,0) | −0,3 (−0,9 bis 0,9) | −0,3 (−1,6 bis 1,4) |
| Maß 4 zurückgehaltene Abläufe | +2,3 (2,1 bis 2,5) | +2,2 (2,0 bis 2,4) | +1,3 (1,1 bis 1,5) |
| Maß 2 dort, je Ablauf | +1,9 (1,3 bis 2,4) | +1,4 (0,8 bis 1,9) | +0,8 (0,3 bis 1,2) |
| Pläne mit stummem Impuls (WLO) | 14,9 → 7,3 % | 15,2 → 7,2 % | 15,2 → 7,2 % |

- D ist an den zurückgehaltenen Abläufen gesichert besser, an denen gelernt wurde: andere Fälle, aber derselbe Erzeuger.
- An den echten Beiträgen liegt Maß 1 im Punktwert überall knapp unter ohne. „Passt gut“ steigt um 2 bis 4 Punkte.
- D halbiert den stummen Impuls.
- Unter der Spezialregel „eng“ berührt Maß 1 an WLO die Grenze: Der Bereich endet bei 0,0.

## 3. Sozialform je Schritt

Die Lehrkraft kann je Schritt eine Sozialform wählen, freiwillig. Die App ordnet dann passende Methoden nach vorn.

**Gemessen** je Schritt an der zugeordneten Phase, gegen „ohne Wahl“:
- Die Form ist entweder die im Urteil genannte, als Obergrenze, oder nach Regeln aus dem Phasentext gelesen.
- Der Phasenteil ist jeweils aus.

| Satz | Form | Schritte mit Form | verwendet | passt gut |
|---|---|---:|---|---|
| zurückgehaltene Abläufe (6.860) | aus dem Urteil | 98,7 % | +1,3 (1,1 bis 1,4) | +6,5 (5,8 bis 7,1) |
| zurückgehaltene Abläufe | nach Regeln aus dem Text | 38,8 % | +3,7 (3,1 bis 4,2) | +6,8 (5,6 bis 8,0) |
| WLO mit Phasen (1.142) | aus dem Urteil | 99,3 % | −0,2 (−0,6 bis 0,3) | +6,8 (4,9 bis 9,5) |
| WLO mit Phasen | nach Regeln aus dem Text | 47,6 % | −0,7 (−1,3 bis 0,2) | +2,7 (0,0 bis 4,7) |

- Ohne Wahl bleibt der Plan unverändert.
- Mit eingeschaltetem Phasenteil steigt „passt gut“ weiter, „verwendet“ sinkt aber gesichert.
- **Entscheidung:** Die freiwillige Wahl ist übernommen. Der Phasenteil bleibt aus.

## 4. Wo die verwendete Methode verloren geht

Je verwendete Methode ist der beste Stand über alle Schritte des Plans gezählt. Schrittwahl v3, Zeitregel wie bis 31.12.

| Stand der verwendeten Methode | WLO (2.364 Methoden) | Trainingsabläufe (4.882) |
|---|---:|---:|
| gewählt | 8,7 % | 9,6 % |
| vor der gewählten verworfen | 7,4 % | 5,7 % |
| nach der gewählten, frei | 11,4 % | 20,5 % |
| **durch eine Regel zurückgestellt** | **67,5 %** | **33,6 %** |
| in keinem Schritt Kandidat | 4,9 % | 30,5 % |

**Gründe der Zurückstellung an WLO**, mit Mehrfachnennung; in Klammern der Anteil, der allein an diesem Grund hängt:
- Mindestdauer länger als die Zeit des Schritts: 78,3 % (23,9 %). Der Median der Mindestdauer liegt bei 20 Minuten.
- Spezialisiert ohne Anlass: 30,1 % (9,0 %).
- Vom Kontext zurückgestellt: 31,3 %.
- Passt nicht in die verbleibende Zeit der Stunde: 26,8 %.

**Reichweite:**
- Die Methodenwerte greifen in 100 % der Anfragen, auch bei den App-Eingängen. Dort sind mindestens drei Stundenmerkmale gesetzt.
- Ihr Spielraum ist durch die Regeln begrenzt, nicht durch fehlende Eingaben.
- Das erklärt, warum Gewichtungen wie der Phasenteil oder die Abfolge nur um wenige Punkte ausschlagen.

**Abfolge der Sozialformen** als Zusatz zum Wert:
- Umsetzung: λ · PMI der Folge, gezählt an 8.000 Trainingsabläufen, λ = 1 gewählt an den Trainingsabläufen 1 bis 1.000.
- Ergebnis: Kein Maß bewegt sich. Maß 1 WLO 0,0 (−0,2 bis 0,2), Maß 4 0,0 (−0,1 bis 0,0).
- Nicht übernommen.

## 5. Alternativen je Schritt

Die App nennt je Schritt drei Alternativen. Verglichen sind die Alternativen aus der Regelreihenfolge (vorher, main 6d8c2e43) mit denen in der Ordnung der Wahl (nachher, main 48097a7a).

| Maß je Schritt | WLO vorher | WLO nachher | zurückgehaltene Abläufe vorher | zurückgehaltene Abläufe nachher |
|---|---:|---:|---:|---:|
| mindestens eine „passt gut“ unter Wahl und drei Alternativen | 9,6 % | 11,5 % (+1,9; 0,9 bis 3,0) | 40,9 % | 45,6 % (+4,7; 4,3 bis 5,2) |
| dasselbe, nur Schritte mit mindestens einem Urteil | 32,2 % | 35,4 % | 63,7 % | 68,4 % |
| verwendete Einzelmethode unter den vier | 5,0 % | 6,2 % (+1,2; 0,7 bis 1,7) | | |

- Die Wahl selbst ist unverändert.
- **Entscheidung:** übernommen.

## 6. Zeitregel und Spezialregel

Zwei Regeln halten die meisten verwendeten Methoden zurück (Abschnitt 4):
- **Schrittzeit:** Eine Methode, deren Mindestdauer länger ist als die Zeit des Schritts, kommt nach hinten.
- **Spezialisiert ohne Anlass:** Eine spezialisierte Methode, die nicht genannt, nicht typisch für den Schritt und ohne Bezug im Text ist, kommt nach hinten.

Beide wirken in der Ordnung der Kandidaten und bei den festen Plätzen (`werteFest`). Die Methodenwerte ändern sich nicht. Messpunkte: `evaluation/methodenwahl/schrittwahl/fehlersuche/messpunkte.patch`.

**Stufen, gegen die Regeln bis 31.12.** (Schrittwahl v3, Phasenteil aus):

| Stufe | Maß 1 WLO (8,7 %) | Maß 2 WLO (28,2 %) | Maß 1 D2 (7,5 %) | Maß 4 zurück (12,0 %) | Maß 2 zurück (57,9 %) | App-Eingänge D2 (4,8 %) | stummer Impuls WLO (14,9 %) | verschiedene Methoden WLO (124) | spezialisiert je Schritt WLO (11,3 %) |
|---|---|---:|---|---|---:|---|---:|---:|---:|
| Schrittzeit × 1,5 | 11,1 (+2,5; 1,7 bis 3,2) | 31,8 | 10,7 (+3,2; 1,4 bis 4,7) | 13,0 (+0,9; 0,8 bis 1,0) | 60,5 | 7,7 (+2,9; 0,8 bis 4,7) | 15,2 | 121 | 11,7 |
| × 2 | 11,5 (+2,8; 1,8 bis 3,7) | 33,0 | 10,9 (+3,4; 1,7 bis 5,0) | 13,2 (+1,2) | 61,2 | 7,7 (+2,9) | 15,0 | 117 | 10,8 |
| Schrittzeit aus | 11,8 (+3,2; 1,1 bis 4,6) | 36,7 | 12,0 (+4,5) | 13,5 (+1,4) | 61,5 | 7,8 (+3,0; 0,0 bis 5,4) | **27,0** | 121 | 10,5 |
| Spezialregel aus | 10,6 (+1,9; 0,8 bis 3,5) | 36,2 | 9,4 (+1,9; −0,2 bis 4,7) | 15,0 (+3,0) | 61,8 | 3,7 (−1,2; −3,7 bis 0,8) | 14,9 | 158 | 24,3 |
| × 1,5 und Spezialregel aus | **16,0 (+7,4; 4,2 bis 12,2)** | 42,8 | **14,6 (+7,1; 4,1 bis 10,4)** | **16,2 (+4,1; 3,9 bis 4,4)** | 64,2 | 8,9 (+4,0; 0,5 bis 8,2) | 15,2 | 153 | 28,3 |
| **× 1,5 und Spezialregel „eng“** | **15,8 (+7,1; 4,3 bis 11,7)** | 38,2 | **15,0 (+7,5; 4,4 bis 10,6)** | **16,7 (+4,6; 4,3 bis 4,9)** | 66,4 | **9,5 (+4,7; 1,5 bis 8,7)** | 15,2 | 153 | 28,1 |

Maß 2 ist je Fall gepaart, gegen heute. Alle Werte dieser Spalten sind gesichert besser:

| Stufe | WLO | zurückgehaltene Abläufe |
|---|---|---|
| × 1,5 | +4,0 | +2,2 |
| × 1,5 und Spezialregel aus | +11,7 | +5,7 |
| × 1,5 und „eng“ | +5,9 (3,9 bis 7,6) | +7,7 (7,0 bis 8,3) |

**Prüfungen**
- **Mindestdauer:** In keiner Stufe übersteigen die Mindestdauern der Planmethoden zusammen die Planzeit. Keine Methode wird unter ihre Mindestdauer gekürzt.
- **Planzeit:** Sie bleibt bei 48,8 Minuten (WLO).
- **Deckung:** Sie sinkt nicht. Bei × 1,5 und Spezialregel aus steigt sie an WLO von 19,4 auf 23,3 %.
- **Schrittzeit ganz aus** scheidet aus: Der stumme Impuls steigt auf 27 % der Pläne.
- **Die beiden Lockerungen verstärken sich.** Zusammen bringen sie an WLO +7,4, getrennt +2,5 und +1,9. Viele verwendete Methoden hält erst die zweite Regel zurück, wenn die erste gelockert ist.

### Gegenprobe zur Spezialregel

**Frage:** Die meisten Planmethoden haben kein Urteil. Sind die neu gewählten spezialisierten Methoden darunter schlechter?

**Verfahren**
- Sonnet 5.5 beurteilte mit derselben Anweisung wie die Nachbewertung, verglichen wurde in der Stufe × 1,5 und Spezialregel aus.
- Fälle: 130 WLO-Beiträge und 130 zurückgehaltene Abläufe. Gezogen wurden sie zufällig unter denen mit mindestens einer neu gewählten spezialisierten Methode ohne Urteil (Seed 42). Die Kandidaten wurden je Fall gemischt (Seed 7).
- Je Fall beurteilt:
  - die neu gewählten spezialisierten Methoden
  - die übrigen Planmethoden ohne Urteil
  - bis zu zwei Planmethoden mit Urteil als Anker
- Beurteilt wurden 257 Fälle.

| Satz | neu spezialisiert: passt gut | übrige ohne Urteil: passt gut | Unterschied | neu spezialisiert: passt nicht | übrige: passt nicht |
|---|---:|---:|---|---:|---:|
| WLO | 28,1 % (146) | 14,0 % (307) | +14,1 (1,4 bis 27,8) | 46,6 % | 51,5 % |
| zurückgehaltene Abläufe | 46,5 % (142) | 46,1 % (219) | +0,4 (−10,2 bis 10,7) | 21,1 % | 19,2 % |
| beide | 37,2 % | 27,4 % | +9,8 (1,2 bis 18,2) | 34,0 % | 38,0 % |

- **Anker:** 73 % bekamen dasselbe Urteil wie in der Nachbewertung.
- **Methoden mit Urteil passen viel öfter als alle ohne Urteil:** 61 % (WLO) und 85 % (zurückgehaltene Abläufe) „passt gut“. Das liegt an der Auswahl der Nachbewertung, die die ersten acht Kandidaten der App beurteilte.
- **Einzelne Methoden fallen an WLO ab:**

  | Methode | beurteilt | passt nicht |
  |---|---:|---:|
  | Ablaufkarten | 11 | 100 % |
  | Referenz-Selbstabgleich | 9 | 78 % |
  | Soll-Ist-Folgerung, vor allem Chemie und Physik | 30 | 63 % |
  | übrige Methoden ohne Urteil | | 51,5 % |

- „Schreiben mit Schreibrahmen“, Anlass der Regel, war 1 von 7 Mal unpassend.

**Stufe „eng“:**
- Die Spezialregel gilt nur noch für Ablaufkarten, Soll-Ist-Folgerung und Referenz-Selbstabgleich.
- In „eng4“ kommt „Kurzinput und Anwendung im Wechsel“ dazu. Diese Großform landete in zwei kuratierten Szenarien falsch.

| „eng“ gegen „Spezialregel aus“ | WLO | D2 | zurückgehaltene Abläufe | App-Eingänge |
|---|---|---|---|---|
| Maß 1 bzw. 4 | −0,3 (−1,6 bis 0,7) | +0,4 (−0,9 bis 1,6) | +0,5 (0,3 bis 0,6) | +0,7 (0,0 bis 1,8) |
| Maß 2, je Fall | −4,5 (−9,3 bis −1,5) | −4,0 (−8,9 bis −0,6) | +2,0 (1,7 bis 2,3) | |

- **Der Rückgang von Maß 2 an WLO und D2 liegt vor allem an der Deckung.**
  - Soll-Ist-Folgerung hat an WLO nie ein Urteil.
  - An ihre Stelle treten Versuchsplanung und Bedingung verändern, die ein Urteil haben und oft unpassend sind: Versuchsplanung zu 64 % „passt nicht“.
  - Laut Gegenprobe tauscht „eng“ dort also eine unpassende Methode gegen eine andere. Das Maß zählt nur die zweite.
- **„eng4“ ergibt in allen 8.538 Plänen und allen 303 App-Eingängen denselben Plan wie „eng“.**
  - „Kurzinput und Anwendung im Wechsel“ steht in keinem gemessenen Plan. Großformen stehen überhaupt nur in einem.
  - Die Zahlen von „eng“ gelten daher auch für „eng4“, mit und ohne D.
  - Für Großformen bleiben die kuratierten Szenarien der Test. Dort besteht „eng4“ alle 136 Qualitätstests.

**Entscheidung:**
- Schrittzeit × 1,5 wird übernommen.
- Die Spezialregel gilt nur noch für die vier Methoden von „eng4“.
- Nach der Regel ist das gesichert besser an WLO, D2, den App-Eingängen und den zurückgehaltenen Abläufen, gegen die Regeln bis 31.12. Nirgends ist es gesichert schlechter.
- Gegenüber „Spezialregel aus“ verschiebt sich nur die Deckung von Maß 2, siehe oben.
- Phasenteil D erfüllt die Regel auch unter „eng4“. Der Gewinn ist aber klein, und Maß 1 an WLO liegt an der Grenze (Abschnitt 2).

## 7. Sozialform aus Gruppengröße und Raum

**Frage:** Lässt sich die Sozialform einer Phase aus der Zahl der Lernenden und dem Raum ableiten?

Gemessen an WLO, 1.674 Beiträge mit Sozialform aus der Nachbewertung. Vorhersagekraft wie im Bericht `2026-12-31-einfluss-paper.md`.

- **Angaben:** Gruppengröße und Lernort sind in 46 % der Beiträge gelesen.
  - Die Gruppengröße ist dann fast immer „Klasse“ (767).
  - Nur 11 Beiträge nennen eine einzelne, kleine oder große Gruppe.
  - In den künstlichen Abläufen fehlen beide Merkmale.
- **Erklärter Anteil der Streuung der Sozialform:**
  - Gruppengröße allein 1,0 % (0,5 bis 1,6), Lernort allein 2,8 % (1,6 bis 4,2).
  - Zusätzlich zu den übrigen Merkmalen: 0,0 bei beiden.
  - Alle Merkmale zusammen erklären 65,6 %.
- **Muster** gibt es nur in kleinen Gruppen:

  | Lernort | Beiträge | häufigste Sozialform |
  |---|---:|---|
  | online | 29 | 83 % einzeln |
  | außen | 61 | 61 % Gruppen |
  | Bewegungsraum | 19 | 63 % Gruppen |
  | Klassenraum, Fachraum | je 330 | alle Formen |

- **Ein Hinweis** nach „Gruppe einzeln oder klein, oder online“ träfe 36 von 1.674 Beiträgen (2,2 %).
- **Lesung aus dem Text:** Ob die Gruppengröße überhaupt genannt ist, lesen zwei Läufe oft verschieden.
  - Kappa 0,46 zwischen zwei Sonnet-Läufen, 0,04 zwischen Sonnet und Haiku.
  - Lesen beide einen Wert, stimmt er überein: 100 % bei der Gruppengröße, 96 % beim Lernort.
- **Die Methoden prüft die App bereits** gegen Anzahl und Raum: Mindest- und Höchstzahl der Gruppe, Raumbedarf.
- **Entscheidung:** keine Regel und keine Sperre für die Sozialform.
  - Anzahl und Raum begrenzen die Methoden, nicht die Sozialform.
  - Höchstens ein Hinweis bei selbst eingegebenen Werten.

## Grenzen

- **Urteile von Sprachmodellen.** Alle Urteile und Merkmale stammen von Claude-Modellen, nicht von Lehrkräften.
  - Die Urteile der Nachbewertung stimmen mit einer Gegenlesung zu Kappa 0,85 bis 0,87 überein.
  - Die Gegenprobe traf 73 % der Anker.
- **Deckung.**
  - Nur 19 bis 24 % der Planmethoden an WLO und D2 haben ein Urteil. Maß 2 ist dort ungenau.
  - Ein Tausch zwischen beurteilten und unbeurteilten Methoden kann Maß 2 verschieben, ohne dass sich der Plan verbessert oder verschlechtert (Abschnitt 6).
- **Kleine Werte von Maß 1.** Die verwendete Methode ist eine von vielen passenden.
- **Synthetische Abläufe.** D und die Trainingswahl der Gewichte stützen sich auf Abläufe desselben Erzeugers. Gewinne, die nur dort gesichert sind, tragen auch Gewohnheiten des Erzeugers.
- **Prüffälle.** An D2 wurden viele Varianten verglichen. Seine Bereiche sind deshalb nicht mehr unabhängig.
- **Großformen** kommen in den gemessenen Plänen fast nicht vor. Für sie gelten die kuratierten Szenarien.
