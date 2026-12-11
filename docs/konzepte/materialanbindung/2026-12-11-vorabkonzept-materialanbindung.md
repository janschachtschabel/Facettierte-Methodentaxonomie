# Vorabkonzept: Methoden mit passendem Material verbinden

Stand: 11.12.2026, Fassung 2 (nach Jans Entscheidung zu eigenen Vokabularen) · Grundlage: main 8bdaddc (FMT 4.1, nach PR 52 und PR 66) · Status: **von Jan angenommen (11.12.2026)**; Datenschritte M1–M4 und Code M5–M6 noch nicht umgesetzt

> **Änderung in Fassung 2 (Jan, 11.12.2026):** FMT löst sich vom OEH-Methodenvokabular und stellt eigene Vokabulare auf. Von OEH werden nur die dort aktiv genutzten Vokabulare Bildungsstufe (`educationalContext`), Fach (`discipline`) und Inhaltstyp (`new_lrt`) als Abbildungsziel verwendet. Die vier Materialvokabulare liegen als SKOHub-taugliche SKOS-Dateien unter `vokabulare/entwurf/` bereit (geprüft mit den SKOHub-SHACL-Regeln) und können OEH als Vorschlag angeboten werden. Die Dokumentation aller Systematiken und Vokabulare steht im eigenen Umsetzungsvorschlag `2026-12-11-umsetzungsvorschlag-vokabulare.md`.

Erstellt mit KI-Unterstützung (Claude). Zahlen sind mit kurzen Python-Auswertungen aus den Repo-Dateien gezählt. Die Einstufung der Materialangaben ist eine eigene, regelbasierte Einstufung nach Stichwörtern und deshalb grob (Beilage A).

---

## 0 Kurzfassung

1. **Material ist inhaltlich geprägt, die Methode bestimmt nur seinen Platz und seine Aufgabe.** Ein Gruppenpuzzle sagt nicht, *welcher* Text gebraucht wird, aber dass in Schritt 2 *gleichwertiger Informationstext je Teilthema* und in Schritt 4 *ein kurzer Test* gebraucht wird. Genau dieses Wissen fehlt heute in strukturierter Form und kann schon jetzt an die Methoden.
2. **Heute gibt es drei Materialsprachen nebeneinander:** den Freitext `beschreibung.material` (345 Methoden), die Materialrollen aus PR 52 (165 Methoden, 27 WLO-Inhaltstypen, je Methode statt je Schritt) und die sieben Materialtypen des KI-Schritts „Ausgestalten“ (`MATERIAL_TYPEN`). Sie sind nicht aufeinander abgebildet.
3. **Für die 180 Methoden ohne Materialrolle ist WLO meist die falsche Quelle.** Nach meiner Einstufung brauchen nur 11 von ihnen themenspezifisches Lernmaterial. Die übrigen brauchen eine inhaltsneutrale Vorlage (47), nur Standardausstattung (28), besondere Ausstattung (19), ein digitales Werkzeug (10) oder arbeiten mit dem, was die Lernenden vorher selbst erstellt haben (9). 54 tragen nur Platzhalter.
4. **Kern des Vorschlags: ein „Materialplatz“ je Ablaufschritt** mit vier kleinen Angaben: *Funktion* (11 Werte), *Herkunft* (6 Werte), *Menge* (je Person, Gruppe, Teilthema, Plan) und höchstens zwei *Anforderungen* (8 Werte). Daraus folgen der WLO-Inhaltstyp-Vorrang, der KI-Materialtyp und der Hinweis an die Lehrkraft. Die heutige Materialrolle je Methode wird zur abgeleiteten Zusammenfassung und bleibt Rückfall.
5. **Das passt in die vorhandene Architektur:** Der Kompositionskern (`komposition31.ts`) kennt schon Artefakte (`konsumiert`, `produziert`, `startartefakte`, Prüfung K4 „Anschlüsse“), und die Migration vermerkt bei F36 ausdrücklich „Materialabhängigkeit fehlt“. Ein Materialplatz ist ein konsumiertes Artefakt, dessen Quelle außerhalb des Plans liegt.
6. **Eigene FMT-Vokabulare, OEH nur als Abbildungsziel:** Neu sind vier kleine FMT-Vokabulare `materialbedarf` (4), `materialfunktion` (11), `materialherkunft` (6) und `materialanforderung` (8) im Namensraum `https://w3id.org/fmt/vocab/`, als SKOS vorbereitet (`vokabulare/entwurf/`). Die Funktion verweist per `skos:relatedMatch` auf OEH `new_lrt`, weil WLO nur über den Inhaltstyp suchen kann. Ein eigenes Inhaltstyp-Vokabular entsteht nicht; Ausstattung bleibt bei `requirements.*`, `material_properties` wird Untergliederung von „originalgetreu“.
7. **Am Material fehlt vor allem die didaktische Funktion.** WLO kennt Thema, Fach, Stufe, Lizenz und (ungleich gefüllt) den Inhaltstyp. Es fehlen Funktion im Lernprozess, Teilbarkeit in gleichwertige Teile, Niveaustufen, beiliegende Lösung, Mehrperspektivität und Bearbeitungsdauer; Interaktivität war im Test leer. Bis WLO das hat, helfen Ableitung beim Abruf (E5 oder LLM, gekennzeichnet) und Rückmeldungen der Lehrkräfte im Baukasten.
8. **Empfehlung für jetzt (Datenvorschlag M1–M4, Abschnitt 9):** `material.need` an alle 345 Methoden, Bereinigung der 99 Platzhalter, Herkunft je Freitextangabe, Materialplätze zuerst für die 50 meistgenutzten Methoden. Die App-Anbindung (Suche je Schritt, KI-Vorlagen statt WLO für inhaltsneutrales Material) folgt danach als Code-Schritt.

