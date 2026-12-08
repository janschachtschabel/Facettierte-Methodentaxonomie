import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { fmt4 } from '@fmt/core';
import { InfoKnopf } from '../components/InfoKnopf.js';
import '../styles/ablaufmuster.css';

type Muster = fmt4.AblaufmusterAnsicht;
type Ansatz = fmt4.AnsatzAnsicht;

interface Daten {
  muster: Muster[];
  ansaetze: Ansatz[];
  arten: fmt4.Begriff[];
}

/** Farbe eines Schritts in der Schrittleiste nach seiner Rolle (Farbe ist nie die einzige Angabe: Liste und Text nennen sie). */
const ROLLE_KLASSE: Record<string, string> = { Hauptschritt: 'haupt', Randschritt: 'rand', Sicherung: 'sicherung' };

const ART_TEXT: Record<string, string> = {
  approach_family: 'bestimmt oder variiert ein Ablaufmuster',
  principle: 'wirkt als Regel auf die Schritte aller Muster',
  education_task: 'nennt eine Bildungsaufgabe, auf die der Unterricht zielt',
  frame: 'umschließt ein Muster, etwa digital oder fächerübergreifend'
};

function useMusterDaten(): { daten: Daten | null; fehler: string | null } {
  const [daten, setDaten] = useState<Daten | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    let aktiv = true;
    const hole = async (url: string) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    };
    Promise.all([hole('/api/ablaufmuster'), hole('/api/ansaetze')])
      .then(([m, a]) => {
        if (aktiv) setDaten({ muster: m.muster, ansaetze: a.ansaetze, arten: a.arten });
      })
      .catch((e: Error) => {
        if (aktiv) setFehler(e.message);
      });
    return () => {
      aktiv = false;
    };
  }, []);
  return { daten, fehler };
}

/** Schrittleiste: ein Feld je Schritt, Breite nach Zeitanteil. */
function Schrittleiste({ m }: { m: Muster }) {
  return (
    <span className="am-leiste" aria-hidden="true">
      {m.schritte.map((s) => (
        <span key={s.id} className={`am-leiste-teil am-${ROLLE_KLASSE[s.rolle ?? ''] ?? 'rand'}${s.nachweis ? ' am-nachweis' : ''}`} style={{ flexGrow: Math.max(1, s.zeitanteil) }} />
      ))}
    </span>
  );
}

function MusterKachel({ m, offen, onWaehle }: { m: Muster; offen: boolean; onWaehle: () => void }) {
  return (
    <li>
      <button type="button" className="am-kachel" aria-expanded={offen} aria-controls="am-muster-details" onClick={onWaehle}>
        <span className="am-kachel-titel">{m.label}</span>
        <span className="am-kachel-unter">
          {[m.zielarten.map((z) => z.label).join(', '), `${m.schritte.length} Schritte`].filter(Boolean).join(' · ')}
        </span>
        <Schrittleiste m={m} />
        {m.nachweisLuecke && <span className="am-marke">ohne Nachweisschritt</span>}
      </button>
    </li>
  );
}

