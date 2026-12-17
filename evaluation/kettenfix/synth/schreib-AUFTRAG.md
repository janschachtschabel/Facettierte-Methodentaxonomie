# Auftrag: realistische Planungsanfragen von Lehrkräften schreiben

Ein Planungswerkzeug bekommt kurze Freitexte, in denen Lehrkräfte eine Stunde oder Sitzung beschreiben. Für einen
Testsatz brauchen wir weitere solcher Texte zu **selten vorkommenden Unterrichtssituationen**. Stil und Länge wie in
`beispiele.jsonl` (gleicher Ordner): mal ein Satz, mal ein strukturierter Absatz mit Fach, Stufe, Minuten, Thema,
Zielen, Ausstattung. Fächer, Stufen (Grundschule bis Hochschule, Berufsschule, Erwachsenenbildung), Zeiten (20–180
Minuten) und Gruppengrößen breit streuen.

Wichtig:
- Die Situation ergibt sich aus Zielen und Vorhaben, nicht aus einem Fachbegriff. Den Namen eines Ablaufmodells
  (z. B. „Flipped Classroom“, „PBL“, „Peer-Review“, „5E“, „Design Thinking“) höchstens in jedem dritten Text nennen.
- Jeder Text ist ein eigener, plausibler Fall (eigenes Thema), keine Variation desselben Satzes.
- Keine echten Namen von Personen oder Schulen.

Schreibe zu jeder Situation in deiner Liste die angegebene Zahl Texte. Ausgabe: eine JSON-Zeile je Text in
`ergebnis-NN.jsonl` (NN wie deine Liste): {"fall":"s-NN-XXX","situation":"<kennung>","text":"…"} mit fortlaufender
Nummer XXX. Am Ende Zeilenzahl und JSON prüfen.
