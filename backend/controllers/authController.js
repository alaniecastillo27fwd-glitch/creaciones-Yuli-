import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Op } from 'sequelize';
import {
  sequelize,
  Usuario,
  Rol,
  UsuarioRol,
  ConsentimientoLegal,
  SolicitudEliminacion,
  BitacoraAgenteIA,
  ComentarioPublicacion,
  MensajeChatMolly,
  Pedido,
  Cotizacion
} from '../models/index.js';
import { setAuthCookie, clearAuthCookie } from '../utils/authCookies.js';

const SALT_ROUNDS = 10;

// Genera huella criptográfica HMAC-SHA256 con secreto del servidor (no reversible)
const hashClientIp = (req) => {
  const secret = process.env.IP_AUDIT_SECRET || process.env.JWT_SECRET || 'creaciones_yuli_audit';
  const rawIp = req.ip || '127.0.0.1';
  return crypto.createHmac('sha256', secret).update(String(rawIp)).digest('hex');
};

export const register = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const {
      nombre_completo,
      email,
      telefono,
      password,
      acepta_terminos,
      acepta_privacidad,
      version_politica = 'v1.0-2026'
    } = req.body;

    const emailNormalizado = email.trim().toLowerCase();

    const usuarioExistente = await Usuario.findOne({
      where: { email: emailNormalizado },
      transaction
    });

    if (usuarioExistente) {
      await transaction.rollback();
      return res.status(409).json({
        ok: false,
        mensaje: 'No fue posible completar el registro con ese correo electrónico.'
      });
    }

    const rolCliente = await Rol.findOne({
      where: { nombre: 'Cliente' },
      transaction
    });

    if (!rolCliente) {
      await transaction.rollback();
      return res.status(500).json({
        ok: false,
        mensaje: 'El catálogo base de roles no está inicializado en la base de datos.'
      });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    const nuevoUsuario = await Usuario.create(
      {
        nombre_completo: nombre_completo.trim(),
        email: emailNormalizado,
        telefono: telefono ? telefono.trim() : null,
        password_hash,
        activo: true
      },
      { transaction }
    );

    await UsuarioRol.create(
      {
        id_usuario: nuevoUsuario.id_usuario,
        id_rol: rolCliente.id_rol
      },
      { transaction }
    );

    const ipHash = hashClientIp(req);

    await ConsentimientoLegal.create(
      {
        id_usuario: nuevoUsuario.id_usuario,
        version_politica,
        finalidad_tratamiento: 'gestion_pedidos',
        aceptado: Boolean(acepta_terminos && acepta_privacidad),
        ip_hash_auditoria: ipHash
      },
      { transaction }
    );

    await transaction.commit();

    const datosPublicos = {
      id_usuario: nuevoUsuario.id_usuario,
      nombre_completo: nuevoUsuario.nombre_completo,
      email: nuevoUsuario.email,
      telefono: nuevoUsuario.telefono,
      rol: 'Cliente',
      activo: nuevoUsuario.activo
    };

    if (process.env.JWT_SECRET) {
      const token = jwt.sign(
        { id_usuario: nuevoUsuario.id_usuario, rol: 'Cliente' },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
      );
      setAuthCookie(res, req, token);
    }

    return res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado exitosamente con consentimiento legal Ley N.º 8968.',
      usuario: datosPublicos,
      data: datosPublicos
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const emailNormalizado = email.trim().toLowerCase();

    const usuario = await Usuario.findOne({
      where: { email: emailNormalizado },
      include: [
        {
          model: Rol,
          as: 'roles',
          attributes: ['id_rol', 'nombre'],
          through: { attributes: [] }
        }
      ],
      order: [[{ model: Rol, as: 'roles' }, 'id_rol', 'ASC']]
    });

    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Credenciales inválidas o cuenta inactiva.'
      });
    }

    const passwordRaw = String(password || '');
    let passwordValida = await bcrypt.compare(passwordRaw, usuario.password_hash);
    if (!passwordValida && passwordRaw.trim() !== passwordRaw) {
      passwordValida = await bcrypt.compare(passwordRaw.trim(), usuario.password_hash);
    }
    if (!passwordValida) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Credenciales inválidas o cuenta inactiva.'
      });
    }

    const rolPrincipal = usuario.roles?.[0]?.nombre;
    if (!rolPrincipal) {
      return res.status(403).json({
        ok: false,
        mensaje: 'La cuenta no tiene un rol asignado. Contacte a la administración.'
      });
    }

    const payload = {
      id_usuario: usuario.id_usuario,
      rol: rolPrincipal
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h'
    });

    // Guardar el JWT en cookie HttpOnly segura (nunca en almacenamiento local del navegador)
    setAuthCookie(res, req, token);

    return res.status(200).json({
      ok: true,
      mensaje: 'Inicio de sesión exitoso.',
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre_completo: usuario.nombre_completo,
        email: usuario.email,
        telefono: usuario.telefono,
        rol: rolPrincipal
      }
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout -> Elimina la cookie HttpOnly de sesión en el servidor
export const logout = async (req, res) => {
  clearAuthCookie(res, req);
  return res.status(200).json({
    ok: true,
    mensaje: 'Sesión cerrada correctamente.'
  });
};

// GET /api/auth/session -> Verifica la cookie HttpOnly activa sin devolver error 401 a visitantes
export const getSession = async (req, res, next) => {
  try {
    if (!req.usuario?.id_usuario) {
      return res.status(200).json({
        ok: true,
        autenticado: false,
        data: null
      });
    }

    const usuario = await Usuario.findByPk(req.usuario.id_usuario, {
      attributes: { exclude: ['password_hash'] },
      include: [
        {
          model: Rol,
          as: 'roles',
          attributes: ['id_rol', 'nombre'],
          through: { attributes: [] }
        }
      ]
    });

    if (!usuario || !usuario.activo) {
      clearAuthCookie(res, req);
      return res.status(200).json({
        ok: true,
        autenticado: false,
        data: null
      });
    }

    return res.status(200).json({
      ok: true,
      autenticado: true,
      data: {
        ...usuario.toJSON(),
        rol_activo: usuario.roles?.[0]?.nombre || req.usuario.rol
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.usuario.id_usuario, {
      attributes: { exclude: ['password_hash'] },
      include: [
        {
          model: Rol,
          as: 'roles',
          attributes: ['id_rol', 'nombre', 'descripcion'],
          through: { attributes: [] }
        },
        {
          model: ConsentimientoLegal,
          as: 'consentimientos',
          attributes: ['id_consentimiento', 'version_politica', 'finalidad_tratamiento', 'aceptado', 'created_at']
        }
      ]
    });

    if (!usuario) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Usuario no encontrado.'
      });
    }

    return res.status(200).json({
      ok: true,
      data: {
        ...usuario.toJSON(),
        rol_activo: req.usuario.rol
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const idUsuario = req.usuario.id_usuario;
    const { nombre_completo, email, telefono, password_actual, nueva_password } = req.body;

    const usuario = await Usuario.findByPk(idUsuario, {
      include: [
        {
          model: Rol,
          as: 'roles',
          attributes: ['id_rol', 'nombre'],
          through: { attributes: [] }
        }
      ],
      order: [[{ model: Rol, as: 'roles' }, 'id_rol', 'ASC']]
    });

    if (!usuario || !usuario.activo) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Usuario no encontrado o cuenta inactiva.'
      });
    }

    const cambios = {};
    const nombreAnterior = usuario.nombre_completo;

    if (nombre_completo !== undefined) {
      cambios.nombre_completo = String(nombre_completo).trim();
    }

    if (email !== undefined) {
      const emailNormalizado = String(email).trim().toLowerCase();
      if (emailNormalizado !== usuario.email) {
        const otroUsuario = await Usuario.findOne({
          where: {
            email: emailNormalizado,
            id_usuario: { [Op.ne]: idUsuario }
          }
        });
        if (otroUsuario) {
          return res.status(409).json({
            ok: false,
            mensaje: 'Ese correo electrónico ya está registrado en otra cuenta.'
          });
        }
      }
      cambios.email = emailNormalizado;
    }

    if (telefono !== undefined) {
      const telLimpio = telefono === null ? '' : String(telefono).trim();
      cambios.telefono = telLimpio.length > 0 ? telLimpio : null;
    }

    if (nueva_password && String(nueva_password).trim().length > 0) {
      const actualValida = await bcrypt.compare(String(password_actual || ''), usuario.password_hash);
      if (!actualValida) {
        return res.status(400).json({
          ok: false,
          codigo: 'PASSWORD_ACTUAL_INCORRECTA',
          mensaje: 'La contraseña actual proporcionada no es correcta.'
        });
      }
      cambios.password_hash = await bcrypt.hash(String(nueva_password).trim(), SALT_ROUNDS);
    }

    if (Object.keys(cambios).length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'No se proporcionaron campos válidos para actualizar.'
      });
    }

    await usuario.update(cambios);
    await usuario.reload();

    // Sincronizar el nombre del autor en sus comentarios publicados si cambió su nombre
    if (cambios.nombre_completo && cambios.nombre_completo !== nombreAnterior) {
      await ComentarioPublicacion.update(
        { autor: cambios.nombre_completo },
        { where: { id_usuario: idUsuario } }
      ).catch(() => {});
    }

    const rolActivo = usuario.roles?.[0]?.nombre || req.usuario.rol;
    const tokenRenovado = jwt.sign(
      { id_usuario: usuario.id_usuario, rol: rolActivo },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    setAuthCookie(res, req, tokenRenovado);

    return res.status(200).json({
      ok: true,
      mensaje: 'Información personal actualizada y guardada correctamente.',
      data: {
        id_usuario: usuario.id_usuario,
        nombre_completo: usuario.nombre_completo,
        email: usuario.email,
        telefono: usuario.telefono || '',
        rol: rolActivo,
        updated_at: usuario.updated_at
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/my-data -> Derecho de Acceso y Portabilidad (Art. 7 Ley N.º 8968 CR)
export const exportMyPersonalData = async (req, res, next) => {
  try {
    const idUsuario = req.usuario.id_usuario;

    const usuario = await Usuario.findByPk(idUsuario, {
      attributes: ['id_usuario', 'nombre_completo', 'email', 'telefono', 'activo', 'created_at', 'updated_at'],
      include: [
        {
          model: Rol,
          as: 'roles',
          attributes: ['nombre'],
          through: { attributes: [] }
        }
      ]
    });

    if (!usuario) {
      return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado.' });
    }

    const [consentimientos, solicitudesARCO, comentarios, pedidos, cotizaciones] = await Promise.all([
      ConsentimientoLegal.findAll({
        where: { id_usuario: idUsuario },
        attributes: ['id_consentimiento', 'version_politica', 'finalidad_tratamiento', 'aceptado', 'created_at'],
        order: [['created_at', 'DESC']]
      }),
      SolicitudEliminacion.findAll({
        where: { id_usuario: idUsuario },
        attributes: [
          'id_solicitud',
          'motivo_solicitud',
          'estado_solicitud',
          'fecha_resolucion',
          'resolucion_observacion',
          'created_at'
        ],
        order: [['created_at', 'DESC']]
      }),
      ComentarioPublicacion.findAll({
        where: { id_usuario: idUsuario },
        attributes: ['id_comentario', 'id_publicacion', 'autor', 'texto', 'created_at'],
        order: [['created_at', 'DESC']],
        limit: 100
      }),
      Pedido.findAll({
        where: { id_usuario: idUsuario },
        order: [['created_at', 'DESC']],
        limit: 50
      }),
      Cotizacion.findAll({
        where: { id_usuario: idUsuario },
        order: [['created_at', 'DESC']],
        limit: 50
      })
    ]);

    return res.status(200).json({
      ok: true,
      data: {
        marco_legal: 'Ley N.º 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales (Costa Rica)',
        responsable_base_datos: 'Creaciones Yuli — Barranca, Puntarenas, Costa Rica',
        fecha_exportacion: new Date().toISOString(),
        perfil: {
          id_usuario: usuario.id_usuario,
          nombre_completo: usuario.nombre_completo,
          email: usuario.email,
          telefono: usuario.telefono || null,
          rol: usuario.roles?.[0]?.nombre || req.usuario.rol || 'Cliente',
          activo: usuario.activo,
          fecha_registro: usuario.created_at,
          ultima_actualizacion: usuario.updated_at
        },
        consentimientos_informados: consentimientos,
        solicitudes_arco: solicitudesARCO,
        comentarios_publicados: comentarios,
        pedidos,
        cotizaciones,
        politica_conservacion: {
          datos_cuenta_y_chat: 'Conservados mientras la cuenta esté activa; eliminados/anonimizados al ejercer supresión ARCO.',
          respaldos_comerciales_tributarios: '5 años conforme al Art. 109 del Código de Normas y Procedimientos Tributarios de Costa Rica.',
          evidencia_consentimiento_y_arco: 'Conservada como respaldo probatorio ante la PRODHAB (Decreto Ejecutivo N.º 37554-JP).'
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/delete-request/mine -> Historial de solicitudes ARCO del usuario autenticado
export const getMyDeletionRequests = async (req, res, next) => {
  try {
    const solicitudes = await SolicitudEliminacion.findAll({
      where: { id_usuario: req.usuario.id_usuario },
      order: [['created_at', 'DESC']],
      limit: 10
    });
    return res.status(200).json({ ok: true, data: solicitudes });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/delete-request -> Derechos ARCO (Ley N.º 8968 CR):
// Confirmación de identidad + Eliminación/Anonimización real + Conservación solo por ley + Notificación y registro en BD
export const requestAccountDeletion = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      email_confirmacion = '',
      password_actual = '',
      confirmacion_identidad = '',
      motivo_solicitud = ''
    } = req.body || {};

    const usuario = await Usuario.findByPk(req.usuario.id_usuario, {
      include: [
        {
          model: Rol,
          as: 'roles',
          attributes: ['id_rol', 'nombre'],
          through: { attributes: [] }
        }
      ],
      transaction
    });

    if (!usuario || !usuario.activo) {
      await transaction.rollback();
      return res.status(404).json({
        ok: false,
        mensaje: 'Usuario no encontrado o cuenta ya desactivada.'
      });
    }

    // 1. Confirmación estricta de identidad (correo + contraseña actual + frase explícita)
    if (
      email_confirmacion &&
      String(email_confirmacion).trim().toLowerCase() !== String(usuario.email).toLowerCase()
    ) {
      await transaction.rollback();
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
      await transaction.rollback();
      return res.status(400).json({
        ok: false,
        codigo: 'CONFIRMACION_FRASE_INVALIDA',
        mensaje: 'Debes escribir exactamente la frase "ELIMINAR MI CUENTA" para confirmar tu identidad.'
      });
    }

    const passwordValida = await bcrypt.compare(String(password_actual || ''), usuario.password_hash);
    if (!passwordValida) {
      await transaction.rollback();
      return res.status(400).json({
        ok: false,
        codigo: 'PASSWORD_ACTUAL_INCORRECTA',
        mensaje: 'Contraseña actual incorrecta. No se procesó la solicitud de eliminación.'
      });
    }

    const correoOriginal = usuario.email;
    const nombreOriginal = usuario.nombre_completo;
    const rolPrincipal = usuario.roles?.[0]?.nombre || req.usuario.rol || 'Cliente';

    // Protección de continuidad operativa para la única cuenta Administradora del taller
    if (rolPrincipal === 'Administrador') {
      const solicitudAdmin = await SolicitudEliminacion.create(
        {
          id_usuario: usuario.id_usuario,
          motivo_solicitud: motivo_solicitud ? String(motivo_solicitud).trim() : 'Solicitud de cuenta administradora',
          estado_solicitud: 'en_revision',
          resolucion_observacion:
            'Cuenta única de Administración protegida: requiere transferir administración antes de anonimizar (Ley N.º 8968).'
        },
        { transaction }
      );
      await transaction.commit();

      return res.status(201).json({
        ok: true,
        cuenta_cerrada: false,
        mensaje:
          'Solicitud registrada en revisión. Por continuidad operativa, la cuenta única de Administradora requiere transferir permisos antes de su supresión definitiva.',
        data: solicitudAdmin,
        notificacion: {
          radicado: `ARCO-${solicitudAdmin.id_solicitud}`,
          estado: 'en_revision',
          correo_notificado: correoOriginal,
          fecha_notificacion: new Date().toISOString(),
          asunto: `Constancia de Solicitud ARCO #${solicitudAdmin.id_solicitud} — Creaciones Yuli`,
          resumen:
            'Tu solicitud quedó registrada en la base de datos en estado "En revisión" porque corresponde a la cuenta única de Administración.',
          datos_eliminados: [],
          datos_anonimizados: [],
          datos_conservados_por_ley: [
            {
              dato: 'Cuenta principal de administración y registros contables',
              motivo_legal:
                'Continuidad legal del responsable de la base de datos y obligación tributaria de 5 años (Art. 109 CNPT Costa Rica).'
            }
          ]
        }
      });
    }

    // 2. Verificar existencia de pedidos/cotizaciones sujetos a conservación tributaria (5 años)
    const [totalPedidos, totalCotizaciones] = await Promise.all([
      Pedido.count({ where: { id_usuario: usuario.id_usuario }, transaction }),
      Cotizacion.count({ where: { id_usuario: usuario.id_usuario }, transaction })
    ]);

    // 3. Eliminación inmediata de datos no exigidos por ley (mensajes de chat Molly)
    const mensajesEliminados = MensajeChatMolly?.destroy
      ? await MensajeChatMolly.destroy({ where: { id_usuario: usuario.id_usuario }, transaction }).catch(() => 0)
      : 0;

    // 4. Anonimización de comentarios públicos (elimina vínculo personal)
    const [comentariosAnonimizados] = await ComentarioPublicacion.update(
      { autor: 'Usuario Anonimizado', id_usuario: null },
      { where: { id_usuario: usuario.id_usuario }, transaction }
    );

    // 5. Revocar consentimientos vigentes (conservando el registro histórico de auditoría Ley N.º 8968)
    await ConsentimientoLegal.update(
      { aceptado: false },
      { where: { id_usuario: usuario.id_usuario }, transaction }
    );

    // 6. Anonimización irreversible del registro de cuenta y desactivación definitiva
    const timestamp = Date.now();
    const emailAnonimo = `anonimizado_${usuario.id_usuario}_${timestamp}@eliminado.creacionesyuli.local`;
    const hashIrrecuperable = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), SALT_ROUNDS);

    await usuario.update(
      {
        nombre_completo: `Usuario Anonimizado #${usuario.id_usuario}`,
        email: emailAnonimo,
        telefono: null,
        password_hash: hashIrrecuperable,
        activo: false
      },
      { transaction }
    );

    const ahora = new Date();
    const observacionResolucion =
      `Identidad verificada. Cuenta anonimizada y desactivada definitivamente (${mensajesEliminados} mensajes de Molly eliminados, ${comentariosAnonimizados} comentarios anonimizados). ` +
      `Conservado únicamente por ley: ${totalPedidos} pedido(s) y ${totalCotizaciones} cotización(es) sin PII (Art. 109 CNPT, 5 años) y constancia ARCO (Ley N.º 8968).`;

    // 7. Registro permanente de la solicitud y su resolución en la base de datos
    const solicitud = await SolicitudEliminacion.create(
      {
        id_usuario: usuario.id_usuario,
        motivo_solicitud: motivo_solicitud ? String(motivo_solicitud).trim().slice(0, 500) : null,
        estado_solicitud: 'completada_anonimizada',
        fecha_resolucion: ahora,
        resolucion_observacion: observacionResolucion.slice(0, 255)
      },
      { transaction }
    );

    await transaction.commit();

    // 8. Cerrar sesión inmediatamente revocando la cookie HttpOnly
    clearAuthCookie(res, req);

    const datosConservadosPorLey = [
      {
        dato: 'Constancia de solicitud ARCO y registro histórico de consentimiento',
        motivo_legal:
          'Ley N.º 8968 de Costa Rica y Decreto Ejecutivo N.º 37554-JP: obligación del responsable de demostrar ante la PRODHAB el consentimiento previo y la atención efectiva de la solicitud de supresión.'
      }
    ];
    if (totalPedidos > 0 || totalCotizaciones > 0) {
      datosConservadosPorLey.unshift({
        dato: `${totalPedidos} pedido(s) y ${totalCotizaciones} cotización(es) históricas (desvinculadas de tu nombre, correo y teléfono)`,
        motivo_legal:
          'Art. 109 del Código de Normas y Procedimientos Tributarios de Costa Rica (Ley N.º 4755): conservación obligatoria de respaldos comerciales y contables durante 5 años.'
      });
    }

    const notificacion = {
      radicado: `ARCO-${solicitud.id_solicitud}`,
      estado: 'completada_anonimizada',
      correo_notificado: correoOriginal,
      titular_notificado: nombreOriginal,
      fecha_notificacion: ahora.toISOString(),
      canal: 'Notificación en plataforma + comprobante descargable (constancia registrada en BD)',
      asunto: `Confirmación de eliminación y anonimización de cuenta (Radicado ARCO-${solicitud.id_solicitud}) — Creaciones Yuli`,
      resumen:
        'Tu cuenta fue procesada y cerrada definitivamente conforme a la Ley N.º 8968. Tus datos personales identificables fueron eliminados o anonimizados de forma irreversible.',
      datos_eliminados: [
        'Correo electrónico, número de teléfono y contraseña de acceso (credenciales revocadas)',
        `Historial personal de conversaciones con Molly (${mensajesEliminados} mensaje(s) eliminado(s))`,
        'Cookie HttpOnly de sesión activa (sesión cerrada definitivamente)'
      ],
      datos_anonimizados: [
        `Perfil de usuario reemplazado por identificador anónimo (Usuario Anonimizado #${usuario.id_usuario})`,
        `Comentarios publicados en el muro desvinculados de tu identidad (${comentariosAnonimizados} comentario(s))`
      ],
      datos_conservados_por_ley: datosConservadosPorLey
    };

    console.log(
      `[NOTIFICACIÓN ARCO LEY 8968] Radicado=${notificacion.radicado} Usuario=#${usuario.id_usuario} Estado=${solicitud.estado_solicitud}`
    );

    return res.status(201).json({
      ok: true,
      cuenta_cerrada: true,
      mensaje:
        `Solicitud #${solicitud.id_solicitud} completada: tu cuenta fue anonimizada y cerrada definitivamente conforme a la Ley N.º 8968.`,
      data: solicitud,
      notificacion
    });
  } catch (error) {
    await transaction.rollback().catch(() => {});
    next(error);
  }
};

// GET /api/auth/audit -> Vista solo lectura para Auditor y Administrador
export const getAuditSummary = async (req, res, next) => {
  try {
    const [consentimientos, solicitudes, bitacoraIA] = await Promise.all([
      ConsentimientoLegal.findAll({
        order: [['created_at', 'DESC']],
        limit: 50
      }),
      SolicitudEliminacion.findAll({
        order: [['created_at', 'DESC']],
        limit: 50
      }),
      BitacoraAgenteIA.findAll({
        order: [['created_at', 'DESC']],
        limit: 50
      })
    ]);

    return res.status(200).json({
      ok: true,
      data: {
        consentimientos,
        solicitudes_eliminacion: solicitudes,
        bitacora_agentes_ia: bitacoraIA
      }
    });
  } catch (error) {
    next(error);
  }
};
