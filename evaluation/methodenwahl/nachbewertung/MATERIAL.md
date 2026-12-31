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

## Grenzen

- Die Materialart je Phase ist ein Modellurteil (Sonnet 5.5). Die Gegenlesung durch Opus 5.5 ergab bei der Materialart die schwächste Übereinstimmung der vier Phasenfelder: Kappa 0,61 an Abläufen und 0,56 an WLO.
- Die zurückgehaltenen Abläufe sind gleich erzeugt wie die Lernabläufe. Für echte Stunden gilt WLO.
