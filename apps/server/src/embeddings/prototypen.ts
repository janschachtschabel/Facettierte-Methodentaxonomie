import type { Baustein } from '@fmt/core';

// Shared by the static (Model2Vec) and the contextual embedding (text model): what each learning-goal kind (zielart) and
// each method stands for, as text to embed.
export const ZIELART_PROTOTYPEN: Array<{ code: string; label: string; text: string }> = [
  {
    code: 'fakten',
    label: 'Fakten & Begriffe',
    text: 'Vokabeln lernen einprägen auswendig abrufen Fachbegriffe benennen Merkwissen Definitionen Grundwortschatz Daten Faktenwissen wiederholen'
  },
  {
    code: 'konzepte',
    label: 'Konzepte & Zusammenhänge',
    text: 'verstehen Zusammenhänge erklären Begriff klären Systemverständnis Prinzip Ursache Wirkung Modell deuten Theorie einführen erarbeiten Grundlagen'
  },
  {
    code: 'prozeduren',
    label: 'Prozeduren & Üben',
    text: 'üben trainieren festigen automatisieren Rechenverfahren lösen Aufgaben rechnen Rechtschreibung Grammatik anwenden Routine sicher beherrschen Wiederholung vor Klassenarbeit'
  },
  {
    code: 'problemloesen',
    label: 'Forschen & Problemlösen',
    text: 'forschen entdecken experimentieren Versuch durchführen untersuchen Hypothese prüfen Phänomen beobachten Forschungsfrage Problem lösen knobeln analysieren'
  },
  {
    code: 'bewegung',
    label: 'Bewegung & praktische Fertigkeit',
    text: 'Sport Sporthalle Schwimmbad Hallenbad turnen balancieren klettern tanzen werfen springen sägen löten bohren feilen nähen kochen backen schweißen werkeln'
  },
  {
    code: 'kondition',
    label: 'Kondition & Ausdauer',
    text: 'Ausdauer Kraft Schnelligkeit Zirkeltraining Fitness Kondition Intervallmethode Dauermethode Pulskurve Parcours Laufen Sprint'
  },
  {
    code: 'urteilen',
    label: 'Urteilen & Diskutieren',
    text: 'diskutieren debattieren argumentieren bewerten urteilen Stellung beziehen ethisches Dilemma abwägen Pro und Contra Streitfrage Perspektiven kritisieren reflektieren'
  },
  {
    code: 'gestalten',
    label: 'Gestalten & Produzieren',
    text: 'gestalten erstellen produzieren malen zeichnen basteln komponieren Text schreiben Aufsatz Gedicht Plakat Podcast Video programmieren entwerfen kreativ entwickeln'
  },
  {
    code: 'handlung',
    label: 'Berufliche Handlung & Kommunikation',
    text: 'berufliche Handlung Arbeitsauftrag Lernfeld Kundengespräch Beratungsgespräch Verkaufsgespräch Pflege Fallbearbeitung planen ausführen kontrollieren Rollenspiel Praxis Alltagssituation Dialog'
  },
  {
    code: 'erfahrung',
    label: 'Erfahrung & Reflexion',
    text: 'eigene Erfahrungen austauschen Erlebnisse teilen Gefühle benennen sich selbst wahrnehmen Selbstreflexion Haltung Werte soziales Lernen Klassengemeinschaft einander kennenlernen persönliche Stärken Achtsamkeit'
  },
  {
    code: 'simulation',
    label: 'Simulation & Planspiel',
    text: 'Planspiel Simulation Rollen übernehmen Szenario durchspielen Verhandlung Konferenz simulieren Parlament Gericht Model United Nations Unternehmensspiel Entscheidungen im Spiel treffen auswerten'
  },
  {
    code: 'rezeption',
    label: 'Werke erschließen',
    text: 'Lektüre lesen Roman Gedicht Kurzgeschichte Jugendbuch Kunstwerk Gemälde Bildbetrachtung Film Musikstück hören deuten interpretieren erschließen literarisches Lernen Werk betrachten'
  }
];

/** Text that stands for a method in the embedding space: name, other names, short description, problem, areas. */
export function methodenText(b: Baustein): string {
  return [
    b.name,
    ...(b.alternativname || []),
    b.kurzbeschreibung,
    b.problem || '',
    ...(b.fachbereich || []),
    ...(b.ansatz || []),
    ...(b.durchfuehrung || []).slice(0, 3)
  ].join(' ');
}
