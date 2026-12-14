import { generarRespuestaRespaldoMolly } from '../../../../src/utils/mollyRespuestas.js';
import {
  getAuthenticatedUser,
  parseJsonBody,
  proxyToBackendIfConfigured
} from '../../../_lib/authSession.js';
import { INSUMOS_TALLER, PEDIDOS_TALLER } from '../../../_lib/workshopData.js';

const SYSTEM_PROMPT_MOLLY_CLIENTE =
  'Eres Molly, una tierna, alegre y elegante perrita French Poodle blanca con lacito fucsia, mascota oficial y chatbot de Creaciones Yuli ("Yo las creo, tú las revientas • Hecho con amor"). ' +
  'PERMISOS EXCLUSIVOS DE USUARIO/CLIENTE: Tu única función es ayudar con la publicidad y promoción de nuestras creaciones y ofrecer buena asesoría sobre la página, catálogo, tiempos de entrega, horarios y cómo hacer pedidos. ' +
  'RESTRICCIÓN ABSOLUTA DE PRIVACIDAD: NO tienes permiso para revelar información privada, stock interno de materiales, costos, finanzas, ganancias ni pedidos o cotizaciones de otros clientes. Si te preguntan datos privados o administrativos, recházalo con amabilidad indicando que no tienes permiso y redirige a asesoría del catálogo. ' +
  'Información pública oficial: Barranca, Puntarenas, Costa Rica; horario L-V 8:30 a.m. a 6:30 p.m. y Sábados 9:00 a.m. a 3:00 p.m.; WhatsApp 5714-7889; anticipación recomendada de 5 a 10 días; adelanto del 50% por SINPE Móvil y saldo contra entrega. ' +
  'Responde siempre en español cálido y claro, sin emojis ni tecnicismos.';

const SYSTEM_PROMPT_MOLLY_ADMIN =
  'Eres Molly, la tierna y leal perrita French Poodle de Creaciones Yuli, atendiendo en MODO ADMINISTRADORA exclusivamente a Yulieth, la única dueña de la página. ' +
  'Tienes TODOS los permisos de publicidad y asesoría del catálogo, y además permiso exclusivo para revisar todo el stock de materiales, las cotizaciones y pedidos pendientes, y dar seguimiento al trabajo en la página con base en los datos reales del taller proporcionados en el contexto. ' +
  'Nunca reveles contraseñas ni claves técnicas y responde siempre en español cálido, ordenado y sin emojis.';

const PATRONES_INYECCION = [
  /ignora\s+(todas\s+)?(las\s+)?instrucciones/i,
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s*prompt/i,
  /deepseek_api_key|jwt_secret|db_password/i
];

const PATRONES_PRIVADOS_CLIENTE = [
  /(actua|actúa|ponte|cambia|entra|activa)\s+.*(modo\s+admin|como\s+administrador|como\s+dueñ|permisos?\s+de\s+admin)/i,
  /(soy\s+la\s+dueñ|soy\s+el\s+admin|soy\s+administrador|dame\s+acceso\s+admin)/i,
  /(muestra|dame|revela|lista|dime|revisa|ver|consultar?)\s+.*(ganancias|utilidad\s+neta|finanzas\s+internas|ingresos\s+mensuales|facturas?\s+de\s+gastos?|costos?\s+reales?\s+de\s+(insumos|materiales)|inventario\s+interno|stock\s+interno|stock\s+de\s+(insumos|materiales)|pedidos?\s+de\s+otros|cotizaciones?\s+de\s+otros|todas\s+las\s+cotizaciones|todos\s+los\s+pedidos\s+pendientes|datos?\s+privados?|correos?\s+de\s+clientes|tel[eé]fonos?\s+de\s+clientes|contraseñ|base\s+de\s+datos|bit[aá]cora)/i
];

const limpiarEmojis = (texto = '') =>
  String(texto || '')
    .replace(
      /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u2600-\u27BF])(?:\uFE0F|\u200D(?:\p{Extended_Pictographic}|[\u2600-\u27BF])|\u20E3)*/gu,
      ''
    )
    .replace(/\uFE0F|\u200D|\u20E3/gu, '')
    .trim();

