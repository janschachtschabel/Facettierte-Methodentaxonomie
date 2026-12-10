#!/usr/bin/env node
// Tabelle aller Facetten: Träger, Belegung an Methoden, ob sie an Methoden sinnvoll sind, und Lücken.
// Aufruf: node scripts/fmt4/facetten-abdeckung.mjs > docs/datenpflege/facetten-abdeckung.md
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const fmt4 = join(root, 'data', 'fmt4');
const register = JSON.parse(readFileSync(join(fmt4, 'facetten.json'), 'utf8'));
const profile = readdirSync(join(fmt4, 'methoden'))
  .filter((d) => d.endsWith('.json'))
  .map((d) => JSON.parse(readFileSync(join(fmt4, 'methoden', d), 'utf8')));
const methoden = profile.filter((p) => p.eintragsart === 'methode');
const hilfen = profile.filter((p) => p.eintragsart === 'hilfe');

// Einschätzung: P = an jede Methode (Pflicht), Z = nur wo zutreffend, H = nur an Hilfen.
// Leerstellen bei Z sind meist gewollt; bei P sind sie Lücken oder bewusste Ausnahmen.
const SOLL = {
  'method.approach': 'P', 'method.function': 'P', 'engagement.icap': 'P', 'world.reference': 'P',
  'guidance.level': 'P', 'decision.authority': 'P', 'method.granularity': 'P', 'activity.grouping': 'P',
  'teacher.role': 'P', 'ai.role': 'P', 'representation.form': 'P', 'delivery.place': 'P', 'delivery.time': 'P',
  'differentiation.mode': 'P', 'performance.action': 'P', 'task.knowledge_type': 'P', 'task.demand_level': 'P',
  'objective.supported_process': 'P', 'learning_state.produces': 'P', 'feedback.source': 'P',
  'feedback.timing': 'P', 'subject.area': 'P', 'requirements.technology': 'P', 'requirements.internet': 'P',
  'method.class': 'P', 'method.purpose': 'P', 'method.action_level': 'P',
  'support.function': 'H',
};
const GRUND = {
  'support.function': 'nur Hilfen; an Methoden kommt der Wert aus Kooperationsstrukturen',
  'subject.discipline': 'nur fachgebundene Methoden (Entscheidung 2026-12-05)',
  'education.sector': 'Eignung: nur mit Begründung und Grundlage',
  'learner.prior_knowledge': 'Eignung: nur mit Begründung; sonst Sache der Situation',
  'learning_state.requires': 'nur wenn ein Vorzustand nötig ist',
  'requirements.literacy': 'nur bei Schriftbedarf',
  'requirements.space': 'nur bei Raumbedarf',
  'requirements.equipment': 'nur bei Fachausstattung',
  'requirements.ai': 'nur KI-Methoden',
  'method.specialized': 'nur spezialisierte Methoden',
  'method.family': 'nur Methodenfamilien',
  'access.design': 'nur Methoden mit eigener Zugangsgestaltung',
  'cooperation.condition': 'nur kooperative Strukturen',
  'workflow.repetition': 'nur Methoden mit Terminen oder Wiederholung',
  'feedback.information': 'wo Rückmeldung inhaltlich gestuft ist',
  'feedback.level': 'wo Rückmeldung vorkommt',
  'assessment.norm': 'wo beurteilt wird',
  'sequencing.order': 'wo Instruktion und Problem zeitlich geordnet sind',
  'sequencing.blocking': 'nur Übungsformen',
  'sequencing.spacing': 'nur Übungsformen',
};

const aktiv = new Map(); const vorschlag = new Map(); const werte = new Map();
const add = (m, k, v) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(v); };
for (const p of methoden) {
  for (const a of p.aussagen ?? []) {
    if ((a.stand ?? 'aktiv') === 'aktiv') { add(aktiv, a.facette, p.kennung); add(werte, a.facette, JSON.stringify(a.wert)); }
    else add(vorschlag, a.facette, p.kennung);
  }
}
const hilfeBelegt = (id) => hilfen.filter((h) => (h.aussagen ?? []).some((a) => a.facette === id && (a.stand ?? 'aktiv') === 'aktiv')).length;
const n = methoden.length;
const fehlend = (id) => methoden.filter((p) => !aktiv.get(id)?.has(p.kennung)).map((p) => p.kennung).sort();

