import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { FacebookSyncConfig, Publicacion } from '../models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../../frontend/public/assets/creaciones');

const DEFAULT_PAGE_ID = process.env.FACEBOOK_PAGE_ID || '100086638830047';
const DEFAULT_PAGE_URL = 'https://www.facebook.com/share/1FZeAco7gw/';
const GRAPH_API_VERSION = 'v21.0';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

let syncTimer = null;

// Clasifica automáticamente la categoría de Creaciones Yuli según el texto de la publicación
export const detectarCategoria = (texto = '') => {
  const t = String(texto).toLowerCase();
  if (/piñata|pinata|tambor|pull-string|barbitas|churritos/.test(t)) return 'Piñata';
  if (/topper|queque|pastel/.test(t)) return 'Toppers';
  if (/maqueta|feria cient|hidr[aá]ulic|manglar|medio ambiente|sistema solar/.test(t)) return 'Maqueta';
  if (/caja|decoraci|globo|centro de mesa|roseton|navidad|girasol|arco|letra|marco|revelaci|15 a[ñn]os/.test(t)) {
    return 'Decoración de fiesta';
  }
  if (/foam|foami|fieltro|sombrero|diadema|bolsita|dulcero|cartel|traje|visera|corona|flor|esfera|muñeca/.test(t)) {
    return 'Manualidad';
  }
  return 'Otro';
};

// Elimina cualquier emoji de textos importados para mantener limpia la interfaz
const limpiarEmojis = (texto = '') =>
  String(texto || '')
    .replace(
      /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u2600-\u27BF])(?:\uFE0F|\u200D(?:\p{Extended_Pictographic}|[\u2600-\u27BF])|\u20E3)*/gu,
      ''
    )
    .replace(/\uFE0F|\u200D|\u20E3/gu, '')
    .replace(/\s+/g, ' ')
    .replace(/ ([.,;!?])/g, '$1')
    .trim();

