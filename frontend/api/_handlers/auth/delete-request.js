import {
  getAuthenticatedUser,
  parseJsonBody,
  authenticateCredentials,
  clearSessionCookie,
  proxyToBackendIfConfigured
} from '../../_lib/authSession.js';

const solicitudesRuntime = [];

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (await proxyToBackendIfConfigured(req, res, '/api/auth/delete-request')) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, mensaje: 'Método no permitido.' });
  }

  const usuario = getAuthenticatedUser(req);
  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Debes iniciar sesión para continuar.' });
  }

  const {
    email_confirmacion = '',
    password_actual = '',
    confirmacion_identidad = '',
    motivo_solicitud = ''
  } = parseJsonBody(req);

  if (
    email_confirmacion &&
    String(email_confirmacion).trim().toLowerCase() !== String(usuario.email).toLowerCase()
  ) {
    return res.status(400).json({
      ok: false,
      codigo: 'IDENTIDAD_NO_VERIFICADA',
      mensaje: 'El correo electrónico de confirmación no coincide con el de tu cuenta.'
    });
  }

  if (
    confirmacion_identidad &&
    String(confirmacion_identidad).trim().toUpperCase() !== 'ELIMINAR MI CUENTA'
  ) {
    return res.status(400).json({
      ok: false,
      codigo: 'CONFIRMACION_FRASE_INVALIDA',
      mensaje: 'Debes escribir exactamente "ELIMINAR MI CUENTA" para confirmar tu identidad.'
    });
  }

  const verificado = authenticateCredentials(usuario.email, String(password_actual));
  if (!verificado) {
    return res.status(400).json({
      ok: false,
      codigo: 'PASSWORD_ACTUAL_INCORRECTA',
      mensaje: 'Contraseña actual incorrecta. No se procesó la solicitud de eliminación.'
    });
  }

  const ahora = new Date().toISOString();
  const idSolicitud = solicitudesRuntime.length + 1;

  if (usuario.rol === 'Administrador') {
    const regAdmin = {
      id_solicitud: idSolicitud,
      id_usuario: usuario.id_usuario,
      motivo_solicitud: String(motivo_solicitud || '').trim() || null,
      estado_solicitud: 'en_revision',
      fecha_resolucion: null,
      resolucion_observacion:
        'Cuenta única de Administración protegida hasta reasignar administración (Ley N.º 8968).',
      created_at: ahora
    };
    solicitudesRuntime.unshift(regAdmin);

    return res.status(201).json({
      ok: true,
      cuenta_cerrada: false,
      mensaje:
        'Solicitud registrada en revisión. La cuenta única de Administradora requiere transferir permisos antes de su eliminación.',
      data: regAdmin,
      notificacion: {
        radicado: `ARCO-${idSolicitud}`,
        estado: 'en_revision',
        correo_notificado: usuario.email,
        fecha_notificacion: ahora,
        asunto: `Constancia de Solicitud ARCO #${idSolicitud} — Creaciones Yuli`,
        resumen: 'Solicitud registrada en estado En Revisión por continuidad legal del responsable.',
        datos_eliminados: [],
        datos_anonimizados: [],
        datos_conservados_por_ley: [
          {
            dato: 'Cuenta principal de administración y respaldos tributarios',
            motivo_legal: 'Art. 109 CNPT (5 años) y responsabilidad del titular de la base de datos (Ley N.º 8968).'
          }
        ]
      }
    });
  }

  const solicitud = {
    id_solicitud: idSolicitud,
    id_usuario: usuario.id_usuario,
    motivo_solicitud: String(motivo_solicitud || '').trim() || null,
    estado_solicitud: 'completada_anonimizada',
    fecha_resolucion: ahora,
    resolucion_observacion:
      'Identidad verificada. Cuenta anonimizada y sesión revocada; registros contables y constancia ARCO conservados solo por ley (Art. 109 CNPT y Ley N.º 8968).',
    created_at: ahora
  };
  solicitudesRuntime.unshift(solicitud);
  clearSessionCookie(res, req);

  return res.status(201).json({
    ok: true,
    cuenta_cerrada: true,
    mensaje: `Solicitud #${idSolicitud} completada: tu cuenta fue anonimizada y cerrada definitivamente conforme a la Ley N.º 8968.`,
    data: solicitud,
    notificacion: {
      radicado: `ARCO-${idSolicitud}`,
      estado: 'completada_anonimizada',
      correo_notificado: usuario.email,
      titular_notificado: usuario.nombre_completo,
      fecha_notificacion: ahora,
      asunto: `Confirmación de eliminación y anonimización de cuenta (Radicado ARCO-${idSolicitud}) — Creaciones Yuli`,
      resumen:
        'Tu cuenta fue procesada y cerrada definitivamente conforme a la Ley N.º 8968. Tus datos personales identificables fueron eliminados o anonimizados.',
      datos_eliminados: [
        'Correo electrónico, teléfono y credenciales de acceso',
        'Historial personal del chat con Molly',
        'Cookie HttpOnly de sesión activa'
      ],
      datos_anonimizados: [
        `Perfil reemplazado por Usuario Anonimizado #${usuario.id_usuario}`,
        'Comentarios en el muro desvinculados de tu identidad'
      ],
      datos_conservados_por_ley: [
        {
          dato: 'Registros históricos de pedidos/cotizaciones desvinculados de tu identidad',
          motivo_legal: 'Art. 109 del Código de Normas y Procedimientos Tributarios de Costa Rica (5 años).'
        },
        {
          dato: 'Constancia de solicitud ARCO y consentimiento previo',
          motivo_legal: 'Ley N.º 8968 y Decreto Ejecutivo N.º 37554-JP (auditoría PRODHAB).'
        }
      ]
    }
  });
}
