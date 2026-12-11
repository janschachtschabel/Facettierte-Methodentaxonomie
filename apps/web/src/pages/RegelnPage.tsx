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
  const regeln = alleRegeln.filter((r) => trifftSuche(text, r.name, regelText(r.text), r.quelle ?? '', r.wfelder.map(wfeldName).join(' ')));
  const pruefungen = allePruefungen.filter((r) => trifftSuche(text, r.prueft, r.begruendung, r.id));
  const treffer = regeln.length + pruefungen.length;
  const gesamt = alleRegeln.length + allePruefungen.length;

  return (
    <div className="page-section belege-seite">
      <ArtKopf art={art} />
      <p className="regeln-einleitung">
        Planungsregeln wirken, wenn der Baukasten Methoden zuordnet: Sie schließen aus, warnen, ordnen oder weisen hin. Ablaufprüfungen prüfen den
        fertigen Ablauf. Jede Regel nennt ihre Grundlage: belegt, gefolgert, gesetzt oder formal.{' '}
        <Link to="/systematik#ablaufplanung">Wie der Baukasten plant</Link>
      </p>
      <ArtSuche
        wert={text}
        onWert={(s) => {
          const neu = new URLSearchParams(params);
          if (s) neu.set('text', s);
          else neu.delete('text');
          setParams(neu, { replace: true });
        }}
        treffer={treffer}
        gesamt={gesamt}
        einheit="Regeln"
        platzhalter="z. B. Bedarf, Vorwissen"
      />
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
