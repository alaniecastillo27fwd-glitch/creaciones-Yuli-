import {
  getAuthenticatedUser,
  parseJsonBody,
  proxyToBackendIfConfigured
} from '../_lib/authSession.js';
import { cargarCatalogoJson } from '../_lib/workshopData.js';

let publicacionesExtra = [];

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (await proxyToBackendIfConfigured(req, res, '/api/publicaciones')) return;

  if (req.method === 'GET') {
    const { publicaciones } = cargarCatalogoJson();
    return res.status(200).json({
      ok: true,
      data: [...publicacionesExtra, ...publicaciones]
    });
  }

  if (req.method === 'POST') {
    const usuario = getAuthenticatedUser(req);
    if (!usuario || !['Administrador', 'Colaborador'].includes(usuario.rol)) {
      return res.status(403).json({ ok: false, mensaje: 'No tienes permiso para publicar.' });
    }
    const body = parseJsonBody(req);
    const nueva = {
      id_publicacion: 5000 + publicacionesExtra.length + 1,
      titulo: String(body.titulo || '').trim() || 'Nueva creación',
      categoria: String(body.categoria || 'Piñata').trim(),
      cliente_referencia: String(body.cliente_referencia || 'Creaciones Yuli').trim(),
      precio_referencia_crc: Number(body.precio_referencia_crc || 0),
      descripcion: String(body.descripcion || '').trim(),
      imagen: body.imagen || '/assets/creaciones/portada-creaciones-yuli.jpg',
      created_at: new Date().toISOString(),
      comentarios: []
    };
    publicacionesExtra = [nueva, ...publicacionesExtra];
    return res.status(201).json({ ok: true, data: nueva });
  }

  return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
}
