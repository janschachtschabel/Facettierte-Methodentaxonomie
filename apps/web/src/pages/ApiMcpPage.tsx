import type { ReactNode } from 'react';
import { MCP_HINWEISE } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { katalogZahlenText } from '../data/katalogZahlen.js';
import { InfoKnopf } from '../components/InfoKnopf.js';

/** Request and answer fields added by FMT 2.0 (where they are read or returned). */
const FMT2_FELDER: Array<[string, string, ReactNode]> = [
  ['planungsprofil', 'Anfrage und Antwort', 'schule, berufsschule, betrieb, hochschule oder erwachsenenbildung. Ohne Angabe folgt das Profil aus der Bildungsstufe (in der Berufsbildung auch aus „Betrieb“ im Text); die Antwort nennt das Profil, ein angenommenes zusätzlich unter pflichtangaben.'],
  ['begleitziel', 'Anfrage', 'sprache, sozial, selbstregulation (auch als Liste). Wählt nie die Kette, ordnet nur unter gleichwertigen Methoden.'],
  ['termine', 'Anfrage', 'Zahl der Termine. Methoden mit termineMin brauchen mehrere; ein Begleitziel in einer einzelnen Stunde meldet die Regel begleitziel-braucht-termine.'],
  ['nachweis', 'Anfrage und Antwort', 'Form der Überprüfung (etwa schriftlich, praktisch). Ohne Angabe trägt die Zielart sie; die Antwort nennt Formen, Quelle und Grund.'],
  [
    'raum',
    'Anfrage',
    <>
      Raumtyp (früher <code>lernort</code>, das alte Feld gilt weiter); dazu <code>raumBietet</code> und <code>fachausstattungArt</code>.
    </>
  ],
  ['ohneSchrift', 'Anfrage', 'lesen oder schreiben: Methoden, die das brauchen, kommen nicht in Frage.'],
  ['pflichtangaben', 'Antwort', 'Welche der sechs Pflichtangaben fehlen (fehlt) und was dafür angenommen ist (angenommen: Feld, Wert, Grund).'],
  ['regelmeldungen', 'Antwort', 'Jede Meldung einer Passungsregel mit regel, wirkung, grundlage, quelle, text und der Methode, wenn sie eine betrifft.'],
  ['begleitstrang', 'Antwort', 'Je Begleitziel (sozial, selbstregulation) ein kurzer Vorschlag am Ende der Stunde mit Methode, Dauer und Grund. Er steht nicht im Ablauf.'],
  ['genannteHilfen', 'Antwort', 'Im Text genannte Hilfen (Eintragsart hilfe): nie eine Phase, sie gehören zu einer Methode.'],
  ['entwurf', 'Antwort (umfang „voll“)', 'Entwurf mit den sieben Kernfeldern in den Begriffen des Planungsprofils, dazu Spalten des Verlaufsplans und Module. In methodenDetails steht je Methode status; „entwurf“ heißt Ersterfassung, noch nicht kuratiert.'],
  ['teilgruppenImpulse', 'Antwort von POST /api/v1/adapt', 'Je Phase und Teilgruppe die Entscheidung antwort (passt; hilfe: die geplante Methode bleibt, die Gruppe bekommt eine Hilfe; tausch) mit beleg (Grund, Merkmal, Grundlage, Quelle) und hilfen samt abbau; gesperrte Merkmale (Lerntypen) stehen unter gesperrt.'],
  ['ohneMethode', 'Antwort von POST /api/v1/adapt (je teilgruppenImpulse)', 'true, wenn für die Phase keine FMT-Methode geplant ist (freier Text ohne Bausteine). Dann ist keine Passung geprüft: antwort hilfe nennt nur die Hilfen der Matrix für die Gruppe, keine Entscheidung über eine Methode.']
];

/** Further request fields of FMT 2.0 (same names in REST and MCP; the list of the core is GET /api/v1/fields). */
const FMT2_ANFRAGEFELDER: Array<[string, ReactNode]> = [
  [
    'zielart',
    <>
      Art des Lernziels: fakten, konzepte, prozeduren, problemloesen, bewegung, kondition, urteilen, gestalten, handlung. Daraus
      folgt die Funktionskette (etwa <code>handlung</code> → vollständige Handlung); die alten Codes (psychomotorik,
      einstellungen) gelten weiter. <code>zieltyp</code> wählt eine Kette direkt.
    </>
  ],
  ['komplexitaet', 'Komplexität des Inhalts (gering, mittel, hoch); Methoden mit hoher Eigenverantwortung warnen bei hoher Komplexität.'],
  ['sprachniveau', 'Sprachniveau der ganzen Lerngruppe (A1 bis C2); Methoden mit viel Schrift warnen bei niedrigem Niveau. Nicht für eine Teilgruppe.'],
  ['lehrende', 'Anzahl der Lehrenden im Raum (Teamteaching: 2). Mit einer Lehrkraft darf nur eine von zwei parallelen Methoden sie binden (Regel lehrkraft-nicht-doppelt); mit zwei entfällt das.'],
  ['einheit', 'Einheit, zu der die Stunde gehört (Lernfeld, Unterrichtsreihe, Modul); sie steht in den Rahmendaten des Entwurfs.'],
  ['bewertet', 'true, wenn die Stunde oder ihr Ergebnis bewertet wird; der Entwurf nennt es.'],
  ['raumBietet', 'Raumeigenschaften, die der Raum abweichend vom Raumtyp bietet (z. B. bewegungsflaeche, wandflaeche).'],
  ['fachausstattungArt', 'Art der Fachausstattung, die der Raum bietet (Sport, Musik, Labor, Werkstatt, Küche, Rechner).']
];

/** Fields of a method (catalogue entry) added by FMT 2.0. */
const FMT2_METHODENFELDER: Array<[string, string]> = [
  ['eintragsart', 'methode (trägt eine Phase) oder hilfe (stützt Lernende in einer Methode, nie eine eigene Phase).'],
  ['raumbedarf', 'Raumeigenschaften, die die Methode braucht (schreibplatz, stellflaeche, bewegungsflaeche, wandflaeche, fachausstattung, aussenort).'],
  ['schriftbedarf', 'liest und/oder schreibt: ob die Lernenden lesen oder schreiben; Gegenstück der Anfrage ist ohneSchrift.'],
  ['termineMin', 'Wie viele Termine die Methode mindestens braucht; Gegenstück der Anfrage ist termine.'],
  ['eignungsgrund', 'Je stufe, vorwissen, fachbereich der Grund einer Eignungsaussage mit grundlage (E belegt, S gefolgert, A Setzung) und quelle.'],
  ['evidenz[].evidenzBezug', 'methode, prinzip oder programm: worauf sich ein Befund bezieht; programm heißt ganze Programme, nicht die einzelne Phase.']
];

