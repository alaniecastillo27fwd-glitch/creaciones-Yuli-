import {
  sequelize,
  InsumoInventario,
  Proveedor,
  Usuario,
  GestionSucursal,
  GestionProductoPos,
  GestionTransaccion,
  GestionDeuda,
  GestionCierreCaja,
  GestionEmpleadoPermiso,
  GestionClienteCrm
} from '../models/index.js';

const toNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const slugify = (text) =>
  String(text || 'tienda')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `tienda-${Date.now()}`;

const generarNumeroComprobante = (tipo, tipoComprobante) => {
  const prefijo =
    tipo === 'gasto'
      ? 'G'
      : tipoComprobante === 'factura_electronica'
        ? 'FE-506'
        : 'CY';
  const sufijo = String(Date.now()).slice(-6);
  return `${prefijo}-${sufijo}`;
};

// =============================================================================
// 1. BOOTSTRAP COMPLETO POR SUCURSAL (GET /api/gestion/bootstrap)
// =============================================================================
export const obtenerDatosGestion = async (req, res, next) => {
  try {
    const idSucursalParam = req.query.id_sucursal ? Number(req.query.id_sucursal) : null;

    const sucursales = await GestionSucursal.findAll({
      where: { activa: true },
      order: [['id_sucursal', 'ASC']]
    });

    const sucursalActivaId =
      idSucursalParam && sucursales.some((s) => s.id_sucursal === idSucursalParam)
        ? idSucursalParam
        : sucursales[0]?.id_sucursal || 1;

    const whereSucursal = idSucursalParam === 0 ? {} : { id_sucursal: sucursalActivaId };

    const [
      productosPos,
      transacciones,
      deudas,
      cierresCaja,
      empleados,
      clientesCrm,
      proveedores,
      insumos,
      usuariosClientes
    ] = await Promise.all([
      GestionProductoPos.findAll({
        where: { ...whereSucursal, activo: true },
        order: [['id_producto_pos', 'DESC']]
      }),
      GestionTransaccion.findAll({
        where: whereSucursal,
        order: [['fecha_transaccion', 'DESC'], ['id_transaccion', 'DESC']]
      }),
      GestionDeuda.findAll({
        where: whereSucursal,
        order: [['created_at', 'DESC']]
      }),
      GestionCierreCaja.findAll({
        where: whereSucursal,
        order: [['fecha_apertura', 'DESC']]
      }),
      GestionEmpleadoPermiso.findAll({
        where: whereSucursal,
        order: [['id_empleado', 'ASC']]
      }),
      GestionClienteCrm.findAll({
        where: { ...whereSucursal, activo: true },
        order: [['nombre', 'ASC']]
      }),
      Proveedor.findAll({ order: [['id_proveedor', 'ASC']] }),
      InsumoInventario.findAll({ order: [['id_insumo', 'ASC']] }),
      Usuario.findAll({
        attributes: ['id_usuario', 'nombre_completo', 'email', 'telefono', 'created_at'],
        order: [['id_usuario', 'ASC']]
      })
    ]);

    return res.status(200).json({
      ok: true,
      sucursal_activa: sucursalActivaId,
      data: {
        sucursales,
        productos_pos: productosPos,
        transacciones,
        deudas,
        cierres_caja: cierresCaja,
        empleados,
        clientes_crm: clientesCrm,
        usuarios_plataforma: usuariosClientes,
        proveedores,
        insumos_inventario: insumos
      }
    });
  } catch (error) {
    next(error);
  }
};

