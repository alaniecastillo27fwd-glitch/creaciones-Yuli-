import {
  getAuthenticatedUser,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';
import { CONSENTIMIENTOS_AUDITORIA } from '../../_lib/workshopData.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  if (await proxyToBackendIfConfigured(req, res, '/api/auth/audit')) return;

  const usuario = getAuthenticatedUser(req);
  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Autenticación requerida.' });
  }
  if (!['Auditor', 'Administrador'].includes(usuario.rol)) {
    return res.status(403).json({ ok: false, mensaje: 'Acceso reservado para Auditoría o Administración.' });
  }

  return res.status(200).json({
    ok: true,
    data: {
      consentimientos: CONSENTIMIENTOS_AUDITORIA,
      solicitudes_eliminacion: [],
      bitacora_agentes_ia: [
        {
          id_bitacora: 1,
          nombre_agente: 'Molly',
          accion_ejecutada: 'chat_mascota_molly',
          estado_ejecucion: 'exito',
          created_at: new Date().toISOString()
        }
      ]
    }
  });
}
