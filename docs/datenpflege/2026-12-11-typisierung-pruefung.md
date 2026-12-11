# Typisierung geprüft und freigegeben (2026-12-11)

Auftrag: Jan, 11.12.2026 („vorschläge sind angenommen“): die Einordnung der Methoden (Klasse, Einsatzzwecke, Handlungsebene; Typisierung 3.2.9) prüfen, strittige Fälle auflisten und den Rest freigeben.

## Vorgehen

- Alle 345 Einträge mit Klasse, Zwecken, Ebene und Kurzbeschreibung gegen die Entscheidungsregel in `data/fmt4/vokabulare/planungsinstrumente.json` gelesen (Frage 0: Vorgehen? Frage 1: an Thema gebunden? Frage 2: Kernphase mit anderer Methode gefüllt?).
- Klasse und Handlungsebene vollständig geprüft; Zwecke stichprobenartig an der Beschreibung (keine Abweichung gefunden, die eine Korrektur rechtfertigt).
- Prüfung durch Claude (Sprachmodell), Freigabe des Verfahrens durch Jan. Keine Kodierung durch Fachpersonen; das bleibt Aufgabe der Reliabilitätsstudie.

## Ergebnis

- **326 Einträge freigegeben**: 1.312 Aussagen (Klasse, Zwecke, Ebene) in-place von Vorschlag auf aktiv, Prüfstand `freigegeben` (`data/fmt4/freigabe/fmt3-freigaben.json`). 41 Ablaufgerüste, 285 Methoden.
- **4 Handlungsebenen korrigiert** (K41-TY001–004, `datenkorrekturen.json`): `kanban-lernboard`, `klassen-glossar`, `lerntagebuch`, `wandzeitung` von Phase bzw. Stunde auf Einheit; die Beschreibungen nennen ein prozessbegleitendes, längerfristiges Vorgehen.
- **19 Einträge bleiben Vorschlag** (strittig, unten). Die App zeigt sie weiter als „Vorschlag einer KI“.

## Strittige Fälle (Entscheidung offen)

### Ablaufgerüst statt Methode? (5)

- `juniorfirma-schuelerfirma`: Langes Format; Kernphasen werden mit anderen Methoden gefüllt, daher eher Ablaufgerüst.
- `lernen-durch-lehren`: Lernende gestalten Unterricht mit eigenen Methoden; Kernphase mit anderer Methode gefüllt, eher Ablaufgerüst.
- `simulation-globale`: Rahmenerzählung über mehrere Stunden, die mit Schreib-, Rollen- und Sprechaufgaben gefüllt wird; eher Ablaufgerüst.
- `produktives-lernen`: Praxisplatz-Format mit Begleitphasen; Kernphasen mit anderen Methoden gefüllt, eher Ablaufgerüst.
- `dual-praxismodul`: Praxisphase mit Vor- und Nachbereitung; Kernphasen mit anderen Methoden gefüllt, eher Ablaufgerüst.

### Kein Planungsinstrument nach Frage 0 (9)

- `interaktives-whiteboard`: Werkzeug, kein Vorgehen (Entscheidungsregel Frage 0).
- `computerunterstuetztes-lernen`: Medium bzw. Lernumgebung, kein Vorgehen (Frage 0).
- `gruppenarbeit-klassisch`: Sozialform (Frage 0); bleibt für die Planung nutzbar.
- `partnerarbeit`: Sozialform (Frage 0); bleibt für die Planung nutzbar.
- `einzelarbeit-uebung`: Sozialform (Frage 0); bleibt für die Planung nutzbar.
- `unangeleitete-gruppenarbeit`: Sozialform ohne Struktur (Frage 0); dient als Kontrastbaustein.
- `waldpaedagogik`: Ansatz bzw. Lernort, kein einzelnes Vorgehen (Frage 0).
- `epochenunterricht`: Zeitliche Organisationsform ohne Phasenfolge; weder Methode noch Gerüst im Sinn der Regel.
- `lernfeld-curriculum`: Curriculumkonzept (Lernzielquelle, Frage 0), kein Unterrichtsvorgehen.

### Hilfen (5)

- `scaffolding-hilfen`: Eintragsart Hilfe: Eine Hilfe begleitet eine Methode; die Klasse „Methode und Technik“ passt nicht zum Entitätsmodell.
- `zielsetzung-planungsbogen`: Eintragsart Hilfe: Eine Hilfe begleitet eine Methode; die Klasse „Methode und Technik“ passt nicht zum Entitätsmodell.
- `sprachvergleich`: Eintragsart Hilfe: Eine Hilfe begleitet eine Methode; die Klasse „Methode und Technik“ passt nicht zum Entitätsmodell.
- `gamification`: Eintragsart Hilfe: Eine Hilfe begleitet eine Methode; die Klasse „Methode und Technik“ passt nicht zum Entitätsmodell.
- `satzmuster-redemittel`: Eintragsart Hilfe: Eine Hilfe begleitet eine Methode; die Klasse „Methode und Technik“ passt nicht zum Entitätsmodell.

Hinweis zu den Hilfen: Das Vokabular `instrument_classes` kennt keine Klasse für begleitende Hilfen. Vorschlag: entweder eine vierte Klasse „Hilfe“ oder Hilfen aus der Typisierung herausnehmen.

## Wirkung

- Die Typisierung ist eine Hinweis-Facette (`matching: info`); sie ändert die Rangfolge der Suche nicht.
- 300er-Lauf `evaluation/fmt4/typisierung-freigabe.json`: Kennzahlen und alle 300 Pläne identisch mit `facetten-nachtrag.json` (letzter Datenstand vor dieser Änderung).
- App und MCP zeigen bei freigegebenen Einträgen: „in der Datenpflege an der Entscheidungsregel und der Beschreibung geprüft und am 11.12.2026 freigegeben; nicht von Fachpersonen kodiert“.
