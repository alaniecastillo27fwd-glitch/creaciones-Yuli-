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
  ComentarioPublicacion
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

    return res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado exitosamente con consentimiento legal Ley N.º 8968.',
      data: {
        id_usuario: nuevoUsuario.id_usuario,
        nombre_completo: nuevoUsuario.nombre_completo,
        email: nuevoUsuario.email,
        telefono: nuevoUsuario.telefono,
        rol: 'Cliente',
        activo: nuevoUsuario.activo
      }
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

    const passwordValida = await bcrypt.compare(password, usuario.password_hash);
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

// POST /api/auth/delete-request -> Derechos ARCO (Ley N.º 8968 CR)
export const requestAccountDeletion = async (req, res, next) => {
  try {
    const { password_actual, motivo_solicitud = '' } = req.body;
    const usuario = await Usuario.findByPk(req.usuario.id_usuario);

    if (!usuario) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Usuario no encontrado.'
      });
    }

    const passwordValida = await bcrypt.compare(String(password_actual || ''), usuario.password_hash);
    if (!passwordValida) {
      return res.status(400).json({
        ok: false,
        codigo: 'PASSWORD_ACTUAL_INCORRECTA',
        mensaje: 'Contraseña actual incorrecta. No se registró la solicitud de eliminación.'
      });
    }

    const solicitud = await SolicitudEliminacion.create({
      id_usuario: usuario.id_usuario,
      motivo_solicitud: motivo_solicitud ? String(motivo_solicitud).trim() : null,
      estado_solicitud: 'recibida'
    });

    return res.status(201).json({
      ok: true,
      mensaje:
        'Solicitud de eliminación registrada conforme a la Ley N.º 8968. Plazo legal de resolución: 5 días hábiles.',
      data: solicitud
    });
  } catch (error) {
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
