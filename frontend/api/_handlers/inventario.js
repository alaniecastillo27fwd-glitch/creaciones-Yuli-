import {
  getAuthenticatedUser,
  parseJsonBody,
  proxyToBackendIfConfigured
} from '../_lib/authSession.js';
import { INSUMOS_TALLER } from '../_lib/workshopData.js';

const insumosRuntime = INSUMOS_TALLER.map((i) => ({ ...i }));

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (await proxyToBackendIfConfigured(req, res, '/api/inventario')) return;

  const usuario = getAuthenticatedUser(req);
  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Autenticación requerida.' });
  }
  if (!['Administrador', 'Colaborador'].includes(usuario.rol)) {
    return res.status(403).json({ ok: false, mensaje: 'No tienes permiso para acceder al inventario.' });
  }

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, data: insumosRuntime });
  }

  if (req.method === 'POST') {
    const body = parseJsonBody(req);
    const nuevo = {
      id_insumo: insumosRuntime.length + 1,
      nombre_insumo: String(body.nombre_insumo || '').trim() || 'Insumo nuevo',
      unidad_medida: String(body.unidad_medida || 'unidad').trim(),
      stock_actual: Number(body.stock_actual || 0),
      stock_minimo: Number(body.stock_minimo || 5),
      costo_unitario_crc: Number(body.costo_unitario_crc || 0)
    };
    insumosRuntime.push(nuevo);
    return res.status(201).json({ ok: true, data: nuevo });
  }

  return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
}
