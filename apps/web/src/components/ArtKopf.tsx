import { Link } from 'react-router-dom';
import type { KatalogArt } from '../data/katalogArten.js';
import '../styles/kacheln.css';

/** Kennzahlenzeile einer Art: Anzahl, dazu Prüfstand oder Zusatz („340 · 22 kuratiert“); „…“, solange die Daten laden. */
export function kennzahlen(art: KatalogArt): string {
  if (art.anzahl === null) return '…';
  if (art.einheit) return art.zusatz ? `${art.anzahl} ${art.einheit} · ${art.zusatz}` : `${art.anzahl} ${art.einheit}`;
  const dazu = art.geprueft ? `${art.geprueft.anzahl} kuratiert` : art.zusatz;
  return dazu ? `${art.anzahl} · ${dazu}` : String(art.anzahl);
}

/** Kopf einer Katalog-Art: Brotkrume, Titel, Satz und Kennzahlenzeile. */
export function ArtKopf({ art }: { art: KatalogArt }) {
  return (
    <div className="art-kopf" data-testid="art-kopf">
      <nav aria-label="Brotkrume" className="art-krume">
        <Link to="/katalog">Katalog</Link> › {art.titel}
      </nav>
      <h1>{art.titel}</h1>
      <p className="art-satz">{art.satz}</p>
      <p className="art-kennzahlen" data-testid="art-kennzahlen">
        {kennzahlen(art)}
      </p>
    </div>
  );
}
