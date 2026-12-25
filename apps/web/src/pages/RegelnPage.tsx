import { useId } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArtKopf } from '../components/ArtKopf.js';
import { ArtSuche, KeineTreffer, trifftSuche } from '../components/ArtSuche.js';
import { ArtSymbol } from '../components/ArtSymbol.js';
import { Seitenpanel } from '../components/Seitenpanel.js';
import { useDetailPanel } from '../data/useDetailPanel.js';
import { Kachel, KachelListe } from '../components/Kachel.js';
import { GRUNDLAGE_TEXT, grundlageKurz, WIRKUNG_TEXT } from '../components/suchkern/systematik/Ablaufplanung.js';
import { useCatalog } from '../data/CatalogContext.js';
import { useKatalogArt } from '../data/useKatalogArten.js';
import { regelText } from '../data/regelText.js';
import '../styles/belege.css';

/** Was die Wirkung und die Grundlage einer Regel bedeuten (Seitenpanel). */
const WIRKUNG_ERKLAERT: Record<string, string> = {
  'schliesst-aus': 'Die Methode kommt nicht in Frage.',
  warnt: 'Die Methode bleibt möglich, der Baukasten nennt den Einwand.',
  ordnet: 'Passende Methoden stehen weiter oben.',
  'weist-hin': 'Der Baukasten zeigt einen Hinweis, die Auswahl ändert sich nicht.'
};
const GRUNDLAGE_ERKLAERT: Record<string, string> = {
  formal: 'an den Angaben direkt ablesbar',
  E: 'durch Studien gestützt',
  S: 'aus Forschung gefolgert',
  A: 'von der Redaktion festgelegt',
  U: 'noch ohne belegte Grenze',
  Recht: 'durch rechtliche Vorgaben bestimmt'
};

