import { useState } from 'react';
import type { fmt4 } from '@fmt/core';
import { AUSSAGEART_KLARTEXT, ROLLE_KLARTEXT, WERTTYP_KLARTEXT } from './klartext.js';

/** Tabelle aller Methodenfacetten mit Suche und Filter nach W-Feld; darunter die Szenariofacetten. */
export function FacettenTabelle({ buendel }: { buendel: fmt4.ProfilBuendel }) {
  const [suche, setSuche] = useState('');
  const [wFeld, setWFeld] = useState('');
  const wName = new Map(buendel.wFelder.map((w) => [w.id, w.name]));
  const q = suche.trim().toLowerCase();
  const zeilen = buendel.facetten.filter(
    (f) => (!wFeld || f.w_felder.includes(wFeld)) && (!q || `${f.label} ${f.id} ${f.definition ?? ''}`.toLowerCase().includes(q))
  );
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end', marginBottom: 8 }}>
        <label>
          Facetten durchsuchen
          <input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="z. B. Gruppengröße" style={{ display: 'block' }} />
        </label>
        <label>
          W-Feld
          <select value={wFeld} onChange={(e) => setWFeld(e.target.value)} style={{ display: 'block' }}>
            <option value="">alle</option>
            {buendel.wFelder.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <span className="muted" role="status">
          {zeilen.length} von {buendel.facetten.length} Facetten
        </span>
      </div>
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
            {zeilen.map((f) => (
              <tr key={f.id} data-testid={`facette-${f.id}`}>
                <td>
                  <strong data-daten>{f.label}</strong>
                  <div>
                    <code style={{ fontSize: 12.5 }}>{f.id}</code>
                  </div>
                </td>
                <td>{f.w_felder.map((w) => wName.get(w) ?? w).join(', ')}</td>
                <td>{f.aussageart ? AUSSAGEART_KLARTEXT[f.aussageart] ?? f.aussageart : '–'}</td>
                <td>{f.rolle ? ROLLE_KLARTEXT[f.rolle] ?? f.rolle : '–'}</td>
                <td>{f.werttyp ? WERTTYP_KLARTEXT[f.werttyp] ?? f.werttyp : '–'}</td>
                <td data-daten style={{ fontSize: 14 }}>
                  {f.definition ?? ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>{buendel.szenarioFacetten.length} Szenariofacetten</h3>
      <p style={{ maxWidth: 'var(--prosa)' }}>
        Sie beschreiben die Anfrage, nicht die Methode, etwa die Bildungsstufe oder die verfügbare Zeit, und stehen deshalb in
        keinem Methodenprofil.
      </p>
      <ul aria-label="Szenariofacetten" style={{ maxWidth: 'var(--prosa)' }}>
        {buendel.szenarioFacetten.map((f) => (
          <li key={f.id}>
            <span data-daten>{f.label}</span> <code style={{ fontSize: 12.5 }}>{f.id}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}
