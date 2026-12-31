"""Orte der Nachbewertung: Repo aus der Lage dieses Ordners, alles andere aus Umgebungsvariablen (die Daten liegen nicht im Repo).

  FMT_NB_DATEN       privater Datenordner (Fälle, Texte, Kandidaten, Eingaben, Urteile, eingang/)
  FMT_NB_PAKET       Ordner des Trainingspakets NM6/alles (daten.jsonl, daten-zurueckgehalten.jsonl)
  FMT_NB_WLO_PRAXIS  Arbeitsordner der WLO-Praxisauswertung (mit auswertung/ergebnis.jsonl, eingaben.jsonl, wlo-training.jsonl)
  FMT_NB_HF_ABLAEUFE Bauordner des HF-Datensatzes synthetic-german-lesson-plans (mit repo/ und arbeit/)
  FMT_NB_HF_WLO      Bauordner des HF-Datensatzes wlo-unterrichtsablaeufe-annotiert (mit v2/ und arbeit/)
  FMT_NB_CLAUDE      optional: Ordner der Claude-CLI, wird PATH vorangestellt
"""
import os

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..')).replace('\\', '/') + '/'


def ort(name):
    v = os.environ.get(name)
    if not v:
        raise SystemExit(f'Umgebungsvariable {name} fehlt (siehe orte.py)')
    return v.replace('\\', '/').rstrip('/') + '/'


def daten():
    return ort('FMT_NB_DATEN').rstrip('/')


def claude_pfad():
    if os.environ.get('FMT_NB_CLAUDE'):
        os.environ['PATH'] = os.environ['FMT_NB_CLAUDE'] + os.pathsep + os.environ['PATH']
