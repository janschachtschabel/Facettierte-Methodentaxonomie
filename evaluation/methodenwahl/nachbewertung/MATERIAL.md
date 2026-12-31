# Materialrollen aus der Nachbewertung (31.12.2026)

## Messplan (vor der Rechnung)

Ziel: Die Materialrollen der Methoden in `data/crosswalk/wlo-materialrollen.json` mit den Urteilen der Nachbewertung verbessern, gemessen. Gemeint sind die Felder `methoden` (bis zu vier WLO-Inhaltstypen, Reihenfolge = Gewicht) und `ohneVorschlag` (keine automatische Materialsuche). Die Materialart je Phase stammt aus demselben Vokabular (`inhaltstypen`), dazu „keins“.

**Lernen** nur an den 27.815 Trainingsabläufen:
- Je Methode zählen die Phasen, in denen sie mit 2 beurteilt ist.
- Ausgewertet wird der Anteil jeder Materialart an diesen Phasen. Eine Phase kann mehrere Arten haben; „keins“ heißt, die Phase hat nur „keins“.
- Mindestzahl: 20 Phasen. Methoden darunter behalten den heutigen Eintrag.

**Varianten:**
- *heute*: die Datei, wie sie ist.
- *neu*:
  - Rollen sind bis zu drei Materialarten ohne „keins“ mit Anteil ab 10 %, nach Häufigkeit.
  - „ohneVorschlag“ gilt, wenn „keins“ ab 50 % liegt. Sonst entfällt ein heutiger Eintrag in `ohneVorschlag`.
- *kombi*:
  - Die heutigen Rollen bleiben vorn. Fehlende häufige Arten ab 15 % kommen hinten dazu, insgesamt höchstens vier.
  - „ohneVorschlag“ wird nur ergänzt, wenn „keins“ ab 60 % liegt und die Methode heute keine Rollen hat. Nichts wird gestrichen.

`mehrere` bleibt in allen Varianten unverändert.

**Messen:**

Einheit ist die Phase mit einer verwendeten Methode, die mit 2 beurteilt ist. An WLO ist die verwendete Methode die des Beitrags. Gemessen wird an zwei Sätzen:
- den 6.860 zurückgehaltenen Abläufen,
- den 3.124 WLO-Beiträgen.

Eine Methode in `ohneVorschlag` hat für die Messung keine Rollen, weil die App dann nicht sucht. Die Maße:

| Maß | Einheiten | Treffer |
|---|---|---|
| a1: Rollentreffer | Einheiten mit Material (nicht „keins“) | eine beurteilte Materialart steht unter den Rollen |
| a2: erste Rolle | dieselben | die erste Rolle ist eine der beurteilten Materialarten |
| b: Material ja/nein | alle Einheiten | „kein Vorschlag“ (Methode in `ohneVorschlag`) stimmt mit beurteiltem „keins“ überein |

Je Fall wird über seine Einheiten gemittelt. Gepaart gegen heute, 95-%-Bereich über 2.000 Ziehungen, Seed 42 (`elementwahl_methoden.bereich`): bei WLO über Anbieter, bei Abläufen über Fälle.

**Regel:**
- Eingebaut wird, was an WLO und an den zurückgehaltenen Abläufen bei keinem der drei Maße gesichert schlechter ist als heute.
- Erfüllen beide Varianten die Regel und ist keine bei allen Maßen mindestens gleich gut, dann gilt das als Gleichstand und kombi wird gewählt, weil es die kuratierten Rollen bewahrt.

**Ergebnis:**
- `material/wlo-materialrollen.json`: der Kandidat im gleichen Format wie die Datei in `data/crosswalk/`, Kopf mit `stand` 2026-12-31 und einem Zusatz in `quelle`.
- `messung-material.json` mit allen Zahlen.
- Ein Abschnitt hier.

Nur Zählungen, keine Fälle.

## Ergebnis (`material/messung-material.json`)

**Gelernt** an 229 Methoden mit mindestens 20 Phasen mit Urteil 2. 140 Methoden liegen darunter und behalten ihren Eintrag.

**Was sich ändert:**

| Variante | Rollen geändert | davon neu | entfallen | ohneVorschlag neu | ohneVorschlag entfallen | Methoden mit Rollen |
|---|---:|---:|---:|---:|---:|---:|
| heute | – | – | – | – | – | 217 |
| neu | 163 | 39 | 18 | 69 | 13 | 238 |
| kombi | 107 | 35 | 0 | 42 | 0 | 252 |
| kombi-rollen (nachträglich) | 116 | 44 | 0 | 0 | 0 | 261 |

