import {
  clearSessionCookie,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, '/api/auth/logout')) return;

  clearSessionCookie(res, req);
  return res.status(200).json({
    ok: true,
    mensaje: 'Sesión cerrada correctamente.'
  });
}
