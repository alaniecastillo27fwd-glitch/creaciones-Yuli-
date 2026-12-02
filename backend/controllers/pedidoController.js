import {
  sequelize,
  Pedido,
  DetallePedido,
  Cotizacion,
  Producto,
  Usuario
} from '../models/index.js';

// Matriz explícita de transiciones permitidas para pedidos
const TRANSICIONES_VALIDAS = {
  pendiente_adelanto: ['en_produccion', 'cancelado'],
  en_produccion: ['listo_entrega', 'cancelado'],
  listo_entrega: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: []
};

const formatearEstadoLegible = (pedidoJson) => {
  if (pedidoJson.estado_pedido === 'cancelado') {
    return { ...pedidoJson, estado_legible: 'Cancelado / No aceptado' };
  }

  const cotizacionPendiente =
    pedidoJson.cotizacion && pedidoJson.cotizacion.estado === 'pendiente';

  return {
    ...pedidoJson,
    estado_legible: cotizacionPendiente
      ? 'Pendiente de cotización'
      : pedidoJson.estado_pedido
  };
};

// POST /api/pedidos -> Rol: Cliente
export const crearPedidoPersonalizado = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const id_usuario = req.usuario.id_usuario;
    const {
      id_producto = null,
      categoria = 'Piñata',
      titulo_pedido = '',
      tematica = '',
      especificaciones = '',
      especificaciones_personalizadas,
      fotos_referencia = [],
      presupuesto_estimado_crc = null,
      fecha_deseada,
      fecha_entrega_comprometida,
      metodo_pago = 'sinpe_movil',
      porcentaje_adelanto = 50.0,
      detalles = []
    } = req.body;

    const textoEspecificaciones = (
      especificaciones_personalizadas ||
      `${tematica ? `Temática: ${tematica}. ` : ''}${especificaciones}`
    ).trim();

    const fechaObjetivo = fecha_entrega_comprometida || fecha_deseada;

    const fotosLimpias = Array.isArray(fotos_referencia)
      ? fotos_referencia
          .filter((f) => typeof f === 'string' && (f.startsWith('data:image/') || f.startsWith('https://')))
          .slice(0, 4)
      : [];

    // 1. Registrar la solicitud de cotización personalizada asociada
    const nuevaCotizacion = await Cotizacion.create(
      {
        id_usuario,
        id_producto: id_producto ? Number(id_producto) : null,
        categoria_texto: String(categoria || 'Piñata').trim().slice(0, 80),
        titulo_pedido: String(titulo_pedido || tematica || 'Pedido Personalizado').trim().slice(0, 160),
        especificaciones_personalizadas: textoEspecificaciones,
        fotos_referencia: fotosLimpias,
        fecha_evento: fechaObjetivo,
        monto_estimado_crc:
          presupuesto_estimado_crc !== null && presupuesto_estimado_crc !== ''
            ? Number(presupuesto_estimado_crc)
            : null,
        estado: 'pendiente'
      },
      { transaction }
    );

    // 2. Crear el encabezado del pedido vinculado a la cotización
    const nuevoPedido = await Pedido.create(
      {
        id_usuario,
        id_cotizacion: nuevaCotizacion.id_cotizacion,
        fecha_entrega_comprometida: fechaObjetivo,
        porcentaje_adelanto: Number(porcentaje_adelanto),
        estado_pedido: 'pendiente_adelanto',
        metodo_pago
      },
      { transaction }
    );

    // 3. Si incluye líneas de detalle, calcular el precio SIEMPRE desde la tabla productos (nunca desde el cliente)
    if (Array.isArray(detalles) && detalles.length > 0) {
      for (const item of detalles) {
        const productoRef = await Producto.findByPk(Number(item.id_producto), { transaction });
        if (!productoRef || !productoRef.disponible) {
          await transaction.rollback();
          return res.status(404).json({
            ok: false,
            mensaje: `El producto #${item.id_producto} no existe o no está disponible.`
          });
        }

        const cantidadValida = Number(item.cantidad) || 1;
        if (!Number.isInteger(cantidadValida) || cantidadValida <= 0) {
          await transaction.rollback();
          return res.status(400).json({
            ok: false,
            mensaje: 'La cantidad de cada ítem debe ser un entero positivo.'
          });
        }

        await DetallePedido.create(
          {
            id_pedido: nuevoPedido.id_pedido,
            id_producto: productoRef.id_producto,
            cantidad: cantidadValida,
            precio_unitario_crc: Number(productoRef.precio_base_crc),
            nota_personalizacion: item.nota_personalizacion || textoEspecificaciones.slice(0, 255)
          },
          { transaction }
        );
      }
    }

    await transaction.commit();

    return res.status(201).json({
      ok: true,
      mensaje: 'Solicitud de pedido personalizado registrada exitosamente.',
      data: {
        id_pedido: nuevoPedido.id_pedido,
        id_cotizacion: nuevaCotizacion.id_cotizacion,
        id_usuario,
        categoria: nuevaCotizacion.categoria_texto,
        titulo_pedido: nuevaCotizacion.titulo_pedido,
        especificaciones_personalizadas: textoEspecificaciones,
        fotos_referencia: fotosLimpias,
        fecha_entrega_comprometida: fechaObjetivo,
        estado: 'Pendiente de cotización',
        estado_pedido: nuevoPedido.estado_pedido
      }
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

// GET /api/pedidos -> Cliente ve solo los suyos; Administrador, Colaborador y Auditor ven todos
export const listarPedidos = async (req, res, next) => {
  try {
    const { id_usuario, rol } = req.usuario;
    const whereCondition = rol === 'Cliente' ? { id_usuario } : {};

    const pedidos = await Pedido.findAll({
      where: whereCondition,
      include: [
        {
          model: Usuario,
          as: 'cliente',
          attributes: ['id_usuario', 'nombre_completo', 'email', 'telefono']
        },
        {
          model: Cotizacion,
          as: 'cotizacion',
          attributes: [
            'id_cotizacion',
            'categoria_texto',
            'titulo_pedido',
            'especificaciones_personalizadas',
            'fotos_referencia',
            'respuesta_admin',
            'fecha_evento',
            'monto_estimado_crc',
            'estado'
          ]
        },
        {
          model: DetallePedido,
          as: 'detalles',
          include: [
            {
              model: Producto,
              as: 'producto',
              attributes: ['id_producto', 'nombre', 'precio_base_crc']
            }
          ]
        }
      ],
      order: [['created_at', 'DESC']]
    });

    const data = pedidos.map((p) => formatearEstadoLegible(p.toJSON()));

    return res.status(200).json({
      ok: true,
      total: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/pedidos/:id/estado -> Solo Administrador y Colaborador
export const actualizarEstadoPedido = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const { estado_pedido, respuesta_admin, monto_estimado_crc } = req.body;

    const pedido = await Pedido.findByPk(id, {
      include: [{ model: Cotizacion, as: 'cotizacion' }],
      transaction
    });

    if (!pedido) {
      await transaction.rollback();
      return res.status(404).json({
        ok: false,
        mensaje: 'Pedido no encontrado.'
      });
    }

    const estadoDestino =
      estado_pedido === 'Pendiente de cotización' ? 'pendiente_adelanto' : estado_pedido;

    const permitidos = TRANSICIONES_VALIDAS[pedido.estado_pedido] || [];
    if (estadoDestino !== pedido.estado_pedido && !permitidos.includes(estadoDestino)) {
      await transaction.rollback();
      return res.status(400).json({
        ok: false,
        mensaje: `Transición de estado inválida: no se puede pasar de "${pedido.estado_pedido}" a "${estadoDestino}".`
      });
    }

    await pedido.update({ estado_pedido: estadoDestino }, { transaction });

    if (pedido.cotizacion) {
      const cambiosCotizacion = {};
      if (estadoDestino === 'en_produccion' || estadoDestino === 'listo_entrega' || estadoDestino === 'entregado') {
        cambiosCotizacion.estado = 'aprobada';
      } else if (estadoDestino === 'cancelado') {
        cambiosCotizacion.estado = 'rechazada';
      }

      if (respuesta_admin !== undefined) {
        cambiosCotizacion.respuesta_admin = String(respuesta_admin).trim();
      }

      if (monto_estimado_crc !== undefined && monto_estimado_crc !== null && monto_estimado_crc !== '') {
        cambiosCotizacion.monto_estimado_crc = Number(monto_estimado_crc);
      }

      if (Object.keys(cambiosCotizacion).length > 0) {
        await pedido.cotizacion.update(cambiosCotizacion, { transaction });
      }
    }

    await transaction.commit();

    return res.status(200).json({
      ok: true,
      mensaje: 'Estado del pedido actualizado correctamente.',
      data: {
        id_pedido: pedido.id_pedido,
        estado_pedido: pedido.estado_pedido,
        estado_cotizacion: pedido.cotizacion?.estado || null
      }
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

// DELETE /api/pedidos/:id -> Solo Administrador
export const eliminarPedido = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pedido = await Pedido.findByPk(id);

    if (!pedido) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Pedido no encontrado.'
      });
    }

    await pedido.destroy();

    return res.status(200).json({
      ok: true,
      mensaje: 'Pedido eliminado.',
      data: { id_pedido: Number(id) }
    });
  } catch (error) {
    next(error);
  }
};
