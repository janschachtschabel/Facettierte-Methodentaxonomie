#!/usr/bin/env python3
"""WLO-Metadaten je Inhaltstyp (new_lrt) abrufen; nur Standardbibliothek, ohne Anmeldung, wiederaufnehmbar.

Aufruf: python -I scripts/wlo-praxis/meta.py <arbeitsordner>
Schreibt <arbeitsordner>/meta.jsonl (id, typen, mimetype, size, downloadUrl, p) und typen.json (Trefferzahl laut Suche).

Feste Sortierung nach sys:node-uuid, sonst fehlen beim Blättern Einträge. Die Suche blättert nur bis 10.000:
Bei größeren Typen wird der Rest mit absteigender Sortierung geholt. Zum Schluss Abgleich geholt gegen total.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

BASE = "https://redaktion.openeduhub.net/edu-sharing/rest"
SUCHE = BASE + "/search/v1/queries/-home-/mds_oeh/ngsearch"
LRT = "http://w3id.org/openeduhub/vocabs/new_lrt/"
UA = "FMT-Testsatz/1.0 (Auswertung Unterrichtsplanungen)"
SEITE = 100
GRENZE = 10000
TYPEN = [
    ("Unterrichtsbaustein", ["5098cf0b-1c12-4a1b-a6d3-b3f29621e11d"]),
    ("Unterrichtsreihe", ["962560fe-d8d0-43e2-ad60-97f070b935c6"]),
    ("Unterrichtseinheit", ["ef58097d-c1de-4e6a-b4da-6f10e3716d3d"]),
    ("Unterrichtsplanung", ["7381f17f-50a6-4ce1-b3a0-9d85a482eec0"]),
    ("Unterrichtsidee", ["94222751-6c90-4623-9c7e-09e21d885599"]),
    ("Methode", ["0a79a1d0-583b-47ce-86a7-517ab352d796", "477115fd-5042-4174-ac39-7c05f8a24766"]),
    ("Experiment", ["fe298cb9-fe5e-400e-8319-9b5b2e77352e", "4735c61a-429b-4909-9f3c-cbf975e2aa0e"]),
    ("Lernspiel", ["b0495f44-b05d-4bde-9dc5-34d7b5234d76", "975e6e9c-807d-4cc5-93eb-d4d7cb9eedef"]),
    ("Recherche-/Lernauftrag", ["1cac68e6-dafe-4ce4-a52f-f33cde26da59"]),
    ("Lernpfad/Lernobjekt", ["ad9b9299-0913-40fb-8ad3-50c5fd367b6a"]),
    ("Entdeckendes Lernen", ["55e55bef-c93f-462f-9163-7731e130a94d", "9a86beb5-1a65-48ca-99c8-e8c789cfe2f8"]),
    ("Rollenspiel", ["abfd1f4c-c649-4086-a985-5d5567d0980f", "ac82dc13-3be1-464d-9cdc-88e608d99c39"]),
    ("Projekt", ["85b94e6e-3246-4371-a0dc-36f309901625", "22823ca9-7175-4b24-892e-19ebbf5fe0e7"]),
    ("Unterrichtsgerüst", ["67b7cd56-d98b-4731-baec-465fb03703e7"]),
]
FELDER = [
    "cclom:title", "cm:name", "cclom:general_description", "cclom:general_keyword", "ccm:wwwurl",
    "ccm:oeh_lrt_aggregated_DISPLAYNAME", "ccm:oeh_lrt_DISPLAYNAME", "ccm:oeh_lrt", "ccm:taxonid_DISPLAYNAME",
    "ccm:taxonid", "ccm:educationalcontext_DISPLAYNAME", "ccm:educationalcontext",
    "ccm:educationaltypicalagerange_from", "ccm:educationaltypicalagerange_to", "cclom:typicallearningtime",
    "ccm:oeh_publisher_combined", "ccm:commonlicense_key", "ccm:commonlicense_cc_version", "ccm:replicationsource",
    "cclom:format", "cclom:general_language", "cm:created",
    "ccm:metadatacontributer_provider",
]


def anfrage(url, daten=None, versuche=4):
    for v in range(versuche):
        try:
            req = urllib.request.Request(url, data=json.dumps(daten).encode() if daten is not None else None,
                                         headers={"Accept": "application/json", "Content-Type": "application/json",
                                                  "User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read() or b"null")
        except urllib.error.HTTPError as e:
            if e.code in (400, 403, 404) or v == versuche - 1:
                raise
        except Exception:  # noqa: BLE001
            if v == versuche - 1:
                raise
        time.sleep(3 * (v + 1))


def seiten(uri):
    """Liefert (total, nodes) über alle Seiten; ab der Blättergrenze rückwärts weiter."""
    for aufsteigend in ("true", "false"):
        skip, total = 0, None
        while total is None or skip < (min(total, GRENZE) if aufsteigend == "true" else total - GRENZE):
            url = (f"{SUCHE}?contentType=FILES&maxItems={SEITE}&skipCount={skip}&propertyFilter=-all-"
                   f"&sortProperties=sys:node-uuid&sortAscending={aufsteigend}")
            d = anfrage(url, {"criteria": [{"property": "ngsearchword", "values": ["*"]},
                                           {"property": "ccm:oeh_lrt", "values": [uri]}]})
            total = (d.get("pagination") or {}).get("total") or 0
            nodes = d.get("nodes") or []
            if not nodes:
                break
            yield total, nodes
            skip += len(nodes)
            time.sleep(0.5)
        if total is None or total <= GRENZE:
            return


def main():
    ordner = sys.argv[1]
    os.makedirs(ordner, exist_ok=True)
    alle, zahlen = {}, {}
    for typ, kennungen in TYPEN:
        for k in kennungen:
            ids, total = set(), 0
            for total, nodes in seiten(LRT + k):
                for n in nodes:
                    nid = (n.get("ref") or {}).get("id")
                    if not nid:
                        continue
                    ids.add(nid)
                    p = n.get("properties") or {}
                    e = alle.setdefault(nid, {"id": nid, "typen": [], "name": n.get("name"), "mimetype": n.get("mimetype"),
                                              "size": n.get("size"), "downloadUrl": n.get("downloadUrl"),
                                              "p": {f: p[f] for f in FELDER if p.get(f)}})
                    if typ not in e["typen"]:
                        e["typen"].append(typ)
            zahlen[k] = {"typ": typ, "total": total, "geholt": len(ids)}
            print(typ, k, "total", total, "geholt", len(ids), flush=True)
    with open(os.path.join(ordner, "meta.jsonl"), "w", encoding="utf-8") as fh:
        for nid in sorted(alle):
            fh.write(json.dumps(alle[nid], ensure_ascii=False) + "\n")
    json.dump(zahlen, open(os.path.join(ordner, "typen.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Einträge gesamt", len(alle))


if __name__ == "__main__":
    main()