export const construirTituloDesdeMensaje = (texto = '', fallback = 'Nueva creación de Creaciones Yuli') => {
  const limpio = limpiarEmojis(String(texto || '').replace(/#[^\s#]+/g, ''));

  if (!limpio) return fallback;
  const primeraLinea = limpio.split(/[\n.!]/)[0]?.trim() || limpio;
  const base = primeraLinea.length >= 6 ? primeraLinea : limpio;
  return base.length > 140 ? `${base.slice(0, 137)}...` : base;
};

export const enmascararSecreto = (valor) => {
  if (!valor || String(valor).trim().length < 8) return '';
  const s = String(valor).trim();
  return `${s.slice(0, 6)}••••••••${s.slice(-4)}`;
};

export const obtenerOCrearConfigFacebook = async () => {
  let config = await FacebookSyncConfig.findOne({ order: [['id_config', 'ASC']] });
  if (!config) {
    config = await FacebookSyncConfig.create({
      page_id: DEFAULT_PAGE_ID,
      page_name: 'Creaciones Yuli',
      page_url: DEFAULT_PAGE_URL,
      access_token: process.env.FACEBOOK_PAGE_ACCESS_TOKEN || null,
      app_secret: process.env.FACEBOOK_APP_SECRET || null,
      webhook_verify_token:
        process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN || 'creaciones_yuli_fb_verify_2026',
      auto_sync_activo: true,
      intervalo_minutos: Math.max(1, Number(process.env.FACEBOOK_SYNC_INTERVAL_MINUTES) || 10),
      ultimo_estado: process.env.FACEBOOK_PAGE_ACCESS_TOKEN ? 'listo' : 'pendiente_clave',
      ultimo_mensaje: process.env.FACEBOOK_PAGE_ACCESS_TOKEN
        ? 'Conexión lista para sincronizar publicaciones automáticamente.'
        : 'Agrega tu clave de acceso oficial de la página de Facebook para activar la sincronización automática.'
    });
  }
  return config;
};

export const obtenerTokenEfectivo = (config) => {
  const dbToken = String(config?.access_token || '').trim();
  if (dbToken) return dbToken;
  return String(process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
};

export const obtenerAppSecretEfectivo = (config) => {
  const dbSecret = String(config?.app_secret || '').trim();
  if (dbSecret) return dbSecret;
  return String(process.env.FACEBOOK_APP_SECRET || '').trim();
};

export const verificarFirmaMeta = (rawBody, signatureHeader, appSecret) => {
  if (!appSecret) return true;
  if (!signatureHeader || !rawBody) return false;
  const expected = `sha256=${crypto
    .createHmac('sha256', appSecret)
    .update(rawBody)
    .digest('hex')}`;
  const sigBuf = Buffer.from(String(signatureHeader), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
};

// Descarga la fotografía localmente en frontend/public/assets/creaciones/ para que nunca caduque
const descargarImagenLocal = async (imageUrl, fbPostId) => {
  if (!imageUrl || !/^https:\/\//i.test(imageUrl)) {
    return '/assets/creaciones/portada-creaciones-yuli.jpg';
  }
  try {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
    const safeId = String(fbPostId || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `fb_${safeId}.jpg`;
    const filePath = path.join(ASSETS_DIR, fileName);

    if (fs.existsSync(filePath)) {
      return `/assets/creaciones/${fileName}`;
    }

    const res = await fetch(imageUrl, { redirect: 'follow' });
    if (!res.ok) return imageUrl;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return imageUrl;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > MAX_IMAGE_BYTES) return imageUrl;

    fs.writeFileSync(filePath, Buffer.from(arrayBuf));
    return `/assets/creaciones/${fileName}`;
  } catch {
    return imageUrl;
  }
};

export const importarPostFacebook = async ({
  facebook_post_id,
  mensaje = '',
  imagen_url = null,
  permalink_url = null,
  fecha_publicacion = null
}) => {
  const fbId = String(facebook_post_id || '').trim();
  if (!fbId) return { creada: false, motivo: 'sin_id' };

  const existente = await Publicacion.findOne({ where: { facebook_post_id: fbId } });
  if (existente) return { creada: false, publicacion: existente };

  const texto = limpiarEmojis(mensaje) || 'Nueva creación publicada en Facebook Creaciones Yuli.';
  const titulo = construirTituloDesdeMensaje(texto);
  const categoria = detectarCategoria(texto);
  const imagenLocal = await descargarImagenLocal(imagen_url, fbId);

  const fechaTexto = fecha_publicacion
    ? new Date(fecha_publicacion).toLocaleDateString('es-CR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : new Date().toLocaleDateString('es-CR');

  const nueva = await Publicacion.create({
    id_usuario: 1,
    titulo,
    categoria,
    cliente_referencia: `${fechaTexto} • Sincronizado desde Facebook`,
    precio_referencia_crc: 0,
    descripcion: texto,
    imagen: imagenLocal,
    facebook_post_id: fbId,
    facebook_permalink: permalink_url || DEFAULT_PAGE_URL,
    activa: true
  });

  return { creada: true, publicacion: nueva };
};

// Sincroniza publicaciones nuevas desde la Graph API oficial de Meta
export const sincronizarDesdeFacebookGraph = async (origen = 'manual') => {
  const config = await obtenerOCrearConfigFacebook();
  const accessToken = obtenerTokenEfectivo(config);
  const pageId = String(config.page_id || DEFAULT_PAGE_ID).trim();

  if (!accessToken) {
    const mensaje =
      'Aún falta ingresar la clave de acceso oficial de tu página de Facebook para leer nuevas publicaciones automáticamente.';
    await config.update({
      ultimo_estado: 'pendiente_clave',
      ultimo_mensaje: mensaje
    });
    return {
      ok: false,
      requiere_clave: true,
      nuevas: 0,
      revisadas: 0,
      mensaje
    };
  }

  const fields =
    'id,message,story,created_time,full_picture,permalink_url,attachments{media,title,description}';
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(
    pageId
  )}/published_posts?fields=${encodeURIComponent(fields)}&limit=25&access_token=${encodeURIComponent(
    accessToken
  )}`;

  try {
    const response = await fetch(url);
    const payload = await response.json();

    if (!response.ok || payload?.error) {
      const detalleError =
        payload?.error?.message || `No se pudo conectar con Facebook (estado ${response.status}).`;
      await config.update({
        ultima_sincronizacion: new Date(),
        ultimo_estado: 'error',
        ultimo_mensaje: detalleError
      });
      return {
        ok: false,
        nuevas: 0,
        revisadas: 0,
        mensaje: detalleError
      };
    }

    const posts = Array.isArray(payload?.data) ? payload.data : [];
    const nuevasPublicaciones = [];

    for (const post of posts) {
      const attachmentMedia = post.attachments?.data?.[0]?.media?.image?.src || null;
      const attachmentDesc =
        post.attachments?.data?.[0]?.description || post.attachments?.data?.[0]?.title || '';
      const mensajePost = post.message || attachmentDesc || post.story || '';
      const imagenPost = post.full_picture || attachmentMedia || null;

      if (!mensajePost && !imagenPost) continue;

      const resImport = await importarPostFacebook({
        facebook_post_id: post.id,
        mensaje: mensajePost,
        imagen_url: imagenPost,
        permalink_url: post.permalink_url,
        fecha_publicacion: post.created_time
      });

      if (resImport.creada) {
        nuevasPublicaciones.push(resImport.publicacion);
      }
    }

    const totalActualizado = Number(config.total_importadas || 0) + nuevasPublicaciones.length;
    const mensajeResumen =
      nuevasPublicaciones.length > 0
        ? `Sincronización (${origen}): se publicaron ${nuevasPublicaciones.length} creación(es) nueva(s) desde Facebook.`
        : `Sincronización (${origen}) al día: se revisaron ${posts.length} publicaciones sin novedades pendientes.`;

    await config.update({
      ultima_sincronizacion: new Date(),
      ultimo_estado: 'conectado',
      ultimo_mensaje: mensajeResumen,
      total_importadas: totalActualizado
    });

    return {
      ok: true,
      nuevas: nuevasPublicaciones.length,
      revisadas: posts.length,
      publicaciones: nuevasPublicaciones,
      mensaje: mensajeResumen
    };
  } catch (error) {
    const msg = `No fue posible contactar a Facebook en este momento (${error.message}).`;
    await config.update({
      ultima_sincronizacion: new Date(),
      ultimo_estado: 'error',
      ultimo_mensaje: msg
    });
    return { ok: false, nuevas: 0, revisadas: 0, mensaje: msg };
  }
};

// Procesa eventos en tiempo real enviados por Facebook cuando Yuli publica en su página
export const procesarEventoWebhookFacebook = async (body) => {
  if (!body || body.object !== 'page' || !Array.isArray(body.entry)) {
    return { procesados: 0, creados: 0 };
  }

  const config = await obtenerOCrearConfigFacebook();
  const accessToken = obtenerTokenEfectivo(config);
  let procesados = 0;
  let creados = 0;

  for (const entry of body.entry) {
    const changes = Array.isArray(entry.changes) ? entry.changes : [];
    for (const change of changes) {
      if (change.field !== 'feed') continue;
      const val = change.value || {};
      if (val.verb && val.verb !== 'add') continue;

      const postId = val.post_id || val.photo_id || val.video_id;
      if (!postId) continue;

      procesados++;
      let mensaje = val.message || '';
      let imagenUrl = val.link || val.photo || null;
      let permalink = DEFAULT_PAGE_URL;
      let createdTime = val.created_time ? new Date(val.created_time * 1000) : new Date();

      // Si hay clave de acceso, enriquecer con la foto completa y texto exacto desde Graph API
      if (accessToken) {
        try {
          const detailUrl = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(
            postId
          )}?fields=id,message,created_time,full_picture,permalink_url&access_token=${encodeURIComponent(
            accessToken
          )}`;
          const r = await fetch(detailUrl);
          if (r.ok) {
            const det = await r.json();
            if (det.message) mensaje = det.message;
            if (det.full_picture) imagenUrl = det.full_picture;
            if (det.permalink_url) permalink = det.permalink_url;
            if (det.created_time) createdTime = det.created_time;
          }
        } catch {
          // Usar los datos recibidos directamente en el evento
        }
      }

      const resultado = await importarPostFacebook({
        facebook_post_id: postId,
        mensaje,
        imagen_url: imagenUrl,
        permalink_url: permalink,
        fecha_publicacion: createdTime
      });

      if (resultado.creada) creados++;
    }
  }

  if (creados > 0) {
    await config.update({
      ultima_sincronizacion: new Date(),
      ultimo_estado: 'conectado',
      ultimo_mensaje: `Se recibieron y publicaron ${creados} publicación(es) nueva(s) en tiempo real desde Facebook.`,
      total_importadas: Number(config.total_importadas || 0) + creados
    });
  }

  return { procesados, creados };
};

export const detenerProgramadorFacebook = () => {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
};

export const iniciarProgramadorFacebook = async () => {
  if (process.env.NODE_ENV === 'test') return;
  detenerProgramadorFacebook();

  try {
    const config = await obtenerOCrearConfigFacebook();
    if (!config.auto_sync_activo) return;

    const minutos = Math.max(1, Number(config.intervalo_minutos) || 10);
    syncTimer = setInterval(async () => {
      try {
        const cfgActual = await obtenerOCrearConfigFacebook();
        if (!cfgActual.auto_sync_activo) return;
        if (!obtenerTokenEfectivo(cfgActual)) return;
        await sincronizarDesdeFacebookGraph('automática');
      } catch (err) {
        console.error('[Facebook Auto-Sync]:', err.message);
      }
    }, minutos * 60 * 1000);

    // No bloquear el cierre limpio del proceso
    if (syncTimer.unref) syncTimer.unref();

    // Si ya tiene clave configurada al iniciar el servidor, hacer una sincronización inicial silenciosa
    if (obtenerTokenEfectivo(config)) {
      sincronizarDesdeFacebookGraph('inicio').catch(() => {});
    }
  } catch (err) {
    console.error('[Facebook Auto-Sync Init]:', err.message);
  }
};