const z = [];
z.push('# Facetten: Träger, Belegung und Lücken');
z.push('');
z.push(`Erzeugt mit \`node scripts/fmt4/facetten-abdeckung.mjs\` aus \`data/fmt4\` (${n} Methoden, ${hilfen.length} Hilfen). Nur Bericht, ändert keine Daten.`);
z.push('');
z.push('Spalten: **Soll** = P an jede Methode, Z nur wo zutreffend, H nur an Hilfen. **aktiv** = Methoden mit mindestens einer aktiven Aussage, **Vorschl.** = Methoden mit Aussagen im Stand `vorschlag` (wirken nicht), **Werte** = verschiedene aktive Werte.');
z.push('');
z.push('## Methodenfacetten');
z.push('');
z.push('| Facette | Bezeichnung | W-Felder | Art | Rolle | Kraft | Wirkung | Soll | aktiv | Vorschl. | Werte | Hilfen | Bemerkung |');
z.push('|---|---|---|---|---|---|---|---|---:|---:|---:|---:|---|');
const luecken = [];
for (const f of register.methoden_facetten) {
  const soll = SOLL[f.id] ?? 'Z';
  const belegt = aktiv.get(f.id)?.size ?? 0;
  const vor = vorschlag.get(f.id)?.size ?? 0;
  let bem = GRUND[f.id] ?? '';
  if (soll === 'P' && belegt < n) {
    const fehl = fehlend(f.id);
    bem = `fehlt an ${fehl.length}` + (fehl.length <= 12 ? `: ${fehl.join(', ')}` : '');
    luecken.push({ id: f.id, fehl, vor });
  }
  z.push(`| \`${f.id}\` | ${f.label} | ${(f.w_felder ?? []).join(', ')} | ${f.aussageart ?? ''} | ${f.rolle ?? ''} | ${f.kraft ?? ''} | ${f.matching ?? ''} | ${soll} | ${belegt} | ${vor} | ${werte.get(f.id)?.size ?? 0} | ${hilfeBelegt(f.id)} | ${bem} |`);
}
z.push('');
z.push('## Szenariofacetten (Träger Szenario, nie an Methoden)');
z.push('');
z.push('| Facette | Bezeichnung | Vokabular |');
z.push('|---|---|---|');
for (const f of register.szenario_facetten) z.push(`| \`${f.id}\` | ${f.label} | ${f.vokabular?.schema ?? f.werttyp ?? ''} |`);
z.push('');
z.push('## Vorgesehene Szenariofacetten (noch nicht im Anfragevertrag)');
z.push('');
z.push('| Facette | Bezeichnung | W-Felder | Stand | Anmerkung |');
z.push('|---|---|---|---|---|');
for (const f of register.szenario_vorgesehen) z.push(`| \`${f.id}\` | ${f.label} | ${(f.w_felder ?? []).join(', ')} | ${f.stand ?? ''} | ${(f.anmerkung ?? '').replace(/\|/g, '/')} |`);
z.push('');
z.push('## Lücken bei Pflichtfacetten');
z.push('');
for (const l of luecken) z.push(`- \`${l.id}\`: ${l.fehl.length} ohne aktive Aussage${l.vor ? `, ${l.vor} mit Vorschlag` : ''}${l.fehl.length > 12 ? '' : ` (${l.fehl.join(', ')})`}`);
z.push('');
// Abhängige Lücken: Rückmeldung vorhanden, aber Zeitpunkt/Ebene/Gehalt fehlt; Beurteilung ohne Bezugsnorm
const mit = (id) => aktiv.get(id) ?? new Set();
const abh = [
  ['feedback.source', 'feedback.timing'], ['feedback.source', 'feedback.level'], ['feedback.source', 'feedback.information'],
  ['assessment.function', 'assessment.norm'],
];
z.push('## Abhängige Lücken');
z.push('');
z.push('| hat | fehlt | Anzahl |');
z.push('|---|---|---:|');
for (const [a, b] of abh) z.push(`| \`${a}\` | \`${b}\` | ${[...mit(a)].filter((k) => !mit(b).has(k)).length} |`);
z.push('');
process.stdout.write(z.join('\n'));
