// jsdom kennt kein Rollen: window.scrollTo meldet sonst „Not implemented“. Tests, die das Rollen prüfen, ersetzen es
// mit vi.spyOn(window, 'scrollTo').
if (typeof window !== 'undefined') window.scrollTo = () => {};

// Ohne Server: Node bringt ein eigenes fetch mit, das relative Adressen („/api/…“) erst später ablehnt. Tests, die
// Antworten des Servers brauchen, setzen ihr eigenes fetch; alle anderen laufen wie die App ohne Netz.
Reflect.deleteProperty(globalThis, 'fetch');
