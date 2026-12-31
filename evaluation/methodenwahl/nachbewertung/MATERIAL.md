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

## Grenzen

- Die Materialart je Phase ist ein Modellurteil (Sonnet 5.5). Die Gegenlesung durch Opus 5.5 ergab bei der Materialart die schwächste Übereinstimmung der vier Phasenfelder: Kappa 0,61 an Abläufen und 0,56 an WLO.
- Die zurückgehaltenen Abläufe sind gleich erzeugt wie die Lernabläufe. Für echte Stunden gilt WLO.
