import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { InfoKnopf } from '../components/InfoKnopf.js';
import { ArtKopf } from '../components/ArtKopf.js';
import { ArtSuche, KeineTreffer } from '../components/ArtSuche.js';
import { useKatalogArt } from '../data/useKatalogArten.js';
import { SzenarioPruefung } from '../components/matrix/SzenarioPruefung.js';
import { MatrixAuswahlPanel } from '../components/matrix/MatrixAuswahlPanel.js';
import { TeilgruppenRegeln, passtRegel } from '../components/matrix/TeilgruppenRegeln.js';
import { useCatalog } from '../data/CatalogContext.js';
import { MatrixTabelle } from '../components/matrix/MatrixTabelle.js';
import { KlasseBeschreiben, type GruppeAusText } from '../components/matrix/KlasseBeschreiben.js';
import { HilfenInMethode } from '../components/matrix/HilfenInMethode.js';
import { ausgeschlosseneHilfen, wunschAusText } from '@fmt/core';
import {
  TOP_ANZAHL,
  VORLAGEN,
  bewerte,
  matrixCsv,
  matrixMarkdown,
  mitVorzeichen,
  MERKMAL_GRUPPEN,
  auswahlAus,
  passtMerkmal,
  type Bewertung,
  type MatrixAuswahl,
  type TopFilter
} from '../components/matrix/matrixRechnung.js';
import { exportMarkdownToPrintableHtml } from '../planner/arrangementOps.js';
import { holeTextsignale } from '../planner/textsignale.js';
import { DIFF_HANDOFF_KEY, loadActivePlannerDraft, printHtmlDocument } from '../planner/scenarioStorage.js';
import '../styles/matrix.css';

// Die bisherige Funktion (Szenario prüfen) steht jetzt in components/matrix/SzenarioPruefung.tsx; ihre Bausteine
// bleiben unter diesem Pfad erreichbar.
export {
  DIFF_HANDOFF_KEY,
  MATRIX_HINWEIS,
  MATRIX_TITEL,
  OHNE_METHODE_TEXT,
  OHNE_PLAN_3,
  STANDARDGRUPPEN_3,
  standJeTeilgruppe,
  standWort,
  type StandJeTeilgruppe
} from '../components/matrix/SzenarioPruefung.js';

/** Herkunft der Werte, einmal sichtbar auf der Seite. */
export const MATRIXWERT_HERKUNFT = 'Die Werte stammen aus der Differenzierungsmatrix; sie sind keine geprüfte Eignung.';
/** Was die Marke „Matrixwert“ bedeutet (Info-Knopf). */
export const MATRIXWERT_INFO =
  'Summe der Matrixwerte (−2 bis +2) über die gewählten Lernvoraussetzungen, im Verhältnis zum Höchstwert: −100 % bis +100 %. Keine empirische Effektstärke.';

const MERKMALE_GESAMT = MERKMAL_GRUPPEN.reduce((n, g) => n + g.merkmale.length, 0);

const TOP_LABEL: Record<TopFilter, string> = { top5: 'Top 5', top10: 'Top 10', alle: 'alle' };
const LEER_VORLAGEN = ['languageAndCulture', 'foerderLernen', 'highPerforming'];

type Reiter = 'massnahmen' | 'methode' | 'matrix';
const REITER: readonly Reiter[] = ['massnahmen', 'methode', 'matrix'];