Eine Methode in `ohneVorschlag` trägt keine Rollen, wie in der heutigen Datei.

**Messsätze:**

| Satz | Einheiten | Fälle | „keins“ |
|---|---:|---:|---:|
| Zurückgehaltene Abläufe | 32.157 | 6.767 | 35,4 % |
| WLO (336 Anbieter) | 3.962 | 2.899 | 4,6 % |

In den Lernphasen ist „keins“ bei 37,9 % beurteilt.

### Zurückgehaltene Abläufe

| Maß | heute | neu | kombi | kombi-rollen (nachträglich) |
|---|---:|---:|---:|---:|
| a1 Rollentreffer | 44,7 | 70,2 | 71,2 | 72,2 |
| a2 erste Rolle | 34,0 | 60,2 | 39,9 | 40,9 |
| b Material ja/nein | 63,6 | 74,4 | 71,4 | 63,6 |

Unterschied zu heute, gepaart (Mittel, 95-%-Bereich über Fälle):

| Maß | neu | kombi | kombi-rollen (nachträglich) |
|---|---|---|---|
| a1 Rollentreffer | **+25,5 (+24,6 bis +26,3)** | **+26,5 (+25,9 bis +27,2)** | **+27,5 (+26,8 bis +28,2)** |
| a2 erste Rolle | **+26,2 (+25,3 bis +27,2)** | **+5,9 (+5,5 bis +6,3)** | **+6,9 (+6,4 bis +7,3)** |
| b Material ja/nein | **+10,7 (+10,1 bis +11,4)** | **+7,8 (+7,3 bis +8,3)** | 0,0 (unverändert) |

### WLO-Beiträge

| Maß | heute | neu | kombi | kombi-rollen (nachträglich) |
|---|---:|---:|---:|---:|
| a1 Rollentreffer | 59,5 | 63,9 | 68,7 | 69,2 |
| a2 erste Rolle | 47,4 | 50,4 | 51,7 | 52,2 |
| b Material ja/nein | 90,9 | 81,3 | 84,2 | 90,9 |

Unterschied zu heute, gepaart (Mittel, 95-%-Bereich über Anbieter):

| Maß | neu | kombi | kombi-rollen (nachträglich) |
|---|---|---|---|
| a1 Rollentreffer | **+4,4 (+2,4 bis +6,9)** | **+9,2 (+7,6 bis +10,5)** | **+9,7 (+8,1 bis +11,1)** |
| a2 erste Rolle | **+2,9 (+0,1 bis +4,8)** | **+4,3 (+3,4 bis +5,2)** | **+4,8 (+3,8 bis +5,8)** |
| b Material ja/nein | **−9,6 (−11,7 bis −6,1)** | **−6,6 (−7,9 bis −4,5)** | 0,0 (unverändert) |

### Entscheidung nach der Regel

**Keine der beiden geplanten Varianten erfüllt die Regel.** neu und kombi sind an WLO bei „Material ja/nein“ gesichert schlechter (−9,6 bzw. −6,6).

Vermutete Ursache sind die neuen Einträge in `ohneVorschlag`:
- In den Abläufen ist „keins“ häufig (35 bis 38 % der Phasen). Dort tragen die neuen Einträge.
- WLO-Beiträge sind selbst Material, dort ist „keins“ selten (4,6 %). Methoden, die in Abläufen meist ohne Material laufen, brauchen an WLO trotzdem Material.

Die Rollen selbst helfen überall gesichert:
- Rollentreffer an den zurückgehaltenen Abläufen +25 bis +28.
- Rollentreffer an WLO +4 bis +10.
- Erste Rolle an WLO +3 bis +5.

**Nachträglich, nicht im Messplan: kombi-rollen.** Das ist kombi ohne neue Einträge in `ohneVorschlag`; `ohneVorschlag` bleibt wie heute.
- Die Variante ist nirgends schlechter: b ist unverändert, a1 und a2 sind an beiden Sätzen gesichert besser.
- Sie liegt als Kandidat in `material/wlo-materialrollen.json`, im Format von `data/crosswalk/wlo-materialrollen.json`, mit `stand` 2026-12-31 und einem Zusatz in `quelle`.
- Weil die Variante erst nach Ansicht der Zahlen gebildet wurde, entscheidet über den Einbau nicht diese Regel.