// =============================================================================
// 2. SUCURSALES / MULTI-NEGOCIO / TIENDA VIRTUAL CONFIG
// =============================================================================
export const crearSucursal = async (req, res, next) => {
  try {
    const {
      nombre,
      tipo_negocio = 'Taller Artesanal y Fiestas',
      moneda = 'CRC',
      telefono_whatsapp = '+506 5714-7889',
      direccion = 'Costa Rica',
      horario = 'Lunes a Sábado • 8:30 a.m. - 6:00 p.m.',
      tienda_activa = true,
      tienda_mensaje = '¡Hola! Selecciona tus productos y envíanos tu pedido por WhatsApp.'
    } = req.body;

    if (!nombre || String(nombre).trim().length < 2) {
      return res.status(400).json({ ok: false, mensaje: 'El nombre de la sucursal o negocio es obligatorio.' });
    }

    const slugBase = slugify(nombre);
    const existente = await GestionSucursal.findOne({ where: { tienda_slug: slugBase } });
    const tienda_slug = existente ? `${slugBase}-${String(Date.now()).slice(-4)}` : slugBase;

    const nueva = await GestionSucursal.create({
      nombre: String(nombre).trim(),
      tipo_negocio: String(tipo_negocio).trim(),
      moneda: moneda === 'USD' ? 'USD' : 'CRC',
      telefono_whatsapp: String(telefono_whatsapp || '').trim(),
      direccion: String(direccion || '').trim(),
      horario: String(horario || '').trim(),
      tienda_activa: Boolean(tienda_activa),
      tienda_slug,
      tienda_mensaje: String(tienda_mensaje || '').trim(),
      activa: true
    });

    return res.status(201).json({ ok: true, mensaje: 'Sucursal / negocio creado.', data: nueva });
  } catch (error) {
    next(error);
  }
};

export const actualizarSucursal = async (req, res, next) => {
  try {
    const sucursal = await GestionSucursal.findByPk(req.params.id);
    if (!sucursal) return res.status(404).json({ ok: false, mensaje: 'Sucursal no encontrada.' });

    const campos = [
      'nombre',
      'tipo_negocio',
      'moneda',
      'telefono_whatsapp',
      'direccion',
      'horario',
      'tienda_activa',
      'tienda_slug',
      'tienda_mensaje'
    ];
    const updates = {};
    campos.forEach((c) => {
      if (req.body[c] !== undefined) {
        updates[c] = c === 'tienda_slug' ? slugify(req.body[c]) : req.body[c];
      }
    });

    await sucursal.update(updates);
    return res.status(200).json({ ok: true, mensaje: 'Configuración de sucursal y tienda virtual actualizada.', data: sucursal });
  } catch (error) {
    next(error);
  }
};

export const eliminarSucursal = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === 1) {
      return res.status(400).json({ ok: false, mensaje: 'No se puede eliminar la sucursal principal.' });
    }
    const sucursal = await GestionSucursal.findByPk(id);
    if (!sucursal) return res.status(404).json({ ok: false, mensaje: 'Sucursal no encontrada.' });
    await sucursal.destroy();
    return res.status(200).json({ ok: true, mensaje: 'Sucursal eliminada permanentemente.' });
  } catch (error) {
    next(error);
  }
};

// =============================================================================
// 3. PRODUCTOS POS, VARIANTES, RECETAS E IMPORTACIÓN MASIVA CSV
// =============================================================================
export const crearProductoPos = async (req, res, next) => {
  try {
    const {
      id_sucursal = 1,
      nombre,
      categoria = 'Piñata',
      codigo_barras = null,
      precio_compra_crc = 0,
      precio_venta_crc = 0,
      stock_actual = 0,
      stock_minimo = 5,
      unidad_compra = 'unidad',
      unidad_venta = 'unidad',
      factor_conversion = 1,
      variantes = [],
      receta_insumos = [],
      imagen_url = null,
      descripcion = '',
      publicado_tienda = true
    } = req.body;

    if (!nombre || String(nombre).trim().length < 2) {
      return res.status(400).json({ ok: false, mensaje: 'El nombre del producto es obligatorio.' });
    }

    const producto = await GestionProductoPos.create({
      id_sucursal: toNum(id_sucursal, 1),
      nombre: String(nombre).trim(),
      categoria: String(categoria || 'Otro').trim(),
      codigo_barras: codigo_barras ? String(codigo_barras).trim() : null,
      precio_compra_crc: Math.max(0, toNum(precio_compra_crc)),
      precio_venta_crc: Math.max(0, toNum(precio_venta_crc)),
      stock_actual: Math.max(0, toNum(stock_actual)),
      stock_minimo: Math.max(0, toNum(stock_minimo, 5)),
      unidad_compra: String(unidad_compra || 'unidad').trim(),
      unidad_venta: String(unidad_venta || 'unidad').trim(),
      factor_conversion: Math.max(0.01, toNum(factor_conversion, 1)),
      variantes: Array.isArray(variantes) ? variantes : [],
      receta_insumos: Array.isArray(receta_insumos) ? receta_insumos : [],
      imagen_url: imagen_url ? String(imagen_url).trim() : null,
      descripcion: String(descripcion || '').trim(),
      publicado_tienda: Boolean(publicado_tienda),
      activo: true
    });

    return res.status(201).json({ ok: true, mensaje: 'Producto guardado correctamente.', data: producto });
  } catch (error) {
    next(error);
  }
};

