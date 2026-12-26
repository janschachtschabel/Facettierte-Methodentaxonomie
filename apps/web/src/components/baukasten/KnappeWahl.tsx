interface Ablauf {
  id: string;
  label: string;
  gruende?: string[];
  genannt?: boolean;
}

/** „Experimentieren (Frage – Planen – …)“ → „Experimentieren“ */
const kurz = (label: string) => label.replace(/ \(.*\)$/, '');

/**
 * Zweiter passender Ablauf, auf Klick vorgeschlagen: wenn zwei Abläufe nach den Merkmalen fast gleichauf liegen oder das
 * Sprachmodell direkt einen anderen nennt als den, den die Merkmale wählen.
 */
export function KnappeWahl({
  knapp,
  gewaehlt,
  weitere,
  onWaehle
}: {
  knapp?: boolean;
  gewaehlt: string;
  weitere: readonly Ablauf[];
  onWaehle: (id: string) => void;
}) {
  const zweite = weitere[0];
  if (!zweite || !(knapp || zweite.genannt)) return null;
  const name = <strong>„{kurz(zweite.label)}“</strong>;
  return (
    <div className="no-print" style={{ marginTop: 'var(--s5)' }} role="group" aria-label="Zweiter passender Ablauf">
      <p className="bk-measure">
        {!zweite.genannt ? (
          <>
            Die Wahl war knapp: Neben „{kurz(gewaehlt)}“ passt nach den Merkmalen auch {name}.
          </>
        ) : knapp ? (
          <>
            Die Wahl war knapp: Neben „{kurz(gewaehlt)}“ passt nach den Merkmalen auch {name}, und das Sprachmodell hält diesen Ablauf für passend.
          </>
        ) : (
          <>
            Vorgeschlagen ist „{kurz(gewaehlt)}“. Das Sprachmodell hält auch {name} für passend.
          </>
        )}
      </p>
      {zweite.gruende && zweite.gruende.length > 0 && <p className="bk-measure muted">Dafür sprechen: {zweite.gruende.join(', ')}.</p>}
      <div className="bk-aktionen">
        <button type="button" className="bk-btn bk-btn--klein" onClick={() => onWaehle(zweite.id)}>
          Ablauf „{kurz(zweite.label)}“ vorschlagen
        </button>
      </div>
    </div>
  );
}
