/** Zusageklasse als Punkt und Wort (Paket 7); die Form des Punkts unterscheidet die Klassen auch ohne Farbe. */
const ART: Record<string, string> = {
  gestützt: 'gestuetzt',
  'gestützt mit Vorbehalt': 'gestuetzt',
  'zu klären': 'klaeren',
  Idee: 'idee',
  Konflikt: 'konflikt'
};

export function KlassenMarke({ klasse, label }: { klasse: string; label: string }) {
  return (
    <span className={`bk-klasse bk-klasse--${ART[klasse] ?? 'idee'}`}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}