function MusterDetails({ m, ansatzName, onAnsatz }: { m: Muster; ansatzName: Map<string, string>; onAnsatz: (id: string) => void }) {
  return (
    <section id="am-muster-details" className="card am-details" role="region" aria-label={m.label} aria-live="polite">
      <h3 style={{ marginTop: 0 }}>{m.label}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        {m.imBaukasten ? 'Der Baukasten baut Abläufe nach diesem Muster.' : 'Entwurf: noch nicht im Baukasten.'}
        {m.zielarten.length > 0 && <> Zielart: {m.zielarten.map((z) => z.label).join(', ')}.</>}
      </p>
      <ol className="am-schritte" aria-label="Schritte">
        {m.schritte.map((s) => (
          <li key={s.id} className={s.nachweis ? 'am-schritt am-schritt--nachweis' : 'am-schritt'}>
            <div className="am-schritt-kopf">
              <strong>{s.label}</strong>
              <span className="am-schritt-zeit">{s.zeitanteil} %</span>
            </div>
            <div className="muted am-schritt-zeile">
              {[s.rolle, s.pflicht ? 'Pflicht' : 'optional', s.funktionen.map((f) => f.label).join(', '), s.wissensarten.length ? `Wissensart: ${s.wissensarten.join(', ')}` : '']
                .filter(Boolean)
                .join(' · ')}
            </div>
            {s.erzeugt && <div className="am-schritt-zeile">Danach: {s.erzeugt.label}</div>}
            {s.nachweis && <div className="am-schritt-zeile am-nachweis-text">Hier zeigt sich der Lernerfolg.</div>}
            {s.beispielmethoden.length > 0 && (
              <div className="am-schritt-zeile">
                Beispielmethoden:{' '}
                {s.beispielmethoden.map((x, i) => (
                  <span key={x.kennung}>
                    {i > 0 && ', '}
                    <Link to={`/methoden/${x.kennung}`}>{x.name}</Link>
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
      {m.nachweisLuecke && (
        <p className="am-hinweis">
          Noch kein Schritt, in dem sich der Lernerfolg zeigt. Der Baukasten ergänzt hier keinen Nachweis von selbst; die Lücke ist
          für einen späteren Umbau vermerkt.
        </p>
      )}
      <div className="am-details-raster">
        {m.varianten.length > 0 && (
          <div>
            <h4>Varianten</h4>
            <ul data-daten>
              {m.varianten.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </div>
        )}
        {(m.ansaetze.length > 0 || m.katalogAnsaetze.length > 0) && (
          <div>
            <h4>Ansätze</h4>
            <ul>
              {m.ansaetze.map((a) => (
                <li key={a.id}>
                  <a
                    href={`#${a.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onAnsatz(a.id);
                    }}
                  >
                    {ansatzName.get(a.id) ?? a.label}
                  </a>{' '}
                  <span className="muted">({a.art})</span>
                </li>
              ))}
              {m.katalogAnsaetze.map((a) => (
                <li key={a.id}>
                  <Link to={`/?ansatz=${a.id}`}>{a.label}</Link> <span className="muted">(Filter im Katalog)</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {m.geplant.length > 0 && (
        <details className="am-geplant">
          <summary>Vorgesehene Änderungen (Arbeitsstand)</summary>
          <ul data-daten>
            {m.geplant.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function AnsatzDetails({ a, onMuster }: { a: Ansatz; onMuster: (id: string) => void }) {
  return (
    <section id="am-ansatz-details" className="card am-details" role="region" aria-label={a.name} aria-live="polite">
      <h3 style={{ marginTop: 0 }}>{a.name}</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        {a.artLabel}: {ART_TEXT[a.art] ?? ''}. Bereich: {a.bereich}.
      </p>
      <div className="am-details-raster">
        <div>
          <h4>Ablaufmuster</h4>
          {a.muster.length ? (
            <ul>
              {a.muster.map((m) => (
                <li key={m.id}>
                  <a
                    href={`#${m.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onMuster(m.id);
                    }}
                  >
                    {m.label}
                  </a>
                  {!m.imBaukasten && <span className="muted"> (Entwurf)</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Wirkt auf die Schritte aller Muster; kein eigenes Muster.</p>
          )}
        </div>
        <div>
          <h4>Beispielmethoden</h4>
          {a.methoden.length ? (
            <ul>
              {a.methoden.map((x) => (
                <li key={x.kennung}>
                  <Link to={`/methoden/${x.kennung}`}>{x.name}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Noch keiner Methode zugeordnet.</p>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Seite „Ablaufmuster und Ansätze“: zeigt die Ablaufmuster (Pflichtschritte, Zeitanteile, Nachweis) und die didaktischen
 * Ansätze aus den Registern als Kacheln mit Details. Nur Anzeige: Die Seite sagt nichts über die Passung zu einer Anfrage.
 * Sprungmarke `#<Kennung>` oder `?kette=<Kette des Baukastens>` öffnet ein Muster oder einen Ansatz.
 */
export function AblaufmusterPage() {
  const { daten, fehler } = useMusterDaten();
  const ort = useLocation();
  const [musterId, setMusterId] = useState<string | null>(null);
  const [ansatzId, setAnsatzId] = useState<string | null>(null);

  const setzeHash = (id: string) => {
    if (typeof window !== 'undefined') window.history.replaceState(null, '', `${window.location.pathname}#${id}`);
  };
  const waehleMuster = (id: string, springen = false) => {
    const neu = musterId === id && !springen ? null : id;
    setMusterId(neu);
    if (neu) setzeHash(neu);
    if (springen) setTimeout(() => document.getElementById('am-muster-details')?.scrollIntoView?.({ block: 'start' }), 0);
  };
  const waehleAnsatz = (id: string, springen = false) => {
    const neu = ansatzId === id && !springen ? null : id;
    setAnsatzId(neu);
    if (neu) setzeHash(neu);
    if (springen) setTimeout(() => document.getElementById('am-ansatz-details')?.scrollIntoView?.({ block: 'start' }), 0);
  };

  // Beim Laden: Sprungmarke oder ?kette= öffnet das Muster oder den Ansatz.
  useEffect(() => {
    if (!daten) return;
    const hash = decodeURIComponent((typeof window !== 'undefined' ? window.location.hash : ort.hash).replace(/^#/, ''));
    const kette = new URLSearchParams(ort.search || (typeof window !== 'undefined' ? window.location.search : '')).get('kette');
    const m = daten.muster.find((x) => x.id === hash) ?? (kette ? daten.muster.find((x) => x.kette === kette) : undefined);
    if (m) waehleMuster(m.id, true);
    else if (daten.ansaetze.some((a) => a.id === hash)) waehleAnsatz(hash, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daten]);

  const ansatzName = useMemo(() => new Map((daten?.ansaetze ?? []).map((a) => [a.id, a.name])), [daten]);

  if (fehler)
    return (
      <div className="page-section">
        <p role="alert">Die Ablaufmuster und Ansätze konnten nicht geladen werden ({fehler}).</p>
      </div>
    );
  if (!daten) return <div className="page-section">Lade Ablaufmuster und Ansätze …</div>;

  const gruppen: Array<{ titel: string; liste: string; text: string; muster: Muster[] }> = [
    {
      titel: 'Im Baukasten',
      liste: 'Ablaufmuster im Baukasten',
      text: 'Nach diesen Mustern setzt der Baukasten einen Ablauf zusammen; die Zielart wählt das Muster.',
      muster: daten.muster.filter((m) => m.imBaukasten)
    },
    {
      titel: 'Im Entwurf',
      liste: 'Ablaufmuster im Entwurf',
      text: 'Beschrieben, aber noch nicht im Baukasten: Sie werden erst nach einer Erprobung aufgenommen.',
      muster: daten.muster.filter((m) => !m.imBaukasten)
    }
  ];
  const gewaehlt = daten.muster.find((m) => m.id === musterId);
  const ansatz = daten.ansaetze.find((a) => a.id === ansatzId);

  return (
    <div className="page-section am-seite">
      <h1>Ablaufmuster und didaktische Ansätze</h1>
      <p className="am-lede">
        Ein Ablaufmuster legt fest, welche Schritte ein Ablauf in welcher Reihenfolge braucht und wie viel Zeit jeder Schritt
        ungefähr bekommt. Ein didaktischer Ansatz beschreibt eine Grundausrichtung des Unterrichts; manche Ansätze bestimmen ein
        Muster, andere wirken auf alle.{' '}
        <InfoKnopf thema="Was die Seite zeigt">
          Die Seite zeigt die Register, nach denen der Baukasten arbeitet. Sie sagt nichts darüber, ob ein Muster zu einer
          bestimmten Anfrage gehört; das prüft der Baukasten. Pflichtschritte werden bei Zeitmangel zusammengelegt, nie
          gestrichen. Ein Plan soll mindestens 90 % der Zeit verplanen; der Rest wird als Puffer ausgewiesen.
        </InfoKnopf>
      </p>
      <nav aria-label="Abschnitte der Seite" className="am-nav">
        <a href="#muster">{daten.muster.length} Ablaufmuster</a> · <a href="#ansaetze">{daten.ansaetze.length} Ansätze</a>
      </nav>

      <section id="muster" aria-labelledby="muster-h" className="am-abschnitt">
        <h2 id="muster-h">Ablaufmuster</h2>
        <p className="am-legende">
          Die Leiste zeigt die Schritte mit ihrem Zeitanteil:{' '}
          <span className="am-legende-feld am-haupt" aria-hidden="true" /> Hauptschritt{' '}
          <span className="am-legende-feld am-rand" aria-hidden="true" /> Randschritt (Einstieg, Abschluss){' '}
          <span className="am-legende-feld am-sicherung" aria-hidden="true" /> Sicherung; ein Rahmen markiert den Schritt, in dem
          sich der Lernerfolg zeigt.
        </p>
        {gruppen.map((g) => (
          <section key={g.titel} aria-label={g.titel} className="am-gruppe">
            <h3>
              {g.titel} <span className="muted">({g.muster.length})</span>
            </h3>
            <p className="muted am-gruppe-text">{g.text}</p>
            <ul className="am-kacheln" aria-label={g.liste}>
              {g.muster.map((m) => (
                <MusterKachel key={m.id} m={m} offen={m.id === musterId} onWaehle={() => waehleMuster(m.id)} />
              ))}
            </ul>
            {gewaehlt && g.muster.includes(gewaehlt) && <MusterDetails m={gewaehlt} ansatzName={ansatzName} onAnsatz={(id) => waehleAnsatz(id, true)} />}
          </section>
        ))}
      </section>

      <section id="ansaetze" aria-labelledby="ansaetze-h" className="am-abschnitt">
        <h2 id="ansaetze-h">Didaktische Ansätze</h2>
        <p className="am-gruppe-text">
          Die Ansätze ordnen ein und sind keine Suchbedingung. Der Methodenkatalog filtert nach einer gröberen Liste von Ansätzen;
          beide Listen stehen hier nebeneinander, bis sie zusammengeführt sind.
        </p>
        {daten.arten.map((art) => {
          const liste = daten.ansaetze.filter((a) => a.art === art.id);
          if (!liste.length) return null;
          return (
            <section key={art.id} aria-label={art.label} className="am-gruppe">
              <h3>
                {art.label} <span className="muted">({liste.length})</span>
              </h3>
              <p className="muted am-gruppe-text">Ein Ansatz dieser Art {ART_TEXT[art.id] ?? ''}.</p>
              <ul className="am-kacheln am-kacheln--klein" aria-label={`Ansätze: ${art.label}`}>
                {liste.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      className="am-kachel"
                      aria-expanded={a.id === ansatzId}
                      aria-controls="am-ansatz-details"
                      aria-label={`${a.name}, ${a.bereich}, ${a.muster.length} Muster, ${a.methoden.length} ${a.methoden.length === 1 ? 'Methode' : 'Methoden'}`}
                      onClick={() => waehleAnsatz(a.id)}
                    >
                      <span className="am-kachel-titel">{a.name}</span>
                      <span className="am-kachel-unter">{a.bereich}</span>
                      <span className="am-kachel-unter">
                        {a.muster.length} Muster · {a.methoden.length} {a.methoden.length === 1 ? 'Methode' : 'Methoden'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {ansatz && ansatz.art === art.id && <AnsatzDetails a={ansatz} onMuster={(id) => waehleMuster(id, true)} />}
            </section>
          );
        })}
      </section>
    </div>
  );
}
