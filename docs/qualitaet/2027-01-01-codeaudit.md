# Code-Audit 1.1.2027

**Geprüft:** `main` nach PR 203. Teile: Abhängigkeiten, Server (REST, MCP, KI-Anbindung, Docker), Web (Darstellung, Import, Zustand) und Kern (Grenzfälle, ungenutzter Code).

**Vorgehen:**
- Die Abhängigkeiten sind mit `npm audit` geprüft.
- 114 REST-Routen bekamen je 17 kaputte Eingaben.
- Die 9 MCP-Werkzeuge bekamen je 9 kaputte Eingaben.
- Der Kern lief mit 12 Grenzfällen in beiden Modi und mit 4 Gruppengrößen.
- Dazu kamen eine Lesung der sicherheitsnahen Stellen und eine strengere Typprüfung auf ungenutzten Code.

**Ergebnis:** Keine Route und kein Werkzeug antwortet mit einem Absturz (5xx). Die Prüfung der Routen läuft jetzt als Test mit (`apps/server/test/audit-2027-fuzz.test.ts`).

## Behoben

| # | Bereich | Befund | Schwere |
|---|---|---|---|
| 1 | Abhängigkeiten | `cross-spawn` (kritisch, über das MCP-SDK), `hono` und `minimatch` (mittel), `ws` (hoch, nur Tests): auf behobene Fassungen gehoben, ohne Bruch. | hoch |
| 2 | Server | Bei Fehlern des KI-Anbieters ging dessen Text an jeden Besucher, auch beim Schlüssel des Servers. Solche Texte nennen oft einen maskierten Schlüssel. Jetzt sieht den Text nur, wer den eigenen Schlüssel nutzt. | mittel |
| 3 | Web | Eine fremde Projektdatei mit Objekten statt Text in Gruppen oder Phasenzeilen (`groups`, `thematicRows`) brachte die Planungsseite zum Absturz. Jetzt werden Einträge ohne Objekt verworfen, Texte erzwungen und gefährliche Schlüssel entfernt. | mittel |
| 4 | Server | Jede Antwort trägt jetzt `X-Content-Type-Options: nosniff` und `Referrer-Policy: strict-origin-when-cross-origin`. Plantexte in Adressen der App gehen so nicht an fremde Seiten. | niedrig |
| 5 | Server | Der Speicher der WLO-Vorschaubilder konnte bis 400 MB wachsen (200 Einträge zu je 2 MB). Jetzt behält er nur Bilder bis 256 KB. | niedrig |
| 6 | alle | Ungenutzter Code entfernt: zwei Zustände der Planungsseite, von denen einer nie gesetzt wurde, eine Hilfsfunktion im Server und fünf Importe. | niedrig |

## Offen, bewusst nicht geändert

- **`glob`** über `@fastify/static` (mittel): Auch die neueste Fassung 11.0.0 ist betroffen. Die Muster kommen nur aus dem Server selbst, nicht von Besuchern, deshalb ist das Risiko gering. Sobald `@fastify/static` nachzieht, wird gehoben.
- **`parse5`** über `jsdom` (hoch, nur Tests): Die Lösung wäre `jsdom` 31, eine größere Umstellung der Web-Tests. Das läuft nur in der Entwicklung, nicht in der App.
- **MCP-Antworten** tragen die neuen Sicherheitskopfzeilen nicht. Die Route übergibt die Antwort direkt an das SDK. Sie liefert nur JSON, kein HTML.
- **Content-Security-Policy für die Seite:** Sie ist ein eigener Schritt, weil KaTeX und die Druckansicht Stile im Dokument setzen. Sie sollte mit einem Test der Druck- und Exportwege kommen.

## Vorschläge für funktionale Verbesserungen

1. **Große Gruppen (Hörsaal, 500 Lernende):**
   - Der Plan hat dann nur drei Schritte, und Transfer und Reflexion bleiben offen. Viele Methoden nennen eine Obergrenze von 35 bis 40 Lernenden.
   - Für Hochschule wäre besser: Methoden, die in großen Gruppen gehen, etwa Murmelgruppe oder Think-Pair-Share im Hörsaal, für solche Gruppen zulassen.
   - Oder der Plan sagt ausdrücklich, für welche Funktion bei dieser Größe keine Methode passt.
   - Das heißt, die Obergrenzen in den Daten sind zu prüfen.
2. **Rückfrage zum Niveau:**
   - Der Kern hat eine fertige Prüfung, ob Lernhandlung und gewünschtes Anspruchsband zusammenpassen (`pruefeHandlungBandPlausibilitaet`). Sie wird nirgends aufgerufen.
   - Als Hinweis im Baukasten, wie die Rückfrage bei „heterogen“, würde sie Fehleingaben früh zeigen.
3. **Einblenden neuer Teilgruppen:** Die Zeitleiste hat eine sanfte Einblendung für neu eingeschaltete Spuren. Seit dem Umbau auf fünf Schritte wird sie nicht mehr ausgelöst. Sie wurde jetzt entfernt, kann aber beim Einschalten einer Teilgruppe wieder gesetzt werden.
4. **Großformen messen:**
   - In den Messsätzen kommen Großformen praktisch nicht vor, in 1 von 8.538 Plänen. Ihre Wahl und die Füllung ihrer Plätze prüfen bisher nur die kuratierten Szenarien.
   - Ein kleiner Satz echter Anfragen, die eine Großform nennen, etwa Gruppenpuzzle, Stationenlernen oder Kurzinput im Wechsel, würde diese Lücke schließen.
   - Ein Anlass: Kurzinput im Wechsel bekam in der Wirtschaft viermal eine Bewegungsdemonstration in seine Plätze.
5. **Spezialisierte Methoden mit engem Anlass in den Daten:** Ablaufkarten und Soll-Ist-Folgerung liegen ohne Anlass oft daneben. Statt der Ausnahmeliste im Code wäre ein Anlass in ihren Daten sauberer, etwa „Ablauf mit festen Schritten“ oder „Messwerte liegen vor“.

## Prüfung

- Neue Tests:
  - `apps/server/test/audit-2027.test.ts`: Fehlertexte, Kopfzeilen
  - `audit-2027-vorschau.test.ts`: Speicher
  - `audit-2027-fuzz.test.ts`: alle Routen
  - `apps/web/test/audit-2027.test.ts`: Import
- Die Tests zu den Befunden 2 bis 5 waren vor der Änderung rot. Die Prüfung aller Routen ist ein Schutztest gegen künftige Abstürze.
- Ergebnisse:
  - Kern 140 Dateien, 2.574 Tests
  - Server 69 Dateien, 654 Tests
  - Web 88 Dateien, 896 Tests
- Alles ist grün, die Typprüfung ist sauber.
