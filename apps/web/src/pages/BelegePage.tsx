import { useId, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArtKopf } from '../components/ArtKopf.js';
import { ArtSuche, KeineTreffer, trifftSuche, type AktiverFilter } from '../components/ArtSuche.js';
import { ArtSymbol } from '../components/ArtSymbol.js';
import { Seitenpanel } from '../components/Seitenpanel.js';
import { useDetailPanel } from '../data/useDetailPanel.js';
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
  const panel = useDetailPanel('eintrag');

  const ansicht: Ansicht = params.get('ansicht') === 'quellen' ? 'quellen' : 'aussagen';
  const text = params.get('text') ?? '';
  // Genau eine Methode (Kennung), etwa aus dem Prüfstand der Methodenseite; anders als die Suche ohne Treffer bei Namensgleichheit.
  const methode = params.get('methode') ?? '';
  const grad = waehle<Grad>(GRADE, params.get('grad'));
  const bezug = waehle<Bezug>(BEZUEGE, params.get('bezug'));
  const quelltyp = waehle<Quelltyp>(QUELLTYPEN, params.get('quelltyp'));

  const setze = (aenderung: Record<string, string>) => {
    const neu = new URLSearchParams(params);
    neu.delete('eintrag');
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
  const schluessel = [ansicht, text, methode, grad, bezug, quelltyp].join('|');
  const aussage = aussageAnsicht ? alleAussagen.find((a) => a.id === panel.offen) : undefined;
  const quelle = aussageAnsicht ? undefined : alleQuellen.find((q) => q.id === panel.offen);
  const anteil = z.nennungen ? Math.round((z.jeQuelltyp.wikipedia / z.nennungen) * 100) : 0;

  const knopf = (wert: Ansicht, beschriftung: string, n: number): ReactNode => (
    <li>
      <button type="button" aria-pressed={ansicht === wert} onClick={() => setze({ ansicht: wert === 'aussagen' ? '' : wert })}>
        {beschriftung} <span className="kat-anzahl">({n})</span>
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
            {knopf('aussagen', 'Evidenzaussagen', z.aussagen)}
            {knopf('quellen', 'Quellen', z.quellen)}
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
        <KachelListe label="Evidenzaussagen" schluessel={schluessel}>
          {aussagen.map((a) => (
            <Kachel
              key={a.id}
              symbol={<ArtSymbol art="belege" />}
              titel={a.methode}
              marken={[
                { text: `Grad ${a.grad}`, art: 'dunkel' },
                ...(a.umstritten ? [{ text: 'umstritten', art: 'hinweis' as const, titel: a.umstritten }] : [])
              ]}
              neben={BEZUG_TEXT[a.bezug]}
              satz={a.befund}
              daten
              kasten={
                <span className="kachel-zweizeilig" data-daten>
                  {a.quelle}
                </span>
              }
              fuss={`Geltung: ${a.geltung}`}
              offen={a.id === panel.offen}
              steuert="beleg-details"
              onWaehle={() => panel.waehle(a.id)}
            />
          ))}
        </KachelListe>
      ) : (
        <KachelListe label="Quellen" schluessel={schluessel}>
          {quellen.map((q) => {
            const url = safeExternalUrl(q.url);
            const n = q.methoden.length;
            return (
              <Kachel
                key={q.id}
                symbol={<ArtSymbol art="belege" />}
                titel={q.titel}
                marken={[{ text: QUELLTYP_TEXT[q.quelltyp], art: 'dunkel' as const }]}
                neben={q.lizenz ? `Lizenz: ${q.lizenz}` : 'ohne Lizenzangabe'}
                satz={`Genannt bei: ${q.methoden.map((m) => m.name).join(', ')}`}
                daten
                kasten={
                  <>
                    <strong>
                      {n} {n === 1 ? 'Methode' : 'Methoden'}
                    </strong>
                    <span>{n === 1 ? 'stützt' : 'stützen'} sich auf diese Quelle</span>
                  </>
                }
                fuss={url ? new URL(url).hostname.replace(/^www\./, '') : 'ohne Adresse'}
                offen={q.id === panel.offen}
                steuert="beleg-details"
                onWaehle={() => panel.waehle(q.id)}
              />
            );
          })}
        </KachelListe>
      )}
      {aussage && (
        <Seitenpanel key={aussage.id} id="beleg-details" titel={aussage.methode} onSchliessen={panel.schliessen}>
          <p className="kachel-marken">
            <span className="range-badge">Grad {aussage.grad}</span>
            <span className="status-badge">{BEZUG_TEXT[aussage.bezug]}</span>
          </p>
          <p data-daten>{aussage.befund}</p>
          {aussage.umstritten && (
            <p>
              <strong>Umstritten:</strong> <span data-daten>{aussage.umstritten}</span>
            </p>
          )}
          <dl className="panel-angaben">
            <dt>Quelle</dt>
            <dd data-daten>{aussage.quelle}</dd>
            <dt>Geltung</dt>
            <dd data-daten>{aussage.geltung}</dd>
            <dt>Evidenzgrad</dt>
            <dd>{EVIDENZGRAD_TEXT[aussage.grad].replace(/^Evidenzgrad . ?: /, '')}</dd>
          </dl>
          <p>
            <Link to={`/methoden/${aussage.kennung}`}>Zur Methode {aussage.methode}</Link>
          </p>
        </Seitenpanel>
      )}
      {quelle && (
        <Seitenpanel id="beleg-details" titel={quelle.titel} onSchliessen={panel.schliessen}>
          <p className="kachel-marken">
            <span className="range-badge">{QUELLTYP_TEXT[quelle.quelltyp]}</span>
            {quelle.lizenz && <span className="status-badge">{quelle.lizenz}</span>}
          </p>
          {safeExternalUrl(quelle.url) && (
            <p>
              <a href={safeExternalUrl(quelle.url)} target="_blank" rel="noopener noreferrer" aria-label={`Quelle öffnen: ${quelle.titel} (öffnet in neuem Fenster)`}>
                Quelle öffnen
              </a>
            </p>
          )}
          <h3>Genannt bei</h3>
          <ul>
            {quelle.methoden.map((m) => (
              <li key={m.kennung}>
                <Link to={`/methoden/${m.kennung}`}>{m.name}</Link>
              </li>
            ))}
          </ul>
        </Seitenpanel>
      )}
    </div>
  );
}
