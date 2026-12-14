import {
  parseJsonBody,
  authenticateCredentials,
  setSessionCookie,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, '/api/auth/login')) return;

  const { email = '', password = '' } = parseJsonBody(req);
  const emailClean = String(email).trim().toLowerCase();

  if (!emailClean || !password) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Ingresa un correo electrónico válido y tu contraseña.'
    });
  }

  const passwordRaw = String(password || '');
  const usuario =
    authenticateCredentials(emailClean, passwordRaw) ||
    (passwordRaw.trim() !== passwordRaw
      ? authenticateCredentials(emailClean, passwordRaw.trim())
      : null);
  if (!usuario) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.'
    });
  }

  setSessionCookie(res, req, usuario);

  return res.status(200).json({
    ok: true,
    mensaje: 'Inicio de sesión exitoso.',
    usuario
  });
}
