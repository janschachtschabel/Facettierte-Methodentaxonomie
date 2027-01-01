# E, Lückenanalyse der Taxonomie (1.1.2027)

Frage: Stehen in den Anfragen Angaben, die die Methode entscheiden, für die die Taxonomie aber kein Merkmal (oder zu grobe Werte)
hat? Nur Diagnose; an Taxonomie und Daten ändert sich nichts. Neue Merkmale oder Werte werden Jan erst vorgeschlagen.

## Daten

- Offene WLO-Trainingsbeiträge (auswertung-auswahl.csv, teil=offen, vor dem Einlesen gefiltert) in den fünf Anbieterfalten
  (falten-a2), ohne D2, ohne die WLO-Fälle aus L3. Die Messfälle bleiben so unverbraucht.
- Sicher zugeordnete Methode: Einzelmethode (ohne r3/r4) mit Passung ab 8 in der Auswertung vom 25.12. und in der Nachbewertung
  je Phase an mindestens einer Phase mit 2 („passt“). 773 Beiträge von 139 Anbietern sind geeignet.
- 300 Beiträge, nach Anbieter gestreut: höchstens 6 je Anbieter (Wasserstand), je Anbieter zufällig, Seed 42 (e_auswahl.py).
  Dauer wie in der App: bekannt oder 45 Minuten.

## Vorgehen

1. App heute (Schrittwerte M1) plant jeden Beitrag mit den Merkmalen, die sie in der WLO-Messung bekommt, Wertetabelle der Falte
   (l4_verbleib.mts --l5b --ohnedauer). Die Spur je sicherer Methode, die nicht im Plan steht (e_eingaben.py): kein Kandidat
   (Gründe je Schritt), gesperrt (Sperrgründe und Kontextregeln), vor der gewählten verworfen, frei und überstimmt (Rückstand im
   Wert, zerlegt in Stundenwert, Phasenwert und Zeilen/Rest), Hebel (Stundenmerkmale, unter denen die Methode zu den besten 3 %
   gehört, gelesen und nicht gelesen).
2. Ursache 2 (Name, Alternativname oder Kennung wörtlich in der Anfrage) aus der Spur, ohne Urteil.
3. Sonst eine Hauptursache je Methode von Opus 5.6 ohne Werkzeuge (anweisung-luecken.md): Anfrage, Dauer, gelesene Merkmale, Plan,
   Methode mit Profil, Spur und Hebel, Merkmalsliste mit allen Werten. Reihenfolge der Fragen 1 bis 7, die erste zutreffende zählt.
   Bei 6 und 7 „am_schritt“ (fehlt / da), bei 7 der Teil (Stundenwert, Phasenwert, Zeilen) oder die Regel.
4. Probe: 30 Beiträge (35 Methoden), von Hand gegen die Spur geprüft. Die Regeln bei 7 stimmen mit der Spur überein; „fast
   wörtlich“ (Erklärfilm für Erklärvideo) wird als 2 gezählt. Anweisung unverändert übernommen.
5. Lauf über alle Beiträge mit fehlenden Methoden; 60 Beiträge ein zweites Mal (neue Stapel, andere Reihenfolge), Kappa über die
   Ursache je Methode.
6. Nennungen bei 3 und 4 zu Gruppen zusammengefasst (e_gruppen.py, ein Aufruf, nur die Nennungen). Eine Gruppe zählt ab fünf
   Nennungen bei mindestens drei Anbietern.
7. Obergrenze: Maß 1 an der Stichprobe und um wie viele Punkte es höchstens stiege, wenn jeweils nur die Methoden mit Ursache 3+4,
   5 oder 6 im Plan stünden.

Ins Repo kommen nur Zählungen, Gruppennamen und Zahlen (luecken.json), keine Anfragen und keine Zuordnung je Fall.
