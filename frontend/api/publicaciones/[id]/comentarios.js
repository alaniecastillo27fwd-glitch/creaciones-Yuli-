import {
  getAuthenticatedUser,
  parseJsonBody,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

const comentariosRuntime = new Map();

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  const id = Number(req.query?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ ok: false, mensaje: 'Identificador de publicación inválido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, `/api/publicaciones/${id}/comentarios`)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  const usuario = getAuthenticatedUser(req);
  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Inicia sesión para publicar un comentario.' });
  }

  const { texto = '' } = parseJsonBody(req);
  const textoLimpio = String(texto).trim();
  if (textoLimpio.length < 2) {
    return res.status(400).json({ ok: false, mensaje: 'El comentario no puede estar vacío.' });
  }

  const lista = comentariosRuntime.get(id) || [];
  const nuevo = {
    id_comentario: Date.now(),
    id_publicacion: id,
    id_usuario: usuario.id_usuario,
    autor: usuario.nombre_completo || 'Usuario de Creaciones Yuli',
    texto: textoLimpio,
    created_at: new Date().toISOString()
  };
  lista.push(nuevo);
  comentariosRuntime.set(id, lista);

  return res.status(201).json({
    ok: true,
    mensaje: 'Comentario guardado.',
    data: nuevo
  });
}