---

## 1 Ausgangslage

### 1.1 Was die App heute tut

| Baustein | Stand | Fundstelle |
|---|---|---|
| Freitext Material | 345 Methoden, 694 Angaben, 470 Wortlaute; 99 Methoden mit einem von drei Platzhalterpaaren | `data/fmt4/methoden/*.json` → `beschreibung.material` |
| Materialrolle (PR 52) | 165 Methoden, 2–4 WLO-Inhaltstypen je Methode, Reihenfolge = Gewicht, Status freigegeben | `data/crosswalk/wlo-materialrollen.json` |
| WLO-Suche je Phase | Thema, Fach, Stufe; Inhaltstyp nur als weicher Vorrang (Thema vor Typ); ohne Rolle Rückfall auf Regex über die Phasenbezeichnung | `apps/server/src/wlo-plan.ts`, `routes/oer.ts` |
| KI „Ausgestalten“ | erzeugt Material in sieben Typen: arbeitsblatt, infoblatt, quiz, checkliste, versuchsanleitung, diskussionskarten, glossar | `apps/server/src/eingaben.ts` (`MATERIAL_TYPEN`), `llm/briefings.ts` |
| Artefakte im Kompositionskern | `konsumiert`, `produziert` (mit Reichweite eigen/gemeinsam), `startartefakte`, `ressourcen` je plan/person/gruppe; K4 prüft, ob jedes konsumierte Artefakt für alle Personen vorliegt | `packages/fmt-core/src/suchkern/komposition31.ts`; Daten nur als ungeprüfte KI-Vorschläge an 9 Methoden (`kuration.ki.baustein_3_2_2`) |
| Materialabhängigkeit | in der Migration als Lücke vermerkt: F36 „Abhängigkeiten über Lernzustände; Materialabhängigkeit fehlt“; an allen 345 Methoden steht der offene Kurationspunkt „verbrauchte und erzeugte Artefakte (F36) festlegen“ | `data/fmt4/migration/fmt3-merkmale.json`, `kuration.fmt3.offen` |
| Vokabular `material_properties` | 4 Begriffe (Originalform, Herkunft nachvollziehbar, Messkontext, Bearbeitungsschritte sichtbar), an keiner Methode verwendet | `data/fmt4/vokabulare/material_properties.json` |

### 1.2 Was der WLO-Test gezeigt hat (10.12.2026)

- Mit Materialrolle steigt der Anteil „Thema und Materialart passend“ unter den ersten sechs Treffern von 17 auf 41 von 90; als harter Filter fallen aber in 5 von 15 Szenarien thematisch passende Treffer weg, weil Inhalte untypisiert sind (Geschichte rund 26 %, Politik rund 19 % mit Typ aus der Testliste). Daraus folgte der weiche Vorrang.
- Das Feld Interaktivität war in allen Treffern leer.
- Die Phasenregel (Regex über die Bezeichnung) wählt oft den falschen Typ.
- Jans Einwand bleibt Leitlinie: Material ist vor allem inhaltlich geprägt, der Typ ist Zusatz.

### 1.3 Literatur, kurz

- **Ullrich (2005)** zeigt, dass der klassische `learningResourceType` technische Form und pädagogische Rolle vermischt, und schlägt vor, die *instruktionale Rolle* (Definition, Beispiel, Übung, Erklärung …) getrennt zu beschreiben; ausgearbeitet in seiner Ontologie instruktionaler Objekte (**Ullrich 2004**). Das ist die Begründung, Funktion und Inhaltstyp zu trennen.
- **IMS Learning Design / EML (Koper 2001; Koper & Manderveld 2004)** deklariert je Aktivität eine *Umgebung* aus Lernobjekten und Diensten. Das entspricht dem Materialplatz je Schritt.
- **Recker & Wiley (2001)** schlagen „nicht-autoritative“ Metadaten vor: Einschätzungen von Nutzenden im Verwendungskontext, gespeichert neben den Katalogdaten. Das begründet die Rückmeldung der Lehrkräfte als Brücke (Abschnitt 7).
- **Conole (2009)** beschreibt Learning-Design-Darstellungen als vermittelnde Artefakte; dort sind Ressourcen Teil der Aktivitätsbeschreibung, nicht der Methode insgesamt.
- Der RA6-Bericht (Uploads vom 10.12.) empfiehlt bereits: `material.need` vierstufig, eine kurze Funktionsliste `material.role`, Ressourcentyp optional über OEH `new_lrt` mit Abbildung auf HCRT, physische Ausstattung getrennt. Dieses Konzept übernimmt das und verfeinert die Funktionsliste (Abschnitt 4.3).
- Qualitätskriterien für Material (etwa Multimedia-Prinzipien nach **Mayer 2009**, Beispielgestaltung nach **Renkl 2014**, Expertise-Umkehr nach **Kalyuga u. a. 2003**) gehören nicht an die Methode, sondern ans Material. Die Expertise-Umkehr begründet aber, warum „ausgearbeitetes Beispiel“ eine eigene Funktion ist, deren Eignung vom Vorwissen abhängt.

