import { Publicacion, ComentarioPublicacion, Usuario } from '../models/index.js';

const normalizarEspecificaciones = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const limpiar = (v, max = 260) => String(v || '').trim().slice(0, max);
  const out = {};
  if (raw.tamano !== undefined && limpiar(raw.tamano)) out.tamano = limpiar(raw.tamano, 140);
  if (raw.materiales !== undefined && limpiar(raw.materiales)) out.materiales = limpiar(raw.materiales, 260);
  if (raw.tiempo_elaboracion !== undefined && limpiar(raw.tiempo_elaboracion))
    out.tiempo_elaboracion = limpiar(raw.tiempo_elaboracion, 100);
  if (raw.personalizacion !== undefined && limpiar(raw.personalizacion))
    out.personalizacion = limpiar(raw.personalizacion, 220);
  if (raw.incluye !== undefined && limpiar(raw.incluye)) out.incluye = limpiar(raw.incluye, 220);
  return out;
};

export const listarPublicaciones = async (req, res, next) => {
  try {
    const publicaciones = await Publicacion.findAll({
      where: { activa: true },
      include: [
        {
          model: ComentarioPublicacion,
          as: 'comentarios',
          attributes: ['id_comentario', 'id_publicacion', 'id_usuario', 'autor', 'texto', 'created_at'],
          separate: true,
          order: [['created_at', 'ASC']]
        }
      ],
      order: [['created_at', 'DESC'], ['id_publicacion', 'ASC']]
    });

    return res.status(200).json({
      ok: true,
      data: publicaciones
    });
  } catch (error) {
    next(error);
  }
};

export const obtenerPublicacionPorId = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pub = await Publicacion.findOne({
      where: { id_publicacion: id, activa: true },
      include: [
        {
          model: ComentarioPublicacion,
          as: 'comentarios',
          attributes: ['id_comentario', 'id_publicacion', 'id_usuario', 'autor', 'texto', 'created_at'],
          separate: true,
          order: [['created_at', 'ASC']]
        }
      ]
    });

    if (!pub) {
      return res.status(404).json({ ok: false, mensaje: 'Publicación no encontrada.' });
    }

    return res.status(200).json({
      ok: true,
      data: pub
    });
  } catch (error) {
    next(error);
  }
};

export const crearPublicacion = async (req, res, next) => {
  try {
    const {
      titulo,
      categoria = 'Piñata',
      cliente_referencia = 'Trabajo realizado en el taller',
      precio_referencia_crc = 0,
      descripcion,
      especificaciones = {},
      imagen = null,
      imagen_portada_ia = null,
      generar_portada_auto = true,
      paleta_portada = 'auto'
    } = req.body;

    if (!titulo || String(titulo).trim().length < 3 || !descripcion || String(descripcion).trim().length < 5) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El título (mínimo 3 caracteres) y la descripción (mínimo 5 caracteres) son obligatorios.'
      });
    }

    let portadaIaFinal = imagen_portada_ia || null;
    if (!portadaIaFinal && generar_portada_auto && imagen && process.env.NODE_ENV !== 'test') {
      try {
        const { generarPortadaEstudioMarca } = await import('../services/studioImageService.js');
        const gen = await generarPortadaEstudioMarca({
          idPublicacion: 'nueva',
          imagenOriginal: imagen,
          paletaSolicitada: paleta_portada || 'auto'
        });
        portadaIaFinal = gen?.imagen_portada_ia || null;
      } catch (err) {
        console.warn('[AVISO Portada IA automática al publicar]:', err.message);
      }
    }

    const nueva = await Publicacion.create({
      id_usuario: req.usuario.id_usuario,
      titulo: String(titulo).trim(),
      categoria: String(categoria).trim(),
      cliente_referencia: cliente_referencia ? String(cliente_referencia).trim() : null,
      precio_referencia_crc: Number(precio_referencia_crc) >= 0 ? Number(precio_referencia_crc) : 0,
      descripcion: String(descripcion).trim(),
      especificaciones: normalizarEspecificaciones(especificaciones),
      imagen: imagen || null,
      imagen_portada_ia: portadaIaFinal,
      activa: true
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Publicación creada.',
      data: { ...nueva.toJSON(), comentarios: [] }
    });
  } catch (error) {
    next(error);
  }
};