export const actualizarProductoPos = async (req, res, next) => {
  try {
    const producto = await GestionProductoPos.findByPk(req.params.id);
    if (!producto) return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado.' });

    const allowed = [
      'nombre',
      'categoria',
      'codigo_barras',
      'precio_compra_crc',
      'precio_venta_crc',
      'stock_actual',
      'stock_minimo',
      'unidad_compra',
      'unidad_venta',
      'factor_conversion',
      'variantes',
      'receta_insumos',
      'imagen_url',
      'descripcion',
      'publicado_tienda'
    ];
    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    await producto.update(updates);
    return res.status(200).json({ ok: true, mensaje: 'Producto actualizado correctamente.', data: producto });
  } catch (error) {
    next(error);
  }
};

export const eliminarProductoPos = async (req, res, next) => {
  try {
    const producto = await GestionProductoPos.findByPk(req.params.id);
    if (!producto) return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado.' });
    await producto.destroy();
    return res.status(200).json({ ok: true, mensaje: 'Producto eliminado.' });
  } catch (error) {
    next(error);
  }
};

export const importarProductosMasivo = async (req, res, next) => {
  try {
    const { id_sucursal = 1, productos = [] } = req.body;
    if (!Array.isArray(productos) || productos.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'No se recibieron productos válidos para importar.' });
    }

    const registros = productos
      .filter((p) => p && String(p.nombre || '').trim().length >= 2)
      .slice(0, 200)
      .map((p) => ({
        id_sucursal: toNum(id_sucursal, 1),
        nombre: String(p.nombre).trim(),
        categoria: String(p.categoria || 'Manualidad').trim(),
        codigo_barras: p.codigo_barras ? String(p.codigo_barras).trim() : null,
        precio_compra_crc: Math.max(0, toNum(p.precio_compra_crc)),
        precio_venta_crc: Math.max(0, toNum(p.precio_venta_crc)),
        stock_actual: Math.max(0, toNum(p.stock_actual)),
        stock_minimo: Math.max(0, toNum(p.stock_minimo, 5)),
        unidad_compra: String(p.unidad_compra || 'unidad').trim(),
        unidad_venta: String(p.unidad_venta || 'unidad').trim(),
        factor_conversion: Math.max(0.01, toNum(p.factor_conversion, 1)),
        variantes: [],
        receta_insumos: [],
        publicado_tienda: true,
        activo: true
      }));

    if (registros.length === 0) {
      return res.status(400).json({ ok: false, mensaje: 'Ninguna fila cumplió el formato mínimo (nombre requerido).' });
    }

    const creados = await GestionProductoPos.bulkCreate(registros);
    return res.status(201).json({
      ok: true,
      mensaje: `Se importaron ${creados.length} productos correctamente.`,
      data: creados
    });
  } catch (error) {
    next(error);
  }
};

