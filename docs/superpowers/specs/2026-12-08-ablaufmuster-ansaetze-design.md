# Ablaufmuster und didaktische Ansätze sichtbar machen – Design

Stand 2026-12-08. Jan hat auf der Entscheidungskarte „Neue Seite plus API/MCP“ gewählt und gefragt, ob Muster und Ansätze
eigene Kacheln bekommen sollen.

## Zweck
Die Datenbank enthält in `data/fmt4/ablaufmuster.json` 24 Ablaufmuster (16 aktiv = die Ketten des Baukastens, 8 Entwurf)
und in `data/fmt4/ansatzregister.json` 50 typisierte didaktische Ansätze. Beides ist weder in der App noch in REST/MCP
sichtbar. Ziel ist Transparenz: Wer einen Plan des Baukastens sieht, soll nachlesen können, welchem Muster er folgt, welche
Schritte Pflicht sind, wo das Muster Lücken hat (kein Nachweisschritt) und welche Ansätze dazugehören.

## Ziele
- Neue Seite `/ablaufmuster` „Ablaufmuster und Ansätze“ mit Kacheln: je Muster eine Kachel mit Schrittleiste (Zeitanteile),
  Zielarten, Status (im Baukasten / Entwurf); je Ansatz eine Kachel, gruppiert nach Art (Ansatzfamilie, Querschnittsprinzip,
  Bildungsaufgabe, Rahmen). Klick öffnet Details (Schritte mit Lernfunktion, erzeugtem Lernzustand, Pflicht, Nachweis;
  Varianten; geplante Änderungen; verknüpfte Ansätze; Beispielmethoden mit Link).
- REST: `GET /api/ablaufmuster`, `GET /api/ablaufmuster/:id`, `GET /api/ansaetze`. MCP-Ressourcen `fmt://sequence-patterns`
  und `fmt://approaches`.
- Links: Methodenseite (Tabelle „Einordnung in Funktionsketten“ → Muster; neuer Hinweis „In Ansätzen genannt“), Systematik
  (Abschnitt Ablaufplanung → Seite), Navigation.

## Nicht-Ziele / Anti-Ziele
- Keine Daten- oder Taxonomieänderung. Die zwei Ansatzsysteme (12 Katalogwerte `ansatz`, 50 im Register) werden nur
  nebeneinander gezeigt, ihre Zusammenführung ist ein eigener Datenvorschlag.
- Muster und Ansätze erscheinen NICHT als Kacheln im Methodenkatalog (keine Methoden; würde Suche, Trefferzahl und Vergleich
  verwirren).
- Kompetenzrahmen und Zielarchitektur bleiben Entwicklerwissen (nicht auf der Seite).
- Keine Aussage „passt/geeignet/empfohlen“; Entwurfsmuster sind klar als „noch nicht im Baukasten“ gekennzeichnet; keine
  Versionsnummern, keine F-Codes, keine internen Kennungen wie `kette_2_1` im sichtbaren Text.

## Ansätze (Bauweise)
1. **Gewählt:** Kern-Funktion bereitet beide Register zu einer Ansicht auf (Klartext aus Vokabularen, Methodennamen aus dem
   Katalog); Build schreibt die Rohdaten nach `dist-data/muster.data.json`; Server liefert die Ansicht über REST/MCP; die
   Web-Seite lädt `GET /api/ablaufmuster` und `GET /api/ansaetze`. Eine Quelle für App, REST und MCP.
2. Rohdaten im Katalogbündel mitschicken und im Browser aufbereiten: vergrößert das Bündel für jede Seite, REST/MCP bräuchte
   die Aufbereitung trotzdem.
3. Nur Systematik-Abschnitt: von Jan abgewählt.

## Entscheidungen des Builders (meine Calls)
- Rollen haupt/rand/sicherung heißen „Hauptschritt“, „Randschritt“, „Sicherung“; Wissensarten per kleiner Klartexttabelle.
- Kennungen in der URL: `/ablaufmuster#<id>` öffnet das Muster; Ansätze `#<id>` ebenso.
- Nachweis: `{ereignis}` → Schritt als Nachweis markiert; `{luecke}` → Hinweis „Noch kein Schritt, in dem sich der
  Lernerfolg zeigt“.
