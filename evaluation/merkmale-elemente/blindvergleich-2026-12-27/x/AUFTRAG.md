# Auftrag: zwei Stundenabläufe blind vergleichen

Je Zeile: ein Unterrichtsszenario (Text einer Lehrkraft) und zwei Abläufe A und B, die ein Planer vorgeschlagen hat
(Phase, Minuten, Methode). Urteile wie eine erfahrene Fachdidaktikerin: Welcher Ablauf passt besser zu Ziel, Fach,
Stufe, Zeit und Rahmen des Szenarios? Achte auf die Abfolge der Phasen, darauf, ob die Methoden die Phasen sinnvoll
füllen, auf die Zeitverteilung und darauf, ob der Ablauf mit den genannten Bedingungen durchführbar ist.

Ausgabe je Fall eine JSON-Zeile in `ergebnis-NN.jsonl` (NN = Paketnummer), gleiche Reihenfolge:
{"fall": "...", "besser": "A" | "B" | "gleich", "grund": "ein Satz"}
"gleich" nur, wenn wirklich kein Unterschied in der Eignung besteht. Jeden Fall selbst lesen und beurteilen, kein Skript.
Am Ende Zeilenzahl gegen das Paket und gültiges JSON prüfen.
