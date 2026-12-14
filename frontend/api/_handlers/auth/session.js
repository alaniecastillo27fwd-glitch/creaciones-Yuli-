import {
  getAuthenticatedUser,
  clearSessionCookie,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, '/api/auth/session')) return;

  res.setHeader('Cache-Control', 'no-store');
  const usuario = getAuthenticatedUser(req);

  if (!usuario) {
    return res.status(200).json({
      ok: true,
      autenticado: false,
      data: null
    });
  }

  return res.status(200).json({
    ok: true,
    autenticado: true,
    data: usuario
  });
}