---

## 2 Befund: Welches Material brauchen die Methoden?

Jede Freitextangabe wurde einer Herkunft zugeordnet; die Methode erhält die „stärkste“ Herkunft (Reihenfolge: Thema > Lernprodukt > Vorlage > Werkzeug > Ausstattung > Allgemein). Regelbasiert, grob, Unschärfe schätzungsweise 10–15 % zwischen benachbarten Klassen (Beilage A, Skript Beilage B).

| Herkunft (Hauptklasse) | alle 345 | davon mit Materialrolle | ohne Materialrolle | Beispiele ohne Rolle |
|---|---:|---:|---:|---|
| Thema: themenspezifisches Lernmaterial | 62 | 51 | **11** | Think-Pair-Share („eine anspruchsvolle Frage“), Experteninterview, Forumtheater, Storyline |
| Vorlage: inhaltsneutral, zur Methode gehörig | 85 | 38 | **47** | 6-3-5-Blätter, Kompetenzraster, Rubric, Rollenkarten der Denkhüte, Planungsbogen |
| Lernprodukt: entsteht vorher im Plan | 9 | 0 | **9** | Textlupe, Schreibkonferenz, Museumsgang, Vergleichende Instruktion |
| Werkzeug: digitales Werkzeug | 16 | 6 | **10** | Wortwolke (Live-Umfrage), KI-Chat, Mindmap-Tool |
| Ausstattung: Geräte, Verbrauchsmaterial, Raum | 22 | 3 | **19** | Zielspiel, Marshmallow-Challenge, Waldpädagogik, Egg-Race |
| Allgemein: Papier, Stifte, Tafel, Karten | 40 | 12 | **28** | Blitzlicht, Placemat, Punktabfrage, Murmelgruppe |
| Platzhalterpaar | 99 | 45 | **54** | „Arbeitsblätter, Moderationskarten“ bei Synektik, Storytelling, Peer-Assessment |
| unklar | 12 | 10 | 2 | |
| **Summe** | **345** | **165** | **180** | |

**Folgerungen**

- Die WLO-Suche ist nur für die Herkunft „Thema“ die richtige Quelle. Für die 180 Methoden ohne Rolle hieße „Materialrolle nachtragen“ meist, ihnen eine falsche Quelle zuzuweisen.
- Inhaltsneutrale **Vorlagen** sind die zweitgrößte Klasse. Sie sind themenunabhängig und wiederverwendbar; sie können von FMT selbst kommen (Vorlage an der Methode) oder vom KI-Schritt „Ausgestalten“ auf das Thema zugeschnitten werden. WLO hat dafür nur grobe Typen (Checkliste, Methoden).
- **Lernprodukte** sind kein Material von außen, sondern eine Abhängigkeit im Ablauf. Sie gehören in die Artefaktkette (F36) und erklären, warum ein Plan mit Textlupe ohne vorherige Schreibphase nicht funktioniert.
- Die Handlungen der Schritte helfen nur bedingt: 131 Methoden ohne Rolle haben Schritte mit aufnehmenden Handlungen (`act.read`, `act.listen_watch`, `act.observe`, `act.recall` …), meist aber, weil Lernende einander zuhören oder Notizen der anderen lesen (Kugellager, Placemat, Schreibgespräch). Ohne die Herkunft wäre eine automatische Ableitung „liest → braucht Text aus WLO“ oft falsch.

---

## 3 Grundidee

```
Szenario: Thema, Fach, Stufe, Teilgruppen
        │
Methode ──hat Schritte──▶ Schritt n ──hat──▶ Materialplatz
                                              │  Funktion   (wozu?)            z. B. information
                                              │  Herkunft   (woher?)           z. B. thema
                                              │  Menge      (wie viel?)        je Teilthema
                                              │  Anforderung (was muss es können?) teilbar_gleichwertig
                                              ▼
                          ┌───────────── Herkunft entscheidet die Quelle ─────────────┐
                    thema │ vorlage          │ werkzeug      │ lernprodukt     │ ausstattung
             WLO-Suche:   │ Vorlage der      │ WLO „Tool“    │ Verweis auf     │ Bedarfshinweis
             Thema zuerst,│ Methode oder KI  │ oder Hinweis  │ Schritt m       │ (requirements.*)
             Typ-Vorrang  │ „Ausgestalten“   │               │ (Prüfung K4)    │
             aus Funktion │ (Thema eingesetzt)│              │                 │
```

Die Methode legt also **Platz, Funktion, Herkunft und Anforderung** fest, das Szenario den **Inhalt**. Das deckt sich mit Jans Einwand: Thema bleibt Hauptkriterium, Funktion und Typ ordnen nur.

---

## 4 Merkmale an der Methode (Vorschlag)

### 4.1 `material.need`: Merker je Methode (4 Stufen)

