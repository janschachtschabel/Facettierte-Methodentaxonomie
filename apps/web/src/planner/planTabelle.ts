/**
 * Der fertige Plan „Wer macht was in welcher Phase“ (Schritt Szenario und volle Druckfassung): je Phase Zeit, Methode,
 * was Lehrkraft und Lerngruppe tun, je Teilgruppe, was für sie vorgesehen ist, und womit gearbeitet wird (Verweise auf
 * die Anlagen). Grundlage sind allein die Spuren der Teilgruppen (letzte Prüfung und Entscheidungen der Lehrkraft) und
 * das zugeordnete Material; das Modell trägt selbst nichts ein und bewertet nichts.
 */
import type { Baustein } from '@fmt/core';
import { schritteNachRollen } from './ablaufRollen.js';
import type { GeneratedMaterialItem, LearnerGroup, OerResource, ScenarioPhaseRow, SubgroupMethodMap } from './scenarioModel.js';
import { getOerWwwUrl } from './scenarioModel.js';
import { safeExternalUrl } from './safeUrl.js';
import { zellenAn, type Spur, type SpurZelle } from './teilgruppenSpur.js';
import { linealMarken, type NebenPhase, type ZeitPhase } from './zeitleiste.js';

/** Was für eine Teilgruppe in einer Phase vorgesehen ist. */
export type PlanZellArt = 'gleich' | 'hilfe' | 'methode';

export interface PlanGruppenEintrag {
  art: PlanZellArt;
  /** Noch nicht entschieden (Vorschlag aus der Prüfung, im Schritt Teilgruppen offen). */
  offen: boolean;
  /** Überschrift: „wie alle“, „Hilfe: …“, „Andere Methode: …“. */
  titel: string;
  /** Ein Satz, was die Gruppe tut. */
  text?: string;
  /** Kurzablauf einer anderen Methode: wer tut was, nach dem Wortlaut der Katalogschritte. */
  schritte?: string[];
  /** Dauer einer anderen Methode (läuft parallel zur Klasse in dieser Phase). */
  dauerMin?: number;
  /** Ort in der Phase, wenn nicht die Phase selbst (eingebettete Methode, Zweig). */
  ort?: string;
}

/** Was die Ausarbeitung zum Thema für eine Phase geschrieben hat. */
export interface PhasenThemaText {
  ablauf?: string;
  lehrkraft?: string;
  lernende?: string;
}

export interface PlanZeile {
  key: string;
  nr: string;
  zeit: string;
  phaseLabel: string;
  methode: string;
  minuten: number;
  lehrkraft: string;
  lernende: string;
  /** Ablauf der Phase zum Thema (Phasentexte ohne KI oder mit KI); fehlt in der rein methodischen Ansicht. */
  ablauf?: string;
  /** Je Teilgruppe (id) die Einträge dieser Phase; mindestens einer („wie alle“). */
  gruppen: Record<string, PlanGruppenEintrag[]>;
  /** Nummern der Anlagen, die zu dieser Phase gehören. */
  anlagen: number[];
  /** Zeile außerhalb des Hauptablaufs (Wiederkehr, Begleitstrang). */
  neben?: boolean;
}

export interface Anlage {
  nr: number;
  titel: string;
  art: string;
  quelle: string;
  lizenz?: string;
  url?: string;
  stepKey: string;
  /** „Phase 2 · Erarbeitung“. */
  phase: string;
  /** Teilgruppe, für die das Material gedacht ist (übernommene Hilfe). */
  gruppe?: string;
}

export interface PlanGruppe {
  id: string;
  label: string;
  anzahl?: number;
}

export interface PlanModell {
  gruppen: PlanGruppe[];
  zeilen: PlanZeile[];
  anlagen: Anlage[];
}

const MATERIAL_ART: Record<string, string> = {
  hilfe: 'Hilfe für eine Teilgruppe',
  arbeitsblatt: 'Arbeitsblatt',
  infoblatt: 'Infoblatt',
  quiz: 'Kurz-Quiz',
  checkliste: 'Checkliste',
  versuchsanleitung: 'Versuchsanleitung',
  diskussionskarten: 'Diskussionskarten',
  glossar: 'Glossar',
  begleitstrang: 'Begleitstrang'
};

