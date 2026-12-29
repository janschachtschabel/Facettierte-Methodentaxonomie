/** Gepaarte Tests für die App-Wirkung (alle_merkmale_app.mts): exakter McNemar-Test und Holm-Korrektur. */

/** Zweiseitiger exakter McNemar-Test: b Fälle nur mit dem Merkmal getroffen, c nur ohne. */
export function mcnemar(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  // log C(n, i) - n·log 2 schrittweise, summiert mit log-sum-exp (auch bei Tausenden Fällen genau)
  const logs: number[] = [];
  let l = -n * Math.LN2;
  for (let i = 0; i <= k; i++) {
    if (i > 0) l += Math.log((n - i + 1) / i);
    logs.push(l);
  }
  const m = Math.max(...logs);
  const p = 2 * Math.exp(m) * logs.reduce((s, x) => s + Math.exp(x - m), 0);
  return Math.min(1, Number(p.toPrecision(12)));
}

/** Holm-Bonferroni: angepasste p-Werte je Name. */
export function holm(p: Record<string, number>): Record<string, number> {
  const namen = Object.keys(p).sort((a, b) => p[a] - p[b]);
  const out: Record<string, number> = {};
  let hoch = 0;
  namen.forEach((n, i) => {
    hoch = Math.max(hoch, Math.min(1, p[n] * (namen.length - i)));
    out[n] = Number(hoch.toPrecision(12));
  });
  return out;
}