| Wert | Bedeutung | Wirkung |
|---|---|---|
| `keins` | kein Material, auch keine Notizen nötig | Vorbereitungsschätzung 0 |
| `standardausstattung` | Papier, Stifte, Tafel, Karten genügen | kein Materialschritt im Baukasten |
| `vorzubereiten` | Lernmaterial oder Vorlage muss vorbereitet werden | Materialschritt aktiv, Suche/KI je Platz |
| `speziell` | Geräte, Werkzeuge oder Verbrauchsmaterial | Bedarfshinweis; strukturiert über `requirements.*` |

Nur Hinweis und Schätzung, nie Ausschluss (wie in der Außenprüfung §4.2 und RA6). Vorschlagswerte für alle 345 stehen in Beilage A (Spalte `vorschlag_material_need`); 99 Platzhalter und 12 unklare sind als „prüfen“ markiert.

### 4.2 Materialplatz je Schritt

Ein Schritt in `komposition.schritte` erhält optional eine Liste `material`. Skizze am Gruppenpuzzle:

```json
{ "nr": 2, "text": "Expertengruppen erarbeiten je ein Teilthema", "akteur": "lernende",
  "handlungen": ["act.read", "act.analyse"],
  "material": [
    { "funktion": "information", "herkunft": "thema", "je": "teilthema",
      "anforderung": ["teilbar_gleichwertig"], "pflicht": true } ] },
{ "nr": 3, "text": "Experten vermitteln in der Stammgruppe", "akteur": "lernende",
  "material": [ { "funktion": "struktur", "herkunft": "lernprodukt", "aus_schritt": 2, "je": "person" } ] },
{ "nr": 4, "text": "Sicherung für alle, etwa als Einzeltest", "akteur": "lernende",
  "material": [ { "funktion": "pruefung", "herkunft": "thema", "je": "person", "anforderung": ["mit_loesung"] } ] }
```

Felder:

| Feld | Werte | Pflicht | Herleitung beim Erstbefüllen |
|---|---|---|---|
| `funktion` | 11 Werte (4.3) | ja | aus Freitext und Schrittext, KI-Vorschlag, Durchsicht |
| `herkunft` | 6 Werte (4.4) | ja | aus der Einstufung in Beilage A |
| `je` | `plan`, `person`, `gruppe`, `teilthema`, `teilgruppe` | nein (Standard `plan`) | wie `ressourcen.je` im Kern, ergänzt um Teilthema und Teilgruppe |
| `anforderung` | höchstens 2 aus 8 Werten (4.5) | nein | nur wo die Methode es verlangt |
| `aus_schritt` | Schrittnummer | nur bei `lernprodukt` | ergibt die Artefaktkante für K4 |
| `pflicht` | ja/nein | nein (Standard ja) | optionale Materialien (Musik, Erzählstein) = nein |

Methoden ohne Materialbedarf (`keins`, `standardausstattung`) bekommen keine Plätze. Die heutige Materialrolle je Methode lässt sich dann **ableiten** (Vereinigung der Inhaltstypen aller Plätze mit Herkunft `thema`, gewichtet nach Pflicht) und muss nicht mehr gepflegt werden; bis dahin bleibt sie Rückfall.

### 4.3 `material.funktion`: wozu das Material im Schritt dient (11 Werte)

Die RA6-Liste (7 Funktionen) mischte didaktisches Material mit Ausstattung (Dokumentationsfläche, Rahmenmittel). Hier sind nur didaktische Funktionen aufgeführt; Ausstattung läuft über die Herkunft. Die Werte lehnen sich an Ullrichs instruktionale Rollen und an den OEH-Zweig „Textbaustein“ (Definition, Beispiel, Merksatz, Fakt) an.

| Wert | Bedeutung | typische Lernfunktion | WLO-Inhaltstyp (Schlüssel aus `wlo-materialrollen.json`, Reihenfolge = Vorrang) | KI-Materialtyp |
|---|---|---|---|---|
| `impuls` | Anlass, Problem, Einstieg wecken | Orientierung, Motivierung | bild, video, audio, artikel | – (Hinweis) |
| `information` | Sachinformation darbieten | Erwerb, Verstehen | artikel, video, handout, praesentation, buch, nachschlagewerk | infoblatt, glossar |
| `beispiel` | ausgearbeitetes Beispiel, Modell, Musterlösung | Verstehen | handout, arbeitsblatt, video (Erklärvideo) | infoblatt |
| `aufgabe` | Arbeitsauftrag, Aufgabenstellung | Anwendung, Problemlösen | arbeitsblatt, recherche, projekt | arbeitsblatt |
| `uebung` | Übung und Abruf mit Rückmeldung | Konsolidierung | uebung, quiz, interaktiv, lernspiel | arbeitsblatt, quiz |
| `gegenstand` | Untersuchungsgegenstand: Quelle, Daten, Objekt, Phänomen | Problemlösen, Erwerb | quelle, daten, experiment, interaktiv (Simulation), bild (Karte) | versuchsanleitung (nur Anleitung, keine erfundenen Quellen oder Daten) |
| `fall_rolle` | Fall, Dilemma, Rollen- oder Szenariomaterial | Anwendung, Transfer | fallstudie, rollenspiel | diskussionskarten |
| `struktur` | Strukturhilfe: Raster, Organizer, Satzstarter, Leitfragen | alle, Metakognition | arbeitsblatt (Checkliste) | checkliste |
| `kriterien` | Kriterien, Rubric, Beobachtungsbogen, Erwartungshorizont | Diagnose, Rückmeldung | quiz (Lösungs­beispiel, Erwartungshorizont) | checkliste |
| `pruefung` | Test, Diagnoseaufgabe, Selbsttest | Diagnose | quiz | quiz |
| `werkzeug` | digitales Werkzeug für die Bearbeitung | alle | tool | – |

