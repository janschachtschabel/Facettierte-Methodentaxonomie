import '../../styles/suchkern-anzeige.css';
import { Link } from 'react-router-dom';
import { suchkern } from '@fmt/core';

/**
 * Typisierung einer Methode (FMT 3.2.9): Art, Einsatzzwecke mit Gründen, Handlungsebene, bei Ablaufgerüsten der Ansatz.
 * Ein Vorschlag einer KI; nach der Freigabe in der Datenpflege als freigegeben gezeigt. Jeder Wert führt in den gefilterten Katalog.
 */
export function Typisierung({ daten, kennung, begriff }: { daten: suchkern.TypisierungDaten; kennung: string; begriff?: (code: string) => string | undefined }) {
  const t = daten.methoden[kennung];
  if (!t) return <p className="muted">Für diesen Eintrag liegt keine Typisierung vor.</p>;
  const label = (id: string) => suchkern.typLabel(daten, id);
  const link = (feld: string, id: string) => <Link to={`/katalog/methoden?${feld}=${encodeURIComponent(id)}`}>{label(id)}</Link>;
  // Gründe nennen Begriffe mit Kennung („Lernhandlung act.explain“); die Seite zeigt die Bezeichnung.
  const grund = (g: string) =>
    g.replace(/^(\S+) ([a-z][\w.-]*)$/, (ganz, art: string, code: string) => {
      const l = begriff?.(code);
      return l ? `${art} „${l}“` : ganz;
    });
  const zweckGrund = t.zweck_quelle === 'nachgeprueft' ? t.nachpruefung?.grund : t.korrektur_grund;
  return (
    <div className="typisierung" data-testid="typisierung">
      <dl className="typ-liste">
        <dt>Art</dt>
        <dd>
          {link('klasse', t.klasse)}
          {t.ansatz && <> · Ansatz: {label(t.ansatz)}</>}
        </dd>
        <dt>Einsatzzweck</dt>
        <dd>
          <ul className="typ-zwecke">
            {t.zwecke.map((z, i) => (
              <li key={z}>
                {link('zweck', z)}
                {i === 0 && t.zwecke.length > 1 && <span className="muted"> (Hauptzweck)</span>}
                {t.zweck_gruende[z]?.length ? <span className="muted"> – {t.zweck_gruende[z].map(grund).join(', ')}</span> : null}
              </li>
            ))}
          </ul>
        </dd>
        <dt>Handlungsebene</dt>
        <dd>
          {link('ebene', t.ebene)}
          {t.dauer_typisch_min != null && <span className="muted"> (typisch {t.dauer_typisch_min} Minuten)</span>}
        </dd>
      </dl>
      <p className="muted typ-hinweis">
        {t.status === 'freigegeben'
          ? `Vorschlag einer KI, in der Datenpflege an der Entscheidungsregel und der Beschreibung geprüft und${t.freigegeben ? ` am ${t.freigegeben.split('-').reverse().join('.')}` : ''} freigegeben; nicht von Fachpersonen kodiert.`
          : 'Vorschlag einer KI, von keiner Fachperson geprüft.'}{' '}
        Die Zwecke sind {suchkern.zweckQuelleKlartext(t.zweck_quelle)}
        {zweckGrund ? ` (${zweckGrund})` : ''}.
        {t.nachpruefung && t.zweck_quelle !== 'nachgeprueft' ? ` Art oder Ebene wurden an der Beschreibung nachgeprüft: ${t.nachpruefung.grund}` : ''} Die
        Typisierung ändert die Reihenfolge der Vorschläge nicht.
      </p>
    </div>
  );
}
