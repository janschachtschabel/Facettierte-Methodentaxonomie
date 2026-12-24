import { istHilfe, type fmt4 } from '@fmt/core';
import { Link } from 'react-router-dom';
import { ArtSymbol } from '../ArtSymbol.js';
import { Kachel, KachelListe } from '../Kachel.js';
import { useCatalog } from '../../data/CatalogContext.js';
import { useWerteAnzahl } from '../../data/vokabulare.js';
import { AUSSAGEART_KLARTEXT, ROLLE_KLARTEXT, WERTTYP_KLARTEXT, definitionKlartext } from './klartext.js';
import { FacettenWerte } from './FacettenWerte.js';

type Facette = fmt4.ProfilBuendel['facetten'][number];

/** Was Aussageart und Rolle bedeuten (Seitenpanel der Facette). */
const AUSSAGEART_ERKLAERT: Record<string, string> = {
  bauweise: 'sagt, wie die Methode gebaut ist',
  beitrag: 'sagt, was die Methode zum Lernen beiträgt',
  bedarf: 'sagt, was die Methode braucht',
  eignung: 'sagt, für wen oder wann sie passt',
  einordnung: 'ordnet die Methode im Katalog ein'
};
const ROLLE_ERKLAERT: Record<string, string> = {
  angebot: 'bietet etwas an und schließt nichts aus',
  bedingung: 'muss gegeben sein, damit die Methode durchführbar ist',
  hinweis: 'ordnet oder warnt und schließt nie aus'
};

/** An wie vielen Methoden (ohne Hilfen) die Facette eine aktive Aussage trägt. */
export function belegteMethoden(buendel: fmt4.ProfilBuendel, hilfen: ReadonlySet<string>): Map<string, number> {
  const je = new Map<string, number>();
  for (const m of buendel.methoden) {
    if (hilfen.has(m.kennung)) continue;
    for (const i of new Set(m.a.filter((x) => !(x[2] && x[2].v)).map((x) => x[0]))) {
      const id = buendel.facetten[i]?.id;
      if (id) je.set(id, (je.get(id) ?? 0) + 1);
    }
  }
  return je;
}

const wNamen = (buendel: fmt4.ProfilBuendel, f: Facette) => f.w_felder.map((w) => buendel.wFelder.find((x) => x.id === w)?.name ?? w).join(', ');

export function FacettenKacheln({ buendel, facetten, offen, onWaehle, schluessel }: { buendel: fmt4.ProfilBuendel; facetten: Facette[]; offen: string; onWaehle: (id: string) => void; schluessel: string }) {
  const werte = useWerteAnzahl();
  const { bundle } = useCatalog();
  const belegt = belegteMethoden(buendel, new Set((bundle?.bausteine ?? []).filter(istHilfe).map((b) => b.kennung)));
  return (
    <KachelListe label="Facetten" schluessel={schluessel}>
      {facetten.map((f) => {
        const n = werte?.get(f.id);
        const m = belegt.get(f.id) ?? 0;
        return (
          <Kachel
            key={f.id}
            symbol={<ArtSymbol art="facetten" />}
            titel={f.label}
            marken={[
              { text: (f.aussageart && AUSSAGEART_KLARTEXT[f.aussageart]) || 'Facette', art: 'dunkel' },
              ...(f.rolle ? [ROLLE_KLARTEXT[f.rolle] ?? f.rolle] : [])
            ]}
            neben={wNamen(buendel, f)}
            satz={definitionKlartext(f.definition)}
            daten
            kasten={
              <>
                <strong>{n ? `${n} ${n === 1 ? 'Wert' : 'Werte'}` : 'Ohne Vokabular'}</strong>
                <span>{WERTTYP_KLARTEXT[f.werttyp ?? ''] ?? 'Angabe'}</span>
              </>
            }
            fuss={m ? `an ${m} Methoden belegt` : 'noch ohne Aussage'}
            offen={f.id === offen}
            steuert="facette-details"
            onWaehle={() => onWaehle(f.id)}
          />
        );
      })}
    </KachelListe>
  );
}

/** Inhalt des Seitenpanels einer Facette: Definition, Bedeutung, W-Felder und alle Werte. */
export function FacettenDetails({ buendel, f }: { buendel: fmt4.ProfilBuendel; f: Facette }) {
  const n = useWerteAnzahl()?.get(f.id);
  return (
    <>
      <p data-daten>{definitionKlartext(f.definition)}</p>
      <dl className="panel-angaben">
        <dt>W-Felder</dt>
        <dd>
          {f.w_felder.map((w, i) => (
            <span key={w}>
              {i > 0 && ', '}
              <Link to={`/katalog/facetten?wfeld=${w}&facette=${encodeURIComponent(f.id)}`} replace>
                {buendel.wFelder.find((x) => x.id === w)?.name ?? w}
              </Link>
            </span>
          ))}
        </dd>
        {f.aussageart && (
          <>
            <dt>Aussageart</dt>
            <dd>
              {AUSSAGEART_KLARTEXT[f.aussageart] ?? f.aussageart}
              {AUSSAGEART_ERKLAERT[f.aussageart] && `: ${AUSSAGEART_ERKLAERT[f.aussageart]}`}
            </dd>
          </>
        )}
        {f.rolle && (
          <>
            <dt>Rolle</dt>
            <dd>
              {ROLLE_KLARTEXT[f.rolle] ?? f.rolle}
              {ROLLE_ERKLAERT[f.rolle] && `: ${ROLLE_ERKLAERT[f.rolle]}`}
            </dd>
          </>
        )}
        <dt>Kennung</dt>
        <dd>
          <code>{f.id}</code>
        </dd>
      </dl>
      {n ? (
        <>
          <h3>Werte</h3>
          <FacettenWerte id={f.id} label={f.label} anzahl={n} offenZuBeginn />
        </>
      ) : null}
    </>
  );
}
