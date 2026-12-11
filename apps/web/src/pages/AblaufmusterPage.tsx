import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { fmt4 } from '@fmt/core';
import { InfoKnopf } from '../components/InfoKnopf.js';
import { ArtKopf } from '../components/ArtKopf.js';
import { ArtSuche, KeineTreffer, trifftSuche } from '../components/ArtSuche.js';
import { Kachel, KachelListe } from '../components/Kachel.js';
import { useMusterDaten } from '../data/musterDaten.js';
import { useKatalogArt } from '../data/useKatalogArten.js';
import '../styles/ablaufmuster.css';

type Muster = fmt4.AblaufmusterAnsicht;
type Ansatz = fmt4.AnsatzAnsicht;

/** Farbe eines Schritts in der Schrittleiste nach seiner Rolle (Farbe ist nie die einzige Angabe: Liste und Text nennen sie). */
const ROLLE_KLASSE: Record<string, string> = { Hauptschritt: 'haupt', Randschritt: 'rand', Sicherung: 'sicherung' };

const MUSTER_PFAD = '/katalog/ablaufmuster';
const ANSATZ_PFAD = '/katalog/ansaetze';
/** Ein Link aus den Details springt zu den Details des Ziels. */
const SPRINGEN = { springen: true };
/** Ein Kachel-Klick öffnet die Details an Ort und Stelle. */
const OEFFNEN = { oeffnen: true };

/** Wonach die Suche ein Muster oder einen Ansatz findet. */
const passtMuster = (q: string, m: Muster) =>
  trifftSuche(q, m.label, m.zielarten.map((z) => z.label).join(' '), m.schritte.map((x) => x.label).join(' '), m.varianten.join(' '));
const passtAnsatz = (q: string, a: Ansatz) => trifftSuche(q, a.name, a.artLabel, a.bereich);
/** Filter „Stand“ (aktiv, Entwurf) und „Art“; leer heißt alle. */
const passtStand = (f: string, m: Muster) => !f || m.status === f;
const passtArt = (f: string, a: Ansatz) => !f || a.art === f;
const STAENDE = [
  { id: 'aktiv', label: 'aktiv' },
  { id: 'entwurf', label: 'Entwurf' }
];

const ART_TEXT: Record<string, string> = {
  approach_family: 'bestimmt oder variiert ein Ablaufmuster',
  principle: 'wirkt als Regel auf die Schritte aller Muster',
  education_task: 'nennt eine Bildungsaufgabe, auf die der Unterricht zielt',
  frame: 'umschließt ein Muster, etwa digital oder fächerübergreifend'
};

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
  const stand = m.imBaukasten ? 'Im Baukasten' : 'Entwurf';
  const beispiele = new Set(m.schritte.flatMap((s) => s.beispielmethoden.map((x) => x.kennung))).size;
  // Wie der Fuß der Ansatzkachel („1 Muster · 2 Methoden“); Beispielmethoden nur, wenn das Muster welche nennt.
  const n = m.ansaetze.length;
  const fuss = [n ? `${n} ${n === 1 ? 'Ansatz' : 'Ansätze'}` : 'kein Ansatz', beispiele ? `${beispiele} ${beispiele === 1 ? 'Beispielmethode' : 'Beispielmethoden'}` : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <Kachel
      titel={m.label}
      marken={[
        { text: stand, art: m.imBaukasten ? 'dunkel' : 'schlicht' },
        ...(m.nachweisLuecke ? [{ text: 'ohne Nachweisschritt', art: 'hinweis' as const, titel: 'Noch kein Schritt, in dem sich der Lernerfolg zeigt' }] : [])
      ]}
      satz={m.zielarten.length ? m.zielarten.map((z) => z.label).join(', ') : undefined}
      kasten={
        <>
          <span>{m.schritte.length} Schritte</span>
          <Schrittleiste m={m} />
        </>
      }
      fuss={fuss}
      offen={offen}
      steuert="am-muster-details"
      ariaLabel={[m.label, stand, `${m.schritte.length} Schritte`, m.nachweisLuecke ? 'ohne Nachweisschritt' : '', fuss].filter(Boolean).join(', ')}
      onWaehle={onWaehle}
    />
  );
}

