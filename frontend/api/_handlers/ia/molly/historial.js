export default function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      data: []
    });
  }

  if (req.method === 'DELETE') {
    return res.status(200).json({
      ok: true,
      mensaje: 'Conversación con Molly reiniciada.'
    });
  }

  return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
}