// =============================================================================
// 4. TRANSACCIONES (VENTA POS / VENTA RÁPIDA / GASTO CATEGORIZADO + RECETAS + FIADO)
// =============================================================================
export const crearTransaccion = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const {
      id_sucursal = 1,
      tipo = 'venta',
      categoria = 'Venta General',
      concepto,
      cliente_nombre = null,
      cliente_telefono = null,
      id_proveedor = null,
      empleado_nombre = 'Yuliana Morales (Admin)',
      items = [],
      subtotal_crc,
      descuento_crc = 0,
      impuesto_porcentaje = 0,
      pagos_detalle = [],
      tipo_comprobante = 'recibo_interno',
      notas = '',
      fecha_vencimiento_credito = null,
      descontar_inventario = true
    } = req.body;

    if (!['venta', 'gasto'].includes(tipo)) {
      await t.rollback();
      return res.status(400).json({ ok: false, mensaje: 'El tipo de transacción debe ser venta o gasto.' });
    }

    const subtotalCalculado =
      subtotal_crc !== undefined
        ? Math.max(0, toNum(subtotal_crc))
        : Array.isArray(items)
          ? items.reduce((acc, it) => acc + toNum(it.precio_unitario) * toNum(it.cantidad, 1), 0)
          : 0;

    if (subtotalCalculado <= 0) {
      await t.rollback();
      return res.status(400).json({ ok: false, mensaje: 'El monto debe ser mayor a ₡0.' });
    }

    const descuentoNum = Math.min(subtotalCalculado, Math.max(0, toNum(descuento_crc)));
    const baseImponible = Math.max(0, subtotalCalculado - descuentoNum);
    const impPct = Math.max(0, Math.min(50, toNum(impuesto_porcentaje)));
    const impuestoNum = Math.round((baseImponible * impPct) / 100);
    const totalNum = Math.round(baseImponible + impuestoNum);

    // Normalizar pagos combinados (efectivo, sinpe_movil, transferencia, tarjeta, credito)
    const pagos =
      Array.isArray(pagos_detalle) && pagos_detalle.length > 0
        ? pagos_detalle
            .filter((p) => toNum(p.monto) > 0)
            .map((p) => ({ metodo: String(p.metodo || 'efectivo'), monto: toNum(p.monto) }))
        : [{ metodo: 'efectivo', monto: totalNum }];

    const montoCredito = pagos
      .filter((p) => p.metodo === 'credito')
      .reduce((acc, p) => acc + p.monto, 0);

    // Criterio de caja Treinta: solo suma a la utilidad lo efectivamente cobrado/pagado hoy
    const montoCobrado = Math.max(0, totalNum - montoCredito);
    const numeroComprobante = generarNumeroComprobante(tipo, tipo_comprobante);

    const tx = await GestionTransaccion.create(
      {
        id_sucursal: toNum(id_sucursal, 1),
        tipo,
        categoria: String(categoria || (tipo === 'venta' ? 'Venta en Caja' : 'Gastos Operativos')).trim(),
        concepto: String(concepto || (tipo === 'venta' ? `Venta ${numeroComprobante}` : `Gasto ${numeroComprobante}`)).trim(),
        cliente_nombre: cliente_nombre ? String(cliente_nombre).trim() : null,
        cliente_telefono: cliente_telefono ? String(cliente_telefono).trim() : null,
        id_proveedor: id_proveedor ? toNum(id_proveedor) : null,
        empleado_nombre: String(empleado_nombre || 'Yuliana Morales (Admin)').trim(),
        items: Array.isArray(items) ? items : [],
        subtotal_crc: subtotalCalculado,
        descuento_crc: descuentoNum,
        impuesto_porcentaje: impPct,
        impuesto_crc: impuestoNum,
        total_crc: totalNum,
        monto_cobrado_crc: montoCobrado,
        pagos_detalle: pagos,
        tipo_comprobante: tipo_comprobante === 'factura_electronica' ? 'factura_electronica' : 'recibo_interno',
        numero_comprobante: numeroComprobante,
        notas: String(notas || '').trim()
      },
      { transaction: t }
    );

    // Descuento automático de stock de productos POS + variantes + insumos de receta (PostgreSQL)
    const insumosDescontados = [];
    if (tipo === 'venta' && descontar_inventario && Array.isArray(items) && items.length > 0) {
      for (const item of items) {
        if (!item.id_producto_pos) continue;
        const prod = await GestionProductoPos.findByPk(item.id_producto_pos, { transaction: t });
        if (!prod) continue;

        const qty = Math.max(1, toNum(item.cantidad, 1));
        const nuevoStock = Math.max(0, toNum(prod.stock_actual) - qty);

        let nuevasVariantes = Array.isArray(prod.variantes) ? [...prod.variantes] : [];
        if (item.variante) {
          nuevasVariantes = nuevasVariantes.map((v) =>
            v.nombre === item.variante
              ? { ...v, stock: Math.max(0, toNum(v.stock) - qty) }
              : v
          );
        }

        await prod.update(
          { stock_actual: nuevoStock, variantes: nuevasVariantes },
          { transaction: t }
        );

        // Descontar insumos reales de la receta en tabla insumos_inventario
        if (Array.isArray(prod.receta_insumos) && prod.receta_insumos.length > 0) {
          for (const rec of prod.receta_insumos) {
            if (!rec.id_insumo) continue;
            const insumo = await InsumoInventario.findByPk(rec.id_insumo, { transaction: t });
            if (!insumo) continue;
            const consumo = toNum(rec.cantidad) * qty;
            const stockRestante = Math.max(0, Number((toNum(insumo.stock_actual) - consumo).toFixed(2)));
            await insumo.update({ stock_actual: stockRestante }, { transaction: t });
            insumosDescontados.push({
              id_insumo: insumo.id_insumo,
              nombre_insumo: insumo.nombre_insumo,
              descontado: consumo,
              stock_restante: stockRestante
            });
          }
        }
      }
    }

    // Si la venta incluyó pago a crédito ("Fiado"), crear automáticamente la cuenta por cobrar en Deudas
    let deudaCreada = null;
    if (montoCredito > 0) {
      deudaCreada = await GestionDeuda.create(
        {
          id_sucursal: toNum(id_sucursal, 1),
          tipo: tipo === 'venta' ? 'por_cobrar' : 'por_pagar',
          contraparte_nombre: String(cliente_nombre || 'Cliente Mostrador').trim(),
          contraparte_telefono: cliente_telefono ? String(cliente_telefono).trim() : null,
          concepto: `${concepto || `Saldo pendiente ${numeroComprobante}`} (Ref: ${numeroComprobante})`,
          monto_total_crc: montoCredito,
          monto_abonado_crc: 0,
          fecha_vencimiento: fecha_vencimiento_credito || null,
          estado: 'pendiente',
          historial_abonos: []
        },
        { transaction: t }
      );
    }

    await t.commit();
    return res.status(201).json({
      ok: true,
      mensaje:
        tipo === 'venta'
          ? `Venta ${numeroComprobante} registrada exitosamente.`
          : `Gasto ${numeroComprobante} registrado exitosamente.`,
      data: tx,
      deuda_generada: deudaCreada,
      insumos_descontados: insumosDescontados
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

export const eliminarTransaccion = async (req, res, next) => {
  try {
    const tx = await GestionTransaccion.findByPk(req.params.id);
    if (!tx) return res.status(404).json({ ok: false, mensaje: 'Transacción no encontrada.' });
    await tx.destroy();
    return res.status(200).json({ ok: true, mensaje: 'Transacción eliminada permanentemente.' });
  } catch (error) {
    next(error);
  }
};

// =============================================================================
// 5. DEUDAS (CUENTAS POR COBRAR / FIADOS Y CUENTAS POR PAGAR + ABONOS PARCIALES)
// =============================================================================
export const crearDeuda = async (req, res, next) => {
  try {
    const {
      id_sucursal = 1,
      tipo = 'por_cobrar',
      contraparte_nombre,
      contraparte_telefono = '',
      concepto,
      monto_total_crc,
      monto_abonado_crc = 0,
      fecha_vencimiento = null
    } = req.body;

    if (!contraparte_nombre || !concepto || toNum(monto_total_crc) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Nombre, concepto y monto total mayor a ₡0 son obligatorios.'
      });
    }

    const total = toNum(monto_total_crc);
    const abonado = Math.min(total, Math.max(0, toNum(monto_abonado_crc)));
    const estado = abonado >= total ? 'pagada' : abonado > 0 ? 'parcial' : 'pendiente';
    const historial =
      abonado > 0
        ? [{ fecha: new Date().toISOString().slice(0, 10), monto: abonado, metodo: 'efectivo', nota: 'Abono inicial' }]
        : [];

    const deuda = await GestionDeuda.create({
      id_sucursal: toNum(id_sucursal, 1),
      tipo: tipo === 'por_pagar' ? 'por_pagar' : 'por_cobrar',
      contraparte_nombre: String(contraparte_nombre).trim(),
      contraparte_telefono: String(contraparte_telefono || '').trim(),
      concepto: String(concepto).trim(),
      monto_total_crc: total,
      monto_abonado_crc: abonado,
      fecha_vencimiento: fecha_vencimiento || null,
      estado,
      historial_abonos: historial
    });

    return res.status(201).json({ ok: true, mensaje: 'Cuenta registrada en Deudas.', data: deuda });
  } catch (error) {
    next(error);
  }
};