const ohneArt = (text: string) => text.replace(/^(Hilfe|Andere Methode|Eigene Methode):\s*/, '');

/** Kurzablauf einer Methode, je Schritt mit der handelnden Rolle. */
export function kurzablauf(block: Baustein | undefined, begriffe: { lehrende: string; lernende: string }): string[] {
  return schritteNachRollen(block?.durchfuehrung || []).map((s) =>
    s.wer === 'gemeinsam'
      ? `Gemeinsam: ${s.text}`
      : s.wer === 'vorbereitung'
        ? `Vorbereitung: ${s.text}`
        : `${s.wer === 'lehrkraft' ? begriffe.lehrende : begriffe.lernende}: ${s.text}`
  );
}

function eintragVon(
  z: SpurZelle,
  opts: { minuten: number; groupId: string; subgroupMethods: SubgroupMethodMap; blocksById: Map<string, Baustein>; begriffe: { lehrende: string; lernende: string } }
): PlanGruppenEintrag {
  const ort = z.ort ? { ort: z.ort } : {};
  if (z.art === 'gleich' || z.status === 'abgelehnt') return { art: 'gleich', offen: false, titel: 'wie alle', ...ort };
  const offen = z.status === 'offen';
  if (z.art === 'hilfe') {
    const namen = ohneArt(z.text);
    const abbau = z.antwort?.hilfen.map((h) => h.abbau).filter(Boolean)[0];
    return {
      art: 'hilfe',
      offen,
      titel: `Hilfe: ${namen}`,
      text: `Arbeitet in derselben Methode wie alle und nutzt dabei die Hilfe.${abbau ? ` Wann sie entfällt: ${abbau}` : ''}`,
      ...ort
    };
  }
  const kennung = z.art === 'tausch' ? z.vorschlag?.zuKennung : opts.subgroupMethods[z.stepKey]?.[opts.groupId];
  const block = kennung ? opts.blocksById.get(kennung) : undefined;
  const name = block?.name ?? ohneArt(z.text);
  return {
    art: 'methode',
    offen,
    titel: `Andere Methode: ${name}`,
    text: `Arbeitet parallel zur Klasse mit ${name}.`,
    schritte: kurzablauf(block, opts.begriffe),
    dauerMin: opts.minuten,
    ...ort
  };
}

