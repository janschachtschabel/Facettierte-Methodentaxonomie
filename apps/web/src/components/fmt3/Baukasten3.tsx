/**
 * Baukasten nach FMT 3.0 (Entscheidung D8): die ehrliche Prüfschicht über dem Ablaufplaner.
 * - Schritt 1: Lernhandlung und Angaben für die Prüfung, Übertragung auf den Eingabevertrag, Datenschutzhinweis.
 * - Schritt 2: Ergebnis der Methodensuche (Zusageklasse, offene Punkte, nicht erfüllte Bedingungen, nächste Rückfrage,
 *   Zusagegrenzen), Etikett je geplanter Methode, Hinweis „Ablaufvorlage, ungeprüft“.
 * - Schritt 3: Befunde der Prüfung der Binnendifferenzierung je Phase und Teilgruppe (Adapter, D7).
 * Alle Texte zu Klassen, Ursachen, Rückfragen, Zusagegrenzen und Differenzierung kommen wörtlich aus ui_texte_3.1.json.
 * Jeder Bereich trägt data-fmt3-bereich (Prüfung gegen verbotene Wendungen und Passungsworte, D9); wörtliche
 * Katalog- und Vokabulardaten tragen data-katalogtext.
 */
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { fmt3 } from '@fmt/core';
import { useFmt3 } from '../../data/Fmt3Context.js';
import { FELD, SPRUNGZIEL, STUFEN_3, UNSICHER_MOEGLICH, VORWISSEN_3, ZWECK_3, stufeLabel, type Fmt3Abbildung, type Fmt3Pruefangaben } from '../../planner/fmt3Eingabe.js';
import { eintragTexte, klassenSchluessel, methodeVon, type SucheZustand } from './baukastenSuche.js';
import { InfoKnopf } from '../InfoKnopf.js';
import '../../styles/fmt3-baukasten.css';

type Ui = fmt3.UiTexte;

/** Name des Hinweises über dem Ablauf (Design D8). */
export const ABLAUF_TITEL = 'Ablaufvorlage, ungeprüft';

export const zusagegrenzen = (ui: Ui | undefined): Record<string, string> => ui?.zusagegrenzen ?? fmt3.FMT3_ZUSAGEGRENZEN;

/* ---------------------------------------------------------------- Schritt 1 */

export interface Fmt3Schritt1Werte {
  handlung: string;
  handlung2: string;
  pruef: Fmt3Pruefangaben;
}

/** Hinweis am Freitextfeld: keine personenbezogenen Angaben (ui_texte.datenschutz.hinweis_freitext). */
export function Fmt3Datenschutz() {
  const { fmt3: b } = useFmt3();
  const text = b?.uiTexte.datenschutz?.hinweis_freitext;
  if (typeof text !== 'string') return null;
  return (
    <p className="fmt3-bk-datenschutz" data-fmt3-bereich="datenschutz">
      <span aria-hidden="true">🔒 </span>
      {text}
    </p>
  );
}

