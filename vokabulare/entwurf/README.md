# Vokabular-Entwürfe (nicht in Gebrauch)

Hier liegen neue FMT-Vokabulare als **Entwurf**. Nichts hier wirkt auf Suche, Baukasten, REST oder MCP. Die App zeigt die Entwürfe gekennzeichnet auf der Systematikseite und liefert sie unter `/vocabs/entwurf/<datei>.ttl` aus.

Stand: 11.12.2026. Jan hat das Vorabkonzept zur Materialanbindung angenommen und gewünscht, die Vokabulare vorerst hier abzulegen. Festgeschrieben werden sie erst, wenn die Systematik verfeinert ist (zusammen mit dem Paper).

| Datei | Inhalt | Werte |
|---|---|---:|
| `materialbedarf.ttl` | Wie viel Material eine Methode über die Standardausstattung hinaus braucht | 4 |
| `materialfunktion.ttl` | Wozu ein Material in einem Schritt dient (Impuls, Information, Beispiel, Aufgabe, Übung, Untersuchungsgegenstand, Fall/Rolle, Strukturhilfe, Kriterien, Prüfung, Werkzeug) | 11 |
| `materialherkunft.ttl` | Woher das Material kommt (Thema, Methodenvorlage, Werkzeug, Lernprodukt, Ausstattung, allgemein) | 6 |
| `materialanforderung.ttl` | Was das Material können muss (teilbar, gestuft, mit Lösung, mehrperspektivisch, originalgetreu, kurz, sprachlich zugänglich, bearbeitbar) | 8 |

- **Quelle:** `data/entwurf/materialvokabulare.json`. Die TTL-Dateien hier sind Abbilder des App-Exports: `npm run build:data`, dann `npm run build:vokabulare` (ein Test meldet, wenn sie veraltet sind). Verzeichnis aller Vokabulare: `docs/vokabulare/`.
- **Format:** SKOS/Turtle, ein ConceptScheme je Datei, im Stil der App-Exporte (`npm run build:data` → `dist-data/vocabs/`). Die CI prüft alle Exporte gegen die SKOHub-SHACL-Regeln (`scripts/vokabulare/pruefe_skos.py`, Regeln aus `skohub-io/shapes`).
- **Bezug zu OEH:** nur `materialfunktion` verweist per `skos:relatedMatch` auf OEH `new_lrt` (Inhaltstyp), weil WLO nur darüber suchen kann. Von OEH werden sonst nur Bildungsstufe und Fach als Abbildungsziel genutzt.
- **Offen:** Lizenz (vorläufig CC BY 4.0 wie die App-Exporte; Empfehlung CC0) und Namensraum (`https://w3id.org/szenariobaukasten/vocab/`; w3id-Eintrag noch nicht beantragt).

Konzept und Begründung: `docs/konzepte/materialanbindung/`.