`ohneVorschlag` aus der Nachbewertung bleibt draußen. Mit einer Schwelle, die an echten Stunden geprüft ist, wäre es ein eigener Schritt.

## Nachtrag: Material ja/nein wie in der App (nach Sicht der Zahlen gebildet)

Dieser Abschnitt ist nach Sicht der Zahlen oben entstanden, auf einen Befund der Koordination hin. Die Regel unten hat die Koordination vor dieser Rechnung festgelegt.

**Befund.** In der App entscheidet nicht nur `ohneVorschlag`, ob eine Phase Material bekommt. `brauchtThemenmaterial` in `packages/fmt-core/src/phasenmaterial.ts` gibt Material nur, wenn alle drei Bedingungen gelten:
- Die Methode steht nicht in `ohneVorschlag`.
- Ihr Bedarf in `data/entwurf/materialauszeichnung.json` ist „vorzubereiten“ oder „speziell“.
- Die Herkunft enthält „thema“, oder die Methode hat Rollen.

Neue Rollen schalten deshalb Material ein. Mit kombi-rollen wechseln 30 Methoden von „kein Material“ auf „Material“. Maß b hat das nicht gesehen.

**Neues Maß b_app:** „Material ja“ gilt, wenn `brauchtThemenmaterial` mit der jeweiligen Rollendatei zutrifft. Gemessen wird die Übereinstimmung mit dem Urteil (nicht „keins“ bzw. „keins“), an denselben Sätzen und Einheiten wie oben, gepaart.

**Neue Variante kombi-erweitern:** wie kombi-rollen, aber nur Methoden, die heute schon Rollen haben, bekommen Arten hinten dazu. Es kommen keine Methoden mit Rollen neu hinzu, und `ohneVorschlag` bleibt wie heute.
- 72 Methoden bekommen Rollen ergänzt.
- Material ja/nein ändert sich in der App für keine Methode.

**Regel der Koordination:**
1. kombi-rollen, wenn b_app an WLO und an den zurückgehaltenen Abläufen nirgends gesichert schlechter ist;
2. sonst kombi-erweitern, wenn nirgends gesichert schlechter;
3. sonst heute.

| Satz | Maß | heute | kombi-rollen | kombi-erweitern |
|---|---|---:|---|---|
| zurückgehalten | a1 Rollentreffer | 44,7 | **+27,5 (+26,8 bis +28,2)** | **+20,0 (+19,4 bis +20,6)** |
| zurückgehalten | a2 erste Rolle | 34,0 | **+6,9 (+6,4 bis +7,3)** | 0,0 (unverändert) |
| zurückgehalten | b nur ohneVorschlag | 63,6 | 0,0 (unverändert) | 0,0 (unverändert) |
| zurückgehalten | **b_app wie in der App** | 67,6 | **+2,2 (+1,9 bis +2,6)** | 0,0 (unverändert) |
| WLO | a1 Rollentreffer | 59,5 | **+9,7 (+8,1 bis +11,1)** | **+4,1 (+3,1 bis +5,0)** |
| WLO | a2 erste Rolle | 47,4 | **+4,8 (+3,8 bis +5,8)** | 0,0 (unverändert) |
| WLO | b nur ohneVorschlag | 90,9 | 0,0 (unverändert) | 0,0 (unverändert) |
| WLO | **b_app wie in der App** | 73,1 | **+7,2 (+5,7 bis +8,9)** | 0,0 (unverändert) |

b_app der übrigen Varianten:

| Variante | zurückgehalten | WLO |
|---|---|---|
| neu | +4,7 (+4,4 bis +5,1) | +4,3 (+2,7 bis +6,9) |
| kombi | +2,7 (+2,4 bis +3,0) | +6,2 (+4,9 bis +7,8) |

Beide sind gesichert besser.

**Entscheidung nach dieser Regel: kombi-rollen.** b_app ist an beiden Sätzen gesichert besser, nicht schlechter. Der Kandidat `material/wlo-materialrollen.json` bleibt deshalb unverändert die Datei von kombi-rollen.

**Die 30 Methoden, die mit kombi-rollen auf „Material“ wechseln:** Anteil „keins“ in ihren Phasen mit Urteil 2.