const FMT2_ANFRAGE = JSON.stringify(
  {
    text: 'Englisch Klasse 7, Wortschatz Freizeit, 45 Minuten, 26 Lernende',
    planungsprofil: 'schule',
    begleitziel: ['sozial', 'sprache'],
    umfang: 'kompakt'
  },
  null,
  2
);

/** Shortened answer of the request above (values as the server returns them). */
const FMT2_ANTWORT = JSON.stringify(
  {
    planungsprofil: { id: 'schule', angenommen: false, dokument: 'Unterrichtsentwurf', einheit: 'Unterrichtsstunde' },
    pflichtangaben: {
      fehlt: ['raum'],
      angenommen: [{ feld: 'raum', wert: 'klassenraum', grund: 'Raum nicht angegeben: Klassenraum angenommen.' }]
    },
    regelmeldungen: [
      {
        regel: 'begleitziel-braucht-termine',
        wirkung: 'weist-hin',
        grundlage: 'E',
        quelle: 'Dignath & Büttner 2008; Durlak et al. 2011; Lee et al. 2015',
        text: 'Wirkungen auf soziales Lernen und Fach- und Bildungssprache sind für Programme über mehrere Wochen belegt. Eine einzelne Stunde genügt dafür nicht.'
      }
    ],
    begleitstrang: [{ begleitziel: 'sozial', baustein: 'votum-ei', dauerMin: 3, position: 'ende', grund: 'Trägt das Begleitziel soziales Lernen: … Ein Vorschlag zum Übernehmen; er steht nicht im Ablauf.' }],
    methodenDetails: [{ kennung: 'gruppenbildung-zufall', status: 'entwurf', '…': '…' }]
  },
  null,
  2
);

/* ---------- FMT 3.0 ---------- */

/** Beispielanfrage, wörtlich wie data/fmt3/beispiele/01_suche_zielpassung.eingabe.json (ein Test vergleicht beide). */
export const FMT3_BEISPIEL_ANFRAGE = {
  id: 'B01',
  text: 'Klasse 7 Englisch, die Lernenden sollen sich gegenseitig neue Wörter erklären, 26 Lernende, 15 Minuten.',
  absicht: 'zielpassung',
  angaben: {
    handlung: 'act.explain',
    austausch: 'exchange',
    stufe: 'sek1-7',
    anzahl: 26,
    zeit: 15,
    raum: ['schreibplatz']
  }
};

/**
 * Gekürzte Antwort auf die Beispielanfrage, Werte aus data/fmt3/beispiele/01_suche_zielpassung.antwort.json: die erste
 * Methode der Liste ohne Rang, Entscheidungsnachweis und Nachweise; „…“ markiert Ausgelassenes.
 */
export const FMT3_BEISPIEL_ANTWORT = {
  version: '3.0.0',
  ergebnis: 'liste',
  naechste_frage: { merkmal: 'supports_writing', frage: 'Können alle Lernenden schreiben?', haelt_offen: 7, weitere: '…' },
  zusagegrenzen: {
    profil: 'Methodensuche (Stufe 1)',
    lernwirksamkeit: 'Keine Aussage über Lernwirksamkeit.',
    '…': '…'
  },
  liste: [
    {
      variant_id: 'tps',
      klasse: 'zu klären',
      achsen: { zielpassung: 'offen', durchfuehrbarkeit: 'erfüllt', didaktik: 'ohne_befund' },
      datengrundlage: 'ungeprüft',
      offen: ['B01:r1', 'B01:r2', 'system:catalog_scope_coverage'],
      '…': '…'
    },
    '… 4 weitere'
  ]
};

/** Eingabefehler, wörtlich aus data/fmt3/beispiele/06_eingabefehler.antwort.json. */
export const FMT3_BEISPIEL_FEHLER = { fehler: 'EingabeFehler', meldung: 'B06: raum muss eine Menge sein, nicht str' };

/** Endpunkte unter /api/v3 (Spezifikation D5). */
export const FMT3_ENDPUNKTE: Array<[string, ReactNode]> = [
  [
    'POST /api/v3/suche',
    <>
      Methodensuche 3.2.8 nach dem Eingabevertrag und seiner Ergänzung 3.2 (zusätzlich <code>lernort</code>, <code>zweck</code> und{' '}
      <code>verbindlichkeit</code>). <code>ergebnis</code> ist <code>liste</code> oder <code>rueckfrage</code>; je
      Methode stehen <code>klasse</code>, drei <code>achsen</code>, <code>datengrundlage</code>, <code>offen</code> und die
      Nachweise, dazu <code>naechste_frage</code>, <code>zusagegrenzen</code> und <code>katalogstand</code>. Parameter:{' '}
      <code>?modus=streng</code> oder <code>kuratiert</code> (Standard <code>streng</code>, solange keine Aussage geprüft ist;
      ein anderer Wert ist ein Eingabefehler mit <code>kategorie: "modus"</code>) und <code>?limit=1…400</code> (kürzt nur{' '}
      <code>liste</code>; <code>liste_gesamt</code> nennt dann alle Einträge). Gleich gute Methoden teilen sich einen Platz (
      <code>platz</code>, <code>gleichrang</code>, <code>gleichstand_spitze</code>, <code>hinweis_gleichstand</code>);{' '}
      <code>quittung_3_2</code> sagt je Angabe, wie die Suche sie verwendet hat. <code>?kern=3.0</code> liefert den Kern 3.0 allein.
    </>
  ],
  ['GET /api/v3/vertrag', 'Der Eingabevertrag: Absichten, Kategorien mit Typ und erlaubten Werten, Widersprüche.'],
  ['GET /api/v3/vertrag/ergaenzung', 'Die Ergänzung 3.2: Lernort mit Ortsprofilen, Zweck, feine Lernhandlungen, neue Werte, Verbindlichkeit und Rangfolge mit Gleichstand.'],
  ['GET /api/v3/merkmale', 'Alle Merkmale mit Definition, Beispiel, Gegenbeispiel, Träger und Werttyp.'],
  ['GET /api/v3/sichten', 'Die sechs Sichten mit W-Fragen und der Zuordnung der Merkmale.'],
  ['GET /api/v3/vokabulare', 'Liste der Vokabulare mit Kennung und Zahl der Begriffe.'],
  ['GET /api/v3/vokabulare/:id', 'Ein Vokabular mit allen Begriffen; eine unbekannte Kennung ergibt 404.'],
  ['GET /api/v3/texte', 'Die verbindlichen Oberflächentexte: Klassen, Ursachen, Zusagegrenzen, Rückfragen und verbotene Wendungen.'],
  ['GET /api/v3/methoden', 'Alle Einträge der Methodendatenbank in Kurzform.'],
  ['GET /api/v3/methoden/:kennung', 'Ein Eintrag mit allen Aussagen samt Träger, Rolle, Kraft, Herkunft und Prüfstand.'],
  [
    'GET /api/v3/katalog',
    <>
      Das Katalogbündel der Web-App mit <code>ETag</code>; mit <code>?v=</code> und dem sha256 des Bündels unveränderlich
      zwischenspeicherbar.
    </>
  ],
  [
    'GET /api/v3/version',
    <>
      Version und <code>versionHash</code> (sha256) des Bündels, dazu der Pfad <code>katalog</code> mit <code>?v=</code>; die
      Web-App lädt das Bündel darüber.
    </>
  ],
  ['GET /api/v3/beispiele', 'Die sieben Beispielanfragen mit ihren Antworten.'],
  ['GET /api/v3/typisierung', 'Art, Einsatzzweck und Handlungsebene jeder Methode (Vorschlag einer KI), filterbar mit klasse, zweck und ebene.'],
  ['GET /api/v3/openapi', 'Die OpenAPI-Beschreibung von /api/v3.'],
  [
    'POST /api/v3/differenzierung/pruefen',
    <>
      Prüft Anpassungen für Teilgruppen in der Reihenfolge E50 mit drei getrennten Befunden; eine Zusage gibt es nur, wenn
      alle drei gegeben sind. Körper: <code>anfrage</code>, <code>variante</code>, <code>anpassungen</code>, optional{' '}
      <code>verfuegbar</code>; andere Felder sind Eingabefehler.
    </>
  ],
  [
    'POST /api/v3/baukasten/pruefen',
    <>
      Prüft einen Stundenplan nach Komposition 3.1 (Regeln K1–K9, Zeit, Übergänge). Körper: <code>plan</code>, optional{' '}
      <code>bausteine</code> als eigener Katalog; ein ungültiger Plan antwortet mit HTTP <code>422</code>.
    </>
  ],
  [
    'POST /api/v3/auftrag/pruefen',
    <>
      Prüft einen Auftrag nach Auftrag 3.2: Phasen, Teilgruppen und Ressourcen gegen die Methoden. Körper:{' '}
      <code>auftrag</code>, optional <code>bausteine</code>; ein ungültiger Auftrag antwortet mit HTTP <code>422</code>.
    </>
  ]
];