Die Lernfunktion in der dritten Spalte ist der **Rückfall** für Phasen ohne Materialplatz und ersetzt die heutige Regex in `inhaltstypFuerPhase`: Die Ablaufmuster tragen ihre Lernfunktionen schon (`ereignisse[].funktionen`), sodass die Phase nicht mehr über ihre Bezeichnung geraten werden muss.

### 4.4 `material.herkunft`: woher das Material kommt (6 Werte)

| Wert | Bedeutung | Quelle in der App | an der Methode heute (Beilage A) |
|---|---|---|---|
| `thema` | themenspezifisch, muss zum Inhalt gefunden oder erstellt werden | WLO-Suche (Thema zuerst), sonst KI „Ausgestalten“ | 62 |
| `vorlage` | inhaltsneutral, gehört zur Methode, Thema wird eingesetzt | Vorlage an der Methode oder KI „Ausgestalten“ | 85 |
| `werkzeug` | digitales Werkzeug | WLO-Zweig „Tool“ oder Hinweis | 16 |
| `lernprodukt` | entsteht in einem früheren Schritt | Verweis `aus_schritt`, Prüfung K4 | 9 |
| `ausstattung` | Geräte, Verbrauchsmaterial, Raum | Bedarfsfacetten `requirements.*` | 22 |
| `allgemein` | Standardausstattung | keine; nur für `material.need` | 40 |

Zusätzlich sinnvoll, aber nicht als eigenes Feld: Material der Herkunft `gegenstand`/`thema`, das **nicht erfunden werden darf** (Primärquellen, Messdaten, Originaltexte). Der KI-Schritt muss dafür auf WLO oder die Lehrkraft verweisen statt zu erzeugen. Das ergibt sich aus Funktion `gegenstand` plus Anforderung `original`.

### 4.5 `material.anforderung`: was das Material können muss (8 Werte)

| Wert | Bedeutung | Beispiele | Bezug |
|---|---|---|---|
| `teilbar_gleichwertig` | in gleichwertige Teile zerlegbar | Gruppenpuzzle, Stationenlernen, Lerntheke | neu |
| `gestuft` | in mehreren Niveaus vorhanden | Lerntheke, Differenzierung | Teilgruppen, Differenzierungsmatrix |
| `mit_loesung` | Lösung oder Erwartungshorizont beiliegend (Selbstkontrolle) | Freiarbeit, Selbsttest, Einzeltest | WLO-Typ „Lösungs(beispiel) und Erwartungshorizont“ |
| `mehrperspektivisch` | mehrere Positionen, kontrovers | Debatte, Pro-Contra, Positionslinie | neu (Beutelsbacher Kontroversgebot) |
| `original` | Originalform, Herkunft nachvollziehbar | Quellenarbeit, Textanalyse, Messauswertung | `material_properties`: exact_form, source_trace, measure_context |
| `kurz` | in wenigen Minuten bearbeitbar | Einstieg, Peer Instruction, Exit-Ticket | Dauer des Schritts |
| `sprachlich_zugaenglich` | einfache Sprache oder Sprachniveau einstellbar | DaZ, LRS | OEH `languageLevel` |
| `bearbeitbar` | darf und kann angepasst werden (Lizenz, Format) | Vorlagen, Differenzierung | Lizenz in WLO |

Das vorhandene Vokabular `material_properties` wird damit erstmals genutzt: Es wird zur Untergliederung von `original`, statt als eigenes Merkmal zu stehen.

### 4.6 Was nicht an die Methode gehört

- **Konkrete Materialien oder WLO-Kennungen.** Sie hängen am Thema. Ausnahme: inhaltsneutrale Vorlagen (Herkunft `vorlage`), die FMT selbst bereitstellen kann.
- **Qualitätsmerkmale des Materials** (Gestaltung, Korrektheit, Multimedia-Prinzipien). Das ist Sache der Materialprüfung bei WLO.
- **Sozialform am Material.** Die Sozialform steht am Schritt; ein Material „für Gruppenarbeit“ ist kaum kodierbar und wäre an WLO-Material nicht pflegbar.
- **Ein eigenes Materialtyp-Vokabular.** Typen kommen aus OEH `new_lrt`.

---

## 5 Eigene Vokabulare und Abbildung auf OEH/WLO

**Grundsatz (Jan, 11.12.2026):** FMT führt eigene Vokabulare. OEH-Vokabulare dienen nur als Abbildungsziel, und nur die drei, die WLO aktiv nutzt: Bildungsstufe, Fach, Inhaltstyp. Das OEH-Methodenvokabular (`didacticPlanningTools`, `new_lrt`-Zweig „Methode“) wird nicht mehr als Bezug verwendet; es wird bei OEH ohnehin noch nicht aktiv genutzt und kann von FMT aus neu vorgeschlagen werden.

