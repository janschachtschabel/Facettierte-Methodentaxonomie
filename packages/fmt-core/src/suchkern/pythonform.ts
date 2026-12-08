/**
 * Nachbildung von Python-Ausgaben, die der Referenzkern FMT 3.0 (kern30.py) nach außen gibt: json.dumps (für Prüfsumme
 * und Identitäten), repr (für Meldungen), round (für die Textnähe) und == (für Vergleiche im Prüfer).
 * Reine Funktionen ohne Abhängigkeiten, im Browser lauffähig.
 *
 * Zahlen: JSON kennt in JavaScript keinen Unterschied zwischen 3 und 3.0. Eine sichere Ganzzahl gilt als Python-int,
 * alles andere als float (Ausgabe wie Pythons float.__repr__).
 */

const istSichereGanzzahl = (x: number) => Number.isSafeInteger(x) && !Object.is(x, -0);

/** Pythons float.__repr__: kürzeste eindeutige Ziffernfolge; Exponentenschreibweise unter 1e-4 und ab 1e16. */
export function pyFloatRepr(x: number): string {
  if (Number.isNaN(x)) return 'nan';
  if (x === Infinity) return 'inf';
  if (x === -Infinity) return '-inf';
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
  const [mant, expTeil] = x.toExponential().split('e');
  const exp = Number(expTeil);
  const negativ = mant.startsWith('-');
  const ziffern = mant.replace('-', '').replace('.', '');
  const vz = negativ ? '-' : '';
  if (exp < -4 || exp >= 16) {
    const m = ziffern.length > 1 ? `${ziffern[0]}.${ziffern.slice(1)}` : ziffern;
    const e = Math.abs(exp) < 10 ? `0${Math.abs(exp)}` : String(Math.abs(exp));
    return `${vz}${m}e${exp < 0 ? '-' : '+'}${e}`;
  }
  if (exp < 0) return `${vz}0.${'0'.repeat(-exp - 1)}${ziffern}`;
  if (ziffern.length <= exp + 1) return `${vz}${ziffern}${'0'.repeat(exp + 1 - ziffern.length)}.0`;
  return `${vz}${ziffern.slice(0, exp + 1)}.${ziffern.slice(exp + 1)}`;
}

function zahlText(x: number): string {
  return istSichereGanzzahl(x) ? String(x) : pyFloatRepr(x);
}

/** Zeichenkette wie json.dumps(..., ensure_ascii=False): nur ", \\ und Steuerzeichen werden maskiert. */
function jsonString(s: string): string {
  let out = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else if (c < 0x20) out += '\\u' + c.toString(16).padStart(4, '0');
    else out += ch;
  }
  return out + '"';
}

/** Codepoint-Reihenfolge wie Pythons sorted() auf str. */
export function pyVergleich(a: string, b: string): number {
  if (a === b) return 0;
  const ia = a[Symbol.iterator]();
  const ib = b[Symbol.iterator]();
  for (;;) {
    const x = ia.next();
    const y = ib.next();
    if (x.done) return y.done ? 0 : -1;
    if (y.done) return 1;
    const cx = x.value.codePointAt(0)!;
    const cy = y.value.codePointAt(0)!;
    if (cx !== cy) return cx < cy ? -1 : 1;
  }
}

/** json.dumps(wert, ensure_ascii=False[, sort_keys=True]) mit Pythons Standardtrennern ", " und ": ". */
export function pythonJson(wert: unknown, optionen: { sortKeys?: boolean } = {}): string {
  const sk = optionen.sortKeys ?? false;
  const geh = (v: unknown): string => {
    if (v === null || v === undefined) return 'null';
    if (v === true) return 'true';
    if (v === false) return 'false';
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return Number.isNaN(v) ? 'NaN' : v > 0 ? 'Infinity' : '-Infinity';
      return zahlText(v);
    }
    if (typeof v === 'string') return jsonString(v);
    if (Array.isArray(v)) return '[' + v.map(geh).join(', ') + ']';
    if (v instanceof Set) return geh([...v]);
    if (typeof v === 'object') {
      let schluessel = Object.keys(v as object);
      if (sk) schluessel = [...schluessel].sort(pyVergleich);
      return '{' + schluessel.map((k) => jsonString(k) + ': ' + geh((v as Record<string, unknown>)[k])).join(', ') + '}';
    }
    throw new TypeError(`Object of type ${typeof v} is not JSON serializable`);
  };
  return geh(wert);
}

/** repr() einer Zeichenkette (CPython: einfache Anführungszeichen, außer der Text enthält ' und kein "). */
function strRepr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = q;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === q || ch === '\\') out += '\\' + ch;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (c < 0x20 || (c >= 0x7f && c <= 0xa0) || c === 0xad) out += '\\x' + c.toString(16).padStart(2, '0');
    else if (c === 0x2028 || c === 0x2029) out += '\\u' + c.toString(16).padStart(4, '0');
    else out += ch;
  }
  return out + q;
}

