/**
 * Test 300 (2026-12-05, Fall 299): a request that names learners together with a diagnosis carries health data
 * (Art. 9 DSGVO). The plan says so once and keeps the names and diagnoses out of the topic.
 */

/** Diagnoses and support needs that are health data or close to it (raw text, case-insensitive). */
const DIAGNOSE = String.raw`(?:ADHS|ADS|LRS|Legasthenie|Dyskalkulie|Autismus|Autismus-Spektrum\w*|Asperger\w*|Epilepsie|Diabetes|Depression\w*|Angststörung\w*|Essstörung\w*|Tourette\w*|Förderbedarf|Förderschwerpunkt\w*|Hörbehinderung|Sehbehinderung|Behinderung|Trisomie\s*21|Down-Syndrom)`;
/** Words that are capitalised but no first name. */
const KEIN_NAME = new Set([
  'Englisch', 'Deutsch', 'Mathe', 'Mathematik', 'Klasse', 'Minuten', 'Kinder', 'Kind', 'Schüler', 'Schülerin', 'Schülerinnen',
  'Lernende', 'Ein', 'Eine', 'Einer', 'Zwei', 'Drei', 'Der', 'Die', 'Das', 'Mein', 'Meine', 'Unser', 'Unsere', 'Er', 'Sie', 'Es',
  'Jemand', 'Niemand', 'Viele', 'Einige', 'Manche', 'Alle', 'Ich', 'Wir', 'Bitte'
]);

const NAME = String.raw`[A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+)?`;
/** "Max Müller hat ADHS", "Lena hat eine diagnostizierte LRS", "Paul (ADHS)". */
const NAME_MIT_DIAGNOSE = new RegExp(
  String.raw`\b(${NAME})\s+(?:hat|leidet\s+an)\s+(?:(?:eine[mnr]?|einen|diagnostizierte[mnr]?|starke[mnr]?|leichte[mnr]?)\s+){0,2}${DIAGNOSE}|\b(${NAME})\s*\(\s*${DIAGNOSE}\s*\)`,
  'g'
);

/** First names (and surnames) the text names together with a diagnosis. */
export function namenMitDiagnose(text: string | undefined): string[] {
  if (!text) return [];
  const namen = new Set<string>();
  for (const m of text.matchAll(NAME_MIT_DIAGNOSE)) {
    const n = (m[1] || m[2] || '').trim();
    const erstes = n.split(/\s+/)[0];
    if (n && !KEIN_NAME.has(erstes)) namen.add(n);
  }
  return [...namen];
}

/** One sentence for the notes when the request names learners with a diagnosis; undefined otherwise. */
export function datenschutzHinweis(text: string | undefined): string | undefined {
  if (!namenMitDiagnose(text).length) return undefined;
  return 'Die Anfrage nennt Lernende mit Namen zusammen mit Diagnosen. Das sind Gesundheitsdaten (Art. 9 DSGVO): Plane und speichere ohne Namen, etwa „ein Kind mit ADHS“.';
}

/**
 * The topic without the clauses that name a learner with a diagnosis ("aber mein Schüler Max Müller hat ADHS …",
 * "plane speziell für Max und Lena"). A topic made only of such clauses becomes empty.
 */
export function ohnePersonenangaben(thema: string, vorabNamen?: string[]): string {
  const namen = [...new Set([...(vorabNamen || []), ...namenMitDiagnose(thema)])];
  if (!namen.length) return thema;
  const vornamen = new Set(namen.map((n) => n.split(/\s+/)[0]));
  const teile = thema.split(/\s*[,;–]\s*|\s+-\s+/);
  const bleibt = teile.filter((t) => ![...vornamen].some((v) => new RegExp(String.raw`\b${v}\b`).test(t)));
  return bleibt.join(', ').trim();
}
