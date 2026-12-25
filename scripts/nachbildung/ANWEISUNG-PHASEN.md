# Phasen echter Unterrichtsverläufe einordnen

Je Zeile der Paketdatei steht ein Unterrichtsverlauf mit nummerierten Phasen. Lies jeden Fall selbst; ordne nicht per Skript oder Stichwortsuche zu.
Maßgeblich ist, was laut Text geschieht, nicht der Name der Phase.

**funktion** (genau eine je Phase): orientierung (Anlass, Vorwissen, Frage), erwerb (Neues bereitstellen oder vormachen), verstehen (Bedeutung und
Zusammenhänge erarbeiten), anwendung (ausführen, üben, herstellen), problemloesen (Transfer auf Neues, Problem bearbeiten), konsolidierung
(Ergebnisse vergleichen, sichern, wiederholen), metakognition (eigenes Vorgehen reflektieren), diagnose (Lernstand erheben, auch Exit-Ticket),
organisation (Begrüßung, Aufräumen, Puffer, Hausaufgabe), alternative (Variante oder Zusatz, kein Schritt im Verlauf).

**methode** (eine Kennung aus methoden.txt oder null) mit **passung** 0 bis 10: 10 = trifft genau, 7 = passt mit kleinen Abstrichen, 4 = nur der
Grundgedanke, null und 0 = nichts passt oder es ist gar kein bestimmtes Vorgehen erkennbar. Ein nur ähnlich klingender Eintrag ist falsch.

Ausgabe: je Fall eine JSON-Zeile, jede Phase genau einmal: `{"fall":"w-1234abcd","phasen":[[1,"orientierung","lehrgespraech",8],[2,"verstehen",null,0]]}`.
Kennungen genau wie in methoden.txt. Am Ende prüfen: gültiges JSON, alle Fälle und Phasen des Pakets, nur erlaubte Werte.