export const registrarAbonoDeuda = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const deuda = await GestionDeuda.findByPk(req.params.id, { transaction: t });
    if (!deuda) {
      await t.rollback();
      return res.status(404).json({ ok: false, mensaje: 'Deuda no encontrada.' });
    }

    const montoAbono = toNum(req.body.monto);
    const metodo = String(req.body.metodo || 'sinpe_movil');
    const nota = String(req.body.nota || 'Abono registrado');
    const saldoActual = Math.max(0, toNum(deuda.monto_total_crc) - toNum(deuda.monto_abonado_crc));

    if (montoAbono <= 0 || montoAbono > saldoActual + 0.01) {
      await t.rollback();
      return res.status(400).json({
        ok: false,
        mensaje: `El abono debe ser mayor a ₡0 y no superar el saldo pendiente (₡${saldoActual.toLocaleString('es-CR')}).`
      });
    }

    const nuevoAbonado = Number((toNum(deuda.monto_abonado_crc) + montoAbono).toFixed(2));
    const nuevoEstado = nuevoAbonado >= toNum(deuda.monto_total_crc) ? 'pagada' : 'parcial';
    const historialActual = Array.isArray(deuda.historial_abonos) ? [...deuda.historial_abonos] : [];
    historialActual.push({
      fecha: new Date().toISOString().slice(0, 10),
      monto: montoAbono,
      metodo,
      nota
    });

    await deuda.update(
      {
        monto_abonado_crc: nuevoAbonado,
        estado: nuevoEstado,
        historial_abonos: historialActual
      },
      { transaction: t }
    );

    // Criterio de caja: el abono cobrado/pagado entra al flujo de caja real
    const tipoTx = deuda.tipo === 'por_cobrar' ? 'venta' : 'gasto';
    const numComp = generarNumeroComprobante(tipoTx, 'recibo_interno');
    await GestionTransaccion.create(
      {
        id_sucursal: deuda.id_sucursal,
        tipo: tipoTx,
        categoria: deuda.tipo === 'por_cobrar' ? 'Cobro de Fiado / Deuda' : 'Pago a Proveedor',
        concepto: `Abono (${deuda.contraparte_nombre}) — ${deuda.concepto}`,
        cliente_nombre: deuda.tipo === 'por_cobrar' ? deuda.contraparte_nombre : null,
        cliente_telefono: deuda.contraparte_telefono || null,
        empleado_nombre: 'Yuliana Morales (Admin)',
        items: [],
        subtotal_crc: montoAbono,
        descuento_crc: 0,
        impuesto_porcentaje: 0,
        impuesto_crc: 0,
        total_crc: montoAbono,
        monto_cobrado_crc: montoAbono,
        pagos_detalle: [{ metodo, monto: montoAbono }],
        tipo_comprobante: 'recibo_interno',
        numero_comprobante: numComp,
        notas: nota
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(200).json({
      ok: true,
      mensaje:
        nuevoEstado === 'pagada'
          ? '¡Deuda liquidada al 100% y reflejada en el Balance!'
          : 'Abono registrado y reflejado en el Balance.',
      data: deuda
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

export const eliminarDeuda = async (req, res, next) => {
  try {
    const deuda = await GestionDeuda.findByPk(req.params.id);
    if (!deuda) return res.status(404).json({ ok: false, mensaje: 'Deuda no encontrada.' });
    await deuda.destroy();
    return res.status(200).json({ ok: true, mensaje: 'Registro de deuda eliminado.' });
  } catch (error) {
    next(error);
  }
};

// =============================================================================
// 6. APERTURA Y CIERRE / ARQUEO DE CAJA POR TURNO
// =============================================================================
export const abrirCaja = async (req, res, next) => {
  try {
    const id_sucursal = toNum(req.body.id_sucursal, 1);
    const monto_inicial_crc = Math.max(0, toNum(req.body.monto_inicial_crc));
    const responsable = String(req.body.responsable || 'Yuliana Morales (Admin)').trim();
    const observaciones = String(req.body.observaciones || '').trim();

    const abierta = await GestionCierreCaja.findOne({
      where: { id_sucursal, estado: 'abierta' }
    });
    if (abierta) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Ya existe una caja abierta para esta sucursal. Ciérrala antes de abrir un nuevo turno.'
      });
    }

    const nuevaCaja = await GestionCierreCaja.create({
      id_sucursal,
      responsable,
      monto_inicial_crc,
      esperado_efectivo_crc: monto_inicial_crc,
      esperado_sinpe_crc: 0,
      esperado_transferencia_crc: 0,
      esperado_tarjeta_crc: 0,
      total_gastos_crc: 0,
      estado: 'abierta',
      observaciones,
      fecha_apertura: new Date()
    });

    return res.status(201).json({ ok: true, mensaje: 'Turno de caja abierto correctamente.', data: nuevaCaja });
  } catch (error) {
    next(error);
  }
};

export const cerrarCaja = async (req, res, next) => {
  try {
    const cierre = await GestionCierreCaja.findByPk(req.params.id);
    if (!cierre) return res.status(404).json({ ok: false, mensaje: 'Registro de caja no encontrado.' });
    if (cierre.estado === 'cerrada') {
      return res.status(400).json({ ok: false, mensaje: 'Este turno de caja ya fue cerrado.' });
    }

    const transaccionesTurno = await GestionTransaccion.findAll({
      where: { id_sucursal: cierre.id_sucursal }
    });

    const aperturaMs = new Date(cierre.fecha_apertura).getTime();
    let ventasEfectivo = 0;
    let ventasSinpe = 0;
    let ventasTransferencia = 0;
    let ventasTarjeta = 0;
    let gastosEfectivo = 0;
    let totalGastos = 0;

    for (const tx of transaccionesTurno) {
      if (new Date(tx.fecha_transaccion).getTime() < aperturaMs) continue;
      const pagos = Array.isArray(tx.pagos_detalle) ? tx.pagos_detalle : [];
      if (tx.tipo === 'venta') {
        for (const p of pagos) {
          const m = toNum(p.monto);
          if (p.metodo === 'efectivo') ventasEfectivo += m;
          else if (p.metodo === 'sinpe_movil') ventasSinpe += m;
          else if (p.metodo === 'transferencia') ventasTransferencia += m;
          else if (p.metodo === 'tarjeta') ventasTarjeta += m;
        }
      } else {
        totalGastos += toNum(tx.monto_cobrado_crc || tx.total_crc);
        for (const p of pagos) {
          if (p.metodo === 'efectivo') gastosEfectivo += toNum(p.monto);
        }
      }
    }

    const esperadoEfectivo = Math.max(0, toNum(cierre.monto_inicial_crc) + ventasEfectivo - gastosEfectivo);
    const efectivoContado = Math.max(0, toNum(req.body.efectivo_contado_crc));
    const diferencia = Number((efectivoContado - esperadoEfectivo).toFixed(2));

    await cierre.update({
      esperado_efectivo_crc: esperadoEfectivo,
      esperado_sinpe_crc: ventasSinpe,
      esperado_transferencia_crc: ventasTransferencia,
      esperado_tarjeta_crc: ventasTarjeta,
      total_gastos_crc: totalGastos,
      efectivo_contado_crc: efectivoContado,
      diferencia_crc: diferencia,
      estado: 'cerrada',
      observaciones: String(req.body.observaciones || cierre.observaciones || '').trim(),
      fecha_cierre: new Date()
    });

    return res.status(200).json({
      ok: true,
      mensaje:
        diferencia === 0
          ? 'Cierre de caja cuadrado exacto (₡0 de diferencia).'
          : diferencia > 0
            ? `Cierre registrado con sobrante de ₡${diferencia.toLocaleString('es-CR')}.`
            : `Cierre registrado con faltante de ₡${Math.abs(diferencia).toLocaleString('es-CR')}.`,
      data: cierre
    });
  } catch (error) {
    next(error);
  }
};

// =============================================================================
// 7. CLIENTES CRM Y PROVEEDORES REALES
// =============================================================================
export const crearClienteCrm = async (req, res, next) => {
  try {
    const { id_sucursal = 1, nombre, telefono = '', email = '', notas = '' } = req.body;
    if (!nombre || String(nombre).trim().length < 2) {
      return res.status(400).json({ ok: false, mensaje: 'El nombre del cliente es obligatorio.' });
    }
    const cliente = await GestionClienteCrm.create({
      id_sucursal: toNum(id_sucursal, 1),
      nombre: String(nombre).trim(),
      telefono: String(telefono || '').trim(),
      email: String(email || '').trim(),
      notas: String(notas || '').trim()
    });
    return res.status(201).json({ ok: true, mensaje: 'Cliente guardado en el directorio.', data: cliente });
  } catch (error) {
    next(error);
  }
};

export const eliminarClienteCrm = async (req, res, next) => {
  try {
    const cliente = await GestionClienteCrm.findByPk(req.params.id);
    if (!cliente) return res.status(404).json({ ok: false, mensaje: 'Cliente no encontrado.' });
    await cliente.destroy();
    return res.status(200).json({ ok: true, mensaje: 'Cliente eliminado del directorio.' });
  } catch (error) {
    next(error);
  }
};

export const crearProveedor = async (req, res, next) => {
  try {
    const { nombre_comercial, cedula_juridica_fisica, telefono = '', email = '' } = req.body;
    if (!nombre_comercial || String(nombre_comercial).trim().length < 2) {
      return res.status(400).json({ ok: false, mensaje: 'El nombre comercial del proveedor es obligatorio.' });
    }
    const cedula = String(cedula_juridica_fisica || `PROV-${Date.now().toString().slice(-6)}`).trim();
    const prov = await Proveedor.create({
      nombre_comercial: String(nombre_comercial).trim(),
      cedula_juridica_fisica: cedula,
      telefono: String(telefono || '').trim(),
      email: String(email || '').trim(),
      activo: true
    });
    return res.status(201).json({ ok: true, mensaje: 'Proveedor guardado correctamente.', data: prov });
  } catch (error) {
    next(error);
  }
};

export const eliminarProveedor = async (req, res, next) => {
  try {
    const prov = await Proveedor.findByPk(req.params.id);
    if (!prov) return res.status(404).json({ ok: false, mensaje: 'Proveedor no encontrado.' });
    await prov.destroy();
    return res.status(200).json({ ok: true, mensaje: 'Proveedor eliminado.' });
  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Este proveedor tiene insumos o facturas vinculadas y no puede eliminarse.'
      });
    }
    next(error);
  }
};

