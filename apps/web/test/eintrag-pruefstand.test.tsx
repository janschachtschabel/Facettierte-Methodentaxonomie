import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, afterEach, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { fmt4, type Baustein, type CatalogBundle } from "@fmt/core";
import { loadFmt4Data, ladeMusterRegister } from "@fmt/core/fmt4-laden";
import { ROOT } from "./suchkern-hilfe.js";
import {
  herkunftArt,
  einzahl,
  HERKUNFT_TEXT,
  REVIEW_TEXT,
  eintragPruefstand,
} from "../src/data/eintragPruefstand.js";
import { vergissMethodenProfile } from "../src/data/methodenProfil.js";
import { vergissMuster } from "../src/data/musterDaten.js";
import { EintragPruefstandKarte } from "../src/components/EintragPruefstand.js";

const DATA = path.join(ROOT, "data");
const BUNDLE = JSON.parse(
  fs.readFileSync(path.join(ROOT, "dist-data", "catalog.bundle.json"), "utf8"),
) as CatalogBundle;
const PROFILE = loadFmt4Data(DATA).methoden;
const ANSICHT = fmt4.musterAnsicht(ladeMusterRegister(DATA), {
  label: (schema, code) => {
    const s = BUNDLE.schemes.find((x) => x.id === schema);
    return (s?.werte || []).find((w) => w.id === code)?.label;
  },
  methodeName: (k) => BUNDLE.bausteine.find((b) => b.kennung === k)?.name,
});
const baustein = (k: string) =>
  BUNDLE.bausteine.find((b) => b.kennung === k) as Baustein;
const profil = (k: string) => PROFILE.find((p) => p.kennung === k)!;

vi.mock("../src/data/CatalogContext.js", () => ({
  useCatalog: () => ({ search: { bestGrade: () => "B" } }),
}));

afterEach(() => {
  cleanup();
  vergissMethodenProfile();
  vergissMuster();
  vi.unstubAllGlobals();
});