| FMT-Vokabular (neu, Vorschlag) | Werte | SKOS-Datei | Abbildung |
|---|---:|---|---|
| `materialbedarf` | 4 | `vokabulare/entwurf/materialbedarf.ttl` | keine |
| `materialfunktion` | 11 | `vokabulare/entwurf/materialfunktion.ttl` | `skos:relatedMatch` auf 1–5 Begriffe aus OEH `new_lrt` je Wert |
| `materialherkunft` | 6 | `vokabulare/entwurf/materialherkunft.ttl` | keine |
| `materialanforderung` | 8 | `vokabulare/entwurf/materialanforderung.ttl` | `original` → FMT `material_properties`; `sprachlich-zugaenglich` → OEH `languageLevel` (später) |

Die Dateien folgen dem Stil der 77 SKOS-Exporte der App (`dist-data/vocabs/`, Namensraum `https://w3id.org/fmt/vocab/`) und bestehen die SKOHub-SHACL-Prüfung (skohub-io/shapes, `skohub.shacl.ttl`) ohne Verstoß und ohne Warnung. Quelle ist inzwischen `data/entwurf/materialvokabulare.json`; die App erzeugt daraus die TTL-Dateien (`npm run build:data`, Abbilder mit `npm run build:vokabulare`).

Abbildung im Einzelnen, geprüft an den TTL-Dateien unter `raw.githubusercontent.com/openeduhub/oeh-metadata-vocabs/master/` (Abruf 11.12.2026).

| FMT-Angabe | OEH-Vokabular | Passung | Bemerkung |
|---|---|---|---|
| Funktion → Inhaltstyp (Suche) | `new_lrt_aggregated` (49 flache Werte) | gut | in WLO als Suchfeld genutzt; Schlüssel und URIs schon in `wlo-materialrollen.json` |
| Funktion → feinerer Typ | `new_lrt` (hierarchisch) | gut für einzelne Funktionen | z. B. „Lösungs(beispiel) und Erwartungshorizont“, „Selbst-Testaufgabe“, „Checkliste“, „Primärmaterial“, „Daten“, Textbausteine „Beispiel“, „Definition“, „Merksatz“ |
| Funktion `struktur`, `kriterien` | `new_lrt` „Checkliste“, „Lösungs(beispiel) …“ | teilweise | Raster, Organizer, Rubric haben keinen eigenen Typ |
| Herkunft `werkzeug` | `new_lrt` Zweig „Tool“ (z. B. Live-Umfrage, Mindmap, Kollaboratives Editieren), `toolCategory` | gut | erlaubt WLO-Suche nach Werkzeugen statt Inhalten |
| Methode selbst | `new_lrt` „Methode“, `didacticPlanningTools` | bei OEH nicht aktiv genutzt | **nicht mehr als Bezug** (Jan, 11.12.); stattdessen FMT-Vokabulare als Vorschlag an OEH (Umsetzungsvorschlag U5). Der Crosswalk `oeh-didacticPlanningTools.json` dient nur noch der Erkennung (E5-Synonyme) |
| Anforderung `sprachlich_zugaenglich` | `languageLevel` (GER A1–C2) | gut | Füllgrad in WLO unbekannt, bei der Live-Probe prüfen |
| Barrierefreiheit | `accessibilitySummary` | vorhanden | nicht Teil dieses Vorschlags |
| Stufe, Fach, Zielgruppe | `educationalContext`, `discipline`, `intendedEndUserRole` | vorhanden | bereits in der Suche (Stufe, Fach) |
| Interaktivität | LRMI `interactivityType` | Feld vorhanden | im Test vom 10.12. leer |
| Austausch | AMB (DINI-AG KIM): `learningResourceType` über HCRT oder OEH-Typen | konform | AMB-Seite aus der Cloud gesperrt; Felder wie `teaches`, `assesses`, `competencyRequired` nicht im Wortlaut geprüft |

---

## 6 Was am Material künftig fehlen würde

| Merkmal am Material | wozu (Materialplatz) | heute in WLO/OEH | Weg |
|---|---|---|---|
| Thema, Schlagworte, Fach, Stufe | Inhalt finden | vorhanden | genutzt |
| Inhaltstyp (`new_lrt`) | Funktion annähern | vorhanden, ungleich gefüllt (Geschichte ~26 %, Politik ~19 %) | weicher Vorrang wie heute |
| **Didaktische Funktion** (11 Werte) | Kern der Passung | fehlt; nur Textbaustein-Zweig ansatzweise | Ableitung, Rückmeldung, Vokabularvorschlag an OEH |
| **Teilbarkeit in gleichwertige Teile** | `teilbar_gleichwertig` | fehlt | Ableitung (Kapitel, Stationen im Titel), Rückmeldung |
| **Niveaustufen** | `gestuft` | fehlt (Stufe ≠ Niveau) | Rückmeldung; OEH-Vorschlag |
| **Lösung beiliegend** | `mit_loesung` | nur als eigener Typ, keine Beziehung Material ↔ Lösung | Ableitung aus Beschreibung; AMB `hasPart` |
| **Mehrperspektivität** | `mehrperspektivisch` | fehlt | Ableitung (LLM), Rückmeldung |
| Originalquelle | `original` | teils über Typ „Primärmaterial“ | Typ-Vorrang |
| **Bearbeitungsdauer** | `kurz`, Zeitplan | im Test nicht erhoben; LOM kennt `typicalLearningTime` | Live-Probe auf Jans PC |
| Sprachniveau | `sprachlich_zugaenglich` | Vokabular vorhanden, Füllgrad unbekannt | Live-Probe |
| Interaktivität | Werkzeug, Übung | Feld leer | – |
| Bearbeitbarkeit | `bearbeitbar` | Lizenz vorhanden, Format (editierbar) fehlt | Lizenz genügt vorerst |