function MusterDetails({ m, ansatzName }: { m: Muster; ansatzName: Map<string, string> }) {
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
            {s.nachweis && (
              <div className="am-schritt-zeile am-nachweis-text">
                Hier zeigt sich der Lernerfolg.{m.nachweisBegruendung && <> {m.nachweisBegruendung}</>}
                {m.nachweisNachgetragen && <span className="muted"> (nachgetragen, fachlich noch nicht geprüft)</span>}
              </div>
            )}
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
                  <Link to={`${ANSATZ_PFAD}/${a.id}`} state={SPRINGEN}>
                    {ansatzName.get(a.id) ?? a.label}
                  </Link>{' '}
                  <span className="muted">({a.art})</span>
                </li>
              ))}
              {m.katalogAnsaetze.map((a) => (
                <li key={a.id}>
                  <Link to={`/katalog/methoden?ansatz=${a.id}`}>{a.label}</Link> <span className="muted">(Filter im Katalog)</span>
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

function AnsatzDetails({ a }: { a: Ansatz }) {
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
                  <Link to={`${MUSTER_PFAD}/${m.id}`} state={SPRINGEN}>
                    {m.label}
                  </Link>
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
 * Alte Adresse mit Sprungmarke `#<Kennung>` oder `?kette=<Kette des Baukastens>` → Pfad des Musters oder Ansatzes;
 * undefined, wenn nichts weiterzuleiten ist.
 */
function alterSprung(daten: fmt4.MusterAnsicht, hash: string, search: string): string | undefined {
  const marke = decodeURIComponent(hash.replace(/^#/, ''));
  const kette = new URLSearchParams(search).get('kette');
  const m = (marke && daten.muster.find((x) => x.id === marke)) || (kette ? daten.muster.find((x) => x.kette === kette) : undefined);
  if (m) return `${MUSTER_PFAD}/${m.id}`;
  // Die Sprungmarken der alten Seite für die beiden Abschnitte.
  if (marke === 'ansaetze') return ANSATZ_PFAD;
  if (marke === 'muster') return MUSTER_PFAD;
  if (marke && daten.ansaetze.some((a) => a.id === marke)) return `${ANSATZ_PFAD}/${marke}`;
  return undefined;
}

/**
 * Katalog-Arten „Ablaufmuster“ und „Ansätze“: die Ablaufmuster (Pflichtschritte, Zeitanteile, Nachweis) oder die
 * didaktischen Ansätze aus den Registern als Kacheln mit Details. Nur Anzeige: Die Seite sagt nichts über die Passung zu
 * einer Anfrage. Die Details eines Eintrags stehen unter `/katalog/ablaufmuster/:id` bzw. `/katalog/ansaetze/:id`; alte
 * Links mit `#<Kennung>` oder `?kette=` leiten dorthin weiter.
 */
export function AblaufmusterPage({ teil }: { teil: 'muster' | 'ansaetze' }) {
  const { daten, fehler } = useMusterDaten();
  const art = useKatalogArt(teil === 'muster' ? 'ablaufmuster' : 'ansaetze');
  const { id } = useParams();
  const ort = useLocation();
  const navigate = useNavigate();
  const basis = teil === 'muster' ? MUSTER_PFAD : ANSATZ_PFAD;
  const detailsId = teil === 'muster' ? 'am-muster-details' : 'am-ansatz-details';

  // Kachel öffnet ihre Details, ein zweiter Klick schließt sie wieder. Die Seite bleibt stehen (REPLACE, siehe Layout).
  const waehle = (neu: string) => navigate(neu === id ? basis : `${basis}/${neu}`, { replace: true, state: OEFFNEN });

  // Beim ersten Aufruf mit Kennung und nach einem Link aus den Details: zu den Details springen. Nach einem
  // Kachel-Klick nur so weit rollen, dass die Details zu sehen sind.
  const erster = useRef(true);
  useEffect(() => {
    if (!daten) return;
    const zustand = ort.state as { springen?: boolean; oeffnen?: boolean } | null;
    const springen = erster.current || zustand?.springen;
    erster.current = false;
    if (!id) return;
    const block: ScrollLogicalPosition | null = springen ? 'start' : zustand?.oeffnen ? 'nearest' : null;
    if (block) setTimeout(() => document.getElementById(detailsId)?.scrollIntoView?.({ block, behavior: 'auto' }), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daten, id]);

  const ansatzName = useMemo(() => new Map((daten?.ansaetze ?? []).map((a) => [a.id, a.name])), [daten]);
  const [suche, setSuche] = useState('');
  const [filter, setFilter] = useState('');
  // Die Route wechselt zwischen Muster und Ansätzen mit derselben Komponente: Der Filter gilt nur für seinen Teil.
  const [filterTeil, setFilterTeil] = useState(teil);
  if (filterTeil !== teil) {
    setFilterTeil(teil);
    setFilter('');
  }
  const filterId = useId();

  if (fehler)
    return (
      <div className="page-section">
        <ArtKopf art={art} />
        <p role="alert">Die Ablaufmuster und Ansätze konnten nicht geladen werden ({fehler}).</p>
      </div>
    );
  if (!daten)
    return (
      <div className="page-section">
        <ArtKopf art={art} />
        <p>Lade Ablaufmuster und Ansätze …</p>
      </div>
    );

  const sprung = !id ? alterSprung(daten, ort.hash, ort.search) : undefined;
  if (sprung) return <Navigate to={sprung} replace state={SPRINGEN} />;

  const gewaehlt = teil === 'muster' ? daten.muster.find((m) => m.id === id) : undefined;
  const ansatz = teil === 'ansaetze' ? daten.ansaetze.find((a) => a.id === id) : undefined;
  const unbekannt = id && !gewaehlt && !ansatz;

  const gesamt = teil === 'muster' ? daten.muster.length : daten.ansaetze.length;
  const treffer =
    teil === 'muster'
      ? daten.muster.filter((m) => passtMuster(suche, m) && passtStand(filter, m)).length
      : daten.ansaetze.filter((a) => passtAnsatz(suche, a) && passtArt(filter, a)).length;

  return (
    <div className="page-section am-seite">
      <ArtKopf art={art} />
      <ArtSuche
        wert={suche}
        onWert={setSuche}
        treffer={treffer}
        gesamt={gesamt}
        einheit={teil === 'muster' ? 'Ablaufmustern' : 'Ansätzen'}
        platzhalter={teil === 'muster' ? 'z. B. Forschend, Übung' : 'z. B. Kooperativ, Inklusion'}
      >
        <div className="art-suche-filter">
          <label htmlFor={filterId} className="bk-lbl">
            {teil === 'muster' ? 'Stand' : 'Art'}
          </label>
          <select id={filterId} className="bk-feld" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">alle</option>
            {(teil === 'muster' ? STAENDE : daten.arten).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </ArtSuche>
      {treffer === 0 && <KeineTreffer />}
      {unbekannt && (
        <p role="status" className="am-hinweis">
          Diesen Eintrag gibt es nicht. <Link to={basis}>Alle anzeigen</Link>
        </p>
      )}
      {teil === 'muster' ? (
        <MusterTeil daten={daten} suche={suche} filter={filter} gewaehlt={gewaehlt} ansatzName={ansatzName} onWaehle={waehle} />
      ) : (
        <AnsatzTeil daten={daten} suche={suche} filter={filter} gewaehlt={ansatz} onWaehle={waehle} />
      )}
    </div>
  );
}

function MusterTeil({
  daten,
  suche,
  filter,
  gewaehlt,
  ansatzName,
  onWaehle
}: {
  daten: fmt4.MusterAnsicht;
  suche: string;
  filter: string;
  gewaehlt: Muster | undefined;
  ansatzName: Map<string, string>;
  onWaehle: (id: string) => void;
}) {
  const gruppen: Array<{ titel: string; liste: string; text: string; muster: Muster[] }> = [
    {
      titel: 'Im Baukasten',
      liste: 'Ablaufmuster im Baukasten',
      text: 'Nach diesen Mustern setzt der Baukasten einen Ablauf zusammen; die Zielart wählt das Muster.',
      muster: daten.muster.filter((m) => m.imBaukasten && passtMuster(suche, m) && passtStand(filter, m))
    },
    {
      titel: 'Im Entwurf',
      liste: 'Ablaufmuster im Entwurf',
      text: 'Beschrieben, aber noch nicht im Baukasten: Sie werden erst nach einer Erprobung aufgenommen.',
      muster: daten.muster.filter((m) => !m.imBaukasten && passtMuster(suche, m) && passtStand(filter, m))
    }
  ].filter((g) => g.muster.length > 0 || (!suche.trim() && !filter));
  return (
    <>
      <p className="am-lede">
        Ein Ablaufmuster legt fest, welche Schritte ein Ablauf in welcher Reihenfolge braucht und wie viel Zeit jeder Schritt
        ungefähr bekommt. Die didaktischen Ansätze dazu stehen unter <Link to={ANSATZ_PFAD}>Ansätze</Link>.{' '}
        <InfoKnopf thema="Was die Seite zeigt">
          Die Seite zeigt die Register, nach denen der Baukasten arbeitet. Sie sagt nichts darüber, ob ein Muster zu einer
          bestimmten Anfrage gehört; das prüft der Baukasten. Pflichtschritte werden bei Zeitmangel zusammengelegt, nie
          gestrichen. Ein Plan soll mindestens 90 % der Zeit verplanen; der Rest wird als Puffer ausgewiesen.
        </InfoKnopf>
      </p>
      <section id="muster" aria-label="Ablaufmuster" className="am-abschnitt">
        <p className="am-legende">
          Die Leiste zeigt die Schritte mit ihrem Zeitanteil:{' '}
          <span className="am-legende-feld am-haupt" aria-hidden="true" /> Hauptschritt{' '}
          <span className="am-legende-feld am-rand" aria-hidden="true" /> Randschritt (Einstieg, Abschluss){' '}
          <span className="am-legende-feld am-sicherung" aria-hidden="true" /> Sicherung; ein Rahmen markiert den Schritt, in dem
          sich der Lernerfolg zeigt.
        </p>
        {gruppen.map((g) => (
          <section key={g.titel} aria-label={g.titel} className="am-gruppe">
            <h2>
              {g.titel} <span className="muted">({g.muster.length})</span>
            </h2>
            <p className="muted am-gruppe-text">{g.text}</p>
            <KachelListe label={g.liste}>
              {g.muster.map((m) => (
                <MusterKachel key={m.id} m={m} offen={m.id === gewaehlt?.id} onWaehle={() => onWaehle(m.id)} />
              ))}
            </KachelListe>
            {gewaehlt && g.muster.includes(gewaehlt) && <MusterDetails m={gewaehlt} ansatzName={ansatzName} />}
          </section>
        ))}
      </section>
    </>
  );
}

function AnsatzTeil({
  daten,
  suche,
  filter,
  gewaehlt,
  onWaehle
}: {
  daten: fmt4.MusterAnsicht;
  suche: string;
  filter: string;
  gewaehlt: Ansatz | undefined;
  onWaehle: (id: string) => void;
}) {
  return (
    <>
      <p className="am-lede">
        Ein didaktischer Ansatz beschreibt eine Grundausrichtung des Unterrichts; manche Ansätze bestimmen ein{' '}
        <Link to={MUSTER_PFAD}>Ablaufmuster</Link>, andere wirken auf alle.
      </p>
      <section id="ansaetze" aria-label="Didaktische Ansätze" className="am-abschnitt">
        <p className="am-gruppe-text">
          Die Ansätze ordnen ein und sind keine Suchbedingung. Der Methodenkatalog filtert nach einer gröberen Liste von Ansätzen;
          beide Listen stehen hier nebeneinander, bis sie zusammengeführt sind.
        </p>
        {daten.arten.map((art) => {
          const liste = daten.ansaetze.filter((a) => a.art === art.id && passtAnsatz(suche, a) && passtArt(filter, a));
          if (!liste.length) return null;
          return (
            <section key={art.id} aria-label={art.label} className="am-gruppe">
              <h2>
                {art.label} <span className="muted">({liste.length})</span>
              </h2>
              <p className="muted am-gruppe-text">Ein Ansatz dieser Art {ART_TEXT[art.id] ?? ''}.</p>
              <KachelListe label={`Ansätze: ${art.label}`}>
                {liste.map((a) => (
                  <Kachel
                    key={a.id}
                    titel={a.name}
                    marken={[{ text: a.artLabel, art: 'dunkel' }, a.bereich]}
                    fuss={`${a.muster.length} Muster · ${a.methoden.length} ${a.methoden.length === 1 ? 'Methode' : 'Methoden'}`}
                    offen={a.id === gewaehlt?.id}
                    steuert="am-ansatz-details"
                    ariaLabel={`${a.name}, ${a.bereich}, ${a.muster.length} Muster, ${a.methoden.length} ${a.methoden.length === 1 ? 'Methode' : 'Methoden'}`}
                    onWaehle={() => onWaehle(a.id)}
                  />
                ))}
              </KachelListe>
              {gewaehlt && liste.includes(gewaehlt) && <AnsatzDetails a={gewaehlt} />}
            </section>
          );
        })}
      </section>
    </>
  );
}
