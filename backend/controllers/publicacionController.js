import { Publicacion, ComentarioPublicacion, Usuario } from '../models/index.js';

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

export const crearPublicacion = async (req, res, next) => {
  try {
    const {
      titulo,
      categoria = 'Piñata',
      cliente_referencia = 'Trabajo realizado en el taller',
      precio_referencia_crc = 0,
      descripcion,
      imagen = null
    } = req.body;

    if (!titulo || String(titulo).trim().length < 3 || !descripcion || String(descripcion).trim().length < 5) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El título (mínimo 3 caracteres) y la descripción (mínimo 5 caracteres) son obligatorios.'
      });
    }

    const nueva = await Publicacion.create({
      id_usuario: req.usuario.id_usuario,
      titulo: String(titulo).trim(),
      categoria: String(categoria).trim(),
      cliente_referencia: cliente_referencia ? String(cliente_referencia).trim() : null,
      precio_referencia_crc: Number(precio_referencia_crc) >= 0 ? Number(precio_referencia_crc) : 0,
      descripcion: String(descripcion).trim(),
      imagen: imagen || null,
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

    const { titulo, categoria, cliente_referencia, precio_referencia_crc, descripcion, imagen } = req.body;

    await pub.update({
      titulo: titulo !== undefined ? String(titulo).trim() : pub.titulo,
      categoria: categoria !== undefined ? String(categoria).trim() : pub.categoria,
      cliente_referencia:
        cliente_referencia !== undefined ? String(cliente_referencia).trim() : pub.cliente_referencia,
      precio_referencia_crc:
        precio_referencia_crc !== undefined ? Math.max(0, Number(precio_referencia_crc)) : pub.precio_referencia_crc,
      descripcion: descripcion !== undefined ? String(descripcion).trim() : pub.descripcion,
      imagen: imagen !== undefined ? imagen : pub.imagen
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
