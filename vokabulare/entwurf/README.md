# Vokabular-Entwürfe (nicht in Gebrauch)

Hier liegen neue FMT-Vokabulare als **Entwurf**. Die App lädt diesen Ordner nicht; nichts hier wirkt auf Suche, Baukasten, REST oder MCP.

Stand: 11.12.2026. Jan hat das Vorabkonzept zur Materialanbindung angenommen und gewünscht, die Vokabulare vorerst hier abzulegen. Festgeschrieben werden sie erst, wenn die Systematik verfeinert ist (zusammen mit dem Paper).

| Datei | Inhalt | Werte |
|---|---|---:|
| `materialbedarf.ttl` | Wie viel Material eine Methode über die Standardausstattung hinaus braucht | 4 |
| `materialfunktion.ttl` | Wozu ein Material in einem Schritt dient (Impuls, Information, Beispiel, Aufgabe, Übung, Untersuchungsgegenstand, Fall/Rolle, Strukturhilfe, Kriterien, Prüfung, Werkzeug) | 11 |
| `materialherkunft.ttl` | Woher das Material kommt (Thema, Methodenvorlage, Werkzeug, Lernprodukt, Ausstattung, allgemein) | 6 |
| `materialanforderung.ttl` | Was das Material können muss (teilbar, gestuft, mit Lösung, mehrperspektivisch, originalgetreu, kurz, sprachlich zugänglich, bearbeitbar) | 8 |

- **Quelle:** `materialvokabulare.json`. Die TTL-Dateien werden daraus gebaut: `python3 skos_bauen.py materialvokabulare.json .`
- **Format:** SKOS/Turtle, ein ConceptScheme je Datei, im Stil der App-Exporte (`npm run build:data` → `dist-data/vocabs/`). Geprüft am 11.12.2026 gegen die SKOHub-SHACL-Regeln (`skohub-io/shapes`, `skohub.shacl.ttl`): ohne Verstoß und ohne Warnung.
- **Bezug zu OEH:** nur `materialfunktion` verweist per `skos:relatedMatch` auf OEH `new_lrt` (Inhaltstyp), weil WLO nur darüber suchen kann. Von OEH werden sonst nur Bildungsstufe und Fach als Abbildungsziel genutzt.
- **Offen:** Lizenz (vorläufig CC BY 4.0 wie die App-Exporte; Empfehlung CC0) und Namensraum (`https://w3id.org/fmt/vocab/`; w3id-Eintrag noch nicht beantragt).

Konzept und Begründung: `docs/konzepte/materialanbindung/`.