export const actualizarPublicacion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pub = await Publicacion.findByPk(id);

    if (!pub) {
      return res.status(404).json({ ok: false, mensaje: 'Publicación no encontrada.' });
    }

    const {
      titulo,
      categoria,
      cliente_referencia,
      precio_referencia_crc,
      descripcion,
      especificaciones,
      imagen,
      imagen_portada_ia
    } = req.body;

    await pub.update({
      titulo: titulo !== undefined ? String(titulo).trim() : pub.titulo,
      categoria: categoria !== undefined ? String(categoria).trim() : pub.categoria,
      cliente_referencia:
        cliente_referencia !== undefined ? String(cliente_referencia).trim() : pub.cliente_referencia,
      precio_referencia_crc:
        precio_referencia_crc !== undefined ? Math.max(0, Number(precio_referencia_crc)) : pub.precio_referencia_crc,
      descripcion: descripcion !== undefined ? String(descripcion).trim() : pub.descripcion,
      especificaciones:
        especificaciones !== undefined
          ? normalizarEspecificaciones(especificaciones)
          : pub.especificaciones || {},
      imagen: imagen !== undefined ? imagen : pub.imagen,
      imagen_portada_ia:
        imagen_portada_ia !== undefined ? imagen_portada_ia : pub.imagen_portada_ia
    });

    return res.status(200).json({
      ok: true,
      mensaje: 'Publicación actualizada.',
      data: pub
    });
  } catch (error) {
    next(error);
  }
};

export const eliminarPublicacion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pub = await Publicacion.findByPk(id);

    if (!pub) {
      return res.status(404).json({ ok: false, mensaje: 'Publicación no encontrada.' });
    }

    await pub.destroy();

    return res.status(200).json({
      ok: true,
      mensaje: 'Publicación eliminada.',
      data: { id_publicacion: Number(id) }
    });
  } catch (error) {
    next(error);
  }
};

export const crearComentario = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { texto } = req.body;

    if (!texto || String(texto).trim().length < 2) {
      return res.status(400).json({ ok: false, mensaje: 'El comentario no puede estar vacío.' });
    }

    const pub = await Publicacion.findByPk(id);
    if (!pub) {
      return res.status(404).json({ ok: false, mensaje: 'Publicación no encontrada.' });
    }

    const usuario = await Usuario.findByPk(req.usuario.id_usuario, {
      attributes: ['id_usuario', 'nombre_completo']
    });

    const comentario = await ComentarioPublicacion.create({
      id_publicacion: pub.id_publicacion,
      id_usuario: req.usuario.id_usuario,
      autor: usuario?.nombre_completo || 'Usuario de Creaciones Yuli',
      texto: String(texto).trim()
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Comentario guardado.',
      data: comentario
    });
  } catch (error) {
    next(error);
  }
};

export const actualizarComentario = async (req, res, next) => {
  try {
    const { idComentario } = req.params;
    const { texto } = req.body;

    if (!texto || String(texto).trim().length < 2) {
      return res.status(400).json({ ok: false, mensaje: 'El texto del comentario es obligatorio.' });
    }

    const comentario = await ComentarioPublicacion.findByPk(idComentario);
    if (!comentario) {
      return res.status(404).json({ ok: false, mensaje: 'Comentario no encontrado.' });
    }

    await comentario.update({ texto: String(texto).trim() });

    return res.status(200).json({
      ok: true,
      mensaje: 'Comentario actualizado.',
      data: comentario
    });
  } catch (error) {
    next(error);
  }
};

export const eliminarComentario = async (req, res, next) => {
  try {
    const { idComentario } = req.params;
    const comentario = await ComentarioPublicacion.findByPk(idComentario);

    if (!comentario) {
      return res.status(404).json({ ok: false, mensaje: 'Comentario no encontrado.' });
    }

    await comentario.destroy();

    return res.status(200).json({
      ok: true,
      mensaje: 'Comentario eliminado.',
      data: { id_comentario: Number(idComentario) }
    });
  } catch (error) {
    next(error);
  }
};
