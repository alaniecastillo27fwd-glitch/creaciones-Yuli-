import {
  getAuthenticatedUser,
  parseJsonBody,
  updateAuthenticatedProfile,
  setSessionCookie,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'PUT') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, '/api/auth/profile')) return;

  const currentUser = getAuthenticatedUser(req);
  if (!currentUser) {
    return res.status(401).json({ ok: false, mensaje: 'Debes iniciar sesión para editar tu perfil.' });
  }

  try {
    const body = parseJsonBody(req);
    const actualizado = updateAuthenticatedProfile(currentUser, body);
    setSessionCookie(res, req, actualizado);

    return res.status(200).json({
      ok: true,
      mensaje: 'Perfil actualizado correctamente.',
      data: actualizado
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      ok: false,
      mensaje: err.message || 'No se pudo actualizar el perfil.'
    });
  }
}
