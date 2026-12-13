import {
  obtenerCatalogoAgentesPorRol,
  obtenerEstadoProveedorIA,
  ejecutarAgenteDeepSeek
} from '../services/deepseekService.js';
import { ejecutarHerramientaAgente } from '../services/agentToolsService.js';
import { MensajeChatMolly } from '../models/index.js';

let tablaMollyVerificada = false;

const asegurarTablaMolly = async () => {
  if (tablaMollyVerificada || !MensajeChatMolly?.sync) return;
  try {
    await MensajeChatMolly.sync();
    tablaMollyVerificada = true;
  } catch (err) {
    console.warn('[Molly Chat Sync]:', err.message);
  }
};

const normalizarSesion = (raw) => {
  const limpio = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 72);
  return limpio.length >= 6 ? limpio : 'visitante-local';
};

const construirFiltroMolly = (req, sesionRaw) => {
  const idUsuario = req.usuario?.id_usuario ? Number(req.usuario.id_usuario) : null;
  const sesion = normalizarSesion(sesionRaw);
  return idUsuario ? { id_usuario: idUsuario } : { sesion_chat: sesion, id_usuario: null };
};

// GET /api/ia/agentes -> Devuelve únicamente los agentes autorizados para el rol autenticado
export const listarAgentesIA = async (req, res, next) => {
  try {
    const rol = req.usuario?.rol || 'Cliente';
    return res.status(200).json({
      ok: true,
      estado: obtenerEstadoProveedorIA(),
      data: obtenerCatalogoAgentesPorRol(rol)
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ia/agentes/:agentId/consultar  y  POST /api/ia/consultar
export const consultarAgenteIA = async (req, res, next) => {
  try {
    const rol = req.usuario?.rol || 'Cliente';
    const agentePorDefecto =
      rol === 'Administrador'
        ? 'cotizador_medida'
        : rol === 'Colaborador'
          ? 'cotizador_medida'
          : rol === 'Auditor'
            ? 'cumplimiento_gobernanza'
            : 'molly_rag';
    const agentId = req.params.agentId || req.body?.agente || agentePorDefecto;
    const {
      mensaje,
      contexto = null,
      historial = [],
      accion = 'consulta_asistente'
    } = req.body || {};

    if (!mensaje || typeof mensaje !== 'string' || mensaje.trim().length < 2) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Escribe una consulta válida para el asistente.'
      });
    }

    const resultado = await ejecutarAgenteDeepSeek({
      agentId,
      mensaje: mensaje.trim(),
      contexto,
      historial,
      usuarioContexto: {
        id_usuario: req.usuario?.id_usuario || null,
        rol
      },
      accion
    });

    return res.status(200).json({
      ok: true,
      data: resultado
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/ia/molly/historial -> Recupera el historial guardado de Molly desde PostgreSQL
export const obtenerHistorialMolly = async (req, res, next) => {
  try {
    await asegurarTablaMolly();
    const filtro = construirFiltroMolly(req, req.query?.sesion);

    const filas = await MensajeChatMolly.findAll({
      where: filtro,
      order: [['id_mensaje', 'ASC']],
      limit: 50
    });

    const mensajes = filas.map((m) => ({
      id: Number(m.id_mensaje),
      emisor: m.emisor,
      texto: m.contenido,
      fecha: m.created_at
    }));

    return res.status(200).json({
      ok: true,
      data: mensajes
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/ia/molly/historial -> Limpia la conversación guardada para iniciar una nueva charla
export const limpiarHistorialMolly = async (req, res, next) => {
  try {
    await asegurarTablaMolly();
    const filtro = construirFiltroMolly(req, req.query?.sesion || req.body?.sesion_chat);
    await MensajeChatMolly.destroy({ where: filtro });

    return res.status(200).json({
      ok: true,
      mensaje: 'Conversación con Molly reiniciada.'
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ia/estudio-imagenes/generar -> Generación directa en 1 clic desde foto real de una publicación
export const generarPortadaEstudioDirecto = async (req, res, next) => {
  try {
    const { id_publicacion, paleta = 'auto' } = req.body || {};
    const resultado = await ejecutarHerramientaAgente('estudio_imagenes', 'generar_portada_estudio_ia', {
      id_publicacion: Number(id_publicacion),
      paleta
    });

    if (!resultado?.ok) {
      return res.status(400).json({
        ok: false,
        mensaje: resultado?.error || 'No se pudo generar la portada de estudio para esta publicación.'
      });
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Portada generada con fondo oficial de Creaciones Yuli y asignada como principal.',
      data: resultado
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ia/estudio-imagenes/previsualizar -> Genera portada IA directamente desde una foto subida antes de publicar
export const previsualizarPortadaEstudio = async (req, res, next) => {
  try {
    const { imagen, paleta = 'auto', id_publicacion = null } = req.body || {};
    if (!imagen || typeof imagen !== 'string' || imagen.trim().length < 5) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Sube o pega primero la fotografía real del producto para generar su portada.'
      });
    }

    const { generarPortadaEstudioMarca } = await import('../services/studioImageService.js');
    const resultado = await generarPortadaEstudioMarca({
      idPublicacion: id_publicacion || 'nueva',
      imagenOriginal: imagen.trim(),
      paletaSolicitada: paleta
    });

    return res.status(200).json({
      ok: true,
      mensaje: 'Portada de estudio generada con fondo oficial de Creaciones Yuli.',
      data: resultado
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ia/molly -> Chatbot público exclusivo de la mascota Molly con persistencia en PostgreSQL
export const consultarMollyPublico = async (req, res, next) => {
  try {
    const { mensaje, historial = [], sesion_chat: sesionBody } = req.body || {};

    if (!mensaje || typeof mensaje !== 'string' || mensaje.trim().length < 2) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Escribe un mensaje para Molly.'
      });
    }

    await asegurarTablaMolly();
    const sesion = normalizarSesion(sesionBody || req.query?.sesion);
    const idUsuario = req.usuario?.id_usuario ? Number(req.usuario.id_usuario) : null;
    const textoUsuario = mensaje.trim();

    // Si el frontend no envió historial, recuperar últimos turnos desde PostgreSQL
    let historialEfectivo = Array.isArray(historial) ? historial : [];
    if (historialEfectivo.length === 0 && MensajeChatMolly?.findAll) {
      try {
        const previos = await MensajeChatMolly.findAll({
          where: construirFiltroMolly(req, sesion),
          order: [['id_mensaje', 'DESC']],
          limit: 8
        });
        historialEfectivo = previos.reverse().map((m) => ({
          role: m.emisor === 'molly' ? 'assistant' : 'user',
          content: m.contenido
        }));
      } catch {
        // Continuar sin historial previo si ocurre algún inconveniente puntual
      }
    }

    // Permisos estrictos basados únicamente en el JWT verificado en cookie HttpOnly:
    // Solo el único Administrador recibe permisos de seguimiento interno (stock, cotizaciones, pendientes y datos privados).
    // Cualquier otro usuario o visitante queda estrictamente en modo Cliente (publicidad y asesoría de la página).
    const rolVerificadoMolly = req.usuario?.rol === 'Administrador' ? 'Administrador' : 'Cliente';

    const resultado = await ejecutarAgenteDeepSeek({
      agentId: 'molly_rag',
      mensaje: textoUsuario,
      contexto: null,
      historial: historialEfectivo,
      usuarioContexto: {
        id_usuario: idUsuario,
        rol: rolVerificadoMolly
      },
      accion: rolVerificadoMolly === 'Administrador' ? 'chat_molly_administradora' : 'chat_mascota_molly'
    });

    // Persistir pregunta del usuario y respuesta de Molly en PostgreSQL
    let guardado = false;
    if (MensajeChatMolly?.bulkCreate && resultado?.respuesta) {
      try {
        await MensajeChatMolly.bulkCreate([
          {
            id_usuario: idUsuario,
            sesion_chat: sesion,
            emisor: 'usuario',
            contenido: textoUsuario
          },
          {
            id_usuario: idUsuario,
            sesion_chat: sesion,
            emisor: 'molly',
            contenido: resultado.respuesta
          }
        ]);
        guardado = true;
      } catch (err) {
        console.warn('[Molly Chat Guardar]:', err.message);
      }
    }

    return res.status(200).json({
      ok: true,
      data: {
        ...resultado,
        guardado,
        sesion_chat: sesion
      }
    });
  } catch (error) {
    next(error);
  }
};