export function DifferentiationPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const ansicht = searchParams.get('ansicht') === 'regeln' ? 'regeln' : 'matrix';
  const ausBaukasten = searchParams.get('source') === 'planner';
  const art = useKatalogArt('teilgruppen');

  const [auswahl, setAuswahl] = useState<MatrixAuswahl>({});
  const [vorlageId, setVorlageId] = useState<string | null>(null);
  const [mindest, setMindest] = useState(15);
  const [top, setTop] = useState<TopFilter>('top10');
  const [reiter, setReiter] = useState<Reiter>('massnahmen');
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [suche, setSuche] = useState('');
  const [altOffen, setAltOffen] = useState(ausBaukasten);
  const [klasse, setKlasse] = useState('');
  // Lesung des Stundenlesers zur Beschreibung der Klasse, wie im Baukasten; ohne Server bleibt es bei den Textregeln.
  const [lesung, setLesung] = useState<{ text: string; merkmale: Record<string, Record<string, number>> } | null>(null);
  useEffect(() => {
    if (!klasse.trim() || typeof fetch !== 'function') return;
    const abbruch = new AbortController();
    const warte = setTimeout(() => {
      void holeTextsignale(klasse, '', (url, init) => fetch(url, init), abbruch.signal).then((sig) => {
        if (sig?.merkmalsverteilung) setLesung({ text: klasse, merkmale: sig.merkmalsverteilung });
      });
    }, 400);
    return () => {
      clearTimeout(warte);
      abbruch.abort();
    };
  }, [klasse]);
  const gelesen = lesung?.text === klasse ? lesung.merkmale : undefined;
  const [gezeigt, setGezeigt] = useState<{ id: string; werte: MatrixAuswahl } | null>(null);
  const bausteine = useCatalog().bundle?.bausteine ?? [];
  const ohneHilfen = useMemo(() => ausgeschlosseneHilfen(wunschAusText(klasse, gelesen)), [klasse, gelesen]);

  const ergebnis = useMemo(() => bewerte(auswahl, mindest), [auswahl, mindest]);
  const anzahl = TOP_ANZAHL[top];
  const massnahmen = ergebnis.massnahmen.slice(0, anzahl);
  const vermeiden = ergebnis.vermeiden.slice(0, anzahl);
  const vorlage = VORLAGEN.find((v) => v.id === vorlageId);
  // Eine Vorlage gilt als gewählt, solange die Auswahl genau ihre Werte trägt.
  const vorlageAktiv = vorlage && JSON.stringify(Object.entries(auswahl).sort()) === JSON.stringify(Object.entries(vorlage.werte).sort()) ? vorlage : undefined;
  const leer = ergebnis.merkmale.length === 0;
  const gezeigtAktiv = gezeigt && JSON.stringify(Object.entries(auswahl).sort()) === JSON.stringify(Object.entries(gezeigt.werte).sort()) ? gezeigt.id : null;
  const ansehen = (g: GruppeAusText) => {
    const werte = auswahlAus(g.selectedValues);
    setAuswahl(werte);
    setVorlageId(null);
    setGezeigt({ id: g.id, werte });
  };

  const waehleVorlage = (id: string) => {
    const v = VORLAGEN.find((x) => x.id === id);
    if (!v) return;
    if (vorlageAktiv?.id === id) {
      setAuswahl({});
      setVorlageId(null);
      return;
    }
    setAuswahl({ ...v.werte });
    setVorlageId(id);
  };
  const setzeMerkmal = (merkmalId: string, auspraegungId: string) => {
    setAuswahl((a) => {
      const n = { ...a };
      if (auspraegungId) n[merkmalId] = auspraegungId;
      else delete n[merkmalId];
      return n;
    });
  };
  const zuruecksetzen = () => {
    setAuswahl({});
    setVorlageId(null);
    setMindest(15);
  };

  const zeige = (text: string) => {
    setHinweis(text);
    window.setTimeout(() => setHinweis(null), 3000);
  };
  const herunterladen = (inhalt: string, datei: string, typ: string) => {
    const blob = new Blob([inhalt], { type: typ });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = datei;
    a.click();
    URL.revokeObjectURL(url);
  };
  const csv = () => {
    herunterladen('﻿' + matrixCsv(ergebnis, [...massnahmen, ...vermeiden]), 'binnendifferenzierungsmatrix.csv', 'text/csv;charset=utf-8');
    zeige('Matrix als CSV gespeichert.');
  };
  const markdown = () => matrixMarkdown(ergebnis, massnahmen, vermeiden, MATRIXWERT_HERKUNFT, vorlageAktiv?.name);
  const kopieren = async () => {
    try {
      await navigator.clipboard.writeText(markdown());
      zeige('Checkliste als Markdown kopiert.');
    } catch {
      zeige('Kopieren nicht möglich. Nutze „Drucken / PDF“ oder die CSV.');
    }
  };
  const drucken = () => printHtmlDocument(exportMarkdownToPrintableHtml('Binnendifferenzierungsmatrix', markdown()));

  // Übergabe an den Baukasten wie bisher (DIFF_HANDOFF_KEY): die Auswahl als eine Teilgruppe; mit einem Entwurf im
  // Baukasten kommt sie zu dessen Teilgruppen und der Baukasten öffnet den Schritt „Teilgruppen“.
  type Uebergabe = { id: string; label: string; count?: number; personaId?: string; matrixValues: Record<string, string>; genannt?: string[]; beleg?: string };
  const uebergib = (neue: Uebergabe[]) => {
    const entwurf = loadActivePlannerDraft();
    const vorhandene = entwurf
      ? entwurf.groups
          .filter((g) => g.active && !neue.some((n) => n.id === g.id))
          .map((g) => ({
            id: g.id,
            label: g.label,
            count: g.count,
            personaId: g.personaId,
            matrixValues: g.matrixValues || {},
            ...(g.genannt ? { genannt: g.genannt } : {}),
            ...(g.ohneSchrift?.length ? { ohneSchrift: g.ohneSchrift } : {}),
            ...(g.ohneBewegung ? { ohneBewegung: true } : {})
          }))
      : [{ id: 'regel', label: 'Regelgruppe (ganze Klasse)', personaId: 'average', matrixValues: {} }];
    try {
      sessionStorage.setItem(DIFF_HANDOFF_KEY, JSON.stringify({ returnToStep3: Boolean(entwurf), groups: [...vorhandene, ...neue] }));
    } catch {
      // Ohne Speicher öffnet der Baukasten ohne Übergabe.
    }
    navigate('/?from=diff');
  };
  const inDenBaukasten = () =>
    uebergib([
      {
        id: vorlageAktiv ? `matrix-${vorlageAktiv.id}` : 'matrix-auswahl',
        label: vorlageAktiv ? vorlageAktiv.name : 'Teilgruppe aus der Matrix',
        ...(vorlageAktiv ? { personaId: vorlageAktiv.id } : {}),
        matrixValues: { ...auswahl }
      }
    ]);
  // Gelesene Teilgruppen mit Anzahl, genannten Werten und Textstelle, wie sie der Baukasten selbst aus dem Text liest.
  const textgruppenInDenBaukasten = (gruppen: GruppeAusText[]) =>
    uebergib(
      gruppen.map((g) => ({
        id: g.id,
        label: g.label,
        ...(g.count ? { count: g.count } : {}),
        ...(g.personaId ? { personaId: g.personaId } : {}),
        matrixValues: { ...(g.selectedValues || {}) },
        ...(g.genannt ? { genannt: [...g.genannt] } : {}),
        ...(g.beleg ? { beleg: g.beleg } : {})
      }))
    );

  const reiterTaste = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = REITER.indexOf(reiter) + (e.key === 'ArrowRight' ? 1 : -1);
    const n = REITER[(i + REITER.length) % REITER.length];
    setReiter(n);
    document.getElementById(`mx-reiter-${n}`)?.focus();
  };

  const zeile = (b: Bewertung, art: 'plus' | 'minus') => (
    <li key={b.massnahme.id} className="mx-massnahme">
      <div className="mx-massnahme-kopf">
        <strong className="mx-massnahme-name">{b.massnahme.name}</strong>
        <span className={`mx-wert mx-wert--${art}`} data-ausgeschlossen={b.ausgeschlossenDurch ? 'ja' : undefined}>
          {b.ausgeschlossenDurch ? 'ausgeschlossen: Zugang nicht gegeben' : <>Matrixwert {mitVorzeichen(b.prozent)} %</>}
        </span>
      </div>
      <div className="mx-massnahme-bereich">
        {b.massnahme.bereich} · {b.massnahme.kategorieName}
      </div>
      {art === 'plus' && <p className="mx-massnahme-umsetzung">{b.massnahme.umsetzung}</p>}
    </li>
  );

  const teilgruppenRegeln = useCatalog().bundle?.teilgruppen.merkmale ?? [];
  const regelTreffer = teilgruppenRegeln.filter((r) => passtRegel(suche, r)).length;
  const merkmalTreffer = MERKMAL_GRUPPEN.reduce((n, g) => n + g.merkmale.filter((m) => passtMerkmal(suche, m)).length, 0);

  const zeigeAnsicht = (id: 'matrix' | 'regeln') =>
    setSearchParams(
      (alt) => {
        const neu = new URLSearchParams(alt);
        neu.delete('regel');
        if (id === 'regeln') neu.set('ansicht', id);
        else neu.delete('ansicht');
        return neu;
      },
      { replace: true }
    );

  return (
    <div className="page-section mx">
      <header className="mx-kopf">
        <ArtKopf
          art={art}
          info={
            <>
              <p>
                Die Binnendifferenzierungsmatrix: Wähle Lernvoraussetzungen oder eine Teilgruppen-Vorlage und sieh, welche Differenzierungsmaßnahmen die
                Matrix dazu führt.
              </p>
              <p>
                {art.anzahl === null
                  ? '…'
                  : `Die ${art.anzahl} Teilgruppen-Regeln legen fest, wann der Baukasten tauscht oder eine Hilfe ergänzt. Die Matrix darunter führt ${MERKMALE_GESAMT} Lernvoraussetzungen.`}
              </p>
            </>
          }
        />
        <p className="mx-verweis">
          Eine konkrete Stunde planst du im <Link to="/">Baukasten (Schritt Teilgruppen)</Link>.
          {!leer && (
            <>
              {' '}
              <button type="button" className="mx-link" onClick={inDenBaukasten}>
                Auswahl als Teilgruppe in den Baukasten übernehmen
              </button>
            </>
          )}
        </p>
      </header>

      <ArtSuche
        wert={suche}
        onWert={setSuche}
        treffer={ansicht === 'regeln' ? regelTreffer : merkmalTreffer}
        gesamt={ansicht === 'regeln' ? art.anzahl ?? 0 : MERKMALE_GESAMT}
        einheit={ansicht === 'regeln' ? 'Teilgruppen-Regeln' : 'Lernvoraussetzungen'}
        platzhalter="z. B. Sprache, Konzentration"
        segment={
          <ul className="kat-segment" role="group" aria-label="Ansicht">
            {([['matrix', 'Matrix nutzen', null], ['regeln', 'Teilgruppen-Regeln', art.anzahl ?? '…']] as const).map(([id, text, n]) => (
              <li key={id}>
                <button type="button" aria-pressed={ansicht === id} onClick={() => zeigeAnsicht(id)}>
                  {text}
                  {n !== null && <span className="kat-anzahl"> ({n})</span>}
                </button>
              </li>
            ))}
          </ul>
        }
      />
      {ansicht === 'regeln' && <TeilgruppenRegeln suche={suche} />}
      {ansicht === 'matrix' && merkmalTreffer === 0 && <KeineTreffer />}

      {/* Bleibt beim Wechsel zu den Regeln bestehen, damit Eingaben und das Szenario aus dem Baukasten nicht verloren gehen. */}
      <div hidden={ansicht !== 'matrix'}>
      <KlasseBeschreiben text={klasse} gelesen={gelesen} onText={setKlasse} gezeigt={gezeigtAktiv} onAnsehen={ansehen} onUebernehmen={textgruppenInDenBaukasten} />
      <div className="mx-raster">
        <MatrixAuswahlPanel
          suche={suche}
          auswahl={auswahl}
          vorlageAktiv={vorlageAktiv?.id ?? null}
          mindest={mindest}
          onVorlage={waehleVorlage}
          onMerkmal={setzeMerkmal}
          onMindest={setMindest}
          onZuruecksetzen={zuruecksetzen}
        />

        <section className="mx-ergebnis" aria-label="Ergebnis">
          {leer ? (
            <div className="mx-leer">
              <h2>So gehst du vor</h2>
              <ol>
                <li>Wähle links eine Teilgruppen-Vorlage oder einzelne Lernvoraussetzungen.</li>
                <li>Stelle den Mindestwert ein: Er blendet schwache Matrixwerte aus.</li>
                <li>Lies die gereihten Maßnahmen oder die Matrix und exportiere sie bei Bedarf.</li>
              </ol>
              <p className="mx-leer-titel">Zum Ausprobieren:</p>
              <ul className="mx-leer-vorlagen">
                {LEER_VORLAGEN.map((id) => VORLAGEN.find((v) => v.id === id)!).map((v) => (
                  <li key={v.id}>
                    <button type="button" className="mx-vorlagekarte" onClick={() => waehleVorlage(v.id)}>
                      <strong>{v.name}</strong>
                      <span>{v.beschreibung}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mx-herkunft">{MATRIXWERT_HERKUNFT}</p>
            </div>
          ) : (
            <>
              <div className="mx-leiste">
                <div className="mx-reiter" role="tablist" aria-label="Ansicht des Ergebnisses" onKeyDown={reiterTaste}>
                  {REITER.map((r) => (
                    <button
                      key={r}
                      id={`mx-reiter-${r}`}
                      type="button"
                      role="tab"
                      aria-selected={reiter === r}
                      aria-controls={`mx-tafel-${r}`}
                      tabIndex={reiter === r ? 0 : -1}
                      onClick={() => setReiter(r)}
                    >
                      {r === 'massnahmen' ? `Maßnahmen (${ergebnis.massnahmen.length})` : r === 'methode' ? 'In einer Methode' : 'Matrix'}
                    </button>
                  ))}
                </div>
                <div className="mx-top" role="group" aria-label="Wie viele Maßnahmen" hidden={reiter === 'methode'}>
                  {(['top5', 'top10', 'alle'] as const).map((t) => (
                    <button key={t} type="button" aria-pressed={top === t} onClick={() => setTop(t)}>
                      {TOP_LABEL[t]}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mx-herkunft">
                {MATRIXWERT_HERKUNFT}
                <InfoKnopf thema="Matrixwert" rechts>
                  {MATRIXWERT_INFO}
                </InfoKnopf>
              </p>

              {reiter === 'massnahmen' ? (
                <div id="mx-tafel-massnahmen" role="tabpanel" aria-labelledby="mx-reiter-massnahmen" className="mx-tafel">
                  {massnahmen.length === 0 ? (
                    <p className="mx-nichts">Keine Maßnahme erreicht den Mindestwert von {mindest} %. Senke den Mindestwert.</p>
                  ) : (
                    <ol className="mx-liste" aria-label="Gereihte Maßnahmen">
                      {massnahmen.map((b) => zeile(b, 'plus'))}
                    </ol>
                  )}
                  {vermeiden.length > 0 && (
                    <section className="mx-vermeiden" aria-labelledby="mx-vermeiden-titel">
                      <h2 id="mx-vermeiden-titel">Eher vermeiden</h2>
                      <p className="mx-klein">Maßnahmen mit Matrixwert von −{mindest} % oder weniger.</p>
                      <ul className="mx-liste">{vermeiden.map((b) => zeile(b, 'minus'))}</ul>
                    </section>
                  )}
                </div>
              ) : reiter === 'methode' ? (
                <div id="mx-tafel-methode" role="tabpanel" aria-labelledby="mx-reiter-methode" className="mx-tafel">
                  <HilfenInMethode bausteine={bausteine} werte={Object.values(auswahl)} ohne={ohneHilfen} />
                </div>
              ) : (
                <div id="mx-tafel-matrix" role="tabpanel" aria-labelledby="mx-reiter-matrix" className="mx-tafel">
                  <MatrixTabelle merkmale={ergebnis.merkmale} massnahmen={massnahmen} vermeiden={vermeiden} />
                </div>
              )}

              <div className="mx-export" role="group" aria-label="Export">
                <button type="button" className="mx-knopf" onClick={csv}>
                  Matrix als CSV
                </button>
                <button type="button" className="mx-knopf" onClick={() => void kopieren()}>
                  Checkliste kopieren (Markdown)
                </button>
                <button type="button" className="mx-knopf" onClick={drucken}>
                  Drucken / PDF
                </button>
                <button type="button" className="mx-knopf mx-knopf--haupt" onClick={inDenBaukasten}>
                  In den Baukasten übernehmen
                </button>
              </div>
              <p className="mx-status" role="status" aria-live="polite">
                {hinweis}
              </p>
            </>
          )}
        </section>
      </div>

      {/* Bisherige Funktion: gehört zur Stundenplanung; bleibt hier, bis der Baukasten sie gleichwertig kann. */}
      <details className="mx-alt-aufklapper" open={altOffen}>
        <summary
          onClick={(e) => {
            // Gesteuert über den Zustand: der Inhalt wird erst beim Öffnen berechnet.
            e.preventDefault();
            setAltOffen((o) => !o);
          }}
        >
          <span className="mx-alt-titel">Szenario prüfen (bisherige Funktion)</span>
          <span className="mx-alt-zusatz">Unterrichtsszenario mit Teilgruppen prüfen, Anpassungsplan je Phase, Prüfung</span>
        </summary>
        {altOffen && <SzenarioPruefung />}
      </details>
      </div>
    </div>
  );
}
