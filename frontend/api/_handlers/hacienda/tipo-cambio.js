export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  try {
    const resp = await fetch('https://api.hacienda.go.cr/indicadores/tc/dolar', {
      headers: { Accept: 'application/json' }
    });

    if (!resp.ok) {
      return res.status(502).json({
        ok: false,
        mensaje: 'No pudimos obtener el tipo de cambio del dólar en este momento.'
      });
    }

    const json = await resp.json();
    const compra = Number(json?.compra?.valor);
    const venta = Number(json?.venta?.valor);
    const fecha = String(
      json?.venta?.fecha || json?.compra?.fecha || new Date().toISOString().slice(0, 10)
    ).slice(0, 10);

    return res.status(200).json({
      ok: true,
      data: {
        fecha,
        compra_crc: Number(compra.toFixed(2)),
        venta_crc: Number(venta.toFixed(2)),
        fuente: 'Ministerio de Hacienda (CR)'
      }
    });
  } catch {
    return res.status(502).json({
      ok: false,
      mensaje: 'No pudimos conectar con el servicio de tipo de cambio.'
    });
  }
}
