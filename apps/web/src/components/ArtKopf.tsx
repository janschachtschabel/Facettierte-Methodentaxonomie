import { KATALOG_NAME } from '../appName.js';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { InfoKnopf } from './InfoKnopf.js';
import type { KatalogArt } from '../data/katalogArten.js';
import '../styles/kacheln.css';

/** Kennzahlenzeile einer Art: Anzahl, dazu Prüfstand oder Zusatz („340 · 22 kuratiert“); „…“, solange die Daten laden. */
export function kennzahlen(art: KatalogArt): string {
  if (art.anzahl === null) return '…';
  if (art.einheit) return art.zusatz ? `${art.anzahl} ${art.einheit} · ${art.zusatz}` : `${art.anzahl} ${art.einheit}`;
  const dazu = art.geprueft ? `${art.geprueft.anzahl} kuratiert` : art.zusatz;
  return dazu ? `${art.anzahl} · ${dazu}` : `${art.anzahl} Einträge`;
}

/**
 * Kopf einer Katalog-Art: Brotkrume, Titel, Satz und Kennzahlenzeile. Längere Erklärungen zur Seite stehen hinter dem
 * Info-Knopf neben dem Titel (`info`), damit die erste Kachelreihe nach oben rückt.
 */
export function ArtKopf({ art, info }: { art: KatalogArt; info?: ReactNode }) {
  return (
    <div className="art-kopf" data-testid="art-kopf">
      <nav aria-label="Brotkrume" className="art-krume">
        <Link to="/katalog">{KATALOG_NAME}</Link> › {art.titel}
      </nav>
      <div className="art-titelzeile">
        <h1>{art.titel}</h1>
        {info && (
          <InfoKnopf thema={`Über „${art.titel}“`} block>
            {info}
          </InfoKnopf>
        )}
      </div>
      <p className="art-satz">{art.satz}</p>
      <p className="art-kennzahlen" data-testid="art-kennzahlen">
        {kennzahlen(art)}
      </p>
    </div>
  );
}
