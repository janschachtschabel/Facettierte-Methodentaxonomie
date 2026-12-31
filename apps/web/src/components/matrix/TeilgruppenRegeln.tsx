import type { CatalogBundle } from '@fmt/core';
import { useCatalog } from '../../data/CatalogContext.js';
import { TEILGRUPPE_NAME } from '../../data/teilgruppenNamen.js';
import { useDetailPanel } from '../../data/useDetailPanel.js';
import { ArtSymbol } from '../ArtSymbol.js';
import { Kachel, KachelListe } from '../Kachel.js';
import { KeineTreffer, trifftSuche } from '../ArtSuche.js';
import { Seitenpanel } from '../Seitenpanel.js';
import { ElementMerkmale } from '../ElementMerkmale.js';
import { GRUNDLAGE_TEXT, grundlageKurz } from '../suchkern/systematik/Ablaufplanung.js';
import { auspraegungText } from './matrixRechnung.js';

const ANTWORT: Record<string, { marke: string; satz: string }> = {
  tausch: { marke: 'Tausch', satz: 'Die Teilgruppe arbeitet mit einer anderen Methode.' },
  hilfe: { marke: 'Hilfe', satz: 'Die Teilgruppe bleibt bei derselben Methode und bekommt eine Hilfe.' }
};

type Regel = CatalogBundle['teilgruppen']['merkmale'][number];
const name = (id: string) => TEILGRUPPE_NAME[id] ?? id;
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const werte = (r: Regel) => r.auspraegungen.map((a) => auspraegungText(a).ganz);
const merkmale = (r: Regel) => [...new Set(r.auspraegungen.map((a) => auspraegungText(a).merkmal))].join(', ');

/** Findet die Suche diese Regel? Name, Anpassung, Quelle und Lernvoraussetzungen zählen. */
export const passtRegel = (suche: string, r: Regel): boolean => trifftSuche(suche, name(r.id), r.wohin, r.quelle ?? '', werte(r).join(' '));

/** Die Regeln „Tausch oder Hilfe“ je Teilgruppe, die der Baukasten im Schritt Teilgruppen anwendet, als Kacheln. */
export function TeilgruppenRegeln({ suche }: { suche: string }) {
  const regeln = useCatalog().bundle?.teilgruppen.merkmale ?? [];
  const panel = useDetailPanel('regel');
  const treffer = regeln.filter((r) => passtRegel(suche, r));
  const gewaehlt = regeln.find((r) => r.id === panel.offen);
  return (
    <>
      {treffer.length === 0 && <KeineTreffer />}
      <KachelListe label="Teilgruppen-Regeln" schluessel={suche}>
        {treffer.map((r) => (
          <Kachel
            key={r.id}
            symbol={<ArtSymbol art="teilgruppen" />}
            titel={name(r.id)}
            marken={[{ text: ANTWORT[r.antwort]?.marke ?? r.antwort, art: 'dunkel' }]}
            neben={`Grundlage: ${grundlageKurz(r.grundlage)}`}
            satz={gross(r.wohin)}
            daten
            kasten={
              <span className="kachel-zweizeilig">
                Greift bei: <strong>{merkmale(r)}</strong>
              </span>
            }
            fuss={r.quelle ?? 'ohne eigene Quelle'}
            offen={r.id === panel.offen}
            steuert="teilgruppen-regel-details"
            onWaehle={() => panel.waehle(r.id)}
          />
        ))}
      </KachelListe>
      {gewaehlt && (
        <Seitenpanel id="teilgruppen-regel-details" titel={name(gewaehlt.id)} onSchliessen={panel.schliessen}>
          <p>{ANTWORT[gewaehlt.antwort]?.satz}</p>
          <dl className="panel-angaben">
            <dt>Anpassung</dt>
            <dd data-daten>{gross(gewaehlt.wohin)}</dd>
            <dt>Grundlage</dt>
            <dd>{GRUNDLAGE_TEXT[gewaehlt.grundlage] ?? gewaehlt.grundlage}</dd>
            {gewaehlt.quelle && (
              <>
                <dt>Quelle</dt>
                <dd data-daten>{gewaehlt.quelle}</dd>
              </>
            )}
          </dl>
          <h3>Greift bei diesen Lernvoraussetzungen</h3>
          <ul>
            {werte(gewaehlt).map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          {gewaehlt.auspraegungen.map((a) => (
            <ElementMerkmale key={a} element={`teilgruppe:${a}`} titel={`Merkmale: ${auspraegungText(a).ganz}`} />
          ))}
        </Seitenpanel>
      )}
    </>
  );
}