Fett: echte Lücken, die keine heutige Abfrage schließen kann.

---

## 7 Brücken, solange WLO die Merkmale nicht hat

| Weg | Was | Stärke | Grenze | Aufwand |
|---|---|---|---|---|
| **A Ableitung beim Abruf** | Treffer (Titel, Beschreibung, Typ, Schlagworte) gegen die 11 Funktionen und 8 Anforderungen klassifizieren: E5 mit vorberechneten Begriffstexten (wie bei den Facetten) im Baukasten, das LLM des Nutzers im MCP | sofort, KI-frei im Baukasten möglich | Beschreibungen oft knapp; Ergebnis als „abgeleitet“ kennzeichnen, nie filtern | mittel; Messung an 15–30 Szenarien nötig |
| **B Rückmeldung der Lehrkraft** | an jeder WLO-Kachel im Materialschritt: „passt für diesen Schritt / passt nicht“; gespeichert als (WLO-Kennung, Methode, Funktion, Urteil), ohne Personendaten | belastbar, wächst mit Nutzung (nicht-autoritative Metadaten nach Recker & Wiley 2001) | braucht Speicher und Nutzung; Missbrauchsschutz | mittel |
| **C Kuratierte Startlisten** | für die häufigsten Paare Methode × Fach eine kleine Liste geprüfter WLO-Inhalte | höchste Qualität | teuer, veraltet | hoch; nur punktuell |
| **D Vorschlag an OEH/WLO** | die vier FMT-Materialvokabulare als SKOHub-Dateien (liegen bereit) plus die Bitte, Funktion und Anforderung als Felder am Material zu führen | löst die Lücke an der Quelle | außerhalb des Projekts, Zeithorizont offen | gering; Dateien fertig |

Empfehlung: **A vorbereiten, B als Nächstes in der App, D als Gespräch anbieten**, C nicht.

---

## 8 Zuordnungslogik im Zielbild

1. **Filter (hart):** Fach, Stufe (wie heute).
2. **Hauptsortierung:** Thema (Titel, Schlagworte, Beschreibung), wie seit PR 52.
3. **Vorrang (weich):** Inhaltstypen aus der *Funktion des Materialplatzes*; ohne Platz die Materialrolle der Methode; ohne Rolle die Lernfunktion der Phase (Tabelle 4.3), nicht mehr die Regex.
4. **Hinweise (nie Ausschluss):** Anforderungen des Platzes, abgeglichen mit abgeleiteten (A) oder rückgemeldeten (B) Merkmalen. Unbekanntes wird als „nicht geprüft“ an der Kachel gezeigt.
5. **Quelle nach Herkunft:** `thema` → WLO, dann KI; `vorlage` → Vorlage der Methode oder KI mit eingesetztem Thema; `werkzeug` → WLO-Tool oder Hinweis; `lernprodukt` → kein Material, Hinweis „aus Schritt n“ und Prüfung K4; `ausstattung` → Bedarfshinweis.
6. **Teilgruppen:** Plätze mit `je: teilgruppe` oder Anforderung `gestuft` holen je Teilgruppe eigene Treffer (Sprachniveau, Niveau), sonst gemeinsames Material.

---

## 9 Stufenplan und Empfehlung für jetzt

| Schritt | Inhalt | Art | Abhängigkeit |
|---|---|---|---|
| **M1** | `material.need` an alle 345 Methoden (Vorschlag in Beilage A, 111 Methoden „prüfen“) | Datenvorschlag | – |
| **M2** | 99 Platzhalterpaare durch echte Angaben ersetzen oder leeren (Außenprüfung §4.2) | Datenkorrektur | – |
| **M3** | Herkunft je Freitextangabe festschreiben (Beilage A, Spalte `herkunft_je_angabe`, nach Durchsicht) | Datenvorschlag | M2 |
| **M4** | Materialplätze je Schritt für die 50 meistgenutzten Methoden (aus dem 300er-Lauf), KI-Vorschlag plus Durchsicht; danach die übrigen | Datenvorschlag | M3 |
| M5 | Schema (`komposition.schritte[].material`), Ableitung der Materialrolle aus Plätzen, Rückfall Lernfunktion statt Regex, Suche je Schritt, KI-Materialtyp aus Funktion | Code | M4 |
| M6 | Ableitung am Treffer (Weg A) mit Messung; Rückmeldeknopf (Weg B) | Code | M5 |
| M7 | Vorschlagspaket an OEH: Materialvokabulare (fertig) und FMT-Methodenvokabulare (Umsetzungsvorschlag U5) | extern | U2 |

**Was schon jetzt an die Methoden sollte:** M1 bis M4. Sie kosten keine App-Änderung, schließen die in F36 und in der Außenprüfung benannten Lücken und machen die spätere Anbindung zu einem reinen Code-Schritt. Zusätzlich empfehle ich, die 19 Methoden der Herkunft „Ausstattung“ ohne strukturierten Bedarf in denselben Durchgang zu nehmen (die Außenprüfung zählte 24 mit anderer Abgrenzung).

