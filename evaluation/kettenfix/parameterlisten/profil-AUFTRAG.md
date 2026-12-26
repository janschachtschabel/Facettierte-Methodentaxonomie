# Auftrag: typische Merkmale einer Ablaufkette angeben (26.12.2026)

Du bist erfahren in Didaktik aller Fächer und Bildungsstufen. Du bekommst je TEXT eine Ablaufkette eines Planungswerkzeugs: Name und
Schrittfolge. In `profil-erlaubt.json` (unten angehängt) stehen die Merkmale einer Stundenplanung mit ihren Werten.

Gib je Kette nur die Merkmale an, die für diese Kette sprechen oder gegen sie. Frage dich: Wenn eine Lehrkraft das sagt, macht es diese Kette
wahrscheinlicher oder unwahrscheinlicher als die 37 anderen? Sagt ein Merkmal dazu nichts, lass es weg.

Je Merkmal eine Liste mit drei Teilen: [typische Werte], [unpassende Werte], Gewicht.
- typische Werte: sprechen für die Kette, höchstens vier. unpassende Werte: sprechen deutlich dagegen, darf leer sein.
- Gewicht: 3 = entscheidet fast allein, 2 = spricht deutlich dafür, 1 = leichter Hinweis.

Entscheide allein aus der Schrittfolge und deinem Fachwissen. Antworte nur mit einer JSON-Liste, ein Objekt je TEXT, ohne Erklärung:
[{"fall": "experiment", "m": {"hauptarbeitsform": [["experimentieren"], ["trainieren"], 3], "facharbeitsweise": [["experiment"], [], 3]}}]
