# Kacheln, Infoseiten und Bedienung (2026-12-23)

Auftrag (Jan, 2026-12-23): Look der Kacheln über alle Elementarten vereinheitlichen, Infoseiten verbessern, Bedienbarkeit
verbessern; selbstständig umsetzen.

## Befund an der laufenden App (main 5ab18d9)

- Jede Art baut ihre Kachel anders: nur Methoden haben ein Symbol; Kasten mal vor, mal nach dem Text, mal gar nicht;
  Höhe, Zeilenzahl, Schriftgröße und Spaltenzahl unterscheiden sich. Die Methodenkarte trägt elf Angaben, andere drei.
- Facetten sind Text-Kästchen, eine Punktliste und eine Tabelle; die zehn Teilgruppen-Regeln stehen auf ihrer Seite
  gar nicht, obwohl das Menü sie zählt.
- Ein Klick tut je Art etwas anderes: Methode (nur der Titel), Beleg (springt zur Methode), Regel und Quelle (nichts),
  Muster und Ansatz (Panel).
- Methodenseite: Rohwerte („bereich: Organisation · traeger: lehrkraft“), dieselbe Facette in bis zu drei Feldern,
  25-zeilige Kettentabelle, 7.600 px lang ohne Sprungmarken. Systematik 31.700 px, API-Seite 13.800 px.
- Listen zeigen alles auf einmal (Methoden 45.700 px, Belege 30.800 px).

## Ansätze

1. **Eine Komponente mit festen Plätzen (gewählt).** `Kachel` bekommt Symbol, Nebenzeile und Aktionen; jede Art füllt
   dieselben Plätze. Die Methodenkarte wird diese Kachel.
2. Nur CSS angleichen: weniger Umbau, aber die Reihenfolge und das Verhalten beim Klick blieben verschieden (so schon
   in PR 66 und 75 geschehen).
3. Listen statt Kacheln: ruhiger, widerspricht aber Jans Wunsch nach Kacheln.

## Aufbau der Kachel (alle Arten, von oben)

Symbol und Marken · Titel (zwei Zeilen) · Nebenzeile (eine) · Satz (drei Zeilen) · Kasten mit der Kennangabe der Art ·
Fuß. Längeres wird gekürzt und steht vollständig in den Details. Die ganze Fläche öffnet die Details: Methoden ihre
Seite, alle anderen das Seitenpanel. Raster überall 4/3/2/1 Spalten.

| Art | Marken | Nebenzeile | Satz | Kasten | Fuß |
|---|---|---|---|---|---|
| Methoden, Großformen, Hilfen | Reichweite, Kuratiert | Lernfunktion oder „auch: …“ bei Treffer im Zweitnamen | Kurzbeschreibung | Schritte, Aktivität, Sozialform, Lenkung | Dauer, Gruppe, Evidenz, „+ Baukasten“ |
| Ablaufmuster | Stand | Zielart | Schrittfolge | Schrittleiste | Ansätze, Beispielmethoden |
| Ansätze | Art, Bereich | – | Beschreibung | Ablaufmuster | Zahl der Muster und Methoden |
| Evidenzaussagen | Grad, Bezug, umstritten | – | Befund | Quelle | Geltung |
| Quellen | Typ, Lizenz | – | genannt bei | Zahl der Methoden | Herkunft (Adresse) |
| Regeln | Wirkung, Grundlage | – | Regeltext | W-Felder | Quelle oder Kennung |
| Facetten | Aussageart, Rolle | W-Felder | Definition | Zahl der Werte | belegte Methoden |
| Teilgruppen-Regeln | Tausch/Hilfe, Grundlage | – | Antwort | Lernvoraussetzungen | Quelle |

„Ersterfassung“ und die vorläufige Lernhandlung entfallen auf der Kachel; sie stehen auf der Methodenseite, in der
Tabelle und im Filter.

## Weitere Entscheidungen

- Listen zeigen 48 Kacheln, dann „Weitere anzeigen“; beim Zurückkommen bleibt die Länge erhalten.
- Übersicht: neun gleich große Kacheln (3 × 3) statt einer übergroßen, halb leeren.
- Systematik: Nachschlagetabellen zugeklappt; Sprungmarken öffnen den Aufklapper.
- Nicht enthalten: neue Elemente und ihre Daten, Wege ohne LLM (eigene Threads).

## Nachtrag 2026-12-24: Name der App

Die App heißt „Szenariobaukasten“ (Unterzeile „Lehr- und Lernszenarien planen, didaktisch begründet“), das Nachschlagewerk darin „Methodenkatalog“. „Facettierte Methodentaxonomie (FMT)“ bleibt der Name der fachlichen Grundlage, auch in API und MCP. Der Name steht einmal in `apps/web/src/appName.ts`. Unverändert: Repository, Paketnamen, Docker-Image, Umgebungsvariablen, Adressen, Kennung des MCP-Servers, `name` in `/api/meta`.
