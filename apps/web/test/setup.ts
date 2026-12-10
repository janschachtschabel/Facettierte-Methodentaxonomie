// jsdom kennt kein Rollen: window.scrollTo meldet sonst „Not implemented“. Tests, die das Rollen prüfen, ersetzen es
// mit vi.spyOn(window, 'scrollTo').
if (typeof window !== 'undefined') window.scrollTo = () => {};
