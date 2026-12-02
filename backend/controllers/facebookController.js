import {
  obtenerOCrearConfigFacebook,
  obtenerTokenEfectivo,
  obtenerAppSecretEfectivo,
  enmascararSecreto,
  verificarFirmaMeta,
  sincronizarDesdeFacebookGraph,
  procesarEventoWebhookFacebook,
  iniciarProgramadorFacebook
} from '../services/facebookSyncService.js';

const formatearConfigSegura = (config) => {
  const token = obtenerTokenEfectivo(config);
  const appSecret = obtenerAppSecretEfectivo(config);

  return {
    page_id: config.page_id,
    page_name: config.page_name,
    page_url: config.page_url,
    auto_sync_activo: Boolean(config.auto_sync_activo),
    intervalo_minutos: Number(config.intervalo_minutos || 10),
    tiene_llave_acceso: Boolean(token),
    llave_enmascarada: enmascararSecreto(token),
    tiene_secreto_app: Boolean(appSecret),
    webhook_verify_token: config.webhook_verify_token,
    ultima_sincronizacion: config.ultima_sincronizacion,
    ultimo_estado: token ? (config.ultimo_estado === 'pendiente_clave' ? 'listo' : config.ultimo_estado) : 'pendiente_clave',
    ultimo_mensaje: config.ultimo_mensaje,
    total_importadas: Number(config.total_importadas || 0)
  };
};

// GET /api/facebook/config (Solo Administrador)
export const obtenerConfigFacebook = async (req, res, next) => {
  try {
    const config = await obtenerOCrearConfigFacebook();
    return res.status(200).json({
      ok: true,
      data: formatearConfigSegura(config)
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/facebook/config (Solo Administrador)
export const actualizarConfigFacebook = async (req, res, next) => {
  try {
    const config = await obtenerOCrearConfigFacebook();
    const {
      page_id,
      page_name,
      page_url,
      access_token,
      app_secret,
      webhook_verify_token,
      auto_sync_activo,
      intervalo_minutos
    } = req.body;

    const updates = {};
    if (page_id !== undefined && String(page_id).trim()) {
      updates.page_id = String(page_id).trim();
    }
    if (page_name !== undefined && String(page_name).trim()) {
      updates.page_name = String(page_name).trim();
    }
    if (page_url !== undefined && String(page_url).trim()) {
      updates.page_url = String(page_url).trim();
    }
    if (access_token !== undefined && String(access_token).trim()) {
      updates.access_token = String(access_token).trim();
      updates.ultimo_estado = 'listo';
      updates.ultimo_mensaje = 'Clave de acceso guardada. Lista para sincronizar automáticamente.';
    }
    if (app_secret !== undefined && String(app_secret).trim()) {
      updates.app_secret = String(app_secret).trim();
    }
    if (webhook_verify_token !== undefined && String(webhook_verify_token).trim()) {
      updates.webhook_verify_token = String(webhook_verify_token).trim();
    }
    if (auto_sync_activo !== undefined) {
      updates.auto_sync_activo = Boolean(auto_sync_activo);
    }
    if (intervalo_minutos !== undefined) {
      const mins = Number(intervalo_minutos);
      if (Number.isFinite(mins) && mins >= 1 && mins <= 1440) {
        updates.intervalo_minutos = Math.round(mins);
      }
    }

    await config.update(updates);
    await iniciarProgramadorFacebook();

    return res.status(200).json({
      ok: true,
      mensaje: 'Configuración de conexión con Facebook guardada correctamente.',
      data: formatearConfigSegura(config)
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/facebook/sync (Solo Administrador) -> Fuerza sincronización inmediata
export const sincronizarFacebookAhora = async (req, res, next) => {
  try {
    const resultado = await sincronizarDesdeFacebookGraph('manual');
    const config = await obtenerOCrearConfigFacebook();
    const status = resultado.ok ? 200 : resultado.requiere_clave ? 400 : 502;

    return res.status(status).json({
      ok: resultado.ok,
      requiere_clave: Boolean(resultado.requiere_clave),
      mensaje: resultado.mensaje,
      nuevas: resultado.nuevas,
      revisadas: resultado.revisadas,
      config: formatearConfigSegura(config)
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/facebook/webhook -> Verificación oficial de Meta para suscripción en tiempo real
export const verificarWebhookFacebook = async (req, res, next) => {
  try {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    const config = await obtenerOCrearConfigFacebook();
    if (mode === 'subscribe' && token && token === config.webhook_verify_token) {
      return res.status(200).send(String(challenge || ''));
    }

    return res.status(403).json({
      ok: false,
      mensaje: 'Token de verificación de Facebook inválido.'
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/facebook/webhook -> Recibe nuevas publicaciones en tiempo real desde Facebook
export const recibirWebhookFacebook = async (req, res, next) => {
  try {
    const config = await obtenerOCrearConfigFacebook();
    const appSecret = obtenerAppSecretEfectivo(config);
    const signature = req.headers['x-hub-signature-256'];

    if (appSecret && !verificarFirmaMeta(req.rawBody, signature, appSecret)) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Firma de seguridad de Facebook inválida.'
      });
    }

    const resultado = await procesarEventoWebhookFacebook(req.body);
    return res.status(200).json({
      ok: true,
      ...resultado
    });
  } catch (error) {
    next(error);
  }
};