/** Meldungen geben Eingaben wörtlich wieder; sehr große Eingaben werden dabei gekürzt (keine Megabyte-Antworten). */
export const MAX_MELDUNG = 2000;
export const kuerzeMeldung = (m: string): string => (m.length > MAX_MELDUNG ? m.slice(0, MAX_MELDUNG) + ' … (gekürzt)' : m);

/** Größte Schachtelungstiefe, die eine Eingabe haben darf (Listen und Objekte zusammen). */
export const MAX_TIEFE = 32;

/** true, wenn ein JSON-Wert tiefer als `max` geschachtelt ist; ohne Rekursion, damit kein Stapelüberlauf möglich ist. */
export function zuTief(v: unknown, max = MAX_TIEFE): boolean {
  let ebene: unknown[] = [v];
  for (let tiefe = 0; ebene.length; tiefe++) {
    const naechste: unknown[] = [];
    for (const x of ebene) {
      if (typeof x !== 'object' || x === null) continue;
      if (tiefe >= max) return true;
      for (const y of Array.isArray(x) ? x : Object.values(x)) if (typeof y === 'object' && y !== null) naechste.push(y);
    }
    ebene = naechste;
  }
  return false;
}

/** repr() eines JSON-Werts wie in Python-Meldungen: 'text', True, None, [..], {'k': v}. */
export function pyRepr(v: unknown): string {
  if (v === null || v === undefined) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'number') return zahlText(v);
  if (typeof v === 'string') return strRepr(v);
  if (Array.isArray(v)) return '[' + v.map(pyRepr).join(', ') + ']';
  if (typeof v === 'object') {
    return '{' + Object.entries(v as object).map(([k, w]) => strRepr(k) + ': ' + pyRepr(w)).join(', ') + '}';
  }
  return String(v);
}

/** str() eines Werts in einem f-String: Zeichenketten unverändert, sonst wie repr. */
export function pyStr(v: unknown): string {
  return typeof v === 'string' ? v : pyRepr(v);
}

/** type(v).__name__ für JSON-Werte. */
export function pyTypname(v: unknown): string {
  if (v === null || v === undefined) return 'NoneType';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return istSichereGanzzahl(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'str';
  if (Array.isArray(v)) return 'list';
  return 'dict';
}

/** isinstance(v, int) in Python: Ganzzahl oder Wahrheitswert. */
export function pyIstInt(v: unknown): v is number | boolean {
  return typeof v === 'boolean' || (typeof v === 'number' && istSichereGanzzahl(v));
}

/**
 * round(x, n) wie Python: auf den exakten Binärwert bezogen, bei exakter Mitte zur geraden Ziffer.
 * toFixed rundet ebenfalls auf dem exakten Wert, löst die exakte Mitte aber nach oben auf; die wird hier erkannt.
 */
export function pyRound(x: number, n: number): number {
  if (!Number.isFinite(x)) return x;
  if (Math.abs(x) >= 1e21) return x;
  const exakt = Math.abs(x).toFixed(Math.min(100, n + 60));
  const [ganz, bruch] = exakt.split('.');
  const behalten = bruch.slice(0, n);
  const rest = bruch.slice(n);
  const mitte = rest[0] === '5' && /^0*$/.test(rest.slice(1));
  let ergebnis: number;
  if (mitte) {
    const ziffern = ganz + behalten;
    const letzte = Number(ziffern[ziffern.length - 1]);
    const basis = Number(`${ganz}.${behalten || '0'}`);
    ergebnis = letzte % 2 === 0 ? basis : Number((Math.abs(x)).toFixed(n));
  } else {
    ergebnis = Number(Math.abs(x).toFixed(n));
  }
  return x < 0 || Object.is(x, -0) ? -ergebnis : ergebnis;
}

/** Python ==: tiefe Gleichheit, True == 1 (Wahrheitswerte zählen als 0/1). */
export function pyGleich(a: unknown, b: unknown): boolean {
  const zahl = (v: unknown) => (typeof v === 'boolean' ? (v ? 1 : 0) : v);
  if ((typeof a === 'boolean' || typeof a === 'number') && (typeof b === 'boolean' || typeof b === 'number')) return zahl(a) === zahl(b);
  if (a === null || b === null || a === undefined || b === undefined) return a === b || (a == null && b == null);
  if (typeof a !== typeof b) return false;
  if (typeof a !== 'object') return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const bb = b as unknown[];
    return a.length === bb.length && a.every((x, i) => pyGleich(x, bb[i]));
  }
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && pyGleich((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/**
 * sum() über Gleitkommazahlen wie CPython ab 3.12: kompensierte Summation nach Neumaier (der Referenzlauf nutzt 3.13).
 */
export function pySumme(werte: Iterable<number>): number {
  let f = 0;
  let c = 0;
  for (const x of werte) {
    const t = f + x;
    if (Math.abs(f) >= Math.abs(x)) c += f - t + x;
    else c += x - t + f;
    f = t;
  }
  if (c && Number.isFinite(c)) f += c;
  return f;
}