export function planModell(opts: {
  haupt: ZeitPhase[];
  neben: NebenPhase[];
  rows: ScenarioPhaseRow[];
  bahnen: Array<{ gruppe: LearnerGroup; spur: Spur | null }>;
  subgroupMethods: SubgroupMethodMap;
  blocksById: Map<string, Baustein>;
  oerByStep: Record<string, OerResource[]>;
  generatedMaterials: GeneratedMaterialItem[];
  begriffe: { lehrende: string; lernende: string };
  /** Texte zum Thema je Phase (key); ohne sie zeigt der Plan nur, was die Methode vorsieht. */
  themaTexte?: Map<string, PhasenThemaText>;
}): PlanModell {
  const { haupt, neben, rows, bahnen, subgroupMethods, blocksById, oerByStep, generatedMaterials, begriffe, themaTexte } = opts;
  const texte = (key: string, r: ScenarioPhaseRow | undefined) => {
    const t = themaTexte?.get(key);
    return {
      lehrkraft: t?.lehrkraft?.trim() || r?.teacherRole || '',
      lernende: t?.lernende?.trim() || r?.learnerRole || '',
      ...(t?.ablauf?.trim() ? { ablauf: t.ablauf.trim() } : {})
    };
  };
  const rowVon = new Map(rows.map((r) => [r.key, r]));
  const aktive = bahnen.filter((b) => b.spur);
  const gruppen: PlanGruppe[] = aktive.map((b) => ({ id: b.gruppe.id, label: b.gruppe.label, ...(b.gruppe.count ? { anzahl: b.gruppe.count } : {}) }));
  const labelVon = new Map(bahnen.map((b) => [b.gruppe.id, b.gruppe.label]));
  const { starts } = linealMarken(haupt.map((p) => p.minuten));
  const anlagen: Anlage[] = [];

  const anlagenFuer = (keys: string[], phase: string): number[] => {
    const nrn: number[] = [];
    for (const k of keys) {
      for (const o of oerByStep[k] || []) {
        const nr = anlagen.length + 1;
        anlagen.push({
          nr,
          titel: o.title,
          art: o.resourceType || 'Freies Material',
          quelle: o.source === 'manual' ? 'Eigene Quelle' : 'WirLernenOnline',
          ...(o.license ? { lizenz: o.license } : {}),
          ...(safeExternalUrl(getOerWwwUrl(o)) ? { url: safeExternalUrl(getOerWwwUrl(o)) } : {}),
          stepKey: k,
          phase
        });
        nrn.push(nr);
      }
      for (const m of generatedMaterials.filter((x) => x.stepKey === k)) {
        const nr = anlagen.length + 1;
        anlagen.push({
          nr,
          titel: m.title,
          art: MATERIAL_ART[m.materialType] ?? m.materialType,
          quelle: 'Eigenes Material',
          stepKey: k,
          phase,
          ...(m.groupId && labelVon.get(m.groupId) ? { gruppe: labelVon.get(m.groupId) } : {})
        });
        nrn.push(nr);
      }
    }
    return nrn;
  };

  const gruppenAn = (key: string, minuten: number) =>
    Object.fromEntries(
      aktive.map(({ gruppe, spur }) => {
        const zellen = zellenAn(spur!, key);
        const eintraege = zellen.map((z) => eintragVon(z, { minuten, groupId: gruppe.id, subgroupMethods, blocksById, begriffe }));
        const abw = eintraege.filter((e) => e.art !== 'gleich');
        return [gruppe.id, abw.length ? abw : [{ art: 'gleich' as const, offen: false, titel: 'wie alle' }]];
      })
    );

  const zeilen: PlanZeile[] = haupt.map((p, i) => {
    const r = rowVon.get(p.key);
    return {
      key: p.key,
      nr: p.nr,
      zeit: `${starts[i]}–${starts[i] + p.minuten} min`,
      phaseLabel: p.phaseLabel,
      methode: p.name,
      minuten: p.minuten,
      ...texte(p.key, r),
      gruppen: gruppenAn(p.key, p.minuten),
      anlagen: anlagenFuer([p.key, ...p.eingebettet, ...p.zweige], `Phase ${p.nr} · ${p.phaseLabel}`)
    };
  });
  for (const n of neben) {
    const r = rowVon.get(n.key);
    zeilen.push({
      key: n.key,
      nr: n.art === 'wiederkehr' ? '◆' : '═',
      zeit: n.art === 'wiederkehr' ? 'später' : 'nebenher',
      phaseLabel: n.art === 'wiederkehr' ? `Wiederkehr: ${n.beschreibung}` : 'Begleitstrang neben dem Hauptablauf',
      methode: n.name,
      minuten: n.minuten,
      ...texte(n.key, r),
      gruppen: gruppenAn(n.key, n.minuten),
      anlagen: anlagenFuer([n.key], n.art === 'wiederkehr' ? `Wiederkehr · ${n.name}` : `Begleitstrang · ${n.name}`),
      neben: true
    });
  }
  return { gruppen, zeilen, anlagen };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function eintragHtml(e: PlanGruppenEintrag): string {
  if (e.art === 'gleich') return `<span class="ruhig">wie alle</span>`;
  const kopf = `${e.offen ? '<em>Vorschlag, noch offen:</em> ' : ''}${e.ort ? `${esc(e.ort)}: ` : ''}<strong>${esc(e.titel)}</strong>${e.dauerMin ? ` (${e.dauerMin} min)` : ''}`;
  const text = e.text && !e.offen ? `<br>${esc(e.text)}` : '';
  const schritte = !e.offen && e.schritte?.length ? `<ol>${e.schritte.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : '';
  return `${kopf}${text}${schritte}`;
}

const womitHtml = (z: PlanZeile) => (z.anlagen.length ? z.anlagen.map((n) => `Anlage ${n}`).join(', ') : '–');

/**
 * Volle Druckfassung: bis zu zwei Teilgruppen als Tabelle mit einer Spalte je Teilgruppe, bei mehr je Phase ein
 * Abschnitt je Akteur (sonst wird die Tabelle auf A4 unlesbar); danach die Anlagen.
 */
export function planModellHtml(m: PlanModell, spalten: { lehrende: string; lernende: string }): { plan: string; anlagen: string } {
  const mitAblauf = m.zeilen.some((z) => z.ablauf);
  const gruppeKopf = (g: PlanGruppe) => `${esc(g.label)}${g.anzahl ? ` (${g.anzahl})` : ''}`;
  let plan: string;
  if (m.gruppen.length <= 2) {
    const kopf = ['Zeit', 'Phase und Methode', ...(mitAblauf ? ['Ablauf zum Thema'] : []), spalten.lehrende, spalten.lernende, ...m.gruppen.map(gruppeKopf), 'Womit']
      .map((t) => `<th scope="col">${t}</th>`)
      .join('');
    const zeilen = m.zeilen
      .map(
        (z) =>
          `<tr><td>${esc(z.zeit)}</td><th scope="row"><strong>${esc(z.methode)}</strong><br>${esc(z.nr)} · ${esc(z.phaseLabel)}</th>${mitAblauf ? `<td>${esc(z.ablauf || '')}</td>` : ''}<td>${esc(z.lehrkraft)}</td><td>${esc(z.lernende)}</td>${m.gruppen
            .map((g) => `<td>${(z.gruppen[g.id] || []).map(eintragHtml).join('<br>')}</td>`)
            .join('')}<td>${womitHtml(z)}</td></tr>`
      )
      .join('');
    plan = `<table class="plan-wer"><caption>Wer macht was in welcher Phase</caption><thead><tr>${kopf}</tr></thead><tbody>${zeilen}</tbody></table>`;
  } else {
    plan = m.zeilen
      .map(
        (z) =>
          `<section class="plan-phase"><h3>${esc(z.nr)} · ${esc(z.phaseLabel)}: ${esc(z.methode)} (${esc(z.zeit)})</h3>${z.ablauf ? `<p class="plan-ablauf">${esc(z.ablauf)}</p>` : ''}<dl><dt>${esc(spalten.lehrende)}</dt><dd>${esc(z.lehrkraft)}</dd><dt>${esc(spalten.lernende)}</dt><dd>${esc(z.lernende)}</dd>${m.gruppen
            .map((g) => `<dt>${gruppeKopf(g)}</dt><dd>${(z.gruppen[g.id] || []).map(eintragHtml).join('<br>')}</dd>`)
            .join('')}<dt>Womit</dt><dd>${womitHtml(z)}</dd></dl></section>`
      )
      .join('');
    plan = `<h2>Wer macht was in welcher Phase</h2>${plan}`;
  }
  const anlagen = m.anlagen.length
    ? `<h2>Anlagen</h2><ol class="anlagen">${m.anlagen
        .map(
          (a) =>
            `<li><strong>Anlage ${a.nr}: ${esc(a.titel)}</strong> · ${esc(a.art)} · ${esc(a.quelle)}${a.lizenz && a.lizenz !== a.quelle ? ` · ${esc(a.lizenz)}` : ''}<br>${esc(a.phase)}${a.gruppe ? ` · für ${esc(a.gruppe)}` : ''}${a.url ? `<br><a href="${esc(a.url)}">${esc(a.url)}</a>` : ''}</li>`
        )
        .join('')}</ol>`
    : '';
  return { plan, anlagen };
}
