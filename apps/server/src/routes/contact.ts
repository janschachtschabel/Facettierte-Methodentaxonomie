import type { FastifyInstance } from 'fastify';
import { IMPRESSUM_VORGABE, type Impressum } from '../config.js';

/**
 * Angaben des Impressums (Anschrift, E-Mail, Telefon). Der Server verschickt keine Mail: das Kontaktformular der Web-App
 * öffnet das eigene Mailprogramm. Die Angaben gibt es nur auf Anfrage und in Teilen, so stehen sie weder im Quelltext der
 * Seite noch im Skriptbündel. teile: E-Mail als [Name, Domain] (Name des Feldes wie bisher).
 */
export function registerContactRoutes(app: FastifyInstance, impressum: Impressum = IMPRESSUM_VORGABE) {
  app.get('/api/contact/address', { config: { rateLimit: { max: 120, timeWindow: '1 hour' } } }, async (_req, reply) => {
    reply.header('Cache-Control', 'no-store').header('X-Robots-Tag', 'noindex, nofollow');
    return { teile: impressum.email, telefon: impressum.telefon, anschrift: impressum.anschrift };
  });
}
