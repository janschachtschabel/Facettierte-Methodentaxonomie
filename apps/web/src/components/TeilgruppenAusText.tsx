import { frageNachUnterschied, leseDifferenzierung, type Differenzierungsform } from '@fmt/core';
import { lerngruppeAus, type LearnerGroup } from '../planner/scenarioModel.js';

const FORM: Record<Differenzierungsform, string> = {
  niveaus: 'Aufgaben in mehreren Niveaus',
  hilfen: 'Hilfekarten oder Satzhilfen',
  umfang: 'Zusatzaufgaben oder weniger Aufgaben',
  zeit: 'eigenes Tempo',
  wahl: 'Wahlaufgaben',
  gruppen: 'Fördergruppen oder Niveaugruppen',
  material: 'vereinfachtes Material'
};

/**
 * Was der Text der Lehrkraft über Unterschiede in der Klasse sagt: gelesene Teilgruppen mit Textstelle, eine Rückfrage,
 * wenn er nur „heterogen“ sagt, und Hinweise zum Ziel. Von selbst wird hier nichts hinzugefügt.
 */
export function TeilgruppenAusText({
  text,
  groups,
  onHinzufuegen
}: {
  text: string;
  groups: LearnerGroup[];
  onHinzufuegen: (g: LearnerGroup) => void;
}) {
  const angaben = leseDifferenzierung(text);
  const frage = frageNachUnterschied(text);
  const gelesen = groups.filter((g) => g.beleg && g.active);
  const hinweise = [
    angaben.ziel?.wert === 'zieldifferent' &&
      'Du nennst ein eigenes Lernziel für einen Teil der Klasse. Das setzt eine amtliche Feststellung voraus. Der Baukasten plant für alle dasselbe Ziel; Ziel und Aufgabe dieser Gruppe legst du selbst fest.',
    angaben.ziel?.wert === 'mindestziel' && 'Du nennst ein Mindestziel für alle. Die Hilfen halten daran fest, Vertiefung kommt nur dazu.',
    angaben.grundlage?.wert === 'unbekannt' && 'Du kennst den Lernstand noch nicht. Plane am Anfang eine kurze Standortbestimmung ein, bevor du Teilgruppen festlegst.',
    angaben.formen.length > 0 &&
      `Du nennst selbst schon: ${angaben.formen.map((f) => FORM[f.id]).join(', ')}. Nimm das bei den Vorschlägen unten mit; der Baukasten rechnet es noch nicht ein.`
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
            Du schreibst „{frage.beleg}“. Worin unterscheiden sich die Lernenden bei diesem Thema am stärksten? Wähle, was zutrifft; ohne
            Auswahl plant der Baukasten für alle gleich.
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
