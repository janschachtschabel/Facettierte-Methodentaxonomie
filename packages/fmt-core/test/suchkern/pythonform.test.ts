import { describe, it, expect } from 'vitest';
import { pythonJson, pyRepr, pyRound, pyGleich, pySumme } from '../../src/suchkern/pythonform.js';
import { sha256Hex } from '../../src/suchkern/sha256.js';

/** Erwartungswerte mit CPython 3 erzeugt (json.dumps, repr, round, hashlib). */
describe('pythonform: byte-genaue Nachbildung von Python-Ausgaben', () => {
  it('json.dumps(sort_keys=True, ensure_ascii=False)', () => {
    const v = { b: [1, 2.5, true, null, 'ä"\\\n\u0001'], a: { w: -0, x: 0.1, y: 1e-7, u: 123.456 }, é: '€', Z: [] };
    expect(pythonJson(v, { sortKeys: true })).toBe(
      '{"Z": [], "a": {"u": 123.456, "w": -0.0, "x": 0.1, "y": 1e-07}, "b": [1, 2.5, true, null, "ä\\"\\\\\\n\\u0001"], "é": "€"}'
    );
  });

  it('ohne sort_keys bleibt die Einfügereihenfolge', () => {
    expect(pythonJson({ b: 1, a: [{ y: 'x', x: 2 }] })).toBe('{"b": 1, "a": [{"y": "x", "x": 2}]}');
  });

  it('Gleitkommazahlen wie Pythons repr', () => {
    expect(pythonJson([1e-5, 0.0001, 1e22, 2.5e-10, 123456.789, 7])).toBe(
      '[1e-05, 0.0001, 1e+22, 2.5e-10, 123456.789, 7]'
    );
  });

  it('repr von Werten in Meldungen', () => {
    expect(pyRepr(['a', "it's", true, null, 20.5, { k: 1 }])).toBe(`['a', "it's", True, None, 20.5, {'k': 1}]`);
    expect(pyRepr('a"b')).toBe(`'a"b'`);
    expect(pyRepr(`a'b"c`)).toBe(`'a\\'b"c'`);
    expect(pyRepr('Mathe!')).toBe(`'Mathe!'`);
    expect(pyRepr(false)).toBe('False');
    expect(pyRepr(1e-5)).toBe('1e-05');
  });

  it('round(x, 3) wie Python (halb auf gerade, auf der Binärdarstellung)', () => {
    const ein = [0.0625, 0.0635, 0.1235, 2.675, 0.0005, 0.0015, 0.12345, 1.0005];
    expect(ein.map((x) => pyRound(x, 3))).toEqual([0.062, 0.064, 0.123, 2.675, 0.001, 0.002, 0.123, 1.0]);
  });

  it('sum() wie CPython 3.12+ (Neumaier)', () => {
    expect(pySumme(Array(10).fill(0.1))).toBe(1.0);
    expect(pySumme([1e100, 1.0, -1e100])).toBe(1.0);
    expect(pySumme([])).toBe(0);
  });

  it('Gleichheit wie Python ==', () => {
    expect(pyGleich({ a: [1, 'x'] }, { a: [1, 'x'] })).toBe(true);
    expect(pyGleich({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(pyGleich(true, 1)).toBe(true);
    expect(pyGleich([1, 2], [2, 1])).toBe(false);
  });
});

describe('sha256 (synchron, rein)', () => {
  it('stimmt mit hashlib überein', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('x'.repeat(1000))).toBe('44f8354494a5ba03ba1792a8d3e9c534c47a9181980fde7a3f44b06ef2ae7c7f');
    const v = { b: [1, 2.5, true, null, 'ä"\\\n\u0001'], a: { x: 0.1, y: 1e-7, w: -0 }, é: '€', Z: [] };
    expect(sha256Hex(pythonJson(v, { sortKeys: true }))).toBe('193edc7f9f4ff17416d09d5f51ddc0bb99aa3a049f8f1e385233a2f8cb917d30');
  });
});
