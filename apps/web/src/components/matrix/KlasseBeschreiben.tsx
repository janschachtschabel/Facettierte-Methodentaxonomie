import { frageNachUnterschied, leseDifferenzierung, teilgruppenAusText, WUNSCH_LABEL, wunschAusText, type AdaptGroupInput, type GeleseneMerkmale, type Wunsch } from '@fmt/core';

/** Eine gelesene Teilgruppe oder ein Vorschlag aus der Rückfrage, wie die Matrix sie braucht. */
export type GruppeAusText = Pick<AdaptGroupInput, 'id' | 'label' | 'count' | 'personaId' | 'selectedValues' | 'genannt' | 'beleg'>;

/**
 * Die Klasse in eigenen Worten beschreiben, wie im Baukasten (Schritt Vorhaben und Teilgruppen): Teilgruppen mit
 * Anzahl und Textstelle, eine Rückfrage bei „heterogen“ ohne nähere Angabe, Hinweise zu Ziel, Lernstand und Wünschen.
 * Ein Klick zeigt die Lernvoraussetzungen einer Gruppe in der Matrix; nichts wird von selbst übernommen.
 */
export function KlasseBeschreiben({
  text,
  onText,
  gezeigt,
  onAnsehen,
  onUebernehmen,
  gelesen
}: {
  text: string;
  onText: (t: string) => void;
  /** Kennung der Gruppe, deren Werte gerade die Auswahl sind. */
  gezeigt: string | null;
  onAnsehen: (g: GruppeAusText) => void;
  onUebernehmen: (gruppen: GruppeAusText[]) => void;
  /** Lesung des Stundenlesers zum Text vom Server, wie im Baukasten; fehlt ohne Server. */
  gelesen?: GeleseneMerkmale;
}) {
  const leer = !text.trim();
  const gruppen = leer ? [] : teilgruppenAusText(text);
  const frage = leer ? null : frageNachUnterschied(text, gelesen);
  const angaben = leer ? null : leseDifferenzierung(text, gelesen);
  const wunsch = leer ? undefined : wunschAusText(text, gelesen);
  const namen = (w: readonly Wunsch[]) => w.map((x) => WUNSCH_LABEL[x]).join(', ');
  const hinweise = [
    angaben?.ziel?.wert === 'zieldifferent' &&
      'Du nennst ein eigenes Lernziel für einen Teil der Klasse. Das setzt eine amtliche Feststellung voraus; Ziel und Aufgabe dieser Gruppe legst du selbst fest.',
    angaben?.grundlage?.wert === 'unbekannt' && 'Du kennst den Lernstand noch nicht. Plane am Anfang eine kurze Standortbestimmung ein, bevor du Teilgruppen festlegst.',
    wunsch?.gewuenscht.length && `Du wünschst dir: ${namen(wunsch.gewuenscht)}. Im Baukasten stehen diese Hilfen vorn, wo sie zur Teilgruppe und zur Methode passen.`,
    wunsch?.ausgeschlossen.length && `Das möchtest du nicht: ${namen(wunsch.ausgeschlossen)}. Das schlägt auch der Reiter „In einer Methode“ nicht vor.`
  ].filter((h): h is string => Boolean(h));
  const nichts = !leer && !gruppen.length && !frage && !hinweise.length;

  return (
    <section className="mx-klasse" aria-labelledby="mx-klasse-titel">
      <h2 id="mx-klasse-titel" className="mx-klasse-titel">
        Klasse beschreiben
      </h2>
      <label className="mx-klasse-feld">
        <span>Deine Klasse in eigenen Worten</span>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => onText(e.target.value)}
          placeholder="z. B. 26 Lernende, davon 4 mit Deutsch als Zweitsprache; zwei arbeiten sehr schnell."
        />
      </label>
      {nichts && <p className="mx-klein">Der Text nennt keine Teilgruppe. Wähle sie unten in der Matrix.</p>}
      {(gruppen.length > 0 || frage || hinweise.length > 0) && (
        <section className="mx-klasse-text" aria-label="Aus deinem Text">
          {gruppen.length > 0 && (
            <>
              <ul className="mx-klasse-gruppen">
                {gruppen.map((g) => (
                  <li key={g.id}>
                    <span>
                      <strong>{g.label}</strong>
                      {g.count ? ` (${g.count})` : ''}
                      {g.beleg && <span className="muted"> „{g.beleg}“</span>}
                    </span>
                    <button type="button" className="mx-link" aria-pressed={gezeigt === g.id} onClick={() => onAnsehen(g)} aria-label={`${g.label} ansehen`}>
                      {gezeigt === g.id ? 'Wird gezeigt' : 'In der Matrix ansehen'}
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="mx-knopf mx-knopf--haupt" onClick={() => onUebernehmen(gruppen)}>
                Erkannte Teilgruppen in den Baukasten übernehmen
              </button>
            </>
          )}
          {frage && (
            <>
              <p>
                Du schreibst „{frage.beleg}“.{' '}
                {frage.art === 'wunsch'
                  ? 'Für wen ist das gedacht? Wähle, was zutrifft; die Matrix zeigt dann die Maßnahmen dazu.'
                  : 'Worin unterscheiden sich die Lernenden bei diesem Thema am stärksten? Wähle, was zutrifft; die Matrix zeigt dann die Maßnahmen dazu.'}
              </p>
              <div className="bk-tg-frage" role="group" aria-label="Unterschiede in der Klasse">
                {frage.vorschlaege.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`diff-chip-toggle ${gezeigt === v.id ? 'is-active' : ''}`}
                    aria-pressed={gezeigt === v.id}
                    onClick={() => onAnsehen(v)}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </>
          )}
          {hinweise.map((h) => (
            <p key={h}>{h}</p>
          ))}
        </section>
      )}
    </section>
  );
}
