# Auftrag: Zielart und Lernhandlung aus Unterrichtsszenarien lesen

Je Zeile ein Szenario (`fall`, `text`), geschrieben von einer Lehrkraft. Bestimme für jedes Szenario:

- `zielart` (genau ein Code): Art des Hauptlernziels, auch wenn sie nur aus dem Ganzen erschlossen ist.
  fakten (Faktenwissen); konzepte (Konzepte verstehen); prozeduren (Verfahren beherrschen); problemloesen (Problemlösen
  und Transfer); bewegung (Bewegung und praktische Fertigkeit); kondition (Kondition); urteilen (Urteilen und Werten,
  auch Werkbetrachtung); gestalten (Gestalten und Produzieren); handlung (Berufliche Handlung); erfahrung (Erfahrungen
  und Haltungen reflektieren); simulation (In Simulation und Planspiel handeln); rezeption (Werke und Texte erschließen)
- `handlung` (1 oder 2 Codes, Haupthandlung zuerst): die beobachtbare Haupt-Lernhandlung der Lernenden (nicht der Lehrkraft).
  act.monitor_adjust; act.create; act.explain; act.judge; act.analyse; act.execute_procedure; act.listen_watch;
  act.recall; act.justify; act.plan; act.describe; act.ask; act.compare; act.present; act.read; act.observe;
  act.give_feedback; act.negotiate; act.investigate; act.explore; act.perform_movement; act.perform_artistic;
  act.write; act.translate

Ausgabe: eine JSON-Zeile je Fall, gleiche Reihenfolge, in `ergebnis-NN.jsonl` (NN wie das Paket):
{"fall": "...", "zielart": "konzepte", "handlung": ["act.explain", "act.compare"]}
Jeden Fall selbst lesen und entscheiden, kein Skript zur Entscheidung. Am Ende Zeilenzahl prüfen (gleich der des
Pakets) und jede Zeile auf gültiges JSON prüfen.
