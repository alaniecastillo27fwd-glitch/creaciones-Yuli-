import api from './api';

const TIPO_ID_MAP = {
  '01': 'Cédula Física',
  '02': 'Cédula Jurídica',
  '03': 'DIMEX',
  '04': 'NITE'
};

const capitalizarNombre = (texto = '') =>
  String(texto || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|[\s-])([a-záéíóúñü])/g, (_, sep, ch) => `${sep}${ch.toUpperCase()}`);

let cacheTipoCambio = {
  datos: null,
  expiraEn: 0
};

export const buscarContribuyentePorCedula = async (cedula) => {
  const digits = String(cedula || '').replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 12) {
    throw new Error('Ingresa una cédula o identificación de 9 a 12 dígitos.');
  }

  try {
    const res = await api.get('/hacienda/contribuyente', {
      params: { identificacion: digits },
      timeout: 10000
    });
    if (res.data?.ok && res.data?.data?.nombre) {
      return res.data.data;
    }
  } catch (err) {
    // Si el backend respondió 400 o 404 explícito, propagar ese mensaje claro
    const status = err.response?.status;
    if (status === 400 || status === 404) {
      throw new Error(
        err.response?.data?.mensaje ||
          'No encontramos ese número de cédula registrado en Hacienda.'
      );
    }
    // Si el backend no respondió, intentar consulta directa a Hacienda
  }

  const respDirecta = await fetch(
    `https://api.hacienda.go.cr/fe/ae?identificacion=${encodeURIComponent(digits)}`,
    { headers: { Accept: 'application/json' } }
  );

  if (respDirecta.status === 404) {
    throw new Error('No encontramos ese número de cédula registrado en Hacienda.');
  }
  if (!respDirecta.ok) {
    throw new Error('No pudimos consultar el registro en este momento. Intenta nuevamente.');
  }

  const raw = await respDirecta.json();
  const nombreOficial = String(raw?.nombre || '').trim();
  if (!nombreOficial) {
    throw new Error('No se encontró un nombre asociado a esa cédula.');
  }

  return {
    identificacion: digits,
    nombre: capitalizarNombre(nombreOficial),
    nombre_oficial: nombreOficial,
    tipo_identificacion: TIPO_ID_MAP[raw?.tipoIdentificacion] || 'Identificación CR',
    estado: raw?.situacion?.estado || ''
  };
};

export const obtenerTipoCambioDolar = async () => {
  const ahora = Date.now();
  if (cacheTipoCambio.datos && cacheTipoCambio.expiraEn > ahora) {
    return cacheTipoCambio.datos;
  }

  try {
    const res = await api.get('/hacienda/tipo-cambio', { timeout: 9000 });
    if (res.data?.ok && res.data?.data?.venta_crc) {
      cacheTipoCambio = {
        datos: res.data.data,
        expiraEn: ahora + 15 * 60 * 1000
      };
      return res.data.data;
    }
  } catch {
    // Respaldo directo contra Hacienda si el backend no está disponible
  }

  try {
    const resp = await fetch('https://api.hacienda.go.cr/indicadores/tc/dolar', {
      headers: { Accept: 'application/json' }
    });
    if (resp.ok) {
      const json = await resp.json();
      const compra = Number(json?.compra?.valor);
      const venta = Number(json?.venta?.valor);
      const fecha = String(
        json?.venta?.fecha || json?.compra?.fecha || new Date().toISOString().slice(0, 10)
      ).slice(0, 10);

      if (Number.isFinite(compra) && compra > 0 && Number.isFinite(venta) && venta > 0) {
        const datos = {
          fecha,
          compra_crc: Number(compra.toFixed(2)),
          venta_crc: Number(venta.toFixed(2)),
          fuente: 'Ministerio de Hacienda (CR)'
        };
        cacheTipoCambio = {
          datos,
          expiraEn: ahora + 15 * 60 * 1000
        };
        return datos;
      }
    }
  } catch {
    // Ignorar fallo temporal de red
  }

  return null;
};
