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

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  const digits = String(req.query?.identificacion || '').replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 12) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Ingresa una cédula o identificación válida de 9 a 12 dígitos.'
    });
  }

  try {
    const resp = await fetch(
      `https://api.hacienda.go.cr/fe/ae?identificacion=${encodeURIComponent(digits)}`,
      { headers: { Accept: 'application/json' } }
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
        mensaje: 'No pudimos consultar el registro en este momento.'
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
  } catch {
    return res.status(502).json({
      ok: false,
      mensaje: 'No pudimos conectar con Hacienda en este instante.'
    });
  }
}
