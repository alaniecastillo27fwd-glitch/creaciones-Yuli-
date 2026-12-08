import { HistorialTipoCambio } from '../models/index.js';

const HACIENDA_AE_URL = 'https://api.hacienda.go.cr/fe/ae';
const HACIENDA_TC_URL = 'https://api.hacienda.go.cr/indicadores/tc/dolar';
const CACHE_TTL_MS = 15 * 60 * 1000;

const TIPO_ID_MAP = {
  '01': 'Cédula Física',
  '02': 'Cédula Jurídica',
  '03': 'DIMEX',
  '04': 'NITE'
};

let cacheTipoCambio = {
  datos: null,
  expiraEn: 0
};

const capitalizarNombre = (texto = '') =>
  String(texto || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|[\s-])([a-záéíóúñü])/g, (_, sep, ch) => `${sep}${ch.toUpperCase()}`);

const fetchJsonConTimeout = async (url, timeoutMs = 8000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    return resp;
  } finally {
    clearTimeout(timer);
  }
};

// GET /api/hacienda/contribuyente/:identificacion  o  /api/hacienda/contribuyente?identificacion=...
export const consultarContribuyente = async (req, res, next) => {
  try {
    const raw = req.params.identificacion || req.query.identificacion || '';
    const digits = String(raw).replace(/\D/g, '');

    if (digits.length < 9 || digits.length > 12) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Ingresa una cédula o identificación válida de 9 a 12 dígitos.'
      });
    }

    const resp = await fetchJsonConTimeout(
      `${HACIENDA_AE_URL}?identificacion=${encodeURIComponent(digits)}`
    );

    if (resp.status === 404) {
      return res.status(404).json({
        ok: false,
        mensaje: 'No encontramos ese número de cédula registrado en Hacienda.'
      });
    }

    if (!resp.ok) {
      return res.status(502).json({
        ok: false,
        mensaje: 'No pudimos consultar el registro en este momento. Intenta de nuevo en unos segundos.'
      });
    }

    const data = await resp.json();
    const nombreOficial = String(data?.nombre || '').trim();
    if (!nombreOficial) {
      return res.status(404).json({
        ok: false,
        mensaje: 'No se encontró un nombre asociado a esa identificación.'
      });
    }

    return res.status(200).json({
      ok: true,
      data: {
        identificacion: digits,
        nombre: capitalizarNombre(nombreOficial),
        nombre_oficial: nombreOficial,
        tipo_identificacion: TIPO_ID_MAP[data?.tipoIdentificacion] || 'Identificación CR',
        estado: data?.situacion?.estado || ''
      }
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      return res.status(504).json({
        ok: false,
        mensaje: 'La consulta tardó demasiado. Intenta nuevamente en unos segundos.'
      });
    }
    next(error);
  }
};

// GET /api/hacienda/tipo-cambio
export const obtenerTipoCambioDolar = async (req, res, next) => {
  try {
    const ahora = Date.now();
    if (cacheTipoCambio.datos && cacheTipoCambio.expiraEn > ahora) {
      return res.status(200).json({
        ok: true,
        data: cacheTipoCambio.datos
      });
    }

    let resultado = null;

    try {
      const resp = await fetchJsonConTimeout(HACIENDA_TC_URL);
      if (resp.ok) {
        const json = await resp.json();
        const compra = Number(json?.compra?.valor);
        const venta = Number(json?.venta?.valor);
        const fecha = String(json?.venta?.fecha || json?.compra?.fecha || new Date().toISOString().slice(0, 10)).slice(0, 10);

        if (Number.isFinite(compra) && compra > 0 && Number.isFinite(venta) && venta > 0) {
          resultado = {
            fecha,
            compra_crc: Number(compra.toFixed(2)),
            venta_crc: Number(venta.toFixed(2)),
            fuente: 'Ministerio de Hacienda (CR)'
          };

          // Persistir en historial_tipo_cambio de PostgreSQL sin interrumpir la respuesta si ya existe
          if (HistorialTipoCambio?.upsert) {
            HistorialTipoCambio.upsert({
              fecha_consulta: fecha,
              compra_crc: resultado.compra_crc,
              venta_crc: resultado.venta_crc,
              fuente_api: 'Ministerio de Hacienda CR'
            }).catch(() => {});
          }
        }
      }
    } catch {
      // Si Hacienda no responde momentáneamente, se intenta recuperar el último registro guardado en PostgreSQL
    }

    if (!resultado && HistorialTipoCambio?.findOne) {
      try {
        const ultimo = await HistorialTipoCambio.findOne({
          order: [['fecha_consulta', 'DESC']]
        });
        if (ultimo) {
          resultado = {
            fecha: ultimo.fecha_consulta,
            compra_crc: Number(ultimo.compra_crc),
            venta_crc: Number(ultimo.venta_crc),
            fuente: ultimo.fuente_api || 'Referencia registrada'
          };
        }
      } catch {
        // Sin respaldo en BD
      }
    }

    if (!resultado) {
      return res.status(503).json({
        ok: false,
        mensaje: 'El tipo de cambio del dólar no está disponible en este momento.'
      });
    }

    cacheTipoCambio = {
      datos: resultado,
      expiraEn: ahora + CACHE_TTL_MS
    };

    return res.status(200).json({
      ok: true,
      data: resultado
    });
  } catch (error) {
    next(error);
  }
};