/** Was in die 3.0-Prüfung eingeht und was nicht (nichts davon wird still verändert). */
export function Fmt3Uebertragung({ abbildung, kompakt, knapp }: { abbildung: Fmt3Abbildung; kompakt?: boolean; knapp?: boolean }) {
  const { uebertragen, nichtTeil } = abbildung;
  const textHinweis = 'Aus der Beschreibung liest die Prüfung nichts ab; sie ordnet mit dem Text nur Methoden gleicher Klasse (Textnähe).';
  const liste = (
    <ul className="fmt3-bk-liste" aria-label="Nicht Teil der 3.0-Prüfung">
      {nichtTeil.map((n, i) => (
        <li key={`${n.feld}-${i}`}>
          {n.feld}: <span className="muted">{n.grund}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="fmt3-bk-uebertragung" data-fmt3-bereich="uebertragung">
      <p className="fmt3-bk-zeile">
        <strong>In die Prüfung nach FMT 3.0 gehen ein:</strong>
        {knapp ? <InfoKnopf thema="Was in die Prüfung eingeht">{textHinweis}</InfoKnopf> : null}{' '}
        {uebertragen.length ? (
          <span>{uebertragen.map((u) => `${u.feld}: ${u.klartext}`).join(' · ')}</span>
        ) : (
          <span className="muted">noch keine Angabe</span>
        )}
      </p>
      {nichtTeil.length > 0 &&
        (knapp ? (
          <details className="fmt3-bk-nichtteil">
            <summary>Nicht Teil der 3.0-Prüfung ({nichtTeil.length})</summary>
            {liste}
          </details>
        ) : kompakt ? (
          <p className="fmt3-bk-zeile muted">
            <strong>Nicht Teil der 3.0-Prüfung:</strong> {nichtTeil.map((n) => n.feld).join(' · ')}
          </p>
        ) : (
          <div className="fmt3-bk-zeile">
            <strong>Nicht Teil der 3.0-Prüfung:</strong>
            {liste}
          </div>
        ))}
      {knapp ? null : <p className="fmt3-bk-zeile muted fmt3-bk-klein">{textHinweis}</p>}
    </div>
  );
}

const JANEIN = [
  { id: '', label: 'nicht angegeben' },
  { id: 'ja', label: 'ja' },
  { id: 'nein', label: 'nein' }
];

/**
 * Schritt 1: „Was sollen die Lernenden selbst tun?“ (Lernhandlung aus dem Vokabular actions, nichts vorausgewählt) und
 * die Angaben, die nur die Prüfung nach FMT 3.0 braucht. Ohne 3.0-Daten erscheint nichts.
 */
export function Fmt3Schritt1({
  werte,
  onChange,
  abbildung
}: {
  werte: Fmt3Schritt1Werte;
  onChange: (w: Fmt3Schritt1Werte) => void;
  abbildung: Fmt3Abbildung;
}) {
  const { fmt3: b } = useFmt3();
  if (!b) return null;
  const aktionen = b.vokabulare.find((v) => v.id === 'actions')?.terms ?? [];
  const vorwissen = b.vokabulare.find((v) => v.id === 'prior_knowledge')?.terms ?? [];
  const definition = (id: string) => aktionen.find((t) => t.id === id)?.definition_de;
  // Wird ein Feld geleert, gilt auch „noch nicht sicher“ dafür nicht mehr (sonst bliebe der Haken unsichtbar gesetzt).
  const setPruef = (k: Exclude<keyof Fmt3Pruefangaben, 'unsicher'>, v: string) =>
    onChange({
      ...werte,
      pruef: { ...werte.pruef, [k]: v, ...(!v && werte.pruef?.unsicher?.includes(k) ? { unsicher: werte.pruef.unsicher.filter((x) => x !== k) } : {}) }
    });
  const setUnsicher = (k: string, an: boolean) => {
    const alt = (werte.pruef?.unsicher ?? []).filter((x) => x !== k);
    onChange({ ...werte, pruef: { ...werte.pruef, unsicher: an ? [...alt, k] : alt } });
  };
  const unsicherHaken = (k: keyof typeof UNSICHER_MOEGLICH, gesetzt: boolean) => (
    <label className="fmt3-bk-haken">
      <input type="checkbox" disabled={!gesetzt} checked={gesetzt && (p.unsicher ?? []).includes(k)} onChange={(e) => setUnsicher(k, e.target.checked)} />
      noch nicht sicher (die Suche fragt nach, statt zu prüfen)
    </label>
  );
  const p = werte.pruef;
  const vorwissenLabel = (w: string) => vorwissen.find((t) => t.id === `prior.${w === 'keins' ? 'none' : 'solid'}`)?.pref_label_de ?? VORWISSEN_3[w];
  const nPruef = Object.entries(p).filter(([k, v]) => k !== 'unsicher' && Boolean(v)).length;
  return (
    <fieldset className="fmt3-bk-schritt1" data-fmt3-bereich="lernhandlung">
      <legend>Was sollen die Lernenden selbst tun?</legend>
      <p className="muted fmt3-bk-klein" style={{ margin: '0 0 8px' }}>
        Einzige Pflichtangabe für die Prüfung nach FMT 3.0.
      </p>
      <div className="fmt3-bk-felder">
        <div className="fmt3-bk-feld">
          <span className="fmt3-bk-feldkopf">
            <label htmlFor={FELD.handlung}>Lernhandlung</label>
            <InfoKnopf thema="Lernhandlung">
              Die Lernhandlung ist die Grundlage der Prüfung nach FMT 3.0. Sie wird nie aus deiner Beschreibung abgeleitet; ohne sie prüft die
              Methodensuche keine Methode, sondern fragt nach.
            </InfoKnopf>
          </span>
          <select
            id={FELD.handlung}
            value={werte.handlung}
            onChange={(e) => onChange({ ...werte, handlung: e.target.value, handlung2: e.target.value && e.target.value === werte.handlung2 ? '' : werte.handlung2 })}
          >
            <option value="">nicht angegeben</option>
            {aktionen.map((t) => (
              <option key={t.id} value={t.id}>
                {t.pref_label_de}
              </option>
            ))}
          </select>
        </div>
        <label className="fmt3-bk-feld">
          Zweite Lernhandlung (freiwillig)
          <select id={FELD.handlung2} value={werte.handlung2} disabled={!werte.handlung} onChange={(e) => onChange({ ...werte, handlung2: e.target.value })}>
            <option value="">keine</option>
            {aktionen
              .filter((t) => t.id !== werte.handlung)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.pref_label_de}
                </option>
              ))}
          </select>
        </label>
      </div>
      {werte.handlung && (
        <p className="fmt3-bk-klein fmt3-bk-definition">
          <strong>{aktionen.find((t) => t.id === werte.handlung)?.pref_label_de}:</strong> <span data-katalogtext>{definition(werte.handlung)}</span>
        </p>
      )}

      <details className="fmt3-bk-mehr" open={nPruef > 0 || undefined}>
        <summary>Weitere Angaben für die Prüfung nach FMT 3.0 (freiwillig{nPruef ? `, ${nPruef} angegeben` : ''})</summary>
        <div className="fmt3-bk-felder">
          <label className="fmt3-bk-feld">
            Klassenstufe oder Bildungsbereich
            <select id={FELD.stufe} value={p.stufe ?? ''} onChange={(e) => setPruef('stufe', e.target.value)}>
              <option value="">nicht angegeben</option>
              {STUFEN_3.map((s) => (
                <option key={s} value={s}>
                  {stufeLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="fmt3-bk-feld">
            Vorwissen (FMT 3.0)
            <select id={FELD.vorwissen} value={p.vorwissen ?? ''} onChange={(e) => setPruef('vorwissen', e.target.value)}>
              <option value="">nicht angegeben</option>
              {Object.keys(VORWISSEN_3).map((w) => (
                <option key={w} value={w}>
                  {vorwissenLabel(w)}
                </option>
              ))}
            </select>
          </label>
          <div className="fmt3-bk-feld">
            <label htmlFor={FELD.geraete}>Geräte für die Lernenden (Anzahl)</label>
            <input
              id={FELD.geraete}
              type="number"
              min={0}
              placeholder="nicht angegeben"
              disabled={p.geraete === 'je_person'}
              value={p.geraete === 'je_person' ? '' : (p.geraete ?? '')}
              onChange={(e) => setPruef('geraete', e.target.value)}
            />
            <label className="fmt3-bk-haken">
              <input type="checkbox" checked={p.geraete === 'je_person'} onChange={(e) => setPruef('geraete', e.target.checked ? 'je_person' : '')} />
              ein Gerät je Person
            </label>
            {unsicherHaken('geraete', Boolean(p.geraete))}
          </div>
          {(
            [
              ['netz', FELD.netz, 'Gibt es Internet?'],
              ['lesen', FELD.lesen, 'Können alle Lernenden lesen?'],
              ['schreiben', FELD.schreiben, 'Können alle Lernenden schreiben?']
            ] as const
          ).map(([k, id, label]) => (
            <div key={k} className="fmt3-bk-feld">
              <label htmlFor={id}>{label}</label>
              <select id={id} value={p[k] ?? ''} onChange={(e) => setPruef(k, e.target.value)}>
                {JANEIN.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
              {k === 'netz' && unsicherHaken('netz', Boolean(p.netz))}
            </div>
          ))}
          <label className="fmt3-bk-feld">
            Zweck der Einheit
            <select id={FELD.zweck} value={p.zweck ?? ''} onChange={(e) => setPruef('zweck', e.target.value)}>
              <option value="">nicht angegeben</option>
              {Object.entries(ZWECK_3).map(([w, l]) => (
                <option key={w} value={w}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted fmt3-bk-klein" style={{ margin: '6px 0 0' }}>
          Leer heißt: nicht angegeben.
          <InfoKnopf thema="Weitere Angaben">
            Diese Felder gibt es, weil die Skalen aus FMT 2.x (etwa Vorwissen gering, mittel, hoch) nicht eindeutig auf den Eingabevertrag 3.0
            passen.
          </InfoKnopf>
        </p>
      </details>
      <Fmt3Uebertragung abbildung={abbildung} knapp />
    </fieldset>
  );
}

/* ---------------------------------------------------------------- Schritt 2 */

/** Hinweis über dem Ablauf: Es gibt keine Planzusage (Komposition K1–K9 ist nicht umgesetzt). */
export function Fmt3AblaufHinweis() {
  const { fmt3: b } = useFmt3();
  return (
    <p className="fmt3-bk-ablauf" data-fmt3-bereich="ablaufvorlage" role="note">
      <strong>{ABLAUF_TITEL}.</strong> {zusagegrenzen(b?.uiTexte).plan}
    </p>
  );
}

/** Etikett der Zusageklasse einer geplanten Methode (aus der letzten Suche). */
export function Fmt3KlassenEtikett({ zustand, kennung }: { zustand: SucheZustand; kennung: string }) {
  const { fmt3: b } = useFmt3();
  if (!b) return null;
  let text: string;
  let titel: string | undefined;
  let schluessel = 'offen';
  if (zustand.art === 'liste') {
    const e = zustand.antwort.liste.find((x) => methodeVon(x.variant_id) === kennung);
    if (e) {
      const k = b.uiTexte.klassen[e.klasse];
      text = k?.label ?? e.klasse;
      titel = k?.erklaerung;
      schluessel = klassenSchluessel(e.klasse);
    } else {
      text = 'nicht in der Methodensuche';
      titel = 'Für diese Methode gibt es keine operative Variante im Katalog 3.0.';
    }
  } else if (zustand.art === 'leer' || zustand.art === 'rueckfrage') {
    text = 'ohne Prüfung, Lernhandlung fehlt';
  } else if (zustand.art === 'laedt') {
    text = 'Prüfung läuft';
  } else return null;
  return (
    <span className={`fmt3-bk-etikett fmt3-klasse-${schluessel}`} data-fmt3-bereich="etikett" title={titel}>
      FMT 3.0: {text}
    </span>
  );
}

function Zusagegrenzen({ ui }: { ui: Ui }) {
  const z = zusagegrenzen(ui);
  return (
    <div className="fmt3-bk-grenzen" aria-label="Zusagegrenzen">
      <strong>Zusagegrenzen</strong>
      <ul>
        {Object.entries(z).map(([k, t]) => (
          <li key={k}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function SprungKnopf({ ziel, onSprung, children }: { ziel?: string; onSprung: (feld: string) => void; children: ReactNode }) {
  if (!ziel) return null;
  return (
    <button type="button" className="btn btn-sm fmt3-bk-sprung" onClick={() => onSprung(ziel)}>
      {children}
    </button>
  );
}

export function EintragKarte({
  e,
  ui,
  name,
  angabeText,
  onSprung,
  offen,
  verletzt = []
}: {
  e: fmt3.Fmt3Listeneintrag;
  ui: Ui;
  name: (kennung: string) => string;
  angabeText: (kategorie: string) => string | undefined;
  onSprung: (feld: string) => void;
  offen?: boolean;
  /** Keys of the duties the catalog data provisionally violate (search option vorlaeufig). */
  verletzt?: readonly string[];
}) {
  const k = ui.klassen[e.klasse];
  const t = eintragTexte(e, ui, angabeText, verletzt);
  const kennung = methodeVon(e.variant_id);
  const rang = e as typeof e & { platz?: number; gleichrang?: number };
  const kopf = (
    <>
      {rang.platz !== undefined && (
        <span className="fmt3-bk-platz muted" data-platz={rang.platz}>
          Platz {rang.platz}
          {rang.gleichrang && rang.gleichrang > 1 ? ` (gleichauf mit ${rang.gleichrang - 1} ${rang.gleichrang === 2 ? 'weiteren Methode' : 'weiteren'})` : ''}
        </span>
      )}
      <span className="fmt3-bk-name">
        <Link to={`/methoden/${kennung}`} data-katalogtext>
          {name(kennung)}
        </Link>
        {e.variant_id !== kennung && <span className="muted"> ({e.variant_id.slice(kennung.length + 1)})</span>}
      </span>
      <span className={`fmt3-bk-klasse fmt3-klasse-${klassenSchluessel(e.klasse)}`}>{k?.label ?? e.klasse}</span>
    </>
  );
  const inhalt = (
    <div className="fmt3-bk-eintrag-inhalt">
      <p className="fmt3-bk-klein">
        {k?.erklaerung} <span className="muted">Datengrundlage: {ui.datengrundlage[e.datengrundlage] ?? e.datengrundlage}.</span>
      </p>
      {t.offen.length > 0 && (
        <>
          <strong className="fmt3-bk-unter">Offene Punkte</strong>
          <ul className="fmt3-bk-liste">
            {t.offen.map((o) => (
              <li key={o.text}>
                {o.text}{' '}
                {o.merkmal && (
                  <SprungKnopf ziel={SPRUNGZIEL[o.merkmal]} onSprung={onSprung}>
                    Angeben
                  </SprungKnopf>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {(t.nichtErfuellt.length > 0 || t.vorlaeufigVerletzt > 0) && (
        <>
          <strong className="fmt3-bk-unter">Verletzte Bedingungen</strong>
          <ul className="fmt3-bk-liste">
            {t.nichtErfuellt.map((x) => (
              <li key={x}>Nicht erfüllt: {x}</li>
            ))}
            {t.vorlaeufigVerletzt > 0 && t.vorlaeufigNamen.length > 0 && (
              <li>Vorläufig nicht erfüllt (Katalogangaben ungeprüft): {t.vorlaeufigNamen.join(', ')}</li>
            )}
            {t.vorlaeufigVerletzt > 0 && t.vorlaeufigNamen.length === 0 && (
              <li>
                Nach ungeprüften Katalogangaben vorläufig nicht erfüllt:{' '}
                {t.vorlaeufigVerletzt === 1 ? 'eine verbindliche Bedingung' : `${t.vorlaeufigVerletzt} verbindliche Bedingungen`}. Welche, nennt die
                Suche erst mit geprüften Katalogangaben; bis dahin bleiben sie oben als offen geführt.
              </li>
            )}
          </ul>
        </>
      )}
      {t.vorbehalte.length > 0 && (
        <>
          <strong className="fmt3-bk-unter">Vorbehalte</strong>
          <ul className="fmt3-bk-liste">
            {t.vorbehalte.map((v, i) => (
              <li key={i}>
                <span className="muted">{v.ursache}:</span> {v.text}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
  return offen ? (
    <article className="fmt3-bk-eintrag" aria-label={name(kennung)}>
      <div className="fmt3-bk-eintrag-kopf">{kopf}</div>
      {inhalt}
    </article>
  ) : (
    <details className="fmt3-bk-eintrag">
      <summary className="fmt3-bk-eintrag-kopf">{kopf}</summary>
      {inhalt}
    </details>
  );
}

const SCHRITT = 10;

/**
 * Schritt 2: „Prüfung nach FMT 3.0“. Zeigt den Zustand der Methodensuche für die Angaben aus Schritt 1. Ohne
 * Lernhandlung steht die Rückfrage der Suche da, keine Liste.
 */
export function Fmt3BaukastenPruefung({
  zustand,
  abbildung,
  geplant,
  onSprung
}: {
  zustand: SucheZustand;
  abbildung: Fmt3Abbildung;
  /** Methoden der Ablaufvorlage (Kennung, Phase). */
  geplant: { methodId: string; methodName: string; orderLabel: string }[];
  onSprung: (feld: string) => void;
}) {
  const { fmt3: b, methode, loading, error } = useFmt3();
  const [anzahl, setAnzahl] = useState(SCHRITT);
  if (!b) {
    if (zustand.art === 'aus') return null;
    return (
      <section className="card fmt3-bk-pruefung" data-fmt3-bereich="pruefung">
        <h3>Prüfung nach FMT 3.0</h3>
        <p role={error ? 'alert' : 'status'}>{error ?? (loading ? 'Die FMT-3.0-Daten werden geladen …' : 'Die FMT-3.0-Daten fehlen.')}</p>
      </section>
    );
  }
  const ui = b.uiTexte;
  const name = (k: string) => methode(k)?.name ?? k;
  const angabeText = (kategorie: string) => abbildung.uebertragen.find((u) => u.kategorie === kategorie)?.klartext;
  const fehlendeHandlung = ui.rueckfragen.actions;

  let inhalt: ReactNode;
  switch (zustand.art) {
    case 'aus':
    case 'laedt':
      inhalt = <p role="status">Die Methodensuche prüft deine Angaben …</p>;
      break;
    case 'fehler':
      inhalt = (
        <p role="alert" className="fmt3-bk-fehler">
          Die Methodensuche ist gerade nicht erreichbar ({zustand.meldung}). Der Ablauf bleibt unverändert; er ist ohne diese
          Prüfung eine ungeprüfte Ablaufvorlage.
        </p>
      );
      break;
    case 'eingabefehler':
      inhalt = (
        <div role="alert" className="fmt3-bk-fehler">
          <p style={{ margin: 0 }}>
            <strong>Die Angaben verletzen den Eingabevertrag:</strong> {zustand.meldung}
          </p>
          <SprungKnopf ziel={zustand.kategorie ? SPRUNGZIEL[zustand.kategorie] : undefined} onSprung={onSprung}>
            Zum Feld in Schritt 1
          </SprungKnopf>
        </div>
      );
      break;
    case 'leer':
    case 'rueckfrage':
      inhalt = (
        <div className="fmt3-bk-rueckfrage" role="status">
          <p style={{ margin: 0 }}>
            <strong>Rückfrage:</strong> {zustand.art === 'rueckfrage' ? zustand.frage : fehlendeHandlung}
          </p>
          <p className="muted fmt3-bk-klein" style={{ margin: '4px 0 6px' }}>
            Ohne Lernhandlung prüft die Methodensuche keine Methode; deshalb gibt es hier keine Liste.
          </p>
          <SprungKnopf ziel={FELD.handlung} onSprung={onSprung}>
            Lernhandlung in Schritt 1 angeben
          </SprungKnopf>
        </div>
      );
      break;
    case 'liste': {
      const a = zustand.antwort;
      const a32 = a as typeof a & Partial<Pick<fmt3.Fmt3Antwort32, 'quittung_3_2' | 'rueckfragen' | 'hinweis_gleichstand' | 'gleichstand_spitze'>>;
      const feldVon = (kategorie: string) => abbildung.uebertragen.find((u) => u.kategorie === kategorie)?.feld ?? kategorie;
      const zahl = new Map<string, number>();
      for (const e of a.liste) zahl.set(e.klasse, (zahl.get(e.klasse) ?? 0) + 1);
      const geplanteKennungen = new Set(geplant.map((g) => g.methodId));
      const geplanteEintraege = geplant
        .map((g) => ({ g, e: a.liste.find((x) => methodeVon(x.variant_id) === g.methodId) }))
        .filter((x, i, arr) => arr.findIndex((y) => y.g.methodId === x.g.methodId) === i);
      const nf = a.naechste_frage;
      const nfZiel = nf ? SPRUNGZIEL[nf.merkmal] : undefined;
      const rest = a.liste.filter((e) => !geplanteKennungen.has(methodeVon(e.variant_id)));
      inhalt = (
        <>
          {nf && (
            <div className="fmt3-bk-rueckfrage" aria-label="Nächste Rückfrage">
              <p style={{ margin: 0 }}>
                <strong>Nächste Rückfrage:</strong> {nf.frage}{' '}
                <span className="muted">
                  (hält bei {nf.haelt_offen} {nf.haelt_offen === 1 ? 'Methode' : 'Methoden'} einen Punkt offen)
                </span>
              </p>
              {nfZiel ? (
                <SprungKnopf ziel={nfZiel} onSprung={onSprung}>
                  In Schritt 1 angeben
                </SprungKnopf>
              ) : (
                <p className="muted fmt3-bk-klein" style={{ margin: '4px 0 0' }}>
                  Für diese Rückfrage hat der Eingabevertrag kein Feld; sie bleibt bei den betroffenen Methoden offen.
                </p>
              )}
            </div>
          )}
          <p className="fmt3-bk-zeile">
            <strong>{a.liste.length} Methoden geprüft:</strong>{' '}
            {[...zahl.entries()].map(([k, n]) => `${n} × ${ui.klassen[k]?.label ?? k}`).join(' · ')}
            <span className="muted"> · Modus {a.katalogstand.modus}, Katalogstand ungeprüft</span>
          </p>
          {a32.hinweis_gleichstand && (
            <p className="fmt3-bk-klein" role="note" data-fmt3-gleichstand={a32.gleichstand_spitze}>
              <strong>Gleichstand:</strong> {a32.hinweis_gleichstand} Wähle unter ihnen nach deinem Vorhaben.
            </p>
          )}
          {(a32.rueckfragen?.length ?? 0) > 0 && (
            <div className="fmt3-bk-rueckfrage" aria-label="Noch nicht sicher">
              <p style={{ margin: 0 }}>
                <strong>Noch nicht sicher:</strong> {a32.rueckfragen!.map(feldVon).join(', ')}. Diese Angaben prüft die Suche nicht; klärst du sie,
                prüft sie sie mit.
              </p>
              <SprungKnopf ziel={SPRUNGZIEL[a32.rueckfragen![0]]} onSprung={onSprung}>
                In Schritt 1 klären
              </SprungKnopf>
            </div>
          )}
          {(a32.quittung_3_2?.length ?? 0) > 0 && (
            <details className="fmt3-bk-mehr fmt3-bk-quittung">
              <summary>So hat die Suche deine Angaben verwendet ({a32.quittung_3_2!.length})</summary>
              <ul className="fmt3-bk-liste">
                {a32.quittung_3_2!.map((q, i) => (
                  <li key={i}>
                    <span className="muted">{feldVon(q.kategorie)}:</span> {q.wirkung}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {geplant.length > 0 && (
            <>
              <h4 className="fmt3-bk-h4">Methoden deiner Ablaufvorlage</h4>
              <div className="fmt3-bk-eintraege">
                {geplanteEintraege.map(({ g, e }) =>
                  e ? (
                    <EintragKarte key={g.methodId} e={e} ui={ui} name={name} angabeText={angabeText} onSprung={onSprung} offen verletzt={a.vorlaeufig_verletzt?.[e.variant_id]} />
                  ) : (
                    <p key={g.methodId} className="fmt3-bk-eintrag">
                      <span data-katalogtext>{g.methodName}</span>: nicht in der Methodensuche (keine operative Variante im Katalog 3.0).
                    </p>
                  )
                )}
              </div>
            </>
          )}
          <h4 className="fmt3-bk-h4">Alle Methoden in der Rangfolge der Suche</h4>
          <p className="muted fmt3-bk-klein" style={{ margin: '0 0 6px' }}>
            Die Rangfolge ordnet nach Zusageklasse, Vorbehalten, vorläufig verletzten und offenen Bedingungen, dann nach Zweck, Fach
            und Textnähe. Gleich gute Methoden teilen sich einen Platz. Sie ist keine Rangordnung der Qualität.
          </p>
          <div className="fmt3-bk-eintraege">
            {rest.slice(0, anzahl).map((e) => (
              <EintragKarte key={e.variant_id} e={e} ui={ui} name={name} angabeText={angabeText} onSprung={onSprung} verletzt={a.vorlaeufig_verletzt?.[e.variant_id]} />
            ))}
          </div>
          {rest.length > anzahl && (
            <button type="button" className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setAnzahl((n) => n + SCHRITT)}>
              Weitere {Math.min(SCHRITT, rest.length - anzahl)} von {rest.length - anzahl} anzeigen
            </button>
          )}
        </>
      );
      break;
    }
  }

  return (
    <section className="card fmt3-bk-pruefung" data-fmt3-bereich="pruefung" aria-labelledby="fmt3-bk-pruefung-titel">
      <h3 id="fmt3-bk-pruefung-titel">Prüfung nach FMT 3.0</h3>
      <p className="muted fmt3-bk-klein" style={{ marginTop: 0 }}>
        {zusagegrenzen(ui).profil} für deine Angaben unter „Vorhaben“, gegen die ungeprüften Katalogangaben. Der Ablauf unten bleibt
        davon unberührt.
      </p>
      <Fmt3Uebertragung abbildung={abbildung} kompakt />
      {inhalt}
      <Zusagegrenzen ui={ui} />
    </section>
  );
}

/* ---------------------------------------------------------------- Schritt 3 */

const ART_LABEL: Record<string, string> = { zugang: 'Zugang', unterstuetzung: 'Unterstützung', rolle: 'Rolle', methodenwechsel: 'Methodenwechsel' };
const ZIELWIRKUNG: Record<string, string> = { erhalten: 'erhalten', verändert: 'verändert', unbekannt: 'unbekannt' };
export const DIFF_GRENZE =
  'Keine Eignung für einzelne Lernende. Zielerhaltung und Durchführbarkeit werden geprüft; fachliche Eignung gilt nur mit geprüftem Beleg.';
const E50_TEXT = 'Reihenfolge der Anpassungen (E50): Zugang → Unterstützung → Rolle → Methodenwechsel';

export function TeilgruppenKarte({ t, ui, phase }: { t: fmt3.TeilgruppenPruefung; ui: Ui; phase: string }) {
  const kopf = (
    <div className="fmt3-bk-eintrag-kopf">
      <span className="fmt3-bk-name">
        <span data-katalogtext>{t.groupLabel}</span> <span className="muted">· {phase}</span>
      </span>
      {t.anzeige ? (
        <span className={`fmt3-bk-klasse fmt3-klasse-${klassenSchluessel(t.ergebnis?.stand ?? 'offen')}`}>{t.ergebnis?.stand}</span>
      ) : (
        <span className="fmt3-bk-klasse fmt3-klasse-offen">
          {t.status === 'ausserhalb' ? 'außerhalb der 3.0-Prüfung' : t.status === 'keine_anpassung' ? 'keine Anpassung vorgeschlagen' : 'nicht prüfbar'}
        </span>
      )}
    </div>
  );
  if (!t.anzeige || !t.ergebnis) {
    return (
      <article className="fmt3-bk-eintrag" aria-label={`${t.groupLabel}, ${phase}`}>
        {kopf}
        <ul className="fmt3-bk-liste">
          {t.texte.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </article>
    );
  }
  const a = t.anzeige;
  const r = t.ergebnis;
  const anpassungen = [...a.anpassungen].sort((x, y) => fmt3.E50.indexOf(x.art) - fmt3.E50.indexOf(y.art));
  const andere = t.texte.filter((x) => x !== a.stand && !a.befunde.includes(x) && !a.bedarfe.some((b) => b.texte.includes(x)) && !a.anpassungen.some((y) => y.texte.includes(x)));
  return (
    <article className="fmt3-bk-eintrag" aria-label={`${t.groupLabel}, ${phase}`}>
      {kopf}
      <p className="fmt3-bk-klein">{a.stand}</p>
      {a.befunde.length > 0 && (
        <ul className="fmt3-bk-liste">
          {a.befunde.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      <div className="fmt3-bk-befunde">
        <section aria-label="Bedarf gedeckt?">
          <strong className="fmt3-bk-unter">1 Bedarf gedeckt?</strong>
          <ul className="fmt3-bk-liste">
            {a.bedarfe.map((b) => (
              <li key={b.bedarf}>
                {b.texte[0]}
                {b.vorrang && <span className="muted"> · Vorrang: {ART_LABEL[b.vorrang] ?? b.vorrang}</span>}
                {b.texte.slice(1).map((h) => (
                  <div key={h} className="muted fmt3-bk-klein">
                    {h}
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </section>
        <section aria-label="Zielwirkung (F50)">
          <strong className="fmt3-bk-unter">2 Zielwirkung (F50)</strong>
          <ol className="fmt3-bk-liste fmt3-bk-e50">
            {anpassungen.map((x) => {
              const bef = r.anpassungen[x.id];
              return (
                <li key={x.id}>
                  <span className="fmt3-bk-art">{ART_LABEL[x.art] ?? x.art}</span> <span data-katalogtext>{x.mittel}</span>: Zielwirkung{' '}
                  <strong>{ZIELWIRKUNG[bef?.zielwirkung ?? 'unbekannt']}</strong>
                  {x.texte.map((h) => (
                    <div key={h} className="muted fmt3-bk-klein">
                      {h}
                    </div>
                  ))}
                </li>
              );
            })}
            {anpassungen.length === 0 && <li className="muted">keine Anpassung</li>}
          </ol>
        </section>
        <section aria-label="Ressourcenkonflikte">
          <strong className="fmt3-bk-unter">3 Ressourcenkonflikte</strong>
          {r.ressourcenkonflikte.length ? (
            <ul className="fmt3-bk-liste">
              {r.ressourcenkonflikte.map((k, i) => (
                <li key={i}>
                  {ui.differenzierung && (ui.differenzierung as { befunde: { durchfuehrbarkeit_konflikt: string } }).befunde.durchfuehrbarkeit_konflikt}{' '}
                  <span className="muted">
                    (Ressource {k.ressource === 'lehrkraft' ? 'Lehrkraft' : k.ressource}, verfügbar {k.kapazitaet}, gleichzeitig {k.anpassungen.length}{' '}
                    Anpassungen)
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="fmt3-bk-klein" style={{ margin: 0 }}>
              keiner
            </p>
          )}
        </section>
      </div>
      {andere.length > 0 && (
        <ul className="fmt3-bk-liste muted">
          {andere.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

/**
 * Schritt 3 (und Differenzierungsseite): die Befunde der Prüfung der Binnendifferenzierung nach FMT 3.0 je Phase und
 * Teilgruppe, mit den Texten des Adapters. Teilgruppen nur aus ausdrücklichen Angaben (der Aufrufer reicht nur sie).
 */
export function Fmt3Teilgruppen({
  pruefung,
  phaseLabel,
  hinweis
}: {
  pruefung: fmt3.PlanPruefung | null;
  phaseLabel: (stepKey: string) => string;
  /** Statt einer Prüfung: warum es keine gibt (z. B. keine ausdrücklich genannte Teilgruppe). */
  hinweis?: string;
}) {
  const { fmt3: b } = useFmt3();
  if (!b) return null;
  const ui = b.uiTexte;
  return (
    <section className="card fmt3-bk-pruefung" data-fmt3-bereich="teilgruppen" aria-labelledby="fmt3-bk-tg-titel">
      <h3 id="fmt3-bk-tg-titel">Prüfung der Anpassungen nach FMT 3.0</h3>
      <p className="muted fmt3-bk-klein" style={{ marginTop: 0 }}>
        Je Phase und Teilgruppe drei getrennte Befunde: Ist der Bedarf gedeckt, bleibt die verlangte Tätigkeit erhalten
        (Zielwirkung F50), gibt es Ressourcenkonflikte. {E50_TEXT}.
      </p>
      {!pruefung || pruefung.teilgruppen.length === 0 ? (
        <p role="status">{hinweis ?? 'Noch keine Prüfung: Lege Teilgruppen an und lass das Vorgehen anpassen.'}</p>
      ) : (
        <>
          <p className="fmt3-bk-zeile">
            <strong>{pruefung.zusammenfassung.teilgruppen} Prüfungen:</strong> {pruefung.zusammenfassung.geprueft} geprüft (davon{' '}
            {pruefung.zusammenfassung.zuKlaeren} zu klären, {pruefung.zusammenfassung.nichtGedeckt} nicht gedeckt,{' '}
            {pruefung.zusammenfassung.gestuetzt} gestützt) · {pruefung.zusammenfassung.ausserhalb} außerhalb der 3.0-Prüfung ·{' '}
            {pruefung.zusammenfassung.keineAnpassung} ohne Anpassung · {pruefung.zusammenfassung.nichtPruefbar} nicht prüfbar
          </p>
          <div className="fmt3-bk-eintraege">
            {pruefung.teilgruppen.map((t) => (
              <TeilgruppenKarte key={t.id} t={t} ui={ui} phase={phaseLabel(t.stepKey)} />
            ))}
          </div>
        </>
      )}
      <div className="fmt3-bk-grenzen" aria-label="Zusagegrenzen">
        <strong>Zusagegrenzen</strong>
        <ul>
          <li>{zusagegrenzen(ui).teilgruppen}</li>
          {/* Zusagegrenze der Differenzierungsprüfung (ZUSAGEGRENZE), mit der Wendung zur Lernwirksamkeit wörtlich aus ui_texte. */}
          <li>{zusagegrenzen(ui).lernwirksamkeit}</li>
          <li>{DIFF_GRENZE}</li>
        </ul>
      </div>
    </section>
  );
}