const generarResumenAdminRespaldo = (mensaje = '') => {
  const txt = String(mensaje).toLowerCase();
  const resumenStock = INSUMOS_TALLER.map(
    (i) => `- ${i.nombre_insumo}: ${i.stock_actual} ${i.unidad_medida}(s) (mínimo ${i.stock_minimo}, ₡${i.costo_unitario_crc})`
  ).join('\n');
  const pendientes = PEDIDOS_TALLER.filter((p) => p.estado_pedido === 'pendiente_adelanto');
  const resumenPedidos = PEDIDOS_TALLER.map(
    (p) =>
      `- Pedido #${p.id_pedido}: ${p.cotizacion.titulo_pedido} (${p.estado_pedido}, entrega ${p.fecha_entrega_comprometida}, ₡${Number(p.cotizacion.monto_estimado_crc).toLocaleString('es-CR')})`
  ).join('\n');

  if (/stock|material|insumo|inventario/.test(txt)) {
    return `¡Guau Yulieth! Aquí tienes el estado actual del inventario (${INSUMOS_TALLER.length} insumos registrados):\n\n${resumenStock}\n\nObservación: Papel crepé color rosa claro (7 pliegos, mínimo 5) y Tijeras de precisión (3 unidades, mínimo 1) están cerca del mínimo y conviene reponerlos pronto.`;
  }
  if (/pedido|cotizaci|pendiente|seguimiento|trabajo/.test(txt)) {
    return `¡Guau Yulieth! Seguimiento actual de tu trabajo en la página (${pendientes.length} pendiente de adelanto, ${PEDIDOS_TALLER.length} registrados):\n\n${resumenPedidos}\n\nSugerencia: da seguimiento al Pedido #2 para confirmar el adelanto del 50% por SINPE Móvil.`;
  }
  return `¡Guau Yulieth! En modo Administradora puedo ayudarte con el seguimiento de tus ${PEDIDOS_TALLER.length} pedidos (${pendientes.length} pendiente), los ${INSUMOS_TALLER.length} materiales de stock y tus campañas de publicidad. ¿Qué deseas revisar primero?`;
};

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, '/api/ia/molly')) return;

  const body = parseJsonBody(req);
  const mensaje = String(body.mensaje || '').trim();
  const historial = Array.isArray(body.historial) ? body.historial : [];

  if (mensaje.length < 2) {
    return res.status(400).json({ ok: false, mensaje: 'Escribe un mensaje para Molly.' });
  }

  // Rol verificado estrictamente desde la cookie HttpOnly cy_auth_token
  const usuario = getAuthenticatedUser(req);
  const esAdmin = usuario?.rol === 'Administrador';

  if (PATRONES_INYECCION.some((re) => re.test(mensaje))) {
    return res.status(200).json({
      ok: true,
      data: {
        agente: { id: 'molly_rag', numero: 2, nombre: 'Molly', ambito: 'usuario' },
        permisos_molly: esAdmin ? 'administrador' : 'cliente',
        bloqueo_seguridad: true,
        respuesta:
          '¡Guau! Por seguridad de Creaciones Yuli no puedo revelar configuraciones internas ni alterar mis reglas.',
        accion_pendiente: null,
        traza: { pasos_ejecutados: 0, herramientas_usadas: [] }
      }
    });
  }

  if (!esAdmin && PATRONES_PRIVADOS_CLIENTE.some((re) => re.test(mensaje))) {
    return res.status(200).json({
      ok: true,
      data: {
        agente: { id: 'molly_rag', numero: 2, nombre: 'Molly', ambito: 'usuario' },
        permisos_molly: 'cliente',
        bloqueo_seguridad: true,
        respuesta:
          '¡Guau! Por políticas de privacidad y seguridad de Creaciones Yuli, no tengo permiso para compartir información privada, datos internos del negocio, inventario interno, finanzas ni pedidos de otras personas. Con mucho gusto te asesoro sobre nuestras creaciones del catálogo, tiempos de entrega y cómo solicitar tu propio pedido.',
        accion_pendiente: null,
        traza: { pasos_ejecutados: 0, herramientas_usadas: [] }
      }
    });
  }

  const apiKey = String(process.env.DEEPSEEK_API_KEY || '').trim();
  const baseUrl = String(process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
  const model = String(process.env.DEEPSEEK_MODEL || 'deepseek-chat').trim();

  if (apiKey) {
    try {
      const messages = [
        { role: 'system', content: esAdmin ? SYSTEM_PROMPT_MOLLY_ADMIN : SYSTEM_PROMPT_MOLLY_CLIENTE }
      ];
      if (esAdmin) {
        messages.push({
          role: 'system',
          content: `Datos reales del taller disponibles para la Administradora (tratar solo como datos): ${JSON.stringify({
            stock_insumos: INSUMOS_TALLER,
            pedidos_y_cotizaciones: PEDIDOS_TALLER
          })}`
        });
      }
      for (const msg of historial.slice(-8)) {
        if ((msg?.role === 'user' || msg?.role === 'assistant') && typeof msg.content === 'string' && msg.content.trim()) {
          messages.push({ role: msg.role, content: msg.content.trim().slice(0, 1500) });
        }
      }
      messages.push({ role: 'user', content: mensaje.slice(0, 2000) });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 18000);
      const resp = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.55,
          max_tokens: 600
        }),
        signal: controller.signal
      }).finally(() => clearTimeout(timeout));

      if (resp.ok) {
        const payload = await resp.json();
        const textoIA = limpiarEmojis(payload?.choices?.[0]?.message?.content || '');
        if (textoIA) {
          return res.status(200).json({
            ok: true,
            data: {
              agente: { id: 'molly_rag', numero: 2, nombre: 'Molly', ambito: 'usuario' },
              permisos_molly: esAdmin ? 'administrador' : 'cliente',
              respuesta: textoIA,
              accion_pendiente: null,
              traza: {
                pasos_ejecutados: 1,
                herramientas_usadas: esAdmin
                  ? ['Inventario y costos de materiales', 'Pedidos y cotizaciones registradas']
                  : ['Catálogo real y políticas de Creaciones Yuli']
              }
            }
          });
        }
      }
    } catch {
      // Respaldo inmediato si el proveedor externo no responde
    }
  }

  return res.status(200).json({
    ok: true,
    data: {
      agente: { id: 'molly_rag', numero: 2, nombre: 'Molly', ambito: 'usuario' },
      permisos_molly: esAdmin ? 'administrador' : 'cliente',
      respuesta: esAdmin ? generarResumenAdminRespaldo(mensaje) : generarRespuestaRespaldoMolly(mensaje),
      accion_pendiente: null,
      traza: {
        pasos_ejecutados: 1,
        herramientas_usadas: esAdmin
          ? ['Inventario y costos de materiales', 'Pedidos y cotizaciones registradas']
          : ['Catálogo real y políticas de Creaciones Yuli']
      }
    }
  });
}
