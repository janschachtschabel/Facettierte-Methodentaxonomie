import { fmt4 } from '@fmt/core';

const PFLEGE_TEXT: Record<string, string> = {
  gepflegt: 'gepflegt',
  abgeleitet: 'abgeleitet',
  zusammengelegt: 'zusammengelegt',
  kennzeichen: 'Kennzeichen'
};

/**
 * Systematik-Abschnitt „Wie Facetten gepflegt und geprüft werden“ (Literaturprüfung 11.12.2026): Pflege je Facette,
 * Herkunftsvermerk, Konsistenzregeln, Potenzial je Schritt.
 */
export function PflegeAbschnitt({ facetten }: { facetten: readonly fmt4.BuendelFacette[] }) {
  const zahl = (p: string) => facetten.filter((f) => (f.pflege ?? 'gepflegt') === p).length;
  const sonder = facetten.filter((f) => f.pflege && f.pflege !== 'gepflegt');
  return (
    <>
      <p className="suchkern-text">
        Jede Eigenschaft wird genau einmal gepflegt. Von {facetten.length} Methodenfacetten sind {zahl('gepflegt')} gepflegt, {zahl('abgeleitet')}{' '}
        abgeleitet, {zahl('zusammengelegt')} zusammengelegt und {zahl('kennzeichen')} Kennzeichen. Abgeleitete und zusammengelegte Facetten bleiben
        sichtbar und im Export, weil sie in Deutschland gebräuchlich sind (etwa Anforderungsbereiche der KMK); eine Prüfregel hält sie im Einklang mit
        der führenden Facette.
      </p>
      <div className="scroll">
        <table aria-label="Facetten, die nicht frei gepflegt werden" style={{ fontSize: 14 }}>
          <thead>
            <tr>
              <th scope="col">Facette</th>
              <th scope="col">Pflege</th>
              <th scope="col">Regel</th>
            </tr>
          </thead>
          <tbody>
            {sonder.map((f) => (
              <tr key={f.id}>
                <td>{f.label}</td>
                <td>{PFLEGE_TEXT[f.pflege!] ?? f.pflege}</td>
                <td>{f.pflege_regel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Herkunft jeder Aussage</h3>
      <p className="suchkern-text">
        Jede Aussage trägt einen Herkunftsvermerk mit fester Kennung. Er wird nicht von Hand geführt, sondern aus Quelle und Prüfstand
        abgeleitet. Er sagt, ob eine KI die Aussage erfasst hat, eine Person sie kuratiert hat, eine Regel sie abgeleitet hat oder ob sie nach einer
        modellgestützten Durchsicht gesetzt wurde. Eine eigene Fundstelle tragen nur wenige Aussagen.
      </p>
      <ul className="suchkern-text" aria-label="Herkunftsgruppen">
        {Object.entries(fmt4.HERKUNFT_GRUPPEN)
          .filter(([id]) => id !== 'unbekannt')
          .map(([id, g]) => (
            <li key={id}>
              <strong>{g.label}:</strong> {g.erlaeuterung}
            </li>
          ))}
      </ul>
      <h3>Prüfregeln</h3>
      <p className="suchkern-text">
        Eine Konsistenzprüfung läuft bei jedem Testlauf. Fehler halten die Prüfung an, Hinweise zeigen Pflegebedarf: aktive Ablaufmuster brauchen
        Zielart und Nachweisschritt; abgeleitete Facetten dürfen der führenden nicht widersprechen; Reichweite und Handlungsebene, Engagement und
        Schritte, Denkstufe, Tun und Nachweisform sollen zusammenpassen (Constructive Alignment nach Biggs).
      </p>
      <h3>Was ein Schritt anregen kann</h3>
      <p className="suchkern-text">
        Lernfunktion und Engagement beschreiben ein Potenzial, keine Wirkung. Je Ablaufschritt leitet die Datenbank aus den Lernhandlungen ab, ob
        Lernende aufnehmen, selbst tun, eigenes erzeugen oder gemeinsam erzeugen (nach Chi &amp; Wylie). Ob das im Unterricht eintritt, hängt von
        der Umsetzung ab; die Methodenseite zeigt es deshalb als „kann anregen“.
      </p>
    </>
  );
}
