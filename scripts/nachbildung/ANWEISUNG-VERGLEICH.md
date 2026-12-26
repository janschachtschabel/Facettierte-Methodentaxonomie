# Entspricht ein Plan dem tatsächlichen Unterrichtsverlauf?

Je Zeile der Paketdatei: die Anfrage einer Lehrkraft, ihr tatsächlicher Verlauf (`echt`) und Pläne A, B, C (manchmal auch D) in zufälliger Reihenfolge. Lies jeden
Fall selbst, kein Skript für die Urteile. Pläne nennen allgemeine Methoden ohne Thema; denk dir das Thema der Anfrage dazu. Es geht nicht darum, ob
der Plan gut ist, sondern ob er **grob denselben Unterricht** beschreibt wie `echt`.

Je Plan:
- **ablauf** 0 bis 3: Entsprechen Schritte und ihre Reihenfolge dem Verlauf? 3 = im Wesentlichen gleich, 2 = grob gleich (ein Schritt fehlt, ist zu
  viel oder verschoben), 1 = nur einzelne Schritte, 0 = ein anderer Verlauf.
- **taetigkeit** 0 bis 3: Tun die Lernenden im Hauptteil dasselbe (z. B. untersuchen, diskutieren, Text auswerten, gestalten)? 3 = dasselbe, 2 = eng
  verwandt, 1 = nur entfernt, 0 = etwas anderes.
- **grund**: Hauptgrund der Abweichung, genau einer: `keiner`, `andere-schritte`, `falsche-taetigkeit` (Hauptteil verlangt etwas anderes),
  `methode-unpassend` (richtiger Schritt, unpassende Methode), `schritt-zu-viel`, `schritt-fehlt`, `zeit`.
- **satz**: höchstens 15 Wörter, was am meisten abweicht.

Ausgabe je Fall eine JSON-Zeile: `{"fall":"w-…","A":{"ablauf":2,"taetigkeit":1,"grund":"methode-unpassend","satz":"…"},"B":{…},"C":{…}}`.
Am Ende prüfen: gültiges JSON, alle Fälle, nur erlaubte Werte.
