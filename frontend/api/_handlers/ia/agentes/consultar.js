import {
  getAuthenticatedUser,
  parseJsonBody,
  proxyToBackendIfConfigured
} from '../../../_lib/authSession.js';
import { INSUMOS_TALLER, PEDIDOS_TALLER } from '../../../_lib/workshopData.js';

const ROLES_POR_MODULO = {
  estudio_imagenes: ['Administrador', 'Colaborador'],
  molly_rag: ['Cliente', 'Colaborador', 'Administrador'],
  generador_contenido: ['Administrador', 'Colaborador'],
  agente_contable: ['Administrador'],
  cotizador_medida: ['Administrador', 'Colaborador'],
  atencion_cliente: ['Administrador', 'Colaborador'],
  analista_datos: ['Administrador'],
  cumplimiento_gobernanza: ['Administrador', 'Auditor']
};

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  const agentId = String(req.query?.agentId || 'cotizador_medida');
  if (await proxyToBackendIfConfigured(req, res, `/api/ia/agentes/${encodeURIComponent(agentId)}/consultar`)) {
    return;
  }

  const usuario = getAuthenticatedUser(req);
  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Debes iniciar sesión para usar esta herramienta.' });
  }

  const permitidos = ROLES_POR_MODULO[agentId];
  if (!permitidos) {
    return res.status(404).json({ ok: false, mensaje: 'Herramienta no encontrada.' });
  }
  if (!permitidos.includes(usuario.rol)) {
    return res.status(403).json({ ok: false, mensaje: 'No tienes permisos para utilizar esta herramienta.' });
  }

  const { mensaje = '' } = parseJsonBody(req);
  const texto = String(mensaje).trim();
  if (texto.length < 2) {
    return res.status(400).json({ ok: false, mensaje: 'Escribe una consulta válida.' });
  }

  const apiKey = String(process.env.DEEPSEEK_API_KEY || '').trim();
  const baseUrl = String(process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
  const model = String(process.env.DEEPSEEK_MODEL || 'deepseek-chat').trim();

  if (apiKey) {
    try {
      const resp = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: `Eres la herramienta "${agentId}" de Creaciones Yuli (taller de 2 personas en Barranca, Puntarenas, Costa Rica). Responde en español claro, práctico y sin emojis. Datos actuales del taller: ${JSON.stringify({ insumos: INSUMOS_TALLER, pedidos: PEDIDOS_TALLER })}`
            },
            { role: 'user', content: texto.slice(0, 3000) }
          ],
          temperature: 0.35,
          max_tokens: 750
        })
      });
      if (resp.ok) {
        const payload = await resp.json();
        const content = String(payload?.choices?.[0]?.message?.content || '').trim();
        if (content) {
          return res.status(200).json({
            ok: true,
            data: {
              agente: { id: agentId, nombre: agentId },
              respuesta: content,
              accion_pendiente: null,
              privacidad: { minimizacion_aplicada: true, datos_protegidos: false },
              traza: { pasos_ejecutados: 1, herramientas_usadas: [] }
            }
          });
        }
      }
    } catch {
      // Continuar con respuesta estructurada de respaldo
    }
  }

  return res.status(200).json({
    ok: true,
    data: {
      agente: { id: agentId, nombre: agentId },
      respuesta:
        `Solicitud recibida para "${agentId}". Actualmente el taller cuenta con ${INSUMOS_TALLER.length} insumos en inventario y ${PEDIDOS_TALLER.length} pedidos registrados (1 en producción y 1 pendiente de adelanto del 50%). Para habilitar análisis extendidos con IA en Vercel, verifica la variable DEEPSEEK_API_KEY en la configuración del proyecto.`,
      accion_pendiente: null,
      privacidad: { minimizacion_aplicada: true, datos_protegidos: false },
      traza: { pasos_ejecutados: 1, herramientas_usadas: [] }
    }
  });
}