// =============================================================================
// 8. EMPLEADOS Y PERMISOS GRANULARES
// =============================================================================
export const crearEmpleadoPermiso = async (req, res, next) => {
  try {
    const {
      id_sucursal = 1,
      nombre,
      cargo = 'Vendedor / Cajero',
      telefono = '',
      email = '',
      permisos = {}
    } = req.body;

    if (!nombre || String(nombre).trim().length < 2) {
      return res.status(400).json({ ok: false, mensaje: 'El nombre del empleado es obligatorio.' });
    }

    const emp = await GestionEmpleadoPermiso.create({
      id_sucursal: toNum(id_sucursal, 1),
      nombre: String(nombre).trim(),
      cargo: String(cargo || 'Vendedor / Cajero').trim(),
      telefono: String(telefono || '').trim(),
      email: String(email || '').trim(),
      permisos: {
        puede_vender_pos: true,
        puede_ver_inventario: true,
        puede_editar_inventario: false,
        puede_ver_utilidades: false,
        puede_gestionar_deudas: true,
        puede_cerrar_caja: false,
        puede_eliminar: false,
        puede_ver_reportes: false,
        ...permisos
      },
      activo: true
    });

    return res.status(201).json({ ok: true, mensaje: 'Perfil de empleado y permisos creado.', data: emp });
  } catch (error) {
    next(error);
  }
};

export const actualizarEmpleadoPermiso = async (req, res, next) => {
  try {
    const emp = await GestionEmpleadoPermiso.findByPk(req.params.id);
    if (!emp) return res.status(404).json({ ok: false, mensaje: 'Empleado no encontrado.' });
    const updates = {};
    ['nombre', 'cargo', 'telefono', 'email', 'permisos', 'activo', 'id_sucursal'].forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    await emp.update(updates);
    return res.status(200).json({ ok: true, mensaje: 'Permisos de empleado actualizados.', data: emp });
  } catch (error) {
    next(error);
  }
};

export const eliminarEmpleadoPermiso = async (req, res, next) => {
  try {
    const emp = await GestionEmpleadoPermiso.findByPk(req.params.id);
    if (!emp) return res.status(404).json({ ok: false, mensaje: 'Empleado no encontrado.' });
    await emp.destroy();
    return res.status(200).json({ ok: true, mensaje: 'Empleado eliminado.' });
  } catch (error) {
    next(error);
  }
};
