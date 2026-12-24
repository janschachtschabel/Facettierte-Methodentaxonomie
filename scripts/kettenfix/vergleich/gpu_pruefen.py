"""Prüft vor dem Training, ob der GPU-Rechner bereit ist, und nennt je Mangel, was zu tun ist.

  python scripts/kettenfix/vergleich/gpu_pruefen.py <daten.jsonl> <texte.jsonl> [--gpus=2] [--vram=14] [--platz=60]

Prüft Python, PyTorch mit passender CUDA-Fassung (RTX 50 braucht CUDA 12.8 oder neuer, Kennung sm_120), Zahl und Speicher
der Grafikkarten, bfloat16, freien Plattenplatz und ob Daten und Texte vollständig zusammenpassen. Rückgabewert 1 bei Mängeln.
"""
import collections
import json
import os
import shutil
import sys

PAKETE = ('transformers', 'sklearn', 'numpy')


def maengel(lage, gpus=2, vram=14, platz=60):
    """Liste der Mängel zu einer Lage (dict); leer, wenn alles bereit ist."""
    m = []
    if not (3, 11) <= tuple(lage['python']) < (3, 15):
        m.append(f'Python {".".join(map(str, lage["python"]))}: bitte Python 3.12 installieren')
    m += [f'Paket {p} fehlt: pip install transformers scikit-learn numpy' for p in lage['fehlende_pakete']]
    if not lage['torch']:
        m.append('PyTorch fehlt: pip install torch --index-url https://download.pytorch.org/whl/cu128')
    elif not lage['karten']:
        m.append(f'PyTorch {lage["torch"]} sieht keine Grafikkarte: Treiber aktualisieren und die CUDA-Fassung von PyTorch installieren')
    else:
        if len(lage['karten']) < gpus:
            m.append(f'nur {len(lage["karten"])} von {gpus} Grafikkarten sichtbar')
        for k in lage['karten']:
            if k['kennung'] not in lage['architekturen']:
                m.append(f'{k["name"]} ({k["kennung"]}) wird von PyTorch {lage["torch"]} nicht unterstützt: Fassung ab CUDA 12.8 installieren')
            if k['frei_gb'] < vram:
                m.append(f'{k["name"]}: nur {k["frei_gb"]:.1f} GB frei, gebraucht werden {vram}: andere Programme auf der Karte schließen')
        if not lage['bf16']:
            m.append('bfloat16 wird nicht unterstützt')
    if lage['platz_gb'] < platz:
        m.append(f'nur {lage["platz_gb"]:.0f} GB Plattenplatz frei, gebraucht werden {platz}')
    return list(dict.fromkeys(m + lage['daten']))  # zwei gleiche Karten, eine Meldung


def pruefe_daten(daten, texte):
    """Mängel an den beiden Dateien: doppelte Fälle, fehlende Texte, kein Training oder Test."""
    m, faelle = [], [d['fall'] for d in daten]
    if doppelt := [f for f, n in collections.Counter(faelle).items() if n > 1]:
        m.append(f'{len(doppelt)} Fälle doppelt, z. B. {doppelt[0]}')
    hat = {t['fall'] for t in texte if (t.get('text') or '').strip()}
    if ohne := [f for f in faelle if f not in hat]:
        m.append(f'{len(ohne)} Fälle ohne Text, z. B. {ohne[0]}')
    m += [f'keine Fälle mit split={s}' for s in ('train', 'test') if not any(d['split'] == s for d in daten)]
    return m


def lage_lesen(daten_datei, texte_datei):
    from datensatz import lies
    fehlt = []
    for p in PAKETE:
        try:
            __import__(p)
        except ImportError:
            fehlt.append(p)
    lage = {'python': sys.version_info[:2], 'fehlende_pakete': fehlt, 'torch': None, 'karten': [], 'architekturen': [], 'bf16': False,
            'platz_gb': shutil.disk_usage(os.path.dirname(os.path.abspath(__file__))).free / 1e9,
            'daten': pruefe_daten(lies(daten_datei), lies(texte_datei))}
    try:
        import torch
    except ImportError:
        return lage
    lage['torch'] = torch.__version__
    if torch.cuda.is_available():
        lage['architekturen'], lage['bf16'] = torch.cuda.get_arch_list(), torch.cuda.is_bf16_supported()
        for i in range(torch.cuda.device_count()):
            e = torch.cuda.get_device_properties(i)
            lage['karten'].append({'name': e.name, 'kennung': f'sm_{e.major}{e.minor}', 'frei_gb': torch.cuda.mem_get_info(i)[0] / 1e9})
    return lage


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    lage = lage_lesen(*[a for a in sys.argv[1:] if not a.startswith('--')])
    print(json.dumps({**lage, 'daten': 'geprüft'}, ensure_ascii=False, indent=1))
    m = maengel(lage, **{k: int(schalter[k]) for k in ('gpus', 'vram', 'platz') if k in schalter})
    print('\n'.join('FEHLT: ' + x for x in m) or 'Bereit für das Training.')
    return bool(m)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    sys.exit(main())
