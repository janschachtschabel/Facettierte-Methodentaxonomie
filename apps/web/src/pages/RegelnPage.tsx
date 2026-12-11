import { useId } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArtKopf } from '../components/ArtKopf.js';
import { ArtSuche, KeineTreffer, trifftSuche } from '../components/ArtSuche.js';
import { Kachel, KachelListe } from '../components/Kachel.js';
import { GRUNDLAGE_TEXT, WIRKUNG_TEXT } from '../components/suchkern/systematik/Ablaufplanung.js';
import { useCatalog } from '../data/CatalogContext.js';
import { useKatalogArt } from '../data/useKatalogArten.js';
import { regelText } from '../data/regelText.js';
import '../styles/belege.css';

/** Katalog-Art „Regeln“: Planungsregeln des Baukastens und Ablaufprüfungen; die Suche steht in der Adresse. */
export function RegelnPage() {
  const art = useKatalogArt('regeln');
  const bundle = useCatalog().bundle;
  const [params, setParams] = useSearchParams();
  const planId = useId();
  const pruefId = useId();
  const text = params.get('text') ?? '';
  // Teil: alle, nur Planungsregeln oder nur Ablaufprüfungen (Umschalter in der Suchzeile); Grundlage im Filterfeld.
  const teil = params.get('teil') === 'planung' || params.get('teil') === 'pruefung' ? params.get('teil')! : '';
  const grundlage = params.get('grundlage') ?? '';
  const setze = (aenderung: Record<string, string>) => {
    const neu = new URLSearchParams(params);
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
  const segment = (wert: string, beschriftung: string) => (
    <li>
      <button type="button" aria-pressed={teil === wert} onClick={() => setze({ teil: wert })}>
        {beschriftung}
      </button>
    </li>
  );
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
            {segment('', `Alle (${gesamt})`)}
            {segment('planung', `Planungsregeln (${alleRegeln.length})`)}
            {segment('pruefung', `Ablaufprüfungen (${allePruefungen.length})`)}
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
                ebene={3}
                titel={r.name}
                marken={[{ text: WIRKUNG_TEXT[r.wirkung] ?? r.wirkung, art: 'dunkel' }, GRUNDLAGE_TEXT[r.grundlage] ?? r.grundlage]}
                fuss={`W-Felder: ${r.wfelder.map(wfeldName).join(', ')}`}
              >
                <span className="kachel-satz" data-daten>
                  {regelText(r.text)}
                </span>
                {r.quelle && (
                  <span className="kachel-satz">
                    Quelle: <span data-daten>{r.quelle}</span>
                  </span>
                )}
              </Kachel>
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
                ebene={3}
                titel={r.prueft}
                marken={[{ text: r.schwere, art: 'dunkel' }, GRUNDLAGE_TEXT[r.grundlage] ?? r.grundlage]}
                fuss={`Kennung ${r.id}`}
              >
                <span className="kachel-satz" data-daten>
                  {r.begruendung}
                </span>
              </Kachel>
            ))}
          </KachelListe>
        </section>
      )}
    </div>
  );
}
