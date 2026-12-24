import type { fmt4 } from '@fmt/core';
import { AUSSAGEART_KLARTEXT, ROLLE_KLARTEXT, WERTTYP_KLARTEXT, definitionKlartext } from './klartext.js';

/** Facetten als Tabelle (zweite Ansicht neben den Kacheln). Mit `onFacette` öffnet der Name die Details mit den Werten. */
export function FacettenTabelle({
  buendel,
  facetten = buendel.facetten,
  onFacette
}: {
  buendel: fmt4.ProfilBuendel;
  facetten?: fmt4.ProfilBuendel['facetten'];
  onFacette?: (id: string) => void;
}) {
  const wName = new Map(buendel.wFelder.map((w) => [w.id, w.name]));
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="profil-facetten-tabelle" aria-label="Alle Facetten">
        <thead>
          <tr>
            <th>Facette</th>
            <th>W-Felder</th>
            <th>Aussageart</th>
            <th>Rolle</th>
            <th>Werttyp</th>
            <th>Definition</th>
          </tr>
        </thead>
        <tbody>
          {facetten.map((f) => (
            <tr key={f.id} data-testid={`facette-${f.id}`}>
              <td>
                {onFacette ? (
                  <button type="button" className="link-knopf" onClick={() => onFacette(f.id)} title="Definition und Werte zeigen">
                    <strong data-daten>{f.label}</strong>
                  </button>
                ) : (
                  <strong data-daten>{f.label}</strong>
                )}
                <div>
                  <code style={{ fontSize: 12.5 }}>{f.id}</code>
                </div>
              </td>
              <td>{f.w_felder.map((w) => wName.get(w) ?? w).join(', ')}</td>
              <td>{f.aussageart ? AUSSAGEART_KLARTEXT[f.aussageart] ?? f.aussageart : '–'}</td>
              <td>{f.rolle ? ROLLE_KLARTEXT[f.rolle] ?? f.rolle : '–'}</td>
              <td>{f.werttyp ? WERTTYP_KLARTEXT[f.werttyp] ?? f.werttyp : '–'}</td>
              <td data-daten style={{ fontSize: 14 }}>
                {definitionKlartext(f.definition)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
