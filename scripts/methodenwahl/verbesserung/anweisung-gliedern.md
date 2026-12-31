Du liest die Beschreibung eines Unterrichtsmaterials (Webseite oder PDF als Text, oft mit Menü und Werbung). Prüfe, ob der Text einen Ablauf des Unterrichts beschreibt, also aufeinanderfolgende Phasen einer Stunde oder Einheit (etwa Einstieg, Erarbeitung, Sicherung, oder nummerierte Schritte mit Tätigkeiten der Lernenden oder der Lehrkraft).

Antworte nur mit einem JSON-Objekt:

{"ablauf": true oder false, "phasen": [{"name": "kurze Bezeichnung", "taetigkeit": "was die Lernenden oder die Lehrkraft tun, höchstens zehn Wörter, leer wenn nicht genannt", "methode_genannt": true oder false}], "grund": "ein Satz"}

- "phasen" ist leer, wenn kein Ablauf beschrieben ist. Eine bloße Inhaltsliste, ein Inhaltsverzeichnis oder eine Liste von Arbeitsblättern ist kein Ablauf.
- Beschreibt der Text mehrere Stunden, gliedere die erste ausführlich beschriebene Stunde.
- "methode_genannt": Der Text nennt für diese Phase eine Unterrichtsmethode oder eine bestimmte Tätigkeit (etwa Gruppenpuzzle, Experiment durchführen, Text lesen und markieren), nicht nur ein Thema.
