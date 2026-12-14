import {
  parseJsonBody,
  registerNewUser,
  setSessionCookie,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, '/api/auth/register')) return;

  const {
    nombre_completo = '',
    email = '',
    telefono = '',
    password = '',
    acepta_privacidad = false,
    acepta_terminos = false
  } = parseJsonBody(req);

  if (String(nombre_completo).trim().length < 3) {
    return res.status(400).json({ ok: false, mensaje: 'Ingresa un nombre completo válido.' });
  }
  if (!EMAIL_RE.test(String(email).trim())) {
    return res.status(400).json({ ok: false, mensaje: 'Debe proporcionar un correo electrónico válido.' });
  }
  if (!PASSWORD_RE.test(String(password))) {
    return res.status(400).json({
      ok: false,
      mensaje: 'La contraseña debe tener mínimo 8 caracteres, incluyendo mayúscula, minúscula y número.'
    });
  }
  if (!acepta_privacidad || !acepta_terminos) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Debe aceptar los Términos y Condiciones y la Política de Privacidad (Ley N.º 8968 CR).'
    });
  }

  try {
    const usuario = registerNewUser({
      nombre_completo,
      email,
      telefono,
      password
    });

    setSessionCookie(res, req, usuario);

    return res.status(201).json({
      ok: true,
      mensaje: 'Cuenta creada correctamente.',
      usuario
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      ok: false,
      mensaje: err.message || 'No se pudo completar el registro.'
    });
  }
}
