import '../styles/katalog.css';

/** Umschalter „Kacheln / Tabelle“ rechts über den Treffern, auf jeder Katalogseite in derselben Form. */
export function AnsichtWahl({ tabelle, onTabelle }: { tabelle: boolean; onTabelle: (tabelle: boolean) => void }) {
  return (
    <ul className="kat-segment kat-ansicht" role="group" aria-label="Ansicht der Treffer">
      <li>
        <button type="button" aria-pressed={!tabelle} onClick={() => onTabelle(false)}>
          Kacheln
        </button>
      </li>
      <li>
        <button type="button" aria-pressed={tabelle} onClick={() => onTabelle(true)}>
          Tabelle
        </button>
      </li>
    </ul>
  );
}
