/**
 * Vergleicht zwei Fassungen der LLM-Ausarbeitung in der App an denselben Phasen.
 *
 *   npx tsx scripts/phasentexte/app-vergleich.mts auftraege <phasen.jsonl> <versuch.jsonl> <plaene.jsonl> <auftraege.jsonl>
 *   npx tsx scripts/phasentexte/app-vergleich.mts paare <phasen.jsonl> <antworten-alt.jsonl> <antworten-neu.jsonl> <paare.jsonl> <texte.jsonl>
 *
 * auftraege schreibt je Phase genau die Anfrage, die die App für den Abschnitt mit dieser Phase stellt (buildElaborateBriefing); einmal
 * auf dem alten und einmal auf dem neuen Stand aufrufen und mit zieltexte.py antworten beantworten lassen. paare macht daraus die
 * Eingaben für zieltexte.py urteile: „heute“ ist die alte Fassung.
 */
import fs from 'node:fs';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { buildElaborateBriefing } from '../../apps/server/src/llm/briefings.js';
import { STUFE_JE_BEREICH, type Phase } from './bausteine.mjs';

const [befehl, ...pfade] = process.argv.slice(2);
const lies = (p: string): any[] => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const schreibe = (p: string, zeilen: unknown[]) => fs.writeFileSync(p, zeilen.map((z) => JSON.stringify(z) + '\n').join(''));

/** JSON der Antwort, auch wenn das Modell es in einen Codeblock setzt. */
const zeileAus = (text: string | null, key: string) => {
  try {
    return JSON.parse(text!.slice(text!.indexOf('{'), text!.lastIndexOf('}') + 1)).thematischeTabelle.find((r: { key: string }) => r.key === key);
  } catch {
    return undefined;
  }
};
const schluessel = (id: string) => `p${id.split('-').pop()}`;

if (befehl === 'auftraege') {
  const [ein, versuch, plaene, aus] = pfade;
  const store = loadCatalogStore('dist-data');
  const zeilen = new Map(lies(versuch).map((z) => [z.id, z]));
  const phasen = lies(ein);
  const faelle = new Set(phasen.map((p) => zeilen.get(p.id).fall));
  const plan = new Map(lies(plaene).filter((p) => faelle.has(p.fall)).map((p) => [p.fall, p]));
  schreibe(aus, phasen.map(({ id }) => {
    const z = zeilen.get(id);
    const p = plan.get(z.fall);
    const key = schluessel(id);
    const b = buildElaborateBriefing(store, {
      arrangement: { typ: 'Arrangement', reichweite: 'stunde', name: p.thema, zieltyp: p.kette ?? undefined, ablauf: { typ: 'Sequenz', teile: p.phasen.map((ph: Phase) => ({ typ: 'Einsatz', baustein: ph.kennung, dauerMin: ph.dauerMin })) } },
      thema: p.thema, fach: p.fach ?? undefined, bildungsstufe: STUFE_JE_BEREICH[p.bereich] ?? p.stufe, lernziele: p.ziele.map((s: string) => `- ${s}`).join('\n') || undefined,
      phasen: p.phasen.map((ph: Phase) => ({ key: `p${ph.nr}`, orderLabel: String(ph.nr), phaseLabel: ph.phase, durationMin: ph.dauerMin, methodId: ph.kennung, methodName: ph.methode })),
      oerRessourcen: z.material.map((m: any) => ({ stepKey: key, titel: m.titel, wwwurl: m.wwwurl ?? undefined, lizenz: m.lizenz, inhaltstyp: m.inhaltstyp ?? undefined, beschreibung: m.beschreibung ?? undefined }))
    } as any);
    const { prompt } = b.tableBatches.find((t) => t.phaseKeys.includes(key))!;
    return { custom_id: id, system: prompt.systemPrompt, eingabe: prompt.userPrompt };
  }));
} else if (befehl === 'paare') {
  const [ein, alt, neu, aus, texte] = pfade;
  const antworten = [alt, neu].map((p) => new Map(lies(p).map((z) => [z.id, z.text])));
  const text = (r: any) => `Vorgehen: ${r.methodProcedure} Lehrkraft: ${r.teacherAction} Lernende: ${r.learnerAction} Material: ${r.materialsAndOer}`;
  const paare = lies(ein).flatMap((p) => {
    const [a, n] = antworten.map((m) => zeileAus(m.get(p.id) ?? null, schluessel(p.id)));
    return a && n ? [{ ...p, heute: text(a), neu: text(n) }] : [];
  });
  schreibe(aus, paare);
  schreibe(texte, paare.map((p) => ({ id: p.id, text: p.neu })));
  // Vermerke zur Entstehung und interne Namen, die im fertigen Entwurf nichts zu suchen haben.
  const vermerk = /[Üü]bernommen|[Ee]rzeugt|laut Katalog|\bFMT\b|wwwurl|stepKey|groupAdaptations|keine? (WLO|OER)|nicht übergeben|zugeordnet, daher/;
  console.log(JSON.stringify({ paare: paare.length, mitVermerkAlt: paare.filter((p) => vermerk.test(p.heute)).length, mitVermerkNeu: paare.filter((p) => vermerk.test(p.neu)).length }));
} else throw new Error('auftraege oder paare');