**Messbarkeit:** Vor M5 eine Nullmessung mit den 15 Szenarien vom 10.12. (gespeicherte Antworten, Nachbildung wie im Nachtest) und danach dieselbe Bewertung „Thema + Funktion passend unter den ersten sechs“. Erwartung: Gewinn vor allem bei Methoden mit mehreren Materialplätzen (Gruppenpuzzle, Lerntheke, Flipped, Peer Instruction), weil heute alle Phasen dieselbe Rolle bekommen.

---

## 10 Offene Fragen an Jan

1. **Vorlagen bei FMT:** Sollen inhaltsneutrale Vorlagen (6-3-5-Blatt, Rubric-Gerüst, Denkhüte-Karten) als eigene, frei lizenzierte Dateien an den Methoden liegen, oder nur über den KI-Schritt erzeugt werden? Empfehlung: zunächst KI mit festem Gerüst je Methode, eigene Dateien später für die 20 häufigsten.
2. **Rückmeldung speichern (Weg B):** Ist ein serverseitiger Speicher für anonyme Urteile „passt / passt nicht“ gewünscht? Er wäre das erste nutzergenerierte Datum der App.
3. **Gespräch mit OEH (Weg D):** entschieden (Jan, 11.12.): eigene Vokabulare, als SKOHub-Dateien vorbereitet und als Vorschlag an OEH. Offen ist nur der Zeitpunkt.

---

## 11 Quellen

Geprüft über OpenAlex (Abruf 11.12.2026), außer wo vermerkt.

- Conole, G. (2009). The Role of Mediating Artefacts in Learning Design. In *Handbook of Research on Learning Design and Learning Objects*. IGI Global. https://doi.org/10.4018/978-1-59904-861-1.ch008
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The Expertise Reversal Effect. *Educational Psychologist, 38*(1). https://doi.org/10.1207/s15326985ep3801_4
- Koper, R. (2001). *Modeling units of study from a pedagogical perspective: the pedagogical meta-model behind EML*. Open University of the Netherlands. https://research.ou.nl/files/1045171/Pedagogical%20metamodel%20behind%20EMLv2.pdf (OpenAlex W2149958937)
- Koper, R., & Manderveld, J. (2004). Educational modelling language: modelling reusable, interoperable, rich and personalised units of learning. *British Journal of Educational Technology, 35*(5). https://doi.org/10.1111/j.0007-1013.2004.00412.x
- Mayer, R. E. (2009). *Multimedia Learning* (2. Aufl.). Cambridge University Press. (OpenAlex W303459087)
- Oellers, M., & Rörtgen, S. (2024). *Kompendium: Didaktische Metadaten*. peDOCS. https://www.pedocs.de/volltexte/2024/29235/ (nicht in OpenAlex; über Websuche gefunden, Inhalt nicht geprüft)
- Recker, M. M., & Wiley, D. A. (2001). A Non-authoritative Educational Metadata Ontology for Filtering and Recommending Learning Objects. *Interactive Learning Environments, 9*(3). https://doi.org/10.1076/ilee.9.3.255.3568
- Renkl, A. (2014). Toward an Instructionally Oriented Theory of Example-Based Learning. *Cognitive Science, 38*(1). https://doi.org/10.1111/cogs.12086
- Ullrich, C. (2004). Description of an Instructional Ontology and its Application in Web Services for Education. (OpenAlex W145496437)
- Ullrich, C. (2005). The Learning-Resource-Type is Dead, Long Live the Learning-Resource-Type! Workshop *Learning Objects and Learning Designs* (LOLD 2005). http://www.carstenullrich.net/pubs/Ullrich-LearningResource-LOLD-2005.pdf (OpenAlex W125883796)
- RA6-Bericht „Ordnungssysteme, Akteure und Materialanschluss“ (externe Recherche, Upload 10.12.2026), Abschnitt 3b.
- OEH-Vokabulare `new_lrt`, `new_lrt_aggregated`, `widgets`, `toolCategory`, `languageLevel`, `accessibilitySummary`, `didacticPlanningTools` (GitHub openeduhub/oeh-metadata-vocabs, master, Abruf 11.12.2026).

## Beilagen

- **A** `2026-12-11-materialangaben-einstufung.csv`: alle 345 Methoden mit Freitext, Herkunft je Angabe, Hauptherkunft, Vorschlag `material.need`, heutige Materialrolle.
- **B** `einstufung_materialangaben.py`: Einstufungsregeln (Aufruf: `python3 einstufung_materialangaben.py <repo> <ausgabe.json>`).
- **C** `vokabulare/entwurf/` (Repo-Wurzel): vier SKOS-Dateien (`materialbedarf.ttl`, `materialfunktion.ttl`, `materialherkunft.ttl`, `materialanforderung.ttl`), Quelle `data/entwurf/materialvokabulare.json`, erzeugt vom App-Export.
- **D** `2026-12-11-umsetzungsvorschlag-vokabulare.md`: eigene Vokabulare, SKOHub-Veröffentlichung und Dokumentation der Systematiken in Projekt und App.
