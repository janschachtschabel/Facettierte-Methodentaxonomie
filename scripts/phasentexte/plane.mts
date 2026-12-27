/**
 * Schritt 1b: plant die Abläufe mit der App ohne Sprachmodell und legt je Ablauf Phasen und WLO-Suchen ab.
 *
 *   npx tsx scripts/phasentexte/plane.mts <ein.jsonl aus vorbereiten.py> <plaene.jsonl> <suchen.jsonl>      (TEIL=i/n rechnet jeden n-ten Ablauf)
 *
 * Kette und Merkmale kommen aus den vorhandenen Etiketten statt aus dem Stundenleser. Gleiche Suchen verschiedener Abläufe stehen
 * einmal in der Suchdatei. Abläufe, für die die App nur eine einzelne Phase vorschlägt, zählt die Ausgabe und lässt sie aus.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { gestaltePhase, phasenVorlage, wloInhaltstypenFuerMethode } from '@fmt/core';
import { loadCatalogStore, schemeValues } from '../../apps/server/src/catalog-store.js';
import { buildScenarioPlanZeroLlm } from '../../apps/server/src/llm/briefings.js';
import { STAGE_TO_WLO_CONTEXT, WLO_INHALTSTYP_LABEL, istInhaltstyp } from '../../apps/server/src/routes/oer.js';
import { lernziele, suchstufen, themaAusPlanung, type Phase } from './bausteine.mjs';

const [ein, ausPlaene, ausSuchen] = process.argv.slice(2);
const [teil, von] = (process.env.TEIL || '0/1').split('/').map(Number);
const STUFE: Record<string, string> = {
  Primarstufe: 'primar', 'Sekundarstufe I': 'sek1', 'Sekundarstufe II': 'sek2', 'Berufliche Bildung': 'berufsbildung', Hochschule: 'hochschule', Erwachsenenbildung: 'erwachsenenbildung'
};
const MERKMALE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung'];

const store: any = loadCatalogStore('dist-data');
store.textmodell = null;
const interaktion = new Map(schemeValues(store.bundle, 'interaktion').map((w) => [w.id, w.label]));
const handlungen: ReadonlyMap<string, unknown> | ReadonlySet<string> = store.suchkern.suche.aktionen;
const auszeichnung = store.bundle.materialEntwurf?.auszeichnung.methoden ?? {};

/** Braucht die Methode Material zum Thema: ausdrücklich, oder vorzubereitendes bzw. besonderes Material mit einer Materialrolle. */
function brauchtThemenmaterial(kennung: string, rolle: readonly string[]): boolean {
  const m = auszeichnung[kennung];
  return !!m && (m.herkunft?.includes('thema') || (['vorzubereiten', 'speziell'].includes(m.bedarf) && rolle.length > 0));
}

const faelle = fs.readFileSync(ein, 'utf8').split('\n').filter(Boolean).filter((_, i) => i % von === teil).map((z) => JSON.parse(z));
const plaene = fs.openSync(ausPlaene, 'w');
const suchen = new Map<string, unknown>();
const zahl = { ablaeufe: 0, einzelphase: 0, phasen: 0, bedarf: 0 };
const start = Date.now();
for (const f of faelle) {
  const thema = themaAusPlanung(f.antwort) ?? f.begriffe.join(', ');
  const bildungsstufe = STUFE[f.bereich];
  // Die Etiketten kennen Lernhandlungen, die das Anfragefeld nicht annimmt (act.write).
  if (f.labels.handlung && !handlungen.has(f.labels.handlung)) f.labels.handlung = null;
  const merkmale = Object.fromEntries(MERKMALE.filter((m) => f.labels[m]).map((m) => [m, f.labels[m]]));
  const plan: any = await buildScenarioPlanZeroLlm(store, {
    text: f.text, thema, fach: f.fach ?? undefined, bildungsstufe, fachbereich: f.fachbereich && f.fachbereich !== 'uebergreifend' ? f.fachbereich : undefined, zieltyp: f.labels.kette ?? undefined, ...merkmale, umfang: 'voll'
  } as any);
  if (plan.modus === 'phase' || !plan.thematischeTabelle?.length) {
    zahl.einzelphase++;
    continue;
  }
  // Wiederholungen in späteren Stunden (0 Minuten) sind keine Phase dieser Stunde.
  const reihen = plan.thematischeTabelle.filter((r: any) => !r.wiederkehr && r.durationMin > 0);
  const phasen: Phase[] = reihen.map((r: any, i: number) => {
    const b = store.blocksById.get(r.methodId);
    const text = gestaltePhase(b, { thema, dauerMin: r.durationMin }, phasenVorlage(store.bundle, b.kennung));
    const rolle = wloInhaltstypenFuerMethode(store.data, b.kennung);
    return {
      nr: i + 1, von: reihen.length, phase: r.phaseLabel, dauerMin: r.durationMin, sozialform: (b.interaktion ?? []).map((x: string) => interaktion.get(x) ?? x),
      kennung: b.kennung, methode: b.name, kurz: b.kurzbeschreibung, schritte: b.durchfuehrung ?? [], lehrkraft: text.teacherAction, lernende: text.learnerAction,
      brauchtThemenmaterial: brauchtThemenmaterial(b.kennung, rolle), inhaltstypen: rolle.filter(istInhaltstyp).map((t) => WLO_INHALTSTYP_LABEL[t])
    };
  });
  const bedarf = phasen.filter((p) => p.brauchtThemenmaterial).length;
  const stufen = bedarf ? suchstufen(f.begriffe, f.oeh_uri ? [f.oeh_uri] : [], bildungsstufe ? STAGE_TO_WLO_CONTEXT[bildungsstufe] : null) : [];
  const suche = stufen.length ? crypto.createHash('sha1').update(JSON.stringify(stufen)).digest('hex').slice(0, 16) : null;
  if (suche) suchen.set(suche, { suche, stufen });
  zahl.ablaeufe++;
  zahl.phasen += phasen.length;
  zahl.bedarf += bedarf;
  fs.writeSync(plaene, JSON.stringify({ fall: f.fall, thema, fach: f.fach, stufe: f.niveau ?? f.bereich, bereich: f.bereich, ziele: lernziele(f.antwort), kette: f.labels.kette ?? null, begriffe: f.begriffe, suche, phasen }) + '\n');
}
fs.writeFileSync(ausSuchen, [...suchen.values()].map((s) => JSON.stringify(s) + '\n').join(''));
console.log(JSON.stringify({ ...zahl, suchen: suchen.size, sekunden: (Date.now() - start) / 1000, msJeAblauf: Math.round((Date.now() - start) / faelle.length) }));
