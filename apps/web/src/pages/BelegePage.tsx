import { useId, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArtKopf } from '../components/ArtKopf.js';
import { ArtSuche, KeineTreffer, trifftSuche, type AktiverFilter } from '../components/ArtSuche.js';
import { Kachel, KachelListe } from '../components/Kachel.js';
import { EVIDENZGRAD_TEXT } from '../components/EvidenceBadge.js';
import { useCatalog } from '../data/CatalogContext.js';
import { useKatalogArt } from '../data/useKatalogArten.js';
import {
  BEZUEGE,
  BEZUG_TEXT,
  GRADE,
  QUELLTYPEN,
  QUELLTYP_TEXT,
  belegAussagen,
  belegQuellen,
  belegZahlen,
  type Bezug,
  type Grad,
  type Quelltyp
} from '../data/belege.js';
import { safeExternalUrl } from '../planner/safeUrl.js';
import '../styles/belege.css';

type Ansicht = 'aussagen' | 'quellen';
const MAX_METHODEN = 5;

const waehle = <T extends string>(erlaubt: readonly T[], wert: string | null): T | '' => (erlaubt.find((e) => e === wert) ?? '');

function Auswahl({ label, wert, onWert, optionen }: { label: string; wert: string; onWert: (s: string) => void; optionen: Array<[string, string]> }) {
  const id = useId();
  return (
    <div className="art-suche-filter">
      <label htmlFor={id} className="bk-lbl">
        {label}
      </label>
      <select id={id} className="bk-feld" value={wert} onChange={(e) => onWert(e.target.value)}>
        <option value="">alle</option>
        {optionen.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Katalog-Art „Quellen & Belege“: Evidenzaussagen und Quellen; Ansicht, Suche und Filter stehen in der Adresse. */
export function BelegePage() {
  const art = useKatalogArt('belege');
  const bundle = useCatalog().bundle;
  const [params, setParams] = useSearchParams();

  const ansicht: Ansicht = params.get('ansicht') === 'quellen' ? 'quellen' : 'aussagen';
  const text = params.get('text') ?? '';
  // Genau eine Methode (Kennung), etwa aus dem Prüfstand der Methodenseite; anders als die Suche ohne Treffer bei Namensgleichheit.
  const methode = params.get('methode') ?? '';
  const grad = waehle<Grad>(GRADE, params.get('grad'));
  const bezug = waehle<Bezug>(BEZUEGE, params.get('bezug'));
  const quelltyp = waehle<Quelltyp>(QUELLTYPEN, params.get('quelltyp'));

  const setze = (aenderung: Record<string, string>) => {
    const neu = new URLSearchParams(params);
    for (const [k, v] of Object.entries(aenderung)) {
      if (v) neu.set(k, v);
      else neu.delete(k);
    }
    setParams(neu, { replace: true });
  };

  if (!bundle) {
    return (
      <div className="page-section belege-seite">
        <ArtKopf art={art} />
        <p>Lade Belege …</p>
      </div>
    );
  }

  const z = belegZahlen(bundle);
  const alleAussagen = belegAussagen(bundle);
  const alleQuellen = belegQuellen(bundle);
  const aussagen = alleAussagen.filter(
    (a) => (!methode || a.kennung === methode) && (!grad || a.grad === grad) && (!bezug || a.bezug === bezug) && trifftSuche(text, a.methode, a.befund, a.quelle, a.geltung)
  );
  const quellen = alleQuellen.filter(
    (q) => (!methode || q.methoden.some((m) => m.kennung === methode)) && (!quelltyp || q.quelltyp === quelltyp) && trifftSuche(text, q.titel, q.methoden.map((m) => m.name).join(' '))
  );
  const methodenName = methode ? (alleAussagen.find((a) => a.kennung === methode)?.methode ?? alleQuellen.flatMap((q) => q.methoden).find((m) => m.kennung === methode)?.name ?? methode) : '';
  const aussageAnsicht = ansicht === 'aussagen';
  const treffer = aussageAnsicht ? aussagen.length : quellen.length;
  const anteil = z.nennungen ? Math.round((z.jeQuelltyp.wikipedia / z.nennungen) * 100) : 0;

  const knopf = (wert: Ansicht, beschriftung: string): ReactNode => (
    <li>
      <button type="button" aria-pressed={ansicht === wert} onClick={() => setze({ ansicht: wert === 'aussagen' ? '' : wert })}>
        {beschriftung}
      </button>
    </li>
  );
  const aktiv: AktiverFilter[] = [
    ...(methode ? [{ key: 'methode', text: `Methode: ${methodenName}`, weg: () => setze({ methode: '' }) }] : []),
    ...(aussageAnsicht && grad ? [{ key: 'grad', text: `Grad ${grad}`, weg: () => setze({ grad: '' }) }] : []),
    ...(aussageAnsicht && bezug ? [{ key: 'bezug', text: BEZUG_TEXT[bezug], weg: () => setze({ bezug: '' }) }] : []),
    ...(!aussageAnsicht && quelltyp ? [{ key: 'quelltyp', text: QUELLTYP_TEXT[quelltyp], weg: () => setze({ quelltyp: '' }) }] : [])
  ];

  return (
    <div className="page-section belege-seite">
      <ArtKopf
        art={art}
        info={
          <>
            <p>
              Die Grade A, B und C sind die heutige Einstufung im Katalog. Ein Prüfbericht schlägt vier Vertrauensstufen vor; sie stehen noch nicht in
              den Daten. Die Angaben sind fachlich ungeprüft und sagen nichts über die Wirkung im einzelnen Unterricht.
            </p>
            <ul>
              {GRADE.map((g) => (
                <li key={g}>{EVIDENZGRAD_TEXT[g]}</li>
              ))}
            </ul>
            <p data-testid="belege-wikipedia">
              {z.jeQuelltyp.wikipedia} von {z.nennungen} Quellenangaben nennen Wikipedia ({anteil} %).
            </p>
          </>
        }
      />
      <ArtSuche
        wert={text}
        onWert={(s) => setze({ text: s })}
        treffer={treffer}
        gesamt={aussageAnsicht ? z.aussagen : z.quellen}
        einheit={aussageAnsicht ? 'Evidenzaussagen' : 'Quellen'}
        platzhalter={aussageAnsicht ? 'z. B. Gruppenpuzzle, Feedback' : 'z. B. Hattie, Wikipedia'}
        segment={
          <ul className="kat-segment" role="group" aria-label="Ansicht">
            {knopf('aussagen', `Evidenzaussagen (${z.aussagen})`)}
            {knopf('quellen', `Quellen (${z.quellen})`)}
          </ul>
        }
        aktiv={aktiv}
        onZuruecksetzen={() => setze({ text: '', methode: '', grad: '', bezug: '', quelltyp: '' })}
      >
        {aussageAnsicht ? (
          <>
            <Auswahl label="Grad" wert={grad} onWert={(s) => setze({ grad: s })} optionen={GRADE.map((g) => [g, `Grad ${g}`])} />
            <Auswahl label="Bezug" wert={bezug} onWert={(s) => setze({ bezug: s })} optionen={BEZUEGE.map((b) => [b, BEZUG_TEXT[b]])} />
          </>
        ) : (
          <Auswahl label="Quelltyp" wert={quelltyp} onWert={(s) => setze({ quelltyp: s })} optionen={QUELLTYPEN.map((t) => [t, QUELLTYP_TEXT[t]])} />
        )}
      </ArtSuche>
      {treffer === 0 && <KeineTreffer />}
      {aussageAnsicht ? (
        <KachelListe label="Evidenzaussagen">
          {aussagen.map((a) => (
            <Kachel
              key={a.id}
              ebene={2}
              to={`/methoden/${a.kennung}`}
              titel={a.methode}
              marken={[
                { text: `Grad ${a.grad}`, art: 'dunkel' },
                BEZUG_TEXT[a.bezug],
                ...(a.umstritten ? [{ text: 'umstritten', art: 'hinweis' as const, titel: a.umstritten }] : [])
              ]}
            >
              <span className="kachel-satz belege-befund" data-daten>
                {a.befund}
              </span>
              {a.umstritten && (
                <span className="belege-umstritten">
                  Umstritten: <span data-daten>{a.umstritten}</span>
                </span>
              )}
              <span className="kachel-fuss">
                <span data-daten>{a.quelle}</span> · Geltung: <span data-daten>{a.geltung}</span>
              </span>
            </Kachel>
          ))}
        </KachelListe>
      ) : (
        <KachelListe label="Quellen">
          {quellen.map((q) => {
            const url = safeExternalUrl(q.url);
            const rest = q.methoden.length - MAX_METHODEN;
            return (
              <Kachel key={q.id} ebene={2} titel={q.titel} marken={[{ text: QUELLTYP_TEXT[q.quelltyp], art: 'dunkel' as const }, ...(q.lizenz ? [q.lizenz] : [])]}>
                {url && (
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Quelle öffnen: ${q.titel} (öffnet in neuem Fenster)`}>
                    Quelle öffnen
                  </a>
                )}
                <span className="belege-genannt">
                  Genannt bei:{' '}
                  {q.methoden.slice(0, MAX_METHODEN).map((m) => (
                    <Link key={m.kennung} to={`/methoden/${m.kennung}`}>
                      {m.name}
                    </Link>
                  ))}
                  {rest > 0 && ` und ${rest} weitere`}
                </span>
              </Kachel>
            );
          })}
        </KachelListe>
      )}
    </div>
  );
}