/** MCP-Werkzeuge von FMT 3.0 (Spezifikation D6), je ein Satz. */
export const FMT3_MCP: Array<[string, ReactNode]> = [
  [
    'fmt3_search',
    <>
      Sucht Methoden nach dem Eingabevertrag und antwortet kompakt mit Zusageklasse, offenen Punkten, Vorbehalten, nächster
      Frage und Zusagegrenzen; <code>umfang: "voll"</code> liefert den Entscheidungsnachweis.
    </>
  ],
  ['fmt3_contract', 'Liefert den Eingabevertrag mit allen Kategorien, Typen und erlaubten Werten.'],
  ['fmt3_features', 'Liefert die Merkmale mit Sicht, Träger, Werttyp, Beispiel und Gegenbeispiel.'],
  ['fmt3_method', 'Liefert einen Eintrag der Methodendatenbank mit allen Aussagen, ihrer Herkunft und ihrem Prüfstand.'],
  ['fmt3_check_differentiation', 'Prüft Anpassungen für Teilgruppen nach E50 und nennt die drei Befunde und die Zielwirkung (F50).'],
  ['fmt3_check_plan', 'Prüft einen Stundenplan nach Komposition 3.1 (Regeln K1–K9) und nennt jeden Befund mit Regel.'],
  ['fmt3_check_order', 'Prüft einen Auftrag nach Auftrag 3.2 mit Phasen, Teilgruppen und Ressourcen.']
];

/** Rückfrage bei fehlender Lernhandlung, wörtlich aus ui_texte_3.1.json (rueckfragen.actions). */
export const FMT3_RUECKFRAGE_HANDLUNG = 'Welche Tätigkeit sollen die Lernenden selbst ausführen?';