| Methode | Lernphasen (n, „keins“) | zurückgehalten (n, „keins“) | WLO (n, „keins“) |
|---|---:|---:|---:|
| beobachtungsbogen | 856, 30,4 % | 139, 20,9 % | 2, 0,0 % |
| brainstorming | 3316, 78,4 % | 128, 87,5 % | 47, 6,4 % |
| concept-mapping | 31, 29,0 % | 1, 100,0 % | 17, 11,8 % |
| design-thinking | 136, 23,5 % | – | 3, 0,0 % |
| exkursion | 31, 58,1 % | – | 63, 1,6 % |
| feldprotokoll-kartierung | 23, 4,3 % | – | 4, 0,0 % |
| gefuehlskarten | 174, 31,6 % | 4, 25,0 % | 5, 0,0 % |
| interaktives-whiteboard | 39, 38,5 % | – | 14, 0,0 % |
| kompetenzraster-checkliste | 37, 32,4 % | – | 2, 0,0 % |
| kriteriales-rubric | 99, 35,4 % | 13, 38,5 % | 2, 0,0 % |
| lerntagebuch | 95, 57,9 % | – | 15, 13,3 % |
| live-coding-uebung | 215, 16,7 % | 2, 0,0 % | 32, 0,0 % |
| makerspace-tueftelwerkstatt | 329, 54,7 % | – | 5, 20,0 % |
| materialarbeit-enaktiv | 1460, 18,8 % | 194, 14,9 % | 4, 0,0 % |
| peer-assessment | 1267, 34,1 % | 96, 39,6 % | 2, 0,0 % |
| peer-feedback-rubric | 2466, 30,6 % | 463, 27,9 % | 17, 0,0 % |
| praxisunterweisung-visuell | 31, 35,5 % | 2, 50,0 % | – |
| pruefen-mit-checkliste | 1936, 12,3 % | 488, 8,8 % | 3, 0,0 % |
| reflexionsprompt | 488, 73,8 % | 94, 72,3 % | 5, 0,0 % |
| schaetzen-nachmessen | 157, 29,9 % | 6, 66,7 % | 4, 0,0 % |
| selbstevaluation-bogen | 288, 46,5 % | 9, 11,1 % | 5, 0,0 % |
| sinneserkundung | 1179, 58,4 % | 23, 73,9 % | 10, 70,0 % |
| sportmotorischer-test | 20, 50,0 % | – | 1, 0,0 % |
| stegreiftheater | 32, 65,6 % | – | 4, 100,0 % |
| stop-motion-erklaerfilm | 27, 11,1 % | – | 18, 0,0 % |
| strukturierte-gruppenreflexion | 36, 75,0 % | 3, 100,0 % | 2, 100,0 % |
| strukturlegetechnik | 62, 3,2 % | 13, 0,0 % | 3, 0,0 % |
| tafelabschrift-abschreiben | 70, 47,1 % | – | 3, 0,0 % |
| transferauftrag-variation | 201, 22,4 % | 12, 25,0 % | – |
| videoprojekt | 80, 38,8 % | – | 47, 2,1 % |

Bei einigen dieser Methoden ist „keins“ in den Abläufen häufig, etwa brainstorming (78 bzw. 88 %), reflexionsprompt (74 bzw. 72 %), sinneserkundung und strukturierte-gruppenreflexion. In WLO-Beiträgen ist „keins“ bei fast allen selten.

Insgesamt überwiegt der Gewinn auch an den Abläufen. Einzelne Methoden lassen sich bei Bedarf über `ohneVorschlag` zurücknehmen; das ist nicht gemessen.

## Ausgelieferte Fassung

Eingebaut ist kombi-rollen mit einer Abweichung: brainstorming, murmelgruppe und videoprojekt bleiben ohne Rolle. Bestehende Tests halten sie als kuratierte Methoden ohne vorzubereitendes Themenmaterial fest.
- Fassung: `data/crosswalk/wlo-materialrollen.json` im Commit 68e42e74.
- 258 Methoden mit Rollen; `ohneVorschlag` und `mehrere` wie heute.

Gemessen mit denselben Maßen, Sätzen und Einheiten, gepaart gegen heute:

| Satz | Maß | heute | ausgeliefert | kombi-rollen (zum Vergleich) |
|---|---|---:|---|---|
| zurückgehalten | a1 Rollentreffer | 44,7 | **+27,3 (+26,6 bis +28,0)** | +27,5 |
| zurückgehalten | a2 erste Rolle | 34,0 | **+6,7 (+6,3 bis +7,1)** | +6,9 |
| zurückgehalten | b_app wie in der App | 67,6 | **+2,5 (+2,2 bis +2,8)** | +2,2 |
| WLO | a1 Rollentreffer | 59,5 | **+8,5 (+7,1 bis +9,8)** | +9,7 |
| WLO | a2 erste Rolle | 47,4 | **+4,0 (+3,2 bis +4,8)** | +4,8 |
| WLO | b_app wie in der App | 73,1 | **+4,9 (+3,9 bis +6,2)** | +7,2 |

Die ausgelieferte Fassung ist überall gesichert besser als heute, nirgends schlechter. Gegenüber kombi-rollen liegt sie an WLO etwas tiefer, weil die drei Methoden dort meist Material haben: brainstorming „keins“ 6 %, videoprojekt 2 %. An den zurückgehaltenen Abläufen ist sie bei b_app leicht höher.

## Übrige Methoden: Messplan (vor der Rechnung)

Auftrag Jan (31.12.2026, 10:00): die übrigen Methoden mit Materialrollen ergänzen, wo es Sinn hat. Grundlage ist die ausgelieferte Datei (main a7e52b8e, 258 Methoden mit Rollen).

**Welche Methoden:**
- Die 127 Methoden aus `data/entwurf/materialauszeichnung.json` ohne Rollen und ohne Eintrag in `ohneVorschlag`.
- Nicht angefasst werden die Methoden, die Tests als „ohne Rolle“ bzw. „kein Themenmaterial“ festhalten: blitzlicht, brainstorming, murmelgruppe, tps, kugellager, videoprojekt, museumsgang, lehrervortrag, aktives-zuhoeren, klassenrat und partnerabgleich.
- Bestehende Rollen, `ohneVorschlag` und `mehrere` bleiben unverändert.

**Urteil je Methode:**
- Aufruf `claude -p --model claude-sonnet-5-5 --effort low`, ohne Werkzeuge, höchstens vier Aufrufe zugleich, eine Methode je Aufruf.
- Eingang:
  - Name, Kurzbeschreibung, Durchführung und Materialangabe aus `data/bausteine/`,
  - Bedarf und Herkunft aus der Materialauszeichnung,
  - alle 27 Inhaltstypen aus `wlo-materialrollen.json` (Kennung und Bezeichnung),
  - die Zählung der beurteilten Materialarten dieser Methode in den Phasen der Trainingsabläufe mit Urteil 2, auch unter der Mindestzahl, sofern vorhanden.
- Frage: Ist Themenmaterial aus WLO für diese Methode sinnvoll, ja oder nein mit kurzem Grund? Wenn ja: ein bis vier Inhaltstypen in Reihenfolge.
- Antwort als JSON; ungültige Antworten werden bis zu dreimal neu gestellt.

**Gegenlesung:** 40 zufällige Methoden (Seed 42) urteilt `claude-opus-5-5` blind mit derselben Anweisung. Berichtet werden:
- Übereinstimmung bei ja/nein (Anteil und Kappa),
- bei beiderseits „ja“ Übereinstimmung der ersten Rolle und Überlappung der Rollen.

**Kandidat:**
- Rollen nur für „ja“, sonst wie die ausgelieferte Datei.
- Methoden mit Bedarf „standardausstattung“ oder „keins“ bekommen in der App auch mit Rollen kein Material (`brauchtThemenmaterial`). Ihre Rollen zählen nur, wenn sich der Bedarf ändert; berichtet wird das getrennt.

**Messen:**
- Wie oben a1, a2 und b_app, gepaart gegen die ausgelieferte Datei, an den zurückgehaltenen Abläufen und an WLO.
- Dazu dieselben Maße nur an den Einheiten der neu belegten Methoden.

**Regel:**
- Einbau, wenn nirgends gesichert schlechter.
- Sonst nur die Methoden, deren eigene Einheiten bei keinem Maß schlechter sind. Diese Auswahl wird als nachträglich gekennzeichnet.

