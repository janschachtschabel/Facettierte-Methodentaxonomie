import { frageNachUnterschied, leseDifferenzierung, WUNSCH_LABEL, wunschAusText, type GeleseneMerkmale, type Wunsch } from '@fmt/core';
import { lerngruppeAus, type LearnerGroup } from '../planner/scenarioModel.js';

/**
 * Was der Text der Lehrkraft über Unterschiede in der Klasse sagt: gelesene Teilgruppen mit Textstelle, eine Rückfrage,
 * wenn er nur „heterogen“ sagt, und Hinweise zum Ziel. Von selbst wird hier nichts hinzugefügt. Mit `gelesen` (Lesung des
 * Stundenlesers vom Server) wie im Briefing für API und MCP: Art, Unterschiede und Lernstand liest dann der Leser.
 */
export function TeilgruppenAusText({
  text,
  groups,
  onHinzufuegen,
  gelesen: lesung
}: {
  text: string;
  groups: LearnerGroup[];
  onHinzufuegen: (g: LearnerGroup) => void;
  gelesen?: GeleseneMerkmale;
}) {
  const angaben = leseDifferenzierung(text, lesung);
  const frage = frageNachUnterschied(text, lesung);
  const wunsch = wunschAusText(text, lesung);
  const namen = (w: readonly Wunsch[]) => w.map((x) => WUNSCH_LABEL[x]).join(', ');
  const gelesen = groups.filter((g) => g.beleg && g.active);
  const hinweise = [
    angaben.ziel?.wert === 'zieldifferent' &&
      'Du nennst ein eigenes Lernziel für einen Teil der Klasse. Das setzt eine amtliche Feststellung voraus. Der Baukasten plant für alle dasselbe Ziel; Ziel und Aufgabe dieser Gruppe legst du selbst fest.',
    angaben.grundlage?.wert === 'unbekannt' && 'Du kennst den Lernstand noch nicht. Plane am Anfang eine kurze Standortbestimmung ein, bevor du Teilgruppen festlegst.',
    wunsch?.gewuenscht.length &&
      `Du wünschst dir: ${namen(wunsch.gewuenscht)}. Wo das zu einer Teilgruppe und zur Methode passt, steht vorn bei den Hilfen, was du genannt hast.`,
    wunsch?.ausgeschlossen.length && `Das möchtest du nicht: ${namen(wunsch.ausgeschlossen)}. Das schlägt der Baukasten nicht vor.`
  ].filter((h): h is string => Boolean(h));
  if (!gelesen.length && !frage && !hinweise.length) return null;

  return (
    <section className="bk-hinweis bk-tg-text" aria-labelledby="bk-tg-text-titel">
      <strong id="bk-tg-text-titel">Aus deinem Text</strong>
      {gelesen.length > 0 && (
        <ul>
          {gelesen.map((g) => (
            <li key={g.id}>
              {g.label}
              {g.count ? ` (${g.count})` : ''}: <span className="muted">„{g.beleg}“</span>
            </li>
          ))}
        </ul>
      )}
      {frage && (
        <>
          <p>
            Du schreibst „{frage.beleg}“.{' '}
            {frage.art === 'wunsch'
              ? 'Für wen ist das gedacht? Wähle, was zutrifft; erst dann steht es bei den Hilfen dieser Gruppe.'
              : 'Worin unterscheiden sich die Lernenden bei diesem Thema am stärksten? Wähle, was zutrifft; ohne Auswahl plant der Baukasten für alle gleich.'}
          </p>
          <div className="bk-tg-frage" role="group" aria-label="Unterschiede in der Klasse">
            {frage.vorschlaege.map((v) => {
              const gewaehlt = groups.some((g) => g.id === v.id && g.active);
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`diff-chip-toggle ${gewaehlt ? 'is-active' : ''}`}
                  aria-pressed={gewaehlt}
                  disabled={gewaehlt}
                  onClick={() => onHinzufuegen(lerngruppeAus(v))}
                >
                  <span aria-hidden="true">{gewaehlt ? '✓' : '+'}</span> {v.label}
                </button>
              );
            })}
          </div>
        </>
      )}
      {hinweise.map((h) => (
        <p key={h}>{h}</p>
      ))}
    </section>
  );
}