function Fmt3Teil({ origin }: { origin: string }) {
  return (
    <section aria-labelledby="fmt3-h" style={{ marginTop: 22 }}>
      <h2 id="fmt3-h">FMT 3.0</h2>
      <p style={{ maxWidth: 'var(--prosa)' }}>
        FMT 3.0 sucht Methoden nach einem geschlossenen Eingabevertrag und nennt je Methode eine Zusageklasse mit Gründen:
        gestützt, gestützt mit Vorbehalt, zu klären, Idee oder Konflikt. Die Antworten sind deterministisch und brauchen
        kein Sprachmodell. REST steht unter <code>/api/v3</code>; über MCP sind die Werkzeuge mit dem Präfix{' '}
        <code>fmt3_</code> auf demselben Server erreichbar (Adresse oben im Abschnitt MCP-Server).
      </p>
      <p style={{ maxWidth: 'var(--prosa)' }} aria-label="Stand FMT 3.0">
        Stand: 55 Merkmale in sechs Sichten, 54 Vokabulare und 345 Einträge (341 Methoden, 4 Hilfen). Der MCP-Server bietet
        20 Werkzeuge: 15 für die Ablaufplanung und 5 für FMT 3.0 (<code>fmt3_*</code>). Alle Katalogaussagen sind ungeprüft,
        bis die Kuration läuft.
      </p>

      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>REST unter /api/v3</h3>
        <div className="scroll">
          <table aria-label="Endpunkte FMT 3.0">
            <thead>
              <tr>
                <th>Endpunkt</th>
                <th>Zweck</th>
              </tr>
            </thead>
            <tbody>
              {FMT3_ENDPUNKTE.map(([pfad, text]) => (
                <tr key={pfad}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <code>{pfad}</code>
                  </td>
                  <td>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 15 }} aria-label="Fehler FMT 3.0">
          <strong>Fehler:</strong> Ein Verstoß gegen den Eingabevertrag ergibt HTTP <code>422</code> mit <code>fehler</code> und{' '}
          <code>meldung</code>, etwa <code>{JSON.stringify(FMT3_BEISPIEL_FEHLER)}</code>. Nichts wird still korrigiert. Ein
          Körper über 100 kB ergibt HTTP <code>413</code> im selben Format. Ein Fehler auf dem Server (etwa fehlerhafte
          Kurationsdaten) ergibt HTTP <code>500</code> mit einer neutralen <code>meldung</code>; Einzelheiten stehen nur im
          Protokoll des Servers.
        </p>
      </div>

      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Der Eingabevertrag in Kürze</h3>
        <ul aria-label="Eingabevertrag" style={{ paddingLeft: 18, fontSize: 15, maxWidth: 'var(--prosa)' }}>
          <li>
            <code>text</code>: die Anfrage im Wortlaut. Sie wird mitgegeben und zurückgegeben, aber nicht ausgewertet; es zählen
            nur die <code>angaben</code>.
          </li>
          <li>
            <code>absicht</code>: <code>zielpassung</code> (verbindliche Planung, Standard) oder <code>suche</code> (Ideensuche
            ohne Zusage zur Zielpassung).
          </li>
          <li>
            <code>angaben</code>: geschlossene Kategorien wie <code>handlung</code>, <code>austausch</code>, <code>stufe</code>,{' '}
            <code>anzahl</code>, <code>zeit</code> und <code>raum</code>, jede höchstens einmal, mit Werten aus den Vokabularen.
            Unbekannte Kategorien, unbekannte Werte, falsche Typen und Widersprüche sind Eingabefehler.
          </li>
          <li>
            Fehlt eine Angabe, ist das kein Fehler: Die Bedingung bleibt offen, und die Antwort stellt eine Rückfrage. Ohne{' '}
            <code>handlung</code> antwortet <code>zielpassung</code> mit der Rückfrage „{FMT3_RUECKFRAGE_HANDLUNG}“.
          </li>
          <li>Der Vertrag kennt keine Angaben über einzelne Lernende; Teilgruppen stehen nur mit Größe und Merkmal darin.</li>
        </ul>
        <p style={{ fontSize: 15, marginTop: 12 }}>
          <strong>Beispielanfrage</strong> (<code>data/fmt3/beispiele/01_suche_zielpassung.eingabe.json</code>):
        </p>
        <pre aria-label="Beispielanfrage FMT 3.0" data-daten>{`curl -s -X POST ${origin}/api/v3/suche \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(FMT3_BEISPIEL_ANFRAGE, null, 2)}'`}</pre>
        <p style={{ fontSize: 15, marginTop: 12 }}>
          <strong>Auszug der Antwort</strong> (gekürzt; alle Aussagen sind ungeprüft, darum ist keine Methode „gestützt“):
        </p>
        <pre aria-label="Auszug der Antwort FMT 3.0" data-daten>{JSON.stringify(FMT3_BEISPIEL_ANTWORT, null, 2)}</pre>
      </div>

    </section>
  );
}

/** Welche Anbieter die eigene KI-Anbindung kennt (früher als langer Satz vor dem Knopf). */
export const KI_ANBINDUNG_INFO =
  'Jede OpenAI-kompatible Schnittstelle, zum Beispiel OpenAI, Mistral, Gemini, GWDG Academic Cloud, Ollama, LM Studio oder LiteLLM.';

export function ApiMcpPage() {
  const { bundle, meta, setLlmSettingsOpen } = useCatalog();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8080';
  const totalLabel = bundle ? `alle ${katalogZahlenText(bundle.bausteine)}` : 'alle Methoden';

  const mcpHttpConfig = JSON.stringify(
    {
      mcpServers: {
        'fmt-methodendatenbank': {
          url: `${origin}/mcp`
        }
      }
    },
    null,
    2
  );

  const mcpStdioConfig = JSON.stringify(
    {
      mcpServers: {
        'fmt-methodendatenbank-local': {
          command: 'node',
          args: ['apps/server/dist/mcp/stdio.js']
        }
      }
    },
    null,
    2
  );

  return (
    <div className="page-section">
      <h1>API, MCP &amp; Linked Data (OER)</h1>
      <p className="muted" style={{ maxWidth: 'var(--prosa)' }}>
        Zuerst der MCP-Server mit Adresse und Werkzeugen, darunter die REST-API: FMT 3.0 mit Methodensuche, Zusageklassen,
        Merkmalen und Vokabularen, dann die Ablaufplanung aus FMT 2.0/2.1.
      </p>

      <section aria-labelledby="mcp-h" style={{ marginTop: 22 }}>
        <h2 id="mcp-h">MCP-Server (Model Context Protocol)</h2>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Ein KI-Client verbindet sich mit einer Adresse und erhält alle 20 Werkzeuge: 5 für FMT 3.0 (<code>fmt3_*</code>) und 15
          für die Ablaufplanung. Die Werkzeuge antworten ohne Sprachmodell.
        </p>
        <div className="split-2" style={{ marginTop: 16, alignItems: 'stretch' }}>
        <div className="card" style={{ padding: 18 }}>
          <h3>Adresse und Einrichtung</h3>
          <p style={{ fontSize: 15 }}>
            <strong>Remote Streamable HTTP:</strong> <code>{origin}/mcp</code>
          </p>
          <pre>{mcpHttpConfig}</pre>
          <p style={{ fontSize: 15, marginTop: 12 }}>
            <strong>Lokaler stdio-Start (z. B. Claude Desktop / Cursor / Antigravity):</strong>
          </p>
          <pre>{mcpStdioConfig}</pre>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <h3>MCP-Tools &amp; Resources der Ablaufplanung (15 von 20 Tools · ohne LLM zuerst)</h3>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
            Alle MCP-Tools antworten standardmäßig <strong>ohne Server-LLM in &lt;5 ms</strong> (Vorfilterung, Regelprüfung,
            Matrix-Scoring &amp; Klassifikation) und liefern bei komplexen Aufgaben ein fertiges <code>llmBriefing</code> für
            das Enduser-LLM. Klassifikations-Engine: <code>{meta?.embeddingsEngine || 'hybrid-bm25-trigram'}</code>.
          </p>
          <ul style={{ paddingLeft: 18, fontSize: 15 }}>
            <li><code>classify_scenario_text</code> – Freitext ohne LLM einordnen (Regeln + BM25/Trigram + opt. Model2Vec): Filterskalen, Fach/Thema, Matrix-Merkmale und <code>pflichtangaben</code> (was fehlt, was angenommen würde)</li>
            <li><code>search_methods</code> – Facettierte Suche über {totalLabel}, auch nach <code>eintragsart</code> (Methoden oder Hilfen), <code>raum</code>, <code>raumbedarf</code>, <code>schriftbedarf</code>, <code>fach</code>, <code>fachbereich</code> oder Kette (<code>zieltyp</code>, optional <code>kettenschritt</code>)</li>
            <li><code>get_method</code> – Vollständiges Profil mit Bedarf, Eignung (<code>eignungsgrund</code>), Eintragsart, Evidenz samt Bezug und der Einordnung in Funktionsketten (frühere Kennungen werden weitergeleitet)</li>
            <li><code>compare_methods</code> – Vergleich zweier Einträge nach Facetten, Bedarf, Eignung, Eintragsart und Evidenzbezug</li>
            <li><code>match_scenario</code> – Deterministische Zuordnung in fünf Stufen (Kette nach Zielart, Bindung der Wissensart, Bedarf, Passungsregeln) mit <code>pflichtangaben</code>, <code>regelmeldungen</code>, <code>begleitstrang</code> und <code>planungsprofil</code>; <code>fach</code> ist das erkannte Fach als Objekt (früher Text), der gelesene Fachname steht in <code>erkanntesFach</code>, das Thema in <code>erkanntesThema</code></li>
            <li><code>validate_arrangement</code> – Regelprüfung R-00 bis R-12 inkl. Grundlagen; mit <code>situation</code> auch die Passungsregeln für die Methoden des Ablaufs (<code>regelmeldungen</code>)</li>
            <li><code>suggest_replacements</code> – Ersatzkandidaten an einem Knotenpfad: nur Methoden, Bedarf in der Situation, Wissensart des Kettenschritts</li>
            <li><code>list_vocabularies</code> – Kontrollierte Codes, W-Felder, Arten, Merkmale, Funktionsketten mit Wissensart je Schritt, Passungsregeln, Raumtypen, Zielarten, Planungsprofile und Differenzierungs-Personas</li>
            <li><code>list_differentiation_options</code> – <strong>Eigenständiger Katalog</strong> der Lernvoraussetzungs-Merkmale, Schnellprofile, Personas &amp; Handlungsebenen, mit Tausch oder Hilfe je Merkmal und ohne gesperrte Merkmale (<code>GET /api/v1/differentiation/meta</code>)</li>
            <li><code>search_wlo_oer</code> – Live-OER-Suche auf WLO Prod (<code>redaktion.openeduhub.net</code>), gefiltert nach Fach oder Fachbereich; jeder Treffer im Kachel-Format (siehe „WLO-Inhalte im Kachel-Format“)</li>
            <li><code>score_differentiation_matrix</code> – Normalisierte Binnendifferenzierungsmatrix (−100..+100 %, <code>quickProfileId</code>, Ebenen-/Technikfilter) mit Tausch oder Hilfe je Merkmal</li>
            <li><code>adapt_scenario</code> – <strong>Eigenständige Szenario- &amp; Methoden-Anpassung</strong>: je Phase und Teilgruppe passt, Hilfe oder Tausch mit <code>beleg</code> und <code>abbau</code>, <code>gesperrt</code>, <code>regelmeldungen</code>, dazu UDL-Basis, Zielkonflikte, <code>teilgruppenMethoden</code> und <code>zusatzphasen</code> wie Schritt 3 des Baukastens (<code>POST /api/v1/adapt</code>)</li>
            <li><code>build_scenario_plan</code> – Kompletter Szenario-Plan ohne LLM (&lt;5 ms) mit <code>pflichtangaben</code>, <code>regelmeldungen</code>, Begleitstrang, parallelen Methoden für Teilgruppen; mit <code>wlo: true</code> oder <code>wlo: {'{ proPhase: n }'}</code> je Phase bis zu n WLO-Inhalte im Kachel-Format (<code>methodenDetails[].wloTreffer</code>); mit <code>umfang: "voll"</code> zusätzlich der <code>entwurf</code>, <code>llmBriefing</code> und JSON-LD; ohne Angabe antwortet das Tool <code>kompakt</code> (REST <code>/plan</code> dagegen <code>voll</code>)</li>
            <li><code>elaborate_scenario</code> – Entwurf mit den sieben Kernfeldern in den Begriffen des Planungsprofils, Verlaufstabelle und <code>llmBriefing</code> für das Enduser-LLM; <code>regelmeldungen</code> des Plans stehen mit Regel, Wirkung und Grundlage unter Reflexion</li>
            <li><code>generate_phase_material</code> – Druckfertige Material-Strukturvorlage + <code>llmBriefing</code></li>
          </ul>
          <p style={{ fontSize: 14 }} className="muted" aria-label="Fehler der MCP-Tools">
            <strong>Fehler:</strong> Eigene Fehler der Tools kommen mit <code>isError: true</code> und demselben deutschen Text
            wie REST (HTTP 400 mit <code>{'{ fehler, erlaubt? }'}</code>). Fehler aus der Schemaprüfung des MCP-SDK, etwa ein
            Wert außerhalb eines Enums (<code>match_scenario</code> mit <code>raum: "mondbasis"</code>), kommen als englischer
            SDK-Text („MCP error -32602: Input validation error … expected one of …“), ebenfalls mit <code>isError: true</code>;
            die erlaubten Werte stehen in diesem Text und als Enum im Tool-Schema.
          </p>
          <p style={{ fontSize: 14 }} className="muted">
            <strong>Resources:</strong> <code>fmt://catalog/summary</code> · <code>fmt://differentiation/options</code> ·{' '}
            <code>fmt://method/{'{kennung}'}</code> · <code>fmt://vocab/{'{scheme}'}</code> ·{' '}
            <code>fmt://schema/{'{fmt|anfrage}'}</code> · <code>fmt://rules</code>
          </p>
          <p style={{ fontSize: 14, marginBottom: 0 }} className="muted">
            <strong>Prompts:</strong> <code>design_learning_scenario</code> · <code>adapt_lesson_differentiation</code> ·{' '}
            <code>audit_lesson_plan</code>
          </p>
        </div>
        </div>
      <div className="split-2" style={{ marginTop: 16, alignItems: 'stretch' }}>
        <div className="card" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0 }}>MCP-Werkzeuge von FMT 3.0</h3>
          <ul aria-label="MCP-Werkzeuge FMT 3.0" style={{ paddingLeft: 18, fontSize: 15 }}>
            {FMT3_MCP.map(([name, text]) => (
              <li key={name}>
                <code>{name}</code> – {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0 }}>Hinweise für KI-Clients</h3>
          <ul aria-label="Hinweise für KI-Clients" style={{ paddingLeft: 18, fontSize: 15 }}>
            <li>
              Nur die Klasse „gestützt“ beschreibt eine Passung.{' '}
              <span data-zitat>„Zu klären“, „Idee“ und „Konflikt“ nie mit „passt“, „geeignet“ oder „empfohlen“ umschreiben.</span>
            </li>
            <li>Keine Aussage über Lernwirksamkeit. Eine Klasse sagt, welche Bedingungen mit Angaben belegt sind.</li>
            <li>Fehlt die Lernhandlung, die Lehrkraft danach fragen: „{FMT3_RUECKFRAGE_HANDLUNG}“ Nicht raten.</li>
            <li>Keine Angaben über einzelne Lernende senden oder erfragen; Teilgruppen nur mit Größe und Merkmal.</li>
            <li>Offene Punkte und die nächste Frage weitergeben, statt fehlende Angaben anzunehmen.</li>
          </ul>
        </div>
      </div>
      </section>

      <h2 id="rest-h" style={{ marginTop: 40, paddingTop: 26, borderTop: '1px solid var(--rule)' }}>
        REST-API
      </h2>
      <Fmt3Teil origin={origin} />

      {/* Die Teile darunter beschreiben die Ablaufplanung; ihre Überschriften stehen eine Stufe tiefer. */}
      <h2 id="ablaufplanung-h" style={{ marginTop: 40, paddingTop: 26, borderTop: '1px solid var(--rule)' }}>
        Ablaufplanung (ungeprüfte Ablaufvorlagen)
      </h2>
      <p style={{ maxWidth: 'var(--prosa)' }}>
        <code>/api/v1</code> und die folgenden MCP-Werkzeuge bedienen den Ablaufplaner aus FMT 2.0/2.1. Was sie als Ablauf
        liefern, ist eine ungeprüfte Ablaufvorlage (Regel K9): Stufe 2 ist in FMT 3.0 spezifiziert, aber nicht abgenommen.
        Die Antworten von <code>match</code> (Modus <code>ablauf</code>), <code>plan</code>, <code>assistant/elaborate</code>{' '}
        und <code>adapt</code> und der gleichnamigen MCP-Werkzeuge sagen das im Feld <code>ablaufvorlage</code>.
      </p>
      <p className="muted" style={{ maxWidth: 'var(--prosa)' }}>
        {bundle ? `Alle ${katalogZahlenText(bundle.bausteine)}` : 'Alle Unterrichtsmethoden'},{' '}
        {/* One SKOS file per scheme plus the vocabulary of the function chains (as built in dist-data). */}
        {bundle ? `${bundle.schemes.length + 1} SKOS-Vokabulare` : 'die SKOS-Vokabulare'}, die deterministische Zuordnung in fünf
        Stufen mit Passungsregeln (&lt;1 ms, 0 LLM-Tokens) und die Prüfung gegen die Kompositionsregeln R-00 bis R-12 stehen für externe KI-Agents über <strong>MCP</strong> und{' '}
        <strong>REST / JSON-LD</strong> offen unter <strong>CC BY 4.0 (Jan Schachtschabel)</strong> bereit.
      </p>


      <section className="card" style={{ padding: 18, marginTop: 24 }}>
        <h3>REST API &amp; Caching</h3>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Endpunkt</th>
                <th>Zweck</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>GET /api/v1/meta</code></td>
                <td>
                  Version, SHA-256 <code>versionHash</code>, Anzahl der Methoden und Hilfen, <code>wfelder</code>, <code>arten</code>,{' '}
                  <code>merkmale</code>, <code>regeln</code> (Passungsregeln), <code>raumtypen</code>, <code>zielarten</code>,{' '}
                  <code>ketten</code> mit Wissensart je Schritt, <code>teilgruppen</code> (Tausch oder Hilfe),{' '}
                  <code>planungsprofile</code>, <code>differenzierungsPersonas</code>, <code>anfrageFelder</code> (wie{' '}
                  <code>list_vocabularies</code>), Klassifikations-Engine (
                  <code>{meta?.embeddingsEngine || 'hybrid-bm25-trigram'}</code>), Server-LLM (
                  {meta?.llmConfigured ? `aktiv: ${meta.llmModel}` : 'Zero-LLM-Standard'})
                </td>
              </tr>
              <tr>
                <td><code>POST /api/v1/classify</code></td>
                <td>Freitext ohne LLM einordnen: Filterskalen, Fach/Thema, Methoden, Matrix-Merkmale und <code>pflichtangaben</code></td>
              </tr>
              <tr>
                <td><code>POST /api/v1/plan</code></td>
                <td>Plan ohne LLM (&lt;5 ms) mit allen Anfragefeldern: Arrangement, <code>pflichtangaben</code>, <code>regelmeldungen</code>, <code>begleitstrang</code>, <code>teilgruppenMethoden</code>, <code>zusatzphasen</code>; mit <code>umfang: "voll"</code> der <code>entwurf</code> und ein fertiges <code>llmBriefing</code>; ohne Angabe von <code>umfang</code> antwortet <code>/plan</code> voll (das MCP-Tool kompakt); mit <code>wlo</code> zusätzlich WLO-Inhalte je Phase im Kachel-Format</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/assistant/briefing</code></td>
                <td>Erzeugt in &lt;2 ms vorab gefilterte Prompt-Pakete (<code>translate</code>, <code>elaborate</code>, <code>differentiate</code>, <code>material</code>) fürs Enduser-LLM</td>
              </tr>
              <tr>
                <td><code>GET /api/v1/catalog</code></td>
                <td>Komplettes Katalog-Bundle mit <code>ETag</code> &amp; <code>304 Not Modified</code></td>
              </tr>
              <tr>
                <td><code>GET /api/v1/methods?text=…&amp;lernfunktion=…</code></td>
                <td>
                  Facettierte Suche. <code>fach=Physik</code> oder <code>fuerFachbereich=…</code>: Methoden des Fachbereichs und
                  fachübergreifende, ohne ungeeignete; <code>fachbereich=a,b</code>: streng nur diese Fachbereiche. Dazu{' '}
                  <code>eintragsart</code> (methode, hilfe), <code>raum</code> (Raumtyp deckt den Bedarf), <code>raumbedarf</code>,{' '}
                  <code>ohneRaumbedarf</code>, <code>schriftbedarf</code>, <code>ohneSchrift</code> (lesen, schreiben),{' '}
                  <code>termine</code> sowie <code>zieltyp</code> (Kette: nur Methoden, die einen ihrer Schritte füllen können)
                  und <code>kettenschritt</code> (Schritt-ID dieser Kette, nur zusammen mit <code>zieltyp</code>). Blättern mit{' '}
                  <code>limit</code> (ab 1) und <code>offset</code> (ab 0); ohne <code>limit</code> kommen alle Treffer.{' '}
                  <code>anzahl</code> nennt alle Treffer, <code>angezeigt</code> die gelieferten. Ein unbekannter Parameter,
                  ein unbekannter Code oder eine unlesbare Zahl ergibt HTTP 400 mit <code>fehler</code> und <code>erlaubt</code>
                </td>
              </tr>
              <tr>
                <td><code>GET /api/v1/methods/:kennung</code></td>
                <td>Einzelne Methode; frühere Kennungen führen zur aktuellen Methode</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/adapt</code></td>
                <td>
                  Anpassung an Lerngruppen: je Phase und Teilgruppe passt, Hilfe oder Tausch mit <code>beleg</code> und{' '}
                  <code>abbau</code>, <code>gesperrt</code>, <code>regelmeldungen</code>, dazu UDL-Basis, Zielkonflikte,{' '}
                  <code>teilgruppenMethoden</code> und <code>zusatzphasen</code> (Gruppe mit <code>id: "regel"</code> = Regelgruppe)
                </td>
              </tr>
              <tr>
                <td><code>GET /api/v1/differentiation/meta</code></td>
                <td>Lernvoraussetzungs-Merkmale, Schnellprofile, Personas und Handlungsebenen</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/match</code> (Alias: <code>POST /zuordnung</code>)</td>
                <td>Zuordnung in fünf Stufen (Freitext oder strukturiertes Schema) mit <code>pflichtangaben</code>, <code>regelmeldungen</code> und <code>begleitstrang</code>; <code>fach</code> ist das erkannte Fach als Objekt, der gelesene Fachname steht in <code>erkanntesFach</code>, das Thema in <code>erkanntesThema</code></td>
              </tr>
              <tr>
                <td><code>POST /api/v1/validate</code></td>
                <td>
                  Prüfung eines Arrangements gegen R-00..R-12. Mit <code>{'{ arrangement, situation }'}</code> (Felder der Anfrage
                  wie bei <code>/match</code>, z. B. dessen <code>kriterien</code>) zusätzlich <code>regelmeldungen</code> in derselben
                  Form wie bei <code>/match</code> und <code>/plan</code>: die Passungsregeln für die Methoden dieses Ablaufs, auch
                  nach einer Änderung von Hand, dazu die Meldungen der Lage (Passungsregeln der Situation, Sicherheitshinweis,
                  Begleitziel ohne Termine); ein leeres Feld gilt als nicht angegeben. Das Ergebnis von R-00..R-12 bleibt gleich
                </td>
              </tr>
              <tr>
                <td><code>POST /api/v1/replacements</code></td>
                <td>Ersatzkandidaten für einen Knotenpfad: nur Methoden, Bedarf in der Situation (<code>raum</code>, <code>ohneSchrift</code>, <code>termine</code>), Wissensart des Kettenschritts; <code>ausgeschlossen</code> nennt bis zu 20 übrige Methoden, <code>ausgeschlossenGesamt</code> ihre Zahl</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/assistant/translate</code></td>
                <td>Hybrid LLM Freitext → Schema (mit automatischem Regel-Fallback &amp; LRU-Cache)</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/assistant/elaborate</code></td>
                <td>Entwurf mit den sieben Kernfeldern (Begriffe des Planungsprofils), Verlaufstabelle und ausformulierter Entwurf unter 4 Leitplanken; <code>regelmeldungen</code> des Plans stehen mit Regel, Wirkung und Grundlage unter Reflexion</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/assistant/differentiate</code></td>
                <td>KI-Verfeinerung der Binnendifferenzierungsmatrix für alle Phasen</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/assistant/material</code></td>
                <td>KI-Materialgenerator (Arbeitsblatt, Quiz, Checkliste, Karten)</td>
              </tr>
              <tr>
                <td><code>POST /api/v1/oer/wlo-search</code></td>
                <td>
                  Live-OER-Suche auf WirLernenOnline Prod (<code>redaktion.openeduhub.net</code>); Treffer im Kachel-Format
                  und mit den bisherigen Feldern. Filter: <code>fach</code>, sonst <code>fachbereich</code> (alle OEH-Fächer
                  des Bereichs), dazu <code>bildungsstufe</code> und <code>inhaltstyp</code>
                </td>
              </tr>
              <tr>
                <td><code>GET /api/v1/openapi</code></td>
                <td>
                  OpenAPI-Teilbeschreibung von <code>/api/v1</code>: WLO-Suche, Kachel-Schema <code>WloKachel</code>, Block{' '}
                  <code>WloPlanBlock</code> und Parameter <code>wlo</code> von <code>/plan</code>
                </td>
              </tr>
              <tr>
                <td><code>POST /api/v1/differentiation/score</code></td>
                <td>Deterministische Binnendifferenzierungsmatrix (115 Ausprägungen × 172 Maßnahmen, je Zelle −2..+2 Punkte, normalisiert −100..+100 %)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <pre>{`curl -s -X POST ${origin}/api/v1/plan \\
  -H "Content-Type: application/json" \\
  -d '{"text":"Kooperatives Lernen 2 x 45 Minuten Klasse 7 mit DaZ-Kindern zum Thema Nachhaltigkeit"}'`}</pre>
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 14 }}>
          <span className="muted">Eigene KI-Anbindung direkt in der App nutzen:</span>
          <button type="button" className="btn btn-sm" onClick={() => setLlmSettingsOpen(true)}>
            ⚙ KI-Einstellungen öffnen
          </button>
          <InfoKnopf thema="Eigene KI-Anbindung" rechts>
            {KI_ANBINDUNG_INFO}
          </InfoKnopf>
        </div>
      </section>

      <section className="card" style={{ padding: 18, marginTop: 24 }} aria-label="WLO-Inhalte im Kachel-Format">
        <h3>WLO-Inhalte im Kachel-Format</h3>
        <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
          Jeder Treffer von WirLernenOnline – aus <code>POST /api/v1/oer/wlo-search</code>, <code>search_wlo_oer</code> und
          je Phase eines Plans – trägt dieselben Felder für eine Kachelanzeige: <code>id</code>, <code>titel</code>,{' '}
          <code>beschreibung</code> (ohne HTML, höchstens 400 Zeichen), <code>vorschaubild</code> (https-Link),{' '}
          <code>schlagworte</code>, <code>inhaltstyp</code>, <code>fach</code>, <code>bildungsstufe</code>,{' '}
          <code>lizenz</code> (z. B. „CC BY-SA 4.0“), <code>wwwurl</code> und <code>quelle</code>. Fehlt ein Wert in WLO,
          steht <code>null</code> bzw. eine leere Liste. Jede Antwort nennt einmal die <code>einordnung</code>: „Treffer der
          WLO-Suche zu Thema, Fach und Bildungsstufe; nicht fachlich auf die Methode geprüft.“
        </p>
        <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
          <code>POST /api/v1/plan</code> und <code>build_scenario_plan</code> nehmen dafür den freiwilligen Parameter{' '}
          <code>wlo</code> an (Voreinstellung aus): <code>true</code> oder <code>{'{ "proPhase": n }'}</code> (Voreinstellung 3,
          höchstens 6). Dann trägt jede Zeile von <code>methodenDetails</code> das Feld <code>wloTreffer</code>, gesucht mit
          Thema, Fach und Bildungsstufe des Plans und einem Inhaltstyp nach der Funktion der Phase; der Block{' '}
          <code>wlo</code> nennt die <code>suchangaben</code>. Ist WLO nicht erreichbar oder zu langsam, kommt der Plan
          trotzdem, mit <code>wlo.fehler</code> statt Treffern. Die Binnendifferenzierung bleibt davon unberührt und
          eigenständig nutzbar (<code>score_differentiation_matrix</code>, <code>adapt_scenario</code>,{' '}
          <code>list_differentiation_options</code>, <code>fmt3_check_differentiation</code>).
        </p>
        <pre aria-label="Beispiel WLO-Inhalte je Phase">{`curl -s -X POST ${origin}/api/v1/plan \\
  -H "Content-Type: application/json" \\
  -d '{"text":"Mathematik Klasse 6, Bruchrechnung, 45 Minuten","umfang":"kompakt","wlo":{"proPhase":2}}'

# Auszug der Antwort
"methodenDetails": [{ "phase": "Konzept generieren oder darbieten und sichern", "kennung": "sos-modell",
  "wloTreffer": [{
    "id": "5b1d0c2e-1f4a-4c55-9a51-3e0f6f7c2a10",
    "titel": "Brüche addieren und subtrahieren",
    "beschreibung": "Arbeitsblatt mit Aufgaben zum Addieren und Subtrahieren von Brüchen, mit Lösungen.",
    "vorschaubild": "https://redaktion.openeduhub.net/edu-sharing/preview?nodeId=5b1d0c2e-…",
    "schlagworte": ["Bruchrechnung", "Addition"],
    "inhaltstyp": "Arbeitsblatt",
    "fach": ["Mathematik"],
    "bildungsstufe": ["Sekundarstufe I"],
    "lizenz": "CC BY-SA 4.0",
    "wwwurl": "https://example.org/brueche-addieren",
    "quelle": "WirLernenOnline"
  }] }],
"wlo": { "quelle": "WirLernenOnline", "einordnung": "Treffer der WLO-Suche …",
  "suchangaben": { "suchbegriff": "Bruchrechnung", "fach": "Mathematik", "bildungsstufe": "sek1", "proPhase": 2 } }`}</pre>
      </section>

      <section className="card" style={{ padding: 18, marginTop: 24 }}>
        <h3>Neue Felder der FMT 2.0</h3>
        <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
          Die Anfragefelder gelten gleich für <code>POST /api/v1/plan</code>, <code>POST /api/v1/match</code> und die
          MCP-Tools <code>match_scenario</code> und <code>build_scenario_plan</code>; die vollständige Liste mit Werten
          liefert <code>GET /api/v1/fields</code>. Alte Aufrufe
          laufen weiter: <code>lernort</code> gilt als <code>raum</code>, die sechs alten Codes in <code>zielart</code> und der
          Raumtyp <code>fachraum</code> bleiben gültig.
        </p>
        <div className="scroll">
          <table aria-label="Neue Felder der FMT 2.0">
            <thead>
              <tr>
                <th>Feld</th>
                <th>Wo</th>
                <th>Bedeutung</th>
              </tr>
            </thead>
            <tbody>
              {FMT2_FELDER.map(([feld, wo, text]) => (
                <tr key={feld}>
                  <td>
                    <code>{feld}</code>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{wo}</td>
                  <td>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4 style={{ marginTop: 18 }}>Weitere Anfragefelder</h4>
        <div className="scroll">
          <table aria-label="Weitere Anfragefelder der FMT 2.0">
            <thead>
              <tr>
                <th>Feld</th>
                <th>Bedeutung</th>
              </tr>
            </thead>
            <tbody>
              {FMT2_ANFRAGEFELDER.map(([feld, text]) => (
                <tr key={feld}>
                  <td>
                    <code>{feld}</code>
                  </td>
                  <td>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4 style={{ marginTop: 18 }}>Neue Felder einer Methode</h4>
        <div className="scroll">
          <table aria-label="Neue Felder einer Methode">
            <thead>
              <tr>
                <th>Feld</th>
                <th>Bedeutung</th>
              </tr>
            </thead>
            <tbody>
              {FMT2_METHODENFELDER.map(([feld, text]) => (
                <tr key={feld}>
                  <td>
                    <code>{feld}</code>
                  </td>
                  <td>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 15, marginTop: 12 }}>
          <strong>Beispielanfrage:</strong>
        </p>
        <pre aria-label="Beispielanfrage FMT 2.0">{`curl -s -X POST ${origin}/api/v1/plan \\
  -H "Content-Type: application/json" \\
  -d '${FMT2_ANFRAGE}'`}</pre>
        <p style={{ fontSize: 15, marginTop: 12 }}>
          <strong>Auszug der Antwort</strong> (gekürzt):
        </p>
        <pre aria-label="Auszug der Antwort">{FMT2_ANTWORT}</pre>
      </section>

      <section className="card" style={{ padding: 18, marginTop: 24 }}>
        <h3>Was die KI beim Nutzer erfragen soll</h3>
        <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
          Der MCP-Server gibt einer aufrufenden KI diese Hinweise mit (<code>instructions</code>). Sie gelten genauso für
          einen Aufruf über REST: Fehlt eine Pflichtangabe, nennt die Antwort sie unter <code>pflichtangaben.fehlt</code>,
          und was angenommen wurde, steht unter <code>pflichtangaben.angenommen</code>.
        </p>
        <pre aria-label="Hinweise des MCP-Servers" style={{ whiteSpace: 'pre-wrap' }}>
          {MCP_HINWEISE}
        </pre>
      </section>

      <section className="card" style={{ padding: 18, marginTop: 24 }}>
        <h3>Linked Data, SKOS &amp; JSON-LD (CC BY 4.0)</h3>
        <p style={{ fontSize: 15 }}>
          Kanonische <code>w3id.org/fmt/</code>-Pfade (<code>/baustein/:kennung</code>, <code>/vocab/:scheme/</code>,{' '}
          <code>/ns</code>) unterstützen <code>Accept</code>-Content-Negotiation (<code>application/ld+json</code>,{' '}
          <code>text/turtle</code>, <code>text/html</code>).
        </p>
        <ul className="chips">
          <li><a className="btn btn-sm" href="/bausteine/katalog.jsonld" target="_blank" rel="noreferrer">katalog.jsonld</a></li>
          <li><a className="btn btn-sm" href="/context.jsonld" target="_blank" rel="noreferrer">context.jsonld</a></li>
          <li><a className="btn btn-sm" href="/ontologie.ttl" target="_blank" rel="noreferrer">ontologie.ttl</a></li>
          <li><a className="btn btn-sm" href="/vocabs/lernfunktion.ttl" target="_blank" rel="noreferrer">vocabs/lernfunktion.ttl</a></li>
          <li><a className="btn btn-sm" href="/vocabs/ansatz.ttl" target="_blank" rel="noreferrer">vocabs/ansatz.ttl</a></li>
          <li><a className="btn btn-sm" href="/schema/fmt.schema.json" target="_blank" rel="noreferrer">fmt.schema.json</a></li>
          <li><a className="btn btn-sm" href="/schema/anfrage.schema.json" target="_blank" rel="noreferrer">anfrage.schema.json</a></li>
        </ul>
      </section>
    </div>
  );
}