**Ergebnis:**
- `material/wlo-materialrollen-uebrige.json` im gleichen Format, mit einem Zusatz in `quelle`.
- `material/urteile-uebrige.json` je Methode: Kennung, ja/nein, Typen und Grund, keine Fall-Texte.
- Zahlen hier und in `material/messung-material-uebrige.json`.

## Übrige Methoden: Ergebnis (`material/messung-material-uebrige.json`)

**Urteile:** Sonnet hat über alle 121 offenen Methoden gültig geurteilt, alle im ersten Anlauf (`material/urteile-uebrige.json`). Themenmaterial aus WLO hält es bei **11 Methoden** für sinnvoll, bei 110 nicht.

| Bedarf | ja | nein |
|---|---:|---:|
| vorzubereiten | 7 | 47 |
| speziell | 4 | 20 |
| standardausstattung | 0 | 36 |
| keins | 0 | 7 |

Häufigster Grund für „nein“: Die Methode braucht nur eine leere Vorlage oder allgemeine Ausstattung, oder die Lernenden bringen den Inhalt selbst ein. Alle elf „ja“ haben einen Bedarf, bei dem die App Material sucht, und wirken deshalb in der App.

| Methode | Rollen |
|---|---|
| belehrbarer-ki-agent | tool, arbeitsblatt, interaktiv |
| bisoziation | bild |
| fuenf-e-zyklus | experiment, video, arbeitsblatt, quiz |
| ki-lernbegleiter-adaptiv | tool, uebung, interaktiv, quiz |
| ki-prompt-werkstatt | arbeitsblatt, tool, handout |
| mathekonferenz | arbeitsblatt, entdeckend |
| podcast-produktion | audio, tool, arbeitsblatt |
| poe-hoersaalexperiment | experiment, video, quiz |
| sechs-denkhuete | fallstudie, arbeitsblatt, artikel, bild |
| sketchnotes | artikel, video, bild |
| tandem-lernen | arbeitsblatt, handout, wortliste |

**Gegenlesung (Opus 5.5, 40 Methoden, Seed 42):**
- ja/nein gleich in 90,0 %, Kappa 0,44.
- Beide sagen je viermal „ja“, zweimal bei derselben Methode.
- Bei diesen beiden ist die erste Rolle in einem Fall gleich; die Rollen überlappen zu 0,40 (Jaccard).
- Uneinig sind sie bei bisoziation und sketchnotes (Sonnet ja, Opus nein) und bei unangeleitete-gruppenarbeit und ursache-wirkungs-diagramm (Opus ja, Sonnet nein).

Die wenigen „ja“ machen Kappa unsicher.

**Messung:** gepaart gegen die ausgelieferte Datei (main a7e52b8e).

| Satz | Einheiten | a1 Rollentreffer | a2 erste Rolle | b_app |
|---|---:|---|---|---|
| zurückgehalten, alle | 32.157 | 72,0 → 72,0 (0,0) | 40,7 → 40,7 (0,0) | 70,1 → 70,2 (0,0) |
| WLO, alle | 3.962 | 68,0 → 68,7, **+0,7 (+0,4 bis +1,1)** | 51,4 → 52,0, **+0,6 (+0,3 bis +0,9)** | 78,0 → 78,8, **+0,8 (+0,5 bis +1,2)** |
| WLO, nur neu belegte Methoden | 27 | 0 → 88,9 | 0 → 74,1 | 0 → 100 |
| zurückgehalten, nur neu belegte Methoden | 1 | 0 → 100 | 0 → 100 | 0 → 100 |

Bei den künstlichen Abläufen kommen die elf Methoden kaum vor. Die Zahlen der neu belegten Methoden ruhen deshalb auf wenigen Einheiten: 27 an WLO und eine in den Abläufen.

**Entscheidung nach der Regel:** nirgends gesichert schlechter, also Einbau. Kandidat ist `material/wlo-materialrollen-uebrige.json`:
- gleiches Format, mit einem Zusatz in `quelle`,
- 269 Methoden mit Rollen,
- `ohneVorschlag` und `mehrere` unverändert.

## Grenzen

- Die Materialart je Phase ist ein Modellurteil (Sonnet 5.5). Die Gegenlesung durch Opus 5.5 ergab bei der Materialart die schwächste Übereinstimmung der vier Phasenfelder: Kappa 0,61 an Abläufen und 0,56 an WLO.
- Die zurückgehaltenen Abläufe sind gleich erzeugt wie die Lernabläufe. Für echte Stunden gilt WLO.
