/** Ein gestapelter Balken mit Legende für eine Kachel: Anteile einer Gesamtzahl, jede Farbe mit Bedeutung. */
export function Anteilsbalken({ titel, teile }: { titel: string; teile: Array<{ label: string; anzahl: number; klasse: string }> }) {
  const summe = teile.reduce((s, t) => s + t.anzahl, 0);
  if (summe === 0) return null;
  return (
    <span className="anteil" title={titel}>
      <span className="anteil-balken" role="img" aria-label={teile.map((t) => `${t.anzahl} ${t.label}`).join(', ')}>
        {teile.map((t) =>
          t.anzahl > 0 ? <span key={t.label} className={`anteil-teil anteil-${t.klasse}`} style={{ flexGrow: t.anzahl }} /> : null
        )}
      </span>
      <span className="anteil-legende" aria-hidden="true">
        {teile.map((t) => (
          <span key={t.label}>
            <span className={`anteil-punkt anteil-${t.klasse}`} />
            {t.anzahl} {t.label}
          </span>
        ))}
      </span>
    </span>
  );
}
