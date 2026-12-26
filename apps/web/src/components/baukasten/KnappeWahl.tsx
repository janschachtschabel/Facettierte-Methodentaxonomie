interface Ablauf {
  id: string;
  label: string;
  gruende?: string[];
}

/** „Experimentieren (Frage – Planen – …)“ → „Experimentieren“ */
const kurz = (label: string) => label.replace(/ \(.*\)$/, '');

/** Zwei Abläufe liegen nach den Merkmalen fast gleichauf: nennt den zweiten mit seinen Gründen und schlägt ihn auf Klick vor. */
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
  if (!knapp || !zweite) return null;
  return (
    <div className="no-print" style={{ marginTop: 'var(--s5)' }} role="group" aria-label="Zweiter passender Ablauf">
      <p className="bk-measure">
        Die Wahl war knapp: Neben „{kurz(gewaehlt)}“ passt nach den Merkmalen auch <strong>„{kurz(zweite.label)}“</strong>.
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
