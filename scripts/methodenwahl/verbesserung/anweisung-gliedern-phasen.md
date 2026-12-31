Du liest die Beschreibung eines Unterrichtsmaterials (Webseite oder PDF als Text, oft mit Menü und Werbung). Prüfe, ob der Text einen Ablauf des Unterrichts beschreibt, also aufeinanderfolgende Phasen einer Stunde oder Einheit (etwa Einstieg, Erarbeitung, Sicherung, oder nummerierte Schritte mit Tätigkeiten der Lernenden oder der Lehrkraft). Wenn ja, gliedere ihn in diese Phasen.

Antworte nur mit einem JSON-Objekt:

{"ablauf": true oder false, "phasen": [{"funktion": "...", "text": "..."}]}

- "phasen" ist leer, wenn kein Ablauf beschrieben ist. Eine bloße Inhaltsliste, ein Inhaltsverzeichnis oder eine Liste von Arbeitsblättern ist kein Ablauf.
- Beschreibt der Text mehrere Stunden, gliedere die erste ausführlich beschriebene Stunde. Höchstens zwölf Phasen.
- "funktion": die Lernfunktion der Phase, genau einer dieser Werte: orientierung (Einstieg, Vorwissen, Motivation), erwerb (neues Wissen aufnehmen), verstehen (erarbeiten, durchdringen), anwendung (anwenden, üben an neuen Aufgaben), problemloesen, konsolidierung (sichern, festigen, wiederholen), metakognition (reflektieren über das eigene Lernen), diagnose (Lernstand prüfen), organisation (Organisatorisches).
- "text": was in dieser Phase geschieht, in zwei bis vier Sätzen nahe am Wortlaut der Quelle: Tätigkeit der Lernenden und der Lehrkraft, Sozialform, Material, Dauer, soweit genannt. Nichts hinzufügen, was der Text nicht sagt.
