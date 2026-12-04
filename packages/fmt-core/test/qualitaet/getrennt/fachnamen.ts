/**
 * Fachnamen-Reihe (Jan, 2026-12-04: „ein Fach wird vom User nicht immer gleich benannt, z. B. Mathe oder Mathematik“).
 * Je Fach die üblichen Schreibweisen, Kürzel und Wortverbindungen in einem kurzen Satz, mit der Kennung des Vertrags.
 * Gemessen wird nur das Fach.
 */
export const FACHNAMEN: Array<[fach: string, schreibweisen: string[]]> = [
  ['mathematik', ['Mathematik', 'Mathe', 'Matheunterricht', 'Mathestunde', 'Ma']],
  ['deutsch', ['Deutsch', 'Deutschunterricht', 'De']],
  ['englisch', ['Englisch', 'Englischunterricht', 'Engl.', 'E']],
  ['franzoesisch', ['Französisch', 'Franz', 'Frz.']],
  ['latein', ['Latein', 'Lateinunterricht']],
  ['spanisch', ['Spanisch', 'Spanischunterricht']],
  ['biologie', ['Biologie', 'Bio', 'Biounterricht']],
  ['chemie', ['Chemie', 'Chemieunterricht', 'Ch']],
  ['physik', ['Physik', 'Physikunterricht', 'Ph']],
  ['informatik', ['Informatik', 'Info', 'Informatikunterricht']],
  ['geschichte', ['Geschichte', 'Geschichtsunterricht', 'Ge']],
  ['geographie', ['Geographie', 'Geografie', 'Erdkunde', 'Erdkundeunterricht', 'Ek', 'Geo']],
  ['politik', ['Politik', 'Sozialkunde', 'Sowi', 'PoWi', 'Gemeinschaftskunde', 'Politik und Wirtschaft']],
  ['wirtschaft', ['Wirtschaft', 'Wirtschaftslehre', 'WiPo']],
  ['religion', ['Religion', 'Reli', 'Religionsunterricht', 'evangelische Religion', 'katholische Religion']],
  ['ethik', ['Ethik', 'Ethikunterricht', 'Werte und Normen', 'Philosophieren mit Kindern']],
  ['kunst', ['Kunst', 'Kunstunterricht', 'BK', 'Bildende Kunst']],
  ['musik', ['Musik', 'Musikunterricht', 'Mu']],
  ['sport', ['Sport', 'Sportunterricht', 'Sportstunde', 'Schulsport']],
  ['sachunterricht', ['Sachunterricht', 'SU', 'HSU', 'Sachkunde']],
  ['technik', ['Technik', 'Technikunterricht']],
  ['daz', ['Deutsch als Zweitsprache', 'DaZ', 'Deutsch als Fremdsprache', 'DaF']]
];

/** Ein kurzer Satz je Schreibweise, damit das Fach wie im echten Text steht. */
export const fachSatz = (name: string) => `${name} Klasse 7, 45 Minuten, 25 Lernende: Einstieg in ein neues Thema`;
