import {
  getAuthenticatedUser,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (await proxyToBackendIfConfigured(req, res, '/api/auth/my-data')) return;

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  const usuario = getAuthenticatedUser(req);
  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Debes iniciar sesión para continuar.' });
  }

  return res.status(200).json({
    ok: true,
    data: {
      marco_legal:
        'Ley N.º 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales (Costa Rica)',
      responsable_base_datos: 'Creaciones Yuli — Barranca, Puntarenas, Costa Rica',
      fecha_exportacion: new Date().toISOString(),
      perfil: {
        id_usuario: usuario.id_usuario,
        nombre_completo: usuario.nombre_completo,
        email: usuario.email,
        telefono: usuario.telefono || null,
        rol: usuario.rol,
        activo: true
      },
      consentimientos_informados: [
        {
          id_consentimiento: 1,
          version_politica: 'v1.0-2026',
          finalidad_tratamiento: 'Gestión de cuenta, pedidos personalizados y privacidad Ley N.º 8968',
          aceptado: true,
          created_at: new Date().toISOString()
        }
      ],
      solicitudes_arco: [],
      comentarios_publicados: [],
      pedidos: [],
      cotizaciones: [],
      politica_conservacion: {
        datos_cuenta_y_chat:
          'Conservados mientras la cuenta esté activa; eliminados/anonimizados al ejercer supresión ARCO.',
        respaldos_comerciales_tributarios:
          '5 años conforme al Art. 109 del Código de Normas y Procedimientos Tributarios de Costa Rica.',
        evidencia_consentimiento_y_arco:
          'Conservada como respaldo probatorio ante la PRODHAB (Decreto Ejecutivo N.º 37554-JP).'
      }
    }
  });
}
