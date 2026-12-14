import { proxyToBackendIfConfigured } from '../../_lib/authSession.js';
import { cargarCatalogoJson } from '../../_lib/workshopData.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  const id = Number(req.query?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ ok: false, mensaje: 'Identificador de publicación inválido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, `/api/publicaciones/${id}`)) return;

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  const { publicaciones } = cargarCatalogoJson();
  const pub = publicaciones.find((p) => Number(p.id_publicacion || p.id) === id);
  if (!pub) {
    return res.status(404).json({ ok: false, mensaje: 'Publicación no encontrada.' });
  }

  return res.status(200).json({
    ok: true,
    data: {
      ...pub,
      especificaciones: pub.especificaciones || {},
      comentarios: Array.isArray(pub.comentarios) ? pub.comentarios : []
    }
  });
}
