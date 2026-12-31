/**
 * „Automatisch zuordnen“ im Schritt Material: Der Server wählt für alle leeren Phasen Material aus (dieselbe Auswahl wie in
 * API und MCP, POST /api/oer/phasenmaterial), je Phase meist eines, höchstens zwei. Phasen, deren Methode keines braucht,
 * und Phasen ohne sicheren Treffer zum Thema bleiben leer, mit Grund und, wo es welche gibt, mit Material zur Wahl.
 */
import { useEffect, useRef, useState } from 'react';
import { getOerWwwUrl, type OerResource, type ScenarioPhaseRow } from '../../planner/scenarioModel.js';

/** Antwort von POST /api/oer/phasenmaterial je Phase. */
export interface PhasenVorschlag {
  key: string;
  material: OerResource[];
  /** Die nächstbesten Treffer zum Austauschen. */
  alternativen?: OerResource[];
  grund?: string;
  fehler?: string;
}

export interface PhasenmaterialAnfrage {
  thema: string;
  fach: string;
  fachbereich?: string;
  bildungsstufe: string;
  nurOffeneLizenz?: boolean;
  /** Schon vergebene Links: Der Server schlägt sie nicht noch einmal vor. */
  vergeben: string[];
}

/** Fragt den Server nach Material für die genannten Phasen. */
export async function holePhasenmaterial(rows: ScenarioPhaseRow[], a: PhasenmaterialAnfrage): Promise<Map<string, PhasenVorschlag>> {
  const res = await fetch('/api/oer/phasenmaterial', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phasen: rows.map((row) => ({ key: row.key, methode: row.methodId })),
      thema: a.thema,
      fach: a.fach,
      fachbereich: a.fachbereich || undefined,
      bildungsstufe: a.bildungsstufe,
      nurOffeneLizenz: Boolean(a.nurOffeneLizenz),
      vergeben: a.vergeben
    })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.fehler || 'Automatische Zuordnung fehlgeschlagen.');
  const mitLink = (l?: OerResource[]) => (l || []).map((m) => ({ ...m, wwwurl: m.wwwurl || m.url }));
  return new Map(
    ((json.phasen || []) as PhasenVorschlag[]).map((p) => [p.key, { ...p, material: mitLink(p.material), alternativen: mitLink(p.alternativen) }])
  );
}

export interface AutoErgebnisDaten {
  text: string;
  ohne: Array<{ key: string; name: string; grund: string; moeglich: OerResource[] }>;
}

interface Eingaben {
  scenarioRows: ScenarioPhaseRow[];
  thema: string;
  fach: string;
  fachbereich?: string;
  bildungsstufe: string;
  oerByStep: Record<string, OerResource[]>;
  onOerByStepChange: (next: Record<string, OerResource[]>) => void;
}

export function useAutoMaterial({ scenarioRows, thema, fach, fachbereich, bildungsstufe, oerByStep, onOerByStepChange }: Eingaben) {
  const [laeuft, setLaeuft] = useState(false);
  const [ergebnis, setErgebnis] = useState<AutoErgebnisDaten | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const oerRef = useRef(oerByStep);
  oerRef.current = oerByStep;
  /** Plan, zu dem eine Antwort noch passen muss: Thema und Phasen beim Eintreffen; leer nach dem Schließen. */
  const planKennung = JSON.stringify([thema, scenarioRows.map((r) => [r.key, r.methodId])]);
  const planRef = useRef(planKennung);
  planRef.current = planKennung;
  useEffect(() => {
    planRef.current = planKennung;
    return () => {
      planRef.current = '';
    };
  }, [planKennung]);

  const starte = async () => {
    const q = thema.trim();
    setFehler(null);
    setErgebnis(null);
    if (!q) {
      setErgebnis({ text: 'Trage zuerst im Schritt Vorhaben ein Thema ein, dann lassen sich Materialien vorschlagen.', ohne: [] });
      return;
    }
    const istLeer = (row: ScenarioPhaseRow) => !(oerRef.current[row.key] || []).length;
    const leer = scenarioRows.filter(istLeer);
    if (!leer.length) {
      setErgebnis({ text: 'Alle Phasen haben schon Material.', ohne: [] });
      return;
    }
    const kennung = planKennung;
    setLaeuft(true);
    try {
      const antwort = await holePhasenmaterial(leer, {
        thema: q,
        fach,
        fachbereich,
        bildungsstufe,
        vergeben: Object.values(oerRef.current).flat().map((x) => getOerWwwUrl(x))
      });
      // Der Plan hat sich inzwischen geändert oder der Schritt ist zu: Die Antwort gehört nicht mehr dazu.
      if (planRef.current !== kennung) return;
      // Während der Suche Zugeordnetes bleibt stehen.
      const next = { ...oerRef.current };
      let belegt = 0;
      for (const row of leer.filter(istLeer)) {
        const material = antwort.get(row.key)?.material || [];
        if (!material.length) continue;
        belegt++;
        next[row.key] = material;
      }
      if (belegt) onOerByStepChange(next);
      setErgebnis({
        text: belegt
          ? `${belegt} von ${leer.length} Phasen ${belegt === 1 ? 'hat' : 'haben'} Material bekommen, je Phase höchstens zwei. Ob es zur Methode passt, prüfst du selbst; austauschen kannst du es in der Suche.`
          : 'Für keine Phase gab es einen Vorschlag.',
        ohne: leer.flatMap((row) => {
          const p = antwort.get(row.key);
          if (!p || p.material.length) return [];
          return [{ key: row.key, name: `${row.orderLabel} · ${row.methodName}`, grund: p.grund || p.fehler || 'Kein Vorschlag.', moeglich: p.alternativen || [] }];
        })
      });
    } catch (e) {
      if (planRef.current === kennung) setFehler(e instanceof Error ? e.message : 'Automatische Zuordnung fehlgeschlagen.');
    } finally {
      setLaeuft(false);
    }
  };

  return { laeuft, ergebnis, fehler, starte };
}

