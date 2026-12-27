import http.server
import json
import os
import tempfile
import threading
import unittest

import wlo_abruf


class Server(http.server.BaseHTTPRequestHandler):
    anfragen = []
    fehler = {}

    def do_POST(self):
        k = json.loads(self.rfile.read(int(self.headers['Content-Length'])))['criteria']
        wort = k[0]['values'][0]
        Server.anfragen.append([wort, len(k)])
        if Server.fehler.get(wort, 0) > 0:
            Server.fehler[wort] -= 1
            self.send_response(503)
            self.end_headers()
            return
        n = 5 if wort == 'viel' or len(k) == 1 else 1
        nodes = [{'ref': {'id': f'{wort}-{len(k)}-{i}'}, 'name': 'n', 'access': ['x'], 'preview': {'url': 'u'},
                  'properties': {'cclom:title': ['T'], 'ccm:unwichtig': ['x']}} for i in range(n)]
        self.send_response(200)
        self.end_headers()
        self.wfile.write(json.dumps({'nodes': nodes}).encode())

    def log_message(self, *a):
        pass


def suche(name, wort):
    w = {'property': 'ngsearchword', 'values': [wort]}
    return {'suche': name, 'stufen': [[w, {'property': 'f', 'values': ['u']}], [w]]}


class Abruf(unittest.TestCase):
    def setUp(self):
        Server.anfragen, Server.fehler = [], {}
        self.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Server)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f'http://127.0.0.1:{self.server.server_port}/s'
        self.aus = os.path.join(tempfile.mkdtemp(), 'aus.jsonl')

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()

    def lauf(self, suchen, **k):
        return wlo_abruf.lauf(suchen, self.aus, url=self.url, pause=0, **k)

    def zeilen(self):
        with open(self.aus, encoding='utf8') as f:
            return {d['suche']: d for d in map(json.loads, f)}

    def test_weitet_nur_bei_wenig_treffern_und_kuerzt_die_knoten(self):
        self.lauf([suche('a', 'viel'), suche('b', 'wenig')], stufen=[1])
        z = self.zeilen()
        self.assertEqual(Server.anfragen, [['viel', 2], ['wenig', 2], ['wenig', 1]])
        self.assertEqual((z['a']['anfragen'], z['b']['anfragen'], len(z['b']['nodes'])), (1, 2, 6))
        self.assertEqual(z['a']['nodes'][0], {'ref': {'id': 'viel-2-0'}, 'name': 'n', 'properties': {'cclom:title': ['T']}})

    def test_wiederholt_bei_fehlern_und_holt_gescheiterte_im_naechsten_lauf_nach(self):
        Server.fehler = {'einmal': 1, 'immer': 99}
        b = self.lauf([suche('a', 'einmal'), suche('b', 'immer')], stufen=[2])
        self.assertEqual((sorted(self.zeilen()), b[0]['gescheitert']), (['a'], 1))
        Server.fehler, Server.anfragen = {}, []
        self.lauf([suche('a', 'einmal'), suche('b', 'immer')], stufen=[2])
        self.assertEqual((sorted(self.zeilen()), {w for w, _ in Server.anfragen}), (['a', 'b'], {'immer'}))

    def test_steigert_nicht_weiter_wenn_zu_viele_anfragen_scheitern(self):
        Server.fehler = {'kaputt': 99}
        b = self.lauf([suche(str(i), 'kaputt' if i % 2 else 'viel') for i in range(12)], stufen=[2, 4, 8])
        self.assertEqual([x['parallel'] for x in b], [2, 2, 2])

    def test_endet_nach_der_zeitgrenze_und_macht_beim_naechsten_aufruf_weiter(self):
        s = [suche('a', 'viel'), suche('b', 'viel')]
        self.assertEqual((self.lauf(s, stufen=[1], sekunden=-1), Server.anfragen), ([], []))
        b = self.lauf(s, stufen=[1], sekunden=60)
        self.assertEqual((b[0]['suchen'], b[0]['offen'], len(self.zeilen())), (2, 0, 2))


if __name__ == '__main__':
    unittest.main()
