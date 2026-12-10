const PLATZHALTER: Record<string, string> = { methode: 'die Methode', Begleitziel: 'das Begleitziel' };

/**
 * Regeltext ohne geschweifte Platzhalter: {methode} → „die Methode“, {Begleitziel} → „das Begleitziel“; am Anfang des
 * Textes und nach „. “ groß. Ein unbekannter Platzhalter verliert nur die Klammern.
 */
export function regelText(text: string): string {
  return text.replace(/\{([^{}]*)\}/g, (_, name: string, stelle: number) => {
    const ersatz = PLATZHALTER[name];
    if (!ersatz) return name;
    const satzanfang = stelle === 0 || text.slice(0, stelle).endsWith('. ');
    return satzanfang ? ersatz.charAt(0).toUpperCase() + ersatz.slice(1) : ersatz;
  });
}
