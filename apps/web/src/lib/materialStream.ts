/**
 * Reads the answer of POST /api/assistant/material/stream: NDJSON lines {typ:'text',text} …, then
 * {typ:'ende', material, …} or {typ:'fehler', fehler}. onText gets the whole text so far after each piece.
 * A non-2xx answer is a JSON error ({fehler}).
 */
export async function leseMaterialAntwort(
  res: Response,
  onText: (bisher: string) => void
): Promise<{ material?: string; fehler?: string }> {
  if (!res.ok) {
    try {
      const j = (await res.json()) as { fehler?: string };
      return { fehler: j.fehler || 'Materialgenerierung fehlgeschlagen.' };
    } catch {
      return { fehler: `Materialgenerierung fehlgeschlagen (HTTP ${res.status}).` };
    }
  }
  let bisher = '';
  let ergebnis: { material?: string; fehler?: string } | null = null;
  const zeile = (z: string) => {
    if (!z.trim() || ergebnis) return;
    let o: { typ?: string; text?: string; material?: unknown; fehler?: string };
    try {
      o = JSON.parse(z);
    } catch {
      return;
    }
    if (o.typ === 'text' && typeof o.text === 'string') {
      bisher += o.text;
      onText(bisher);
    } else if (o.typ === 'ende') {
      ergebnis = { material: String(o.material ?? bisher) };
    } else if (o.typ === 'fehler') {
      ergebnis = { fehler: o.fehler || 'Materialgenerierung fehlgeschlagen.' };
    }
  };

  if (res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let puffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      puffer += decoder.decode(value, { stream: true });
      let i: number;
      while ((i = puffer.indexOf('\n')) >= 0) {
        zeile(puffer.slice(0, i));
        puffer = puffer.slice(i + 1);
      }
    }
    zeile(puffer + decoder.decode());
  } else {
    for (const z of (await res.text()).split('\n')) zeile(z);
  }
  return ergebnis ?? { fehler: 'Die Verbindung wurde abgebrochen, bevor das Material fertig war. Bitte erneut versuchen.' };
}
