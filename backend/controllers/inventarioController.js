import { InsumoInventario } from '../models/index.js';

// Añade indicador calculado en tiempo de ejecución (3FN) si stock_actual <= stock_minimo
const enriquecerConAlertaStock = (insumoModel) => {
  const insumo = insumoModel.toJSON ? insumoModel.toJSON() : insumoModel;
  const stockActual = Number(insumo.stock_actual);
  const stockMinimo = Number(insumo.stock_minimo);
  const alertaCritica = stockActual <= stockMinimo;

  return {
    ...insumo,
    stock_actual: stockActual,
    stock_minimo: stockMinimo,
    costo_unitario_crc: Number(insumo.costo_unitario_crc || 0),
    alerta_stock_bajo: alertaCritica,
    estado_inventario: alertaCritica ? 'CRITICO_REABASTECER' : 'OPTIMO'
  };
};

// GET /api/inventario -> Lista todos los materiales desde la base de datos
export const listarInsumos = async (req, res, next) => {
  try {
    const insumos = await InsumoInventario.findAll({
      order: [['id_insumo', 'ASC']]
    });

    const data = insumos.map(enriquecerConAlertaStock);
    const totalAlertas = data.filter((item) => item.alerta_stock_bajo).length;

    return res.status(200).json({
      ok: true,
      resumen: {
        total_insumos: data.length,
        insumos_en_alerta: totalAlertas
      },
      data
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/inventario -> Agrega un nuevo material en la base de datos
export const crearInsumo = async (req, res, next) => {
  try {
    const {
      id_proveedor = 1,
      nombre_insumo,
      unidad_medida = 'unidad',
      stock_actual = 0,
      stock_minimo = 5,
      costo_unitario_crc = 0
    } = req.body;

    if (!nombre_insumo || String(nombre_insumo).trim().length < 2) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El nombre del material es obligatorio.'
      });
    }

    const nuevoInsumo = await InsumoInventario.create({
      id_proveedor: Number(id_proveedor) || 1,
      nombre_insumo: String(nombre_insumo).trim(),
      unidad_medida: String(unidad_medida || 'unidad').trim(),
      stock_actual: Number(stock_actual) >= 0 ? Number(stock_actual) : 0,
      stock_minimo: Number(stock_minimo) >= 0 ? Number(stock_minimo) : 5,
      costo_unitario_crc: Number(costo_unitario_crc) >= 0 ? Number(costo_unitario_crc) : 0
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Material agregado exitosamente.',
      data: enriquecerConAlertaStock(nuevoInsumo)
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/inventario/:id -> Actualiza datos completos o cantidad de un material
export const actualizarInsumo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const insumo = await InsumoInventario.findByPk(id);

    if (!insumo) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Material no encontrado.'
      });
    }

    const {
      id_proveedor,
      nombre_insumo,
      unidad_medida,
      stock_actual,
      stock_minimo,
      costo_unitario_crc
    } = req.body;

    await insumo.update({
      id_proveedor: id_proveedor !== undefined ? Number(id_proveedor) : insumo.id_proveedor,
      nombre_insumo: nombre_insumo ? String(nombre_insumo).trim() : insumo.nombre_insumo,
      unidad_medida: unidad_medida ? String(unidad_medida).trim() : insumo.unidad_medida,
      stock_actual:
        stock_actual !== undefined && !Number.isNaN(Number(stock_actual))
          ? Math.max(0, Number(stock_actual))
          : insumo.stock_actual,
      stock_minimo:
        stock_minimo !== undefined && !Number.isNaN(Number(stock_minimo))
          ? Math.max(0, Number(stock_minimo))
          : insumo.stock_minimo,
      costo_unitario_crc:
        costo_unitario_crc !== undefined && !Number.isNaN(Number(costo_unitario_crc))
          ? Math.max(0, Number(costo_unitario_crc))
          : insumo.costo_unitario_crc
    });

    return res.status(200).json({
      ok: true,
      mensaje: 'Material actualizado correctamente.',
      data: enriquecerConAlertaStock(insumo)
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/inventario/:id/cantidad -> Cambia directamente la cantidad (stock_actual) del material en la BD
export const actualizarCantidadInsumo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stock_actual, cantidad } = req.body;
    const nuevaCantidad = stock_actual !== undefined ? Number(stock_actual) : Number(cantidad);

    if (Number.isNaN(nuevaCantidad) || nuevaCantidad < 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La cantidad del material debe ser un número mayor o igual a 0.'
      });
    }

    const insumo = await InsumoInventario.findByPk(id);
    if (!insumo) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Material no encontrado.'
      });
    }

    await insumo.update({ stock_actual: nuevaCantidad });

    return res.status(200).json({
      ok: true,
      mensaje: `Cantidad de "${insumo.nombre_insumo}" actualizada a ${nuevaCantidad} ${insumo.unidad_medida}.`,
      data: enriquecerConAlertaStock(insumo)
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/inventario/:id -> Elimina un material de la base de datos
export const eliminarInsumo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const insumo = await InsumoInventario.findByPk(id);

    if (!insumo) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Material no encontrado.'
      });
    }

    await insumo.destroy();

    return res.status(200).json({
      ok: true,
      mensaje: 'Material eliminado.',
      data: { id_insumo: Number(id) }
    });
  } catch (error) {
    next(error);
  }
};