/** Katalog-Art „Regeln“: Planungsregeln des Baukastens und Ablaufprüfungen; die Suche steht in der Adresse. */
export function RegelnPage() {
  const art = useKatalogArt('regeln');
  const bundle = useCatalog().bundle;
  const [params, setParams] = useSearchParams();
  const panel = useDetailPanel('regel');
  const planId = useId();
  const pruefId = useId();
  const text = params.get('text') ?? '';
  // Teil: alle, nur Planungsregeln oder nur Ablaufprüfungen (Umschalter in der Suchzeile); Grundlage im Filterfeld.
  const teil = params.get('teil') === 'planung' || params.get('teil') === 'pruefung' ? params.get('teil')! : '';
  const grundlage = params.get('grundlage') ?? '';
  const setze = (aenderung: Record<string, string>) => {
    const neu = new URLSearchParams(params);
    neu.delete('regel');
    for (const [k, v] of Object.entries(aenderung)) {
      if (v) neu.set(k, v);
      else neu.delete(k);
    }
    setParams(neu, { replace: true });
  };
  const grundlageId = useId();

  if (!bundle) {
    return (
      <div className="page-section belege-seite">
        <ArtKopf art={art} />
        <p>Lade Regeln …</p>
      </div>
    );
  }

  const wfeldName = (id: string) => bundle.wfelder.find((w) => w.id === id)?.name ?? id;
  const alleRegeln = bundle.regeln ?? [];
  const allePruefungen = bundle.rules ?? [];
  const regeln =
    teil === 'pruefung'
      ? []
      : alleRegeln.filter(
          (r) => (!grundlage || r.grundlage === grundlage) && trifftSuche(text, r.name, regelText(r.text), r.quelle ?? '', r.wfelder.map(wfeldName).join(' '))
        );
  const pruefungen = teil === 'planung' ? [] : allePruefungen.filter((r) => (!grundlage || r.grundlage === grundlage) && trifftSuche(text, r.prueft, r.begruendung, r.id));
  const grundlagen = [...new Set([...alleRegeln.map((r) => r.grundlage), ...allePruefungen.map((r) => r.grundlage)])].sort();
  const segment = (wert: string, beschriftung: string, n: number) => (
    <li>
      <button type="button" aria-pressed={teil === wert} onClick={() => setze({ teil: wert })}>
        {beschriftung} <span className="kat-anzahl">({n})</span>
      </button>
    </li>
  );
  const regel = alleRegeln.find((r) => r.id === panel.offen);
  const pruefung = allePruefungen.find((r) => r.id === panel.offen);
  const treffer = regeln.length + pruefungen.length;
  const gesamt = alleRegeln.length + allePruefungen.length;

  return (
    <div className="page-section belege-seite">
      <ArtKopf
        art={art}
        info={
          <p>
            Planungsregeln wirken, wenn der Baukasten Methoden zuordnet: Sie schließen aus, warnen, ordnen oder weisen hin. Ablaufprüfungen prüfen den
            fertigen Ablauf. Jede Regel nennt ihre Grundlage: belegt, gefolgert, gesetzt oder formal.{' '}
            <Link to="/systematik#ablaufplanung">Wie der Baukasten plant</Link>
          </p>
        }
      />
      <ArtSuche
        wert={text}
        onWert={(s) => setze({ text: s })}
        treffer={treffer}
        gesamt={gesamt}
        einheit="Regeln"
        platzhalter="z. B. Bedarf, Vorwissen"
        segment={
          <ul className="kat-segment" role="group" aria-label="Art der Regel">
            {segment('', 'Alle', gesamt)}
            {segment('planung', 'Planungsregeln', alleRegeln.length)}
            {segment('pruefung', 'Ablaufprüfungen', allePruefungen.length)}
          </ul>
        }
        aktiv={grundlage ? [{ key: 'grundlage', text: `Grundlage: ${GRUNDLAGE_TEXT[grundlage] ?? grundlage}`, weg: () => setze({ grundlage: '' }) }] : []}
        onZuruecksetzen={() => setze({ text: '', teil: '', grundlage: '' })}
      >
        <div className="art-suche-filter">
          <label htmlFor={grundlageId} className="bk-lbl">
            Grundlage
          </label>
          <select id={grundlageId} className="bk-feld" value={grundlage} onChange={(e) => setze({ grundlage: e.target.value })}>
            <option value="">alle</option>
            {grundlagen.map((g) => (
              <option key={g} value={g}>
                {GRUNDLAGE_TEXT[g] ?? g}
              </option>
            ))}
          </select>
        </div>
      </ArtSuche>
      {treffer === 0 && <KeineTreffer />}
      {regeln.length > 0 && (
        <section id="planungsregeln" aria-labelledby={planId}>
          <h2 id={planId}>Planungsregeln ({alleRegeln.length})</h2>
          <KachelListe label="Planungsregeln">
            {regeln.map((r) => (
              <Kachel
                key={r.id}
                symbol={<ArtSymbol art="regeln" />}
                titel={r.name}
                marken={[{ text: WIRKUNG_TEXT[r.wirkung] ?? r.wirkung, art: 'dunkel' }]}
                neben={`Grundlage: ${grundlageKurz(r.grundlage)}`}
                satz={regelText(r.text)}
                daten
                kasten={
                  <span className="kachel-zweizeilig">
                    Betrifft: <strong>{r.wfelder.map(wfeldName).join(', ')}</strong>
                  </span>
                }
                fuss={r.quelle ?? 'ohne eigene Quelle'}
                offen={r.id === panel.offen}
                steuert="regel-details"
                onWaehle={() => panel.waehle(r.id)}
              />
            ))}
          </KachelListe>
        </section>
      )}
      {pruefungen.length > 0 && (
        <section id="ablaufpruefungen" aria-labelledby={pruefId}>
          <h2 id={pruefId}>Ablaufprüfungen ({allePruefungen.length})</h2>
          <KachelListe label="Ablaufprüfungen">
            {pruefungen.map((r) => (
              <Kachel
                key={r.id}
                symbol={<ArtSymbol art="regeln" />}
                titel={r.prueft}
                marken={[{ text: r.schwere, art: 'dunkel' }]}
                neben={`Grundlage: ${grundlageKurz(r.grundlage)}`}
                satz={r.begruendung}
                daten
                kasten={
                  <>
                    <strong>Prüft den fertigen Ablauf</strong>
                    <span>{r.schwere.startsWith('Fehler') ? 'Ein Fehler muss behoben werden' : 'Eine Warnung ist ein Hinweis'}</span>
                  </>
                }
                fuss={`Kennung ${r.id}`}
                offen={r.id === panel.offen}
                steuert="regel-details"
                onWaehle={() => panel.waehle(r.id)}
              />
            ))}
          </KachelListe>
        </section>
      )}
      {regel && (
        <Seitenpanel id="regel-details" titel={regel.name} onSchliessen={panel.schliessen}>
          <p data-daten>{regelText(regel.text)}</p>
          <dl className="panel-angaben">
            <dt>Wirkung</dt>
            <dd>
              {WIRKUNG_TEXT[regel.wirkung] ?? regel.wirkung}: {WIRKUNG_ERKLAERT[regel.wirkung]}
            </dd>
            <dt>Grundlage</dt>
            <dd>
              {GRUNDLAGE_TEXT[regel.grundlage] ?? regel.grundlage}: {GRUNDLAGE_ERKLAERT[regel.grundlage]}
            </dd>
            <dt>W-Felder</dt>
            <dd>{regel.wfelder.map(wfeldName).join(', ')}</dd>
            {regel.quelle && (
              <>
                <dt>Quelle</dt>
                <dd data-daten>{regel.quelle}</dd>
              </>
            )}
          </dl>
        </Seitenpanel>
      )}
      {pruefung && (
        <Seitenpanel id="regel-details" titel={pruefung.prueft} onSchliessen={panel.schliessen}>
          <p data-daten>{pruefung.begruendung}</p>
          <dl className="panel-angaben">
            <dt>Schwere</dt>
            <dd>{pruefung.schwere}</dd>
            <dt>Grundlage</dt>
            <dd>
              {GRUNDLAGE_TEXT[pruefung.grundlage] ?? pruefung.grundlage}: {GRUNDLAGE_ERKLAERT[pruefung.grundlage]}
            </dd>
            <dt>Kennung</dt>
            <dd>
              <code>{pruefung.id}</code>
            </dd>
          </dl>
        </Seitenpanel>
      )}
    </div>
  );
}