/** Bis zu drei Materialien zur Wahl, jedes mit einem Knopf zum Tauschen oder Übernehmen. */
export function Alternativen({
  eintrag,
  vergeben,
  knopf,
  onWahl
}: {
  eintrag: OerResource[] | string | undefined;
  vergeben: ReadonlySet<string>;
  knopf: 'Tauschen' | 'Übernehmen';
  onWahl: (neu: OerResource) => void;
}) {
  if (eintrag === undefined || eintrag === 'laedt') return <p className="muted" style={{ margin: '4px 0 0' }}>Suche läuft…</p>;
  const frei = Array.isArray(eintrag) ? eintrag.filter((x) => !vergeben.has(getOerWwwUrl(x))) : [];
  if (!frei.length) return <p className="muted" style={{ margin: '4px 0 0' }}>{typeof eintrag === 'string' ? eintrag : 'Keine Alternativen gefunden.'}</p>;
  return (
    <ul style={{ listStyle: 'none', margin: '4px 0 0', padding: 0, display: 'grid', gap: 4 }}>
      {frei.map((x) => (
        <li key={getOerWwwUrl(x)} style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ minWidth: 0 }}>
            <a href={getOerWwwUrl(x)} target="_blank" rel="noreferrer">
              {x.title} ↗
            </a>
            {(x.resourceType || x.license) && <span className="muted"> · {[x.resourceType, x.license].filter(Boolean).join(' · ')}</span>}
          </span>
          <button type="button" className="btn btn-sm" aria-label={knopf === 'Tauschen' ? `Tauschen gegen ${x.title}` : `${x.title} übernehmen`} onClick={() => onWahl(x)}>
            {knopf}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Ergebnis von „Automatisch zuordnen“: ein Satz, darunter die Phasen ohne Vorschlag mit Grund und Material zur Wahl. */
export function AutoErgebnis({
  ergebnis,
  fehler,
  oerByStep,
  onUebernehmen
}: {
  ergebnis: AutoErgebnisDaten | null;
  fehler: string | null;
  oerByStep: Record<string, OerResource[]>;
  onUebernehmen: (stepKey: string, item: OerResource) => void;
}) {
  if (fehler) return <p className="msg msg-err" role="status">{fehler}</p>;
  if (!ergebnis) return null;
  const vergeben = new Set(Object.values(oerByStep).flat().map((x) => getOerWwwUrl(x)));
  // Leer gebliebene Phasen, die seither auch von Hand kein Material bekommen haben.
  const ohne = ergebnis.ohne.filter((p) => !(oerByStep[p.key] || []).length);
  return (
    <div role="status" className="bk-mat-auto bk-klein">
      <p>{ergebnis.text}</p>
      {ohne.length > 0 && (
        <details>
          <summary>
            {ohne.length === 1 ? 'Eine Phase ohne Vorschlag' : `${ohne.length} Phasen ohne Vorschlag`}
            {ohne.some((p) => p.moeglich.length) && ', teils mit möglichem Material'}
          </summary>
          <ul>
            {ohne.map((p) => (
              <li key={p.key}>
                {p.name}: {p.grund}
                {p.moeglich.length > 0 && <Alternativen eintrag={p.moeglich} vergeben={vergeben} knopf="Übernehmen" onWahl={(neu) => onUebernehmen(p.key, neu)} />}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
