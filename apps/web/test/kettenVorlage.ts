import type { Arrangement, ArrangementNode, CatalogBundle, EinsatzNode } from '@fmt/core';

// Test fixture only: fixed flows per chain for component and export tests. The Baukasten never builds a flow this
// way; examples and the chain select ask the core (matcher) for a proposal.

const E = (baustein: string, dauerMin: number, extra?: Partial<EinsatzNode>): EinsatzNode => ({
  typ: 'Einsatz',
  baustein,
  dauerMin,
  ...extra
});

const fill = (slotKennung: string, inhalt: ArrangementNode) => ({ slotKennung, inhalt });

export function createChainPreset(zieltyp: string, bundle: CatalogBundle): Arrangement {
  const kette = bundle.ketten.find((k) => k.id === zieltyp);
  const label = kette?.label || zieltyp;
  const base = {
    '@context': bundle.NS + 'context.jsonld',
    '@id': bundle.NS + 'plan/entwurf',
    typ: 'Arrangement' as const,
    name: `Eigene Reihe (${label})`,
    reichweite: 'r3',
    zieltyp
  };

  if (zieltyp === 'konzeptaufbau') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'gering', zeitbudgetMin: 270 },
      ablauf: {
        typ: 'Parallel',
        haupt: {
          typ: 'Sequenz',
          teile: [
            E('vbe', 30, { kettenschritt: 'k1', belegung: [fill('austausch', E('tps', 10))] }),
            E('productive-failure', 90, {
              kettenschritt: 'k2',
              belegung: [
                fill('generierung', E('erfindungsaufgabe', 45)),
                fill('konsolidierung', E('vergleichende-instruktion', 40))
              ]
            }),
            E('loesungsbeispiele', 30, { kettenschritt: 'k3' }),
            E('experiment', 55, { kettenschritt: 'k4', belegung: [fill('sicherung', E('exit-ticket', 5))] }),
            E('reflexionsprompt', 10, { kettenschritt: 'k5' }),
            { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6 }
          ]
        },
        begleitend: [E('kompetenzraster-checkliste', 15)]
      }
    };
  }

  if (zieltyp === 'prozedur') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'gering', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('tps', 8, { kettenschritt: 'p1' }),
          E('vortrag-prompts', 20, { kettenschritt: 'p2' }),
          E('loesungsbeispiele', 30, { kettenschritt: 'p3' }),
          E('abrufquiz', 8, { kettenschritt: 'p4' }),
          { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6 }
        ]
      }
    };
  }

  if (zieltyp === 'problemloesen') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 180 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('ankerfall', 25, { kettenschritt: 'q1' }),
          E('erfindungsaufgabe', 40, { kettenschritt: 'q2' }),
          E('vergleichende-instruktion', 30, { kettenschritt: 'q3' }),
          E('experiment', 55, { kettenschritt: 'q4', belegung: [fill('sicherung', E('exit-ticket', 5))] })
        ]
      }
    };
  }

  if (zieltyp === 'fuenf-e') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 135 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('tps', 8, { kettenschritt: 'e1' }),
          E('erfindungsaufgabe', 40, { kettenschritt: 'e2' }),
          E('vergleichende-instruktion', 30, { kettenschritt: 'e3' }),
          E('experiment', 45, { kettenschritt: 'e4', belegung: [fill('sicherung', E('abrufquiz', 6))] }),
          E('exit-ticket', 5, { kettenschritt: 'e5' })
        ]
      }
    };
  }

  if (zieltyp === 'pbl-siebensprung') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 225 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('ankerfall', 25, { kettenschritt: 'pbl1' }),
          E('erfindungsaufgabe', 40, { kettenschritt: 'pbl2' }),
          E('vergleichende-instruktion', 35, { kettenschritt: 'pbl3' }),
          E('experiment', 55, { kettenschritt: 'pbl4', belegung: [fill('sicherung', E('exit-ticket', 5))] }),
          E('reflexionsprompt', 10, { kettenschritt: 'pbl5' })
        ]
      }
    };
  }

  if (zieltyp === 'direkte-instruktion') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'gering', zeitbudgetMin: 135 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('rosenshine-daily-review', 8, { kettenschritt: 'di1' }),
          E('vortrag-prompts', 25, { kettenschritt: 'di2' }),
          E('loesungsbeispiele', 35, { kettenschritt: 'di3' }),
          E('exit-ticket', 5, { kettenschritt: 'di4' }),
          E('abrufquiz', 8, { kettenschritt: 'di5' }),
          { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6 }
        ]
      }
    };
  }

  if (zieltyp === 'kooperatives-lernen') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 135 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('tps', 8, { kettenschritt: 'ko1' }),
          E('gruppenpuzzle', 60, { kettenschritt: 'ko2', belegung: [fill('sicherung', E('abrufquiz', 8))] }),
          E('abrufquiz', 8, { kettenschritt: 'ko3' }),
          E('exit-ticket', 5, { kettenschritt: 'ko4' }),
          { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6 }
        ]
      }
    };
  }

  if (zieltyp === 'projektlernen') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 270 },
      ablauf: {
        typ: 'Parallel',
        haupt: {
          typ: 'Sequenz',
          teile: [
            E('ankerfall', 25, { kettenschritt: 'pr1' }),
            E('kooperatives-skript', 35, { kettenschritt: 'pr2' }),
            E('experiment', 60, { kettenschritt: 'pr3', belegung: [fill('sicherung', E('exit-ticket', 5))] }),
            E('reflexionsprompt', 10, { kettenschritt: 'pr4' })
          ]
        },
        begleitend: [E('kanban-lernboard', 20)]
      }
    };
  }

  if (zieltyp === 'urteilsbildung') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('positionslinie', 10, { kettenschritt: 'u1' }),
          E('lehrgespraech', 20, { kettenschritt: 'u2' }),
          E('pro-contra-debatte', 45, { kettenschritt: 'u3' }),
          E('reflexionsprompt', 10, { kettenschritt: 'u4' })
        ]
      }
    };
  }

  if (zieltyp === 'fertigkeit-bewegung') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'gering', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('gebundene-musik-rhythmus', 10, { kettenschritt: 'b1' }),
          E('demonstration-nachmachen', 15, { kettenschritt: 'b2' }),
          E('stationstraining-bewegung', 35, { kettenschritt: 'b3' }),
          E('differenzielles-lernen', 20, { kettenschritt: 'b4' }),
          E('blitzlicht', 8, { kettenschritt: 'b5' })
        ]
      }
    };
  }

  if (zieltyp === 'kondition-training') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 60 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('aufwaermen', 10, { kettenschritt: 't1' }),
          E('dauer-intervallmethode', 25, { kettenschritt: 't2' }),
          E('spielform-zielspiel', 15, { kettenschritt: 't3' }),
          E('cool-down-auswertung', 8, { kettenschritt: 't4' })
        ]
      }
    };
  }

  if (zieltyp === 'vollstaendige-handlung') {
    return {
      ...base,
      kontext: { bildungsstufe: 'berufsbildung', vorwissen: 'mittel', zeitbudgetMin: 180 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('ankerfall', 20, { kettenschritt: 'h1' }),
          E('erfindungsaufgabe', 35, { kettenschritt: 'h2' }),
          E('vier-stufen-methode', 45, { kettenschritt: 'h3' }),
          E('praxisauftrag-arbeitsplatz', 30, { kettenschritt: 'h3' }),
          E('fall-simulation-osce', 30, { kettenschritt: 'h4' }),
          E('reflexionsprompt', 10, { kettenschritt: 'h5' })
        ]
      }
    };
  }

  if (zieltyp === 'experiment') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', fachbereich: 'nawi-technik', zeitbudgetMin: 110 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('freihandexperiment', 5, { kettenschritt: 'x1' }),
          E('versuchsplanung', 20, { kettenschritt: 'x2' }),
          E('experiment', 40, { kettenschritt: 'x3' }),
          E('versuchsprotokoll', 20, { kettenschritt: 'x4' }),
          E('brain-dump', 5, { kettenschritt: 'x5' }),
          { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6 }
        ]
      }
    };
  }

  if (zieltyp === 'sprechen') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', fachbereich: 'sprachen', zeitbudgetMin: 110 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('kugellager', 13, { kettenschritt: 's1' }),
          E('chorsprechen', 8, { kettenschritt: 's2' }),
          E('zickzack-dialog', 15, { kettenschritt: 's3' }),
          E('rollenspiel', 30, { kettenschritt: 's4' }),
          E('schuelercoaching', 15, { kettenschritt: 's5' }),
          { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6 }
        ]
      }
    };
  }

  if (zieltyp === 'produktion') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('stummer-impuls', 8, { kettenschritt: 'pd1' }),
          E('lehrgespraech', 17, { kettenschritt: 'pd2' }),
          E('kreatives-schreiben', 40, { kettenschritt: 'pd3' }),
          E('textlupe', 25, { kettenschritt: 'pd4' })
        ]
      }
    };
  }

  // Entwurfsketten (Schrittpassung 2026-12-12)
  if (zieltyp === 'erfahrung') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('blitzlicht', 8, { kettenschritt: 'er1' }),
          E('drei-schritt-interview', 20, { kettenschritt: 'er2' }),
          E('schneeball-verfahren', 30, { kettenschritt: 'er3' }),
          E('selbstevaluation-bogen', 12, { kettenschritt: 'er4' })
        ]
      }
    };
  }

  if (zieltyp === 'simulation') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('stummer-impuls', 5, { kettenschritt: 'si1' }),
          E('text-exzerpieren', 20, { kettenschritt: 'si2' }),
          E('rollenspiel', 35, { kettenschritt: 'si3' }),
          E('dynamische-urteilsbildung', 30, { kettenschritt: 'si4' })
        ]
      }
    };
  }

  if (zieltyp === 'aufgabenbasiert') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 110 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('brainstorming', 10, { kettenschritt: 'tb1' }),
          E('mystery-methode', 35, { kettenschritt: 'tb2' }),
          E('galeriemethode', 25, { kettenschritt: 'tb3' }),
          E('lerntempo-duett', 20, { kettenschritt: 'tb4' }),
          { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6 }
        ]
      }
    };
  }

  if (zieltyp === 'quellenarbeit') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('stummer-impuls', 10, { kettenschritt: 'qa1' }),
          E('text-exzerpieren', 25, { kettenschritt: 'qa2' }),
          E('partnerpuzzle', 25, { kettenschritt: 'qa3' }),
          E('dynamische-urteilsbildung', 30, { kettenschritt: 'qa4' })
        ]
      }
    };
  }

  if (zieltyp === 'rezeption') {
    return {
      ...base,
      kontext: { bildungsstufe: 'sek1', vorwissen: 'mittel', zeitbudgetMin: 90 },
      ablauf: {
        typ: 'Sequenz',
        teile: [
          E('blitzlicht', 5, { kettenschritt: 're1' }),
          E('reziprokes-lesen', 35, { kettenschritt: 're2' }),
          E('strukturlegetechnik', 35, { kettenschritt: 're3' }),
          E('one-minute-paper', 5, { kettenschritt: 're4' })
        ]
      }
    };
  }

  // Entwurfsketten 2026-12-16: Abläufe, wie der Planer sie für 90 Minuten Sek I vorschlägt (gültig, ohne Warnung).
  const entwurf2026: Record<string, ArrangementNode[]> = {
    'sicherung-vor-anwendung': [
      E('stummer-impuls', 5, { kettenschritt: 'sva1' }),
      E('impulsreferat', 5, { kettenschritt: 'sva2' }),
      E('partnerabgleich', 10, { kettenschritt: 'sva3' }),
      E('messreihe-auswertung', 55, { kettenschritt: 'sva4' }),
      E('exit-ticket', 5, { kettenschritt: 'sva5' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 2, abstand: 'P2D', dauerMin: 5 }
    ],
    'abgleich-einzelpruefung': [
      E('stummer-impuls', 5, { kettenschritt: 'aepr1' }),
      E('impulsreferat', 5, { kettenschritt: 'aepr2' }),
      E('messreihe-auswertung', 55, { kettenschritt: 'aepr3' }),
      E('partnerabgleich', 10, { kettenschritt: 'aepr4' }),
      E('exit-ticket', 5, { kettenschritt: 'aepr5' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 2, abstand: 'P2D', dauerMin: 5 }
    ],
    'diagnose-nachsteuerung': [
      E('stummer-impuls', 5, { kettenschritt: 'dnst1' }),
      E('impulsreferat', 5, { kettenschritt: 'dnst2' }),
      E('messreihe-auswertung', 45, { kettenschritt: 'dnst3' }),
      E('partnerabgleich', 10, { kettenschritt: 'dnst4' }),
      E('exit-ticket', 5, { kettenschritt: 'dnst5' }),
      E('revision-zweitversuch', 10, { kettenschritt: 'dnst6' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 2, abstand: 'P2D', dauerMin: 5 }
    ],
    'anwendung-sicherung-transfer': [
      E('stummer-impuls', 5, { kettenschritt: 'ast1' }),
      E('impulsreferat', 5, { kettenschritt: 'ast2' }),
      E('messreihe-auswertung', 45, { kettenschritt: 'ast3' }),
      E('getaktete-ergebnisrunde', 5, { kettenschritt: 'ast4' }),
      E('transferaufgabe', 15, { kettenschritt: 'ast5' }),
      E('exit-ticket', 5, { kettenschritt: 'ast6' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 2, abstand: 'P2D', dauerMin: 5 }
    ],
    'text-medienanalyse': [
      E('stummer-impuls', 5, { kettenschritt: 'tma1' }),
      E('sq3r-lesemethode', 27, { kettenschritt: 'tma2' }),
      E('partnerpuzzle', 27, { kettenschritt: 'tma3' }),
      E('transferaufgabe', 26, { kettenschritt: 'tma4' }),
      E('reflexionsprompt', 5, { kettenschritt: 'tma5' })
    ],
    'diagnostizieren-foerdern': [
      E('kompetenzraster-diagnose', 15, { kettenschritt: 'dif1' }),
      E('tps', 12, { kettenschritt: 'dif2' }),
      E('kooperatives-skript', 45, { kettenschritt: 'dif3' }),
      E('abrufquiz', 10, { kettenschritt: 'dif4' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6, ausserhalbBudget: true }
    ],
    'angebot-unter-drei': [
      E('anfangs-abschlussritual', 5, { kettenschritt: 'ukd1' }),
      E('stummer-impuls', 5, { kettenschritt: 'ukd2' }),
      E('sinneserkundung', 20, { kettenschritt: 'ukd3' }),
      E('bewegungslied-geschichte', 10, { kettenschritt: 'ukd4' }),
      E('anfangs-abschlussritual', 5, { kettenschritt: 'ukd5' })
    ],
    spielbasiert: [
      E('blitzlicht', 10, { kettenschritt: 'spi1' }),
      E('kooperatives-skript', 45, { kettenschritt: 'spi2' }),
      E('kompetenzraster-diagnose', 20, { kettenschritt: 'spi3' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6, ausserhalbBudget: true }
    ],
    'design-zyklus': [
      E('stummer-impuls', 5, { kettenschritt: 'des1' }),
      E('entdeckendes-lernen', 37, { kettenschritt: 'des2' }),
      E('transferaufgabe', 34, { kettenschritt: 'des3' }),
      E('peer-instruction', 9, { kettenschritt: 'des4' }),
      E('zwei-sterne-ein-wunsch', 5, { kettenschritt: 'des5' })
    ],
    'peer-review-feedback': [
      E('blitzlicht', 5, { kettenschritt: 'pr1x' }),
      E('gruppenarbeit-klassisch', 53, { kettenschritt: 'pr2x' }),
      E('zwei-sterne-ein-wunsch', 12, { kettenschritt: 'pr3x' }),
      E('kompetenzraster-diagnose', 20, { kettenschritt: 'pr4x' })
    ],
    'pruefungsvorbereitung': [
      E('advance-organizer', 20, { kettenschritt: 'pv1' }),
      E('brain-dump', 10, { kettenschritt: 'pv2' }),
      E('peer-tutoring', 30, { kettenschritt: 'pv3' }),
      E('abrufquiz', 10, { kettenschritt: 'pv4' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6, ausserhalbBudget: true }
    ],
    'flipped-qa': [
      E('kompetenzraster-checkliste', 16, { kettenschritt: 'fq1' }),
      E('vortrag-prompts', 20, { kettenschritt: 'fq2' }),
      E('transferaufgabe', 35, { kettenschritt: 'fq3' }),
      E('brain-dump', 10, { kettenschritt: 'fq4' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6, ausserhalbBudget: true }
    ],
    'sel-regulation': [
      E('blitzlicht', 10, { kettenschritt: 'sel1' }),
      E('lernen-am-modell', 20, { kettenschritt: 'sel2' }),
      E('verschachteltes-ueben', 40, { kettenschritt: 'sel3' }),
      E('strukturierte-gruppenreflexion', 10, { kettenschritt: 'sel4' }),
      { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P2D', dauerMin: 6, ausserhalbBudget: true }
    ],
    erkundung: [
      E('stummer-impuls', 10, { kettenschritt: 'ek1' }),
      E('gradual-release', 25, { kettenschritt: 'ek2' }),
      E('concept-mapping', 45, { kettenschritt: 'ek3' }),
      E('blitzlicht', 8, { kettenschritt: 'ek4' })
    ],
    recherche: [
      E('stummer-impuls', 5, { kettenschritt: 'rc1' }),
      E('text-exzerpieren', 36, { kettenschritt: 'rc2' }),
      E('analogiebildung', 18, { kettenschritt: 'rc3' }),
      E('transferaufgabe', 31, { kettenschritt: 'rc4' })
    ],
    auftakt: [
      E('soziometrie-aufstellung', 5, { kettenschritt: 'au1' }),
      E('placemat', 15, { kettenschritt: 'au2' }),
      E('advance-organizer', 20, { kettenschritt: 'au3' }),
      E('dilemmadiskussion', 50, { kettenschritt: 'au4' })
    ],
    entscheiden: [
      E('methode-66', 10, { kettenschritt: 'ge1' }),
      E('kraftfeldanalyse', 25, { kettenschritt: 'ge2' }),
      E('swot-analyse', 30, { kettenschritt: 'ge3' }),
      E('klassenrat', 25, { kettenschritt: 'ge4' })
    ]
  };
  if (entwurf2026[zieltyp]) {
    return {
      ...base,
      kontext: { bildungsstufe: zieltyp === 'angebot-unter-drei' ? 'primar' : 'sek1', vorwissen: 'mittel', zeitbudgetMin: 90 },
      ablauf: { typ: 'Sequenz', teile: entwurf2026[zieltyp] }
    };
  }

  // faktenwissen or fallback
  return {
    ...base,
    kontext: { bildungsstufe: 'sek1', vorwissen: 'gering', zeitbudgetMin: 135 },
    ablauf: {
      typ: 'Sequenz',
      teile: [
        E('kugellager', 10, { kettenschritt: 'f1' }),
        E('gruppenpuzzle', 60, { kettenschritt: 'f2', belegung: [fill('sicherung', E('abrufquiz', 8))] }),
        E('abrufquiz', 8, { kettenschritt: 'f3' }),
        E('exit-ticket', 5, { kettenschritt: 'f4' }),
        { typ: 'Wiederkehr', baustein: 'abrufquiz', anzahl: 3, abstand: 'P1W', dauerMin: 6 }
      ]
    }
  };
}
