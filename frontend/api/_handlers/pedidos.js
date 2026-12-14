import {
  getAuthenticatedUser,
  parseJsonBody,
  proxyToBackendIfConfigured
} from '../_lib/authSession.js';
import { PEDIDOS_TALLER } from '../_lib/workshopData.js';

const pedidosRuntime = [...PEDIDOS_TALLER];

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (await proxyToBackendIfConfigured(req, res, '/api/pedidos')) return;

  const usuario = getAuthenticatedUser(req);
  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Debes iniciar sesión para consultar pedidos.' });
  }

  if (req.method === 'GET') {
    const lista =
      usuario.rol === 'Administrador' || usuario.rol === 'Colaborador'
        ? pedidosRuntime
        : pedidosRuntime.filter(
            (p) => Number(p.id_usuario) === Number(usuario.id_usuario) || p.cliente?.email === usuario.email
          );
    return res.status(200).json({ ok: true, data: lista });
  }

  if (req.method === 'POST') {
    const body = parseJsonBody(req);
    const idNuevo = pedidosRuntime.length + 1;
    const nuevo = {
      id_pedido: idNuevo,
      id_cotizacion: idNuevo,
      id_usuario: usuario.id_usuario,
      estado_pedido: 'pendiente_adelanto',
      fecha_entrega_comprometida: body.fecha_entrega_comprometida || body.fecha_deseada || '2026-12-28',
      created_at: new Date().toISOString(),
      cliente: {
        id_usuario: usuario.id_usuario,
        nombre_completo: usuario.nombre_completo,
        email: usuario.email,
        telefono: usuario.telefono || ''
      },
      cotizacion: {
        id_cotizacion: idNuevo,
        categoria_texto: body.categoria || 'Piñata',
        titulo_pedido: body.titulo_pedido || `Pedido #${idNuevo}`,
        especificaciones_personalizadas: body.especificaciones_personalizadas || body.especificaciones || '',
        monto_estimado_crc: Number(body.presupuesto_estimado_crc || 0) || null,
        estado: 'pendiente',
        fotos_referencia: Array.isArray(body.fotos_referencia) ? body.fotos_referencia : [],
        respuesta_admin: ''
      }
    };
    pedidosRuntime.unshift(nuevo);
    return res.status(201).json({ ok: true, data: nuevo });
  }

  return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
}