function stub(
  opts: {
    profilOk?: boolean;
    status?: number;
    profile?: Record<string, unknown>;
  } = {},
) {
  const f = vi.fn(async (url: string) => {
    if (url.startsWith("/api/profiles/")) {
      if (opts.profilOk === false) throw new Error("offline");
      const k = decodeURIComponent(
        url.slice("/api/profiles/".length).split("?")[0],
      );
      if (opts.status && opts.status !== 200)
        return {
          ok: false,
          status: opts.status,
          json: async () => ({}),
        } as Response;
      return {
        ok: true,
        status: 200,
        json: async () => opts.profile?.[k] ?? profil(k),
      } as Response;
    }
    const body = url.startsWith("/api/ansaetze")
      ? { arten: ANSICHT.arten, ansaetze: ANSICHT.ansaetze }
      : { regeln: ANSICHT.regeln, muster: ANSICHT.muster };
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  vi.stubGlobal("fetch", f);
  return f;
}

const verwendete = ANSICHT.muster.flatMap((m) =>
  m.schritte.flatMap((s) => s.beispielmethoden.map((b) => b.kennung)),
);

describe("Prüfstand je Eintrag: Rechnung", () => {
  it("herkunftArt je Zeile der Tabelle", () => {
    expect(herkunftArt("fmt2.1")).toBe("bestand");
    expect(herkunftArt("fmt3:typisierung_3.2.9")).toBe("typisierung");
    expect(herkunftArt("fmt3:ki_kuration_3.2.2")).toBe("ki");
    expect(herkunftArt("fmt3:vorschlag:2.3-handlungsart")).toBe("vorschlag");
    expect(herkunftArt("fmt3:setzung:fmt07-pilot")).toBe("setzung");
    expect(herkunftArt("freigabe:K41-DA070")).toBe("freigabe");
    expect(herkunftArt("regel:e3-e8")).toBe("regel");
    expect(herkunftArt("entscheidung:claude-2026-12-11")).toBe("entscheidung");
    expect(herkunftArt(undefined)).toBe("sonst");
    expect(herkunftArt("etwas")).toBe("sonst");
  });

  it("Freigabe liest sich nicht als fachliche Prüfung", () => {
    expect(HERKUNFT_TEXT.freigabe).toBe("Freigabe nach Durchsicht");
    expect(REVIEW_TEXT.freigegeben).toBe("Freigabe nach Durchsicht");
  });

  it("in den Daten ist keine Quelle einer Aussage „sonst“", () => {
    for (const p of PROFILE)
      for (const a of p.aussagen)
        if (a.quelle)
          expect(herkunftArt(a.quelle), `${p.kennung} ${a.quelle}`).not.toBe(
            "sonst",
          );
  });

  it("Texte tragen keine Versionsnummern", () => {
    for (const t of [
      ...Object.values(HERKUNFT_TEXT),
      ...Object.values(REVIEW_TEXT),
    ])
      expect(t).not.toMatch(/\d\.\d|FMT/);
  });

  it("jeder review-Wert der Daten hat einen Text in REVIEW_TEXT", () => {
    const werte = new Set(
      PROFILE.flatMap((p) => p.aussagen.map((a) => a.review)).filter(
        (r): r is string => !!r,
      ),
    );
    expect(werte.size).toBeGreaterThan(0);
    for (const r of werte)
      expect(REVIEW_TEXT, `review „${r}“`).toHaveProperty(r);
  });

  it("einzahl: 1 steht im Singular, sonst im Plural", () => {
    expect(einzahl(1, "Aussage", "Aussagen")).toBe("1 Aussage");
    expect(einzahl(0, "Aussage", "Aussagen")).toBe("0 Aussagen");
    expect(einzahl(2, "Aussage", "Aussagen")).toBe("2 Aussagen");
  });

  it("Zählungen für gruppenpuzzle stimmen", () => {
    const b = baustein("gruppenpuzzle");
    const p = profil("gruppenpuzzle");
    const r = eintragPruefstand({
      baustein: b,
      besterGrad: "A",
      profil: p,
      muster: ANSICHT,
    });
    const a = r.aussagen!;
    const summe = (l: Array<{ anzahl: number }>) =>
      l.reduce((s, x) => s + x.anzahl, 0);
    expect(a.gesamt).toBe(p.aussagen.length);
    expect(a.aktiv + a.vorschlag).toBe(a.gesamt);
    expect(summe(a.jeReview)).toBe(a.gesamt);
    expect(summe(a.jeHerkunft)).toBe(a.gesamt);
    expect(summe(a.jeErsteller)).toBe(a.gesamt);
    expect(a.jeErsteller.every((z) => z.id !== "unbekannt")).toBe(true);
    expect(a.mitFundstelle).toBeLessThanOrEqual(a.gesamt);
    expect(a.jeReview.every((z) => z.anzahl > 0)).toBe(true);
    expect(a.jeReview.map((z) => z.anzahl)).toEqual(
      [...a.jeReview.map((z) => z.anzahl)].sort((x, y) => y - x),
    );
    expect(r.evidenz.anzahl).toBe(b.evidenz.length);
    expect(r.quellen.anzahl).toBe(b.quellen.length);
    expect(summe(r.quellen.jeTyp)).toBe(b.quellen.length);
    expect(r.status).toBe(
      b.status === "kuratiert" ? "kuratiert" : "ersterfassung",
    );
  });

  it("Verwendung und fehlende Daten", () => {
    const k = verwendete[0];
    const m = ANSICHT.muster.find((x) =>
      x.schritte.some((s) => s.beispielmethoden.some((e) => e.kennung === k)),
    )!;
    const r = eintragPruefstand({
      baustein: baustein(k),
      besterGrad: null,
      profil: null,
      muster: ANSICHT,
    });
    expect(r.verwendung!.muster.map((x) => x.id)).toContain(m.id);
    expect(r.aussagen).toBeNull();
    const frei = BUNDLE.bausteine.find(
      (b) =>
        !verwendete.includes(b.kennung) &&
        !ANSICHT.ansaetze.some((a) =>
          a.methoden.some((x) => x.kennung === b.kennung),
        ),
    )!;
    const leer = eintragPruefstand({
      baustein: frei,
      besterGrad: null,
      profil: null,
      muster: ANSICHT,
    });
    expect(leer.verwendung).toEqual({ muster: [], ansaetze: [] });
    expect(
      eintragPruefstand({
        baustein: frei,
        besterGrad: null,
        profil: null,
        muster: null,
      }).verwendung,
    ).toBeNull();
  });
});

const karte = (k: string) => (
  <MemoryRouter>
    <EintragPruefstandKarte baustein={baustein(k)} />
  </MemoryRouter>
);

describe("Prüfstand je Eintrag: Karte", () => {
  it("zeigt Aussagen, Evidenz, Quellen und Verwendung", async () => {
    stub();
    const k = verwendete[0];
    const b = baustein(k);
    const p = profil(k);
    const gesamt = p.aussagen.filter(
      (a) => a.stand === "aktiv" || a.stand === "vorschlag",
    );
    const aktiv = gesamt.filter((a) => a.stand === "aktiv").length;
    render(karte(k));
    const region = screen.getByRole("region", {
      name: "Prüfstand dieses Eintrags",
    });
    expect(
      await within(region).findByText(
        `${gesamt.length} Aussagen: ${aktiv} aktiv, ${gesamt.length - aktiv} ${gesamt.length - aktiv === 1 ? 'Vorschlag' : 'Vorschläge'}`,
      ),
    ).toBeTruthy();
    expect(region.textContent).toContain(
      "Keine dieser Stufen ist eine unabhängige fachliche Prüfung.",
    );
    expect(region.textContent).not.toMatch(/fmt\d|FMT/);
    expect(region.textContent).not.toMatch(/fachliche Freigabe|freigegeben/);
    expect(region.textContent).toMatch(/redaktionell kuratiert|Ersterfassung/);
    expect(region.textContent).not.toContain("Kuratiert");
    const ev = within(region).getByText(
      new RegExp(
        `${einzahl(b.evidenz.length, "Evidenzaussage", "Evidenzaussagen")}, höchster Grad B`,
      ),
    );
    expect(
      ev.closest("a")?.getAttribute("href") ??
        ev.querySelector("a")?.getAttribute("href"),
    ).toBe(`/katalog/belege?methode=${encodeURIComponent(b.kennung)}`);
    const m = ANSICHT.muster.find((x) =>
      x.schritte.some((s) => s.beispielmethoden.some((e) => e.kennung === k)),
    )!;
    expect(
      await within(region).findByRole("link", { name: m.label }),
    ).toHaveProperty("pathname", `/katalog/ablaufmuster/${m.id}`);
  });

  it("ohne Verwendung steht der Satz dafür", async () => {
    stub();
    const frei = BUNDLE.bausteine.find(
      (b) =>
        !verwendete.includes(b.kennung) &&
        !ANSICHT.ansaetze.some((a) =>
          a.methoden.some((x) => x.kennung === b.kennung),
        ),
    )!;
    render(karte(frei.kennung));
    expect(
      await screen.findByText(
        "Kein Ablaufmuster und kein Ansatz nennt diesen Eintrag.",
      ),
    ).toBeTruthy();
  });

  it("Abruf scheitert: Aussagen nicht verfügbar, der Rest steht", async () => {
    stub({ profilOk: false });
    const k = verwendete[0];
    render(karte(k));
    expect(
      (await screen.findAllByText("gerade nicht verfügbar"))[0],
    ).toBeTruthy();
    const region = screen.getByRole("region", {
      name: "Prüfstand dieses Eintrags",
    });
    expect(region.textContent).toMatch(/Evidenzaussage/);
    expect(region.textContent).toMatch(/Quellen/);
    expect(
      await within(region).findByRole("link", {
        name: ANSICHT.muster.find((x) =>
          x.schritte.some((s) =>
            s.beispielmethoden.some((e) => e.kennung === k),
          ),
        )!.label,
      }),
    ).toBeTruthy();
  });

  it("ohne fetch wirft nichts", async () => {
    vi.stubGlobal("fetch", undefined);
    render(karte("gruppenpuzzle"));
    expect(
      (await screen.findAllByText("gerade nicht verfügbar"))[0],
    ).toBeTruthy();
  });

  it("zwei Karten derselben Kennung rufen das Profil einmal", async () => {
    const f = stub();
    render(karte("gruppenpuzzle"));
    await screen.findByText(/Aussagen: \d+ aktiv|\d+ Aussagen:/);
    cleanup();
    render(karte("gruppenpuzzle"));
    await screen.findByText(/\d+ Aussagen:/);
    expect(
      f.mock.calls.filter((c) => String(c[0]).startsWith("/api/profiles/"))
        .length,
    ).toBe(1);
  });

  it("Ansätze in der Verwendung verlinken auf den Ansatz", async () => {
    stub();
    const ansatz = ANSICHT.ansaetze.find((a) => a.methoden.length > 0)!;
    const k = ansatz.methoden[0].kennung;
    const r = eintragPruefstand({
      baustein: baustein(k),
      besterGrad: null,
      profil: null,
      muster: ANSICHT,
    });
    expect(r.verwendung!.ansaetze).toContainEqual({
      id: ansatz.id,
      name: ansatz.name,
    });
    render(karte(k));
    const region = screen.getByRole("region", {
      name: "Prüfstand dieses Eintrags",
    });
    const link = await within(region).findByRole("link", { name: ansatz.name });
    expect(link.getAttribute("href")).toBe(`/katalog/ansaetze/${ansatz.id}`);
  });

  it("Singular bei genau einer Aussage, einem Vorschlag, einer Quelle und einer Evidenzaussage", async () => {
    const b = baustein("gruppenpuzzle");
    const eins = {
      ...b,
      evidenz: b.evidenz.slice(0, 1),
      quellen: b.quellen.slice(0, 1),
    } as Baustein;
    const p = profil("gruppenpuzzle");
    const a = p.aussagen[0];
    stub({
      profile: {
        gruppenpuzzle: { ...p, aussagen: [{ ...a, stand: "vorschlag" }] },
      },
    });
    render(
      <MemoryRouter>
        <EintragPruefstandKarte baustein={eins} />
      </MemoryRouter>,
    );
    const region = screen.getByRole("region", {
      name: "Prüfstand dieses Eintrags",
    });
    expect(
      await within(region).findByText("1 Aussage: 0 aktiv, 1 Vorschlag"),
    ).toBeTruthy();
    expect(region.textContent).toMatch(/1 Evidenzaussage(?!n)/);
    expect(region.textContent).toMatch(/1 Quelle(?!n)/);
  });

  it("ohne Evidenzaussagen steht der Text ohne Link", async () => {
    stub();
    const b = { ...baustein("gruppenpuzzle"), evidenz: [] } as Baustein;
    render(
      <MemoryRouter>
        <EintragPruefstandKarte baustein={b} />
      </MemoryRouter>,
    );
    const region = screen.getByRole("region", {
      name: "Prüfstand dieses Eintrags",
    });
    expect(
      within(region)
        .getByText(/0 Evidenzaussagen/)
        .closest("a"),
    ).toBeNull();
    expect(
      within(region).queryByRole("link", { name: /Evidenzaussage/ }),
    ).toBeNull();
  });

  it("Antwort 404: Fehlerzustand statt Aussagen", async () => {
    stub({ status: 404 });
    render(karte("gruppenpuzzle"));
    expect(
      (await screen.findAllByText("gerade nicht verfügbar"))[0],
    ).toBeTruthy();
    expect(
      screen.getByRole("region", { name: "Prüfstand dieses Eintrags" })
        .textContent,
    ).not.toMatch(/\d+ Aussagen?:/);
  });

  it("anderer Eintrag nach Rerender: die Daten des neuen, nicht die des alten", async () => {
    stub();
    const [k1, k2] = [
      "gruppenpuzzle",
      verwendete.find(
        (v) =>
          v !== "gruppenpuzzle" &&
          profil(v).aussagen.length !== profil("gruppenpuzzle").aussagen.length,
      ) ?? "x",
    ];
    const zahl = (k: string) =>
      profil(k).aussagen.filter(
        (a) => a.stand === "aktiv" || a.stand === "vorschlag",
      ).length;
    expect(k2).not.toBe("x");
    expect(zahl(k1)).not.toBe(zahl(k2));
    const { rerender } = render(karte(k1));
    await screen.findByText(
      new RegExp(`^${einzahl(zahl(k1), "Aussage", "Aussagen")}:`),
    );
    rerender(karte(k2));
    expect(
      await screen.findByText(
        new RegExp(`^${einzahl(zahl(k2), "Aussage", "Aussagen")}:`),
      ),
    ).toBeTruthy();
    expect(
      screen.queryByText(
        new RegExp(`^${einzahl(zahl(k1), "Aussage", "Aussagen")}:`),
      ),
    ).toBeNull();
  });
});
