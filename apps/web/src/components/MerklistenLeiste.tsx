import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { istHilfe } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { useMerkliste } from '../data/merkliste.js';
import '../styles/merkliste.css';

/** Nur auf den Katalogseiten und in der Methodenansicht. */
const imKatalog = (pfad: string) => pfad.startsWith('/katalog') || pfad.startsWith('/methoden/');

/** Klebt unten am Katalog, sobald mindestens eine Methode gemerkt ist: vergleichen, in den Baukasten übernehmen oder leeren. */
export function MerklistenLeiste() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { blocksById, queueBlockForPlanner } = useCatalog();
  const { kennungen, leeren } = useMerkliste();
  const [wahl, setWahl] = useState<[string, string] | null>(null);
  if (!imKatalog(pathname) || !kennungen.length) return null;

  const name = (k: string) => blocksById.get(k)?.name ?? k;
  // Die Auswahl gilt nur, solange beide Methoden noch gemerkt sind; sonst die ersten beiden.
  const [a, b] = wahl && wahl.every((k) => kennungen.includes(k)) ? wahl : [kennungen[0], kennungen[1]];
  const vergleichbar = kennungen.length >= 2 && a !== b;
  const ersteMethode = kennungen.find((k) => {
    const x = blocksById.get(k);
    return x && !istHilfe(x);
  });

  const auswahl = (label: string, wert: string, setze: (k: string) => void) => (
    <label className="merkliste-wahl">
      <span className="merkliste-wahl-label">{label}</span>
      <select value={wert} onChange={(e) => setze(e.target.value)} data-katalogtext>
        {kennungen.map((k) => (
          <option key={k} value={k}>
            {name(k)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="merkliste" aria-label="Merkliste">
      <div className="merkliste-text">
        <strong>{kennungen.length} gemerkt</strong>
        {kennungen.length <= 3 && (
          <span className="merkliste-namen" data-katalogtext>
            {kennungen.map(name).join(' · ')}
          </span>
        )}
      </div>
      {kennungen.length > 2 && (
        <>
          {auswahl('Erste Methode', a, (k) => setWahl([k, b]))}
          {auswahl('Zweite Methode', b, (k) => setWahl([a, k]))}
        </>
      )}
      <div className="merkliste-aktionen">
        <button
          type="button"
          className="btn btn-sm"
          disabled={!vergleichbar}
          title={kennungen.length < 2 ? 'Merke dir eine zweite Methode, um zu vergleichen.' : undefined}
          onClick={() => navigate(`/vergleich?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`)}
        >
          Vergleichen
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={!ersteMethode}
          onClick={() => {
            if (!ersteMethode) return;
            queueBlockForPlanner(ersteMethode);
            navigate('/');
          }}
        >
          Im Baukasten verwenden
        </button>
        <button type="button" className="btn btn-sm" onClick={leeren}>
          Leeren
        </button>
      </div>
    </section>
  );
}
