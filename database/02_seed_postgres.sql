-- =============================================================================
-- PROYECTO: Plataforma Full Stack "Creaciones Yuli"
-- ARCHIVO:  database/02_seed_postgres.sql
-- MOTOR:    PostgreSQL (Compatible con SQLPro for Postgres / pgAdmin / psql)
-- =============================================================================

-- 1. ROLES OBLIGATORIOS (4 Roles)
INSERT INTO roles (id_rol, nombre, descripcion) VALUES
  (1,'Administrador','Acceso total al sistema, finanzas, usuarios, inventario y gobernanza Ley 8968.'),
  (2,'Colaborador','Gestión operativa del taller: producción de pedidos, cotizaciones e inventario de insumos.'),
  (3,'Cliente','Consulta de catálogo, solicitud de cotizaciones personalizadas y seguimiento de pedidos.'),
  (4,'Auditor','Acceso de solo lectura a bitácoras de IA, cumplimiento legal ARCO y trazabilidad contable.')
ON CONFLICT (id_rol) DO NOTHING;

-- 2. USUARIOS DE PRUEBA CON HASHES BCRYPT REALES (10 RONDAS)
-- Administrador (anacletalapeliroja@gmail.com): configurado mediante bcrypt
-- Colaborador / Cliente / Auditor: Yuli2026*
INSERT INTO usuarios (id_usuario, nombre_completo, email, telefono, password_hash, activo) VALUES
  (1,'Yuliana Morales (Dueña & Administradora)','anacletalapeliroja@gmail.com','+506 5714-7889','$2b$10$4kjTl8JYRkHnJEbQSCyzSOJc.ohq56NAF3G/T9NRQumEHBtbbCLB.', TRUE),
  (2,'Valeria Solís (Colaboradora)','colaborador@creacionesyuli.cr','+506 8722-3344','$2b$10$/cWNP784cKNc7pavzuXP0.24Mj0EjLuUaHTt4HppS4tEONGAFgiGa', TRUE),
  (3,'Carlos Méndez Rojas (Cliente)','cliente@correo.cr','+506 8633-4455','$2b$10$/cWNP784cKNc7pavzuXP0.24Mj0EjLuUaHTt4HppS4tEONGAFgiGa', TRUE),
  (4,'Marco Vargas Castro (Auditor)','auditor@creacionesyuli.cr','+506 8544-5566','$2b$10$/cWNP784cKNc7pavzuXP0.24Mj0EjLuUaHTt4HppS4tEONGAFgiGa', TRUE)
ON CONFLICT (id_usuario) DO UPDATE SET
  email = EXCLUDED.email,
  password_hash = EXCLUDED.password_hash;

-- 3. ASIGNACIÓN DE ROLES (usuario_roles)
INSERT INTO usuario_roles (id_usuario, id_rol) VALUES
  (1, 1),
  (2, 2),
  (3, 3),
  (4, 4)
ON CONFLICT (id_usuario, id_rol) DO NOTHING;

-- 4. CONSENTIMIENTOS LEGALES INICIALES (Ley N.º 8968 Costa Rica)
INSERT INTO consentimientos_legales (id_consentimiento, id_usuario, version_politica, finalidad_tratamiento, aceptado, ip_hash_auditoria) VALUES
  (1, 1,'v1.0-2026','gestion_pedidos', TRUE,'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'),
  (2, 2,'v1.0-2026','gestion_pedidos', TRUE,'8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4'),
  (3, 3,'v1.0-2026','gestion_pedidos', TRUE,'2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae'),
  (4, 3,'v1.0-2026','notificaciones_whatsapp', TRUE,'2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae'),
  (5, 4,'v1.0-2026','gestion_pedidos', TRUE,'49d180758e803b14275b5c0c04a7d5e87877d81020d878440e78f3c5c6a325c1')
ON CONFLICT (id_consentimiento) DO NOTHING;

-- 5. CATEGORÍAS DE CREACIONES YULI (6 Categorías oficiales)
INSERT INTO categorias (id_categoria, nombre, descripcion, activa) VALUES
  (1,'Piñatas','Piñatas artesanales en tambor o 3D personalizadas por temática, edad y personaje.', TRUE),
  (2,'Toppers','Cake toppers y adornos para queques en cartulina metalizada, capas 3D y shaker.', TRUE),
  (3,'Centros de mesa','Arreglos temáticos para mesas de invitados en eventos infantiles, baby showers y graduaciones.', TRUE),
  (4,'Decoraciones para fiestas','Guirnaldas, banderines, letras 3D, marcos selfie y fondos decorativos para eventos.', TRUE),
  (5,'Maquetas escolares/universitarias','Maquetas didácticas, arquitectónicas, anatómicas y científicas elaboradas a escala.', TRUE),
  (6,'Decoración para el hogar','Cuadros decorativos en relieve, flores de papel gigantes y organizadores artesanales.', TRUE)
ON CONFLICT (id_categoria) DO NOTHING;

-- 6. PRODUCTOS DEL CATÁLOGO (12 Productos reales de Facebook Creaciones Yuli)
INSERT INTO productos (id_producto, id_categoria, nombre, descripcion, precio_base_crc, tiempo_elaboracion_dias, imagen_url, personalizable, disponible) VALUES
  (1, 1,'Piñata Cola de Sirena (50 cm)','Piñata de 50 cm de alto con detalles de escamas en foam escarchado y papel crepé. #YoLasCreoTúLasRevientas', 14500.00, 5,'/assets/creaciones/pinata-cola-sirena-50cm.jpg', TRUE, TRUE),
  (2, 2,'Cake Toppers Personalizados en Foam','Cake toppers hechos a mano en foam con capas, brillos y nombre o personaje temático para tu queque.', 5500.00, 2,'/assets/creaciones/cake-toppers-foam.jpg', TRUE, TRUE),
  (3, 3,'Centro de Mesa Aro Cola de Sirena','Centro de mesa artesanal con aro decorado, cola de sirena y detalles en papel crepé hechos con amor.', 4200.00, 3,'/assets/creaciones/centro-mesa-cola-sirena.jpg', TRUE, TRUE),
  (4, 4,'Cajas para Decoración — Tema Mario Bros','Set de cajas decorativas temáticas de Mario Bros para mesa principal, fotos y ambientación de fiestas.', 12500.00, 4,'/assets/creaciones/cajas-mario-bros.jpg', TRUE, TRUE),
  (5, 5,'Micrófonos en Fieltro y Material Didáctico','Manualidades educativas hechas a mano en fieltro y foam (terapia de lenguaje, maquetas escolares y feria científica).', 8900.00, 4,'/assets/creaciones/microfonos-fieltro-terapia.jpg', TRUE, TRUE),
  (6, 6,'Decoración Artesanal de Temporada y Fin de Año','Adornos temáticos en foam, cartulina y papel crepé para celebraciones especiales y decoración del hogar.', 13500.00, 3,'/assets/creaciones/decoracion-navidena.jpg', TRUE, TRUE),
  (7, 1,'Piñata Artesanal Mariposa con Brillos (50 cm)','Hermosa piñata de 50 cm de alto con detalles en foam, flores en papel crepé y técnica con brillos.', 15500.00, 5,'/assets/creaciones/pinata-mariposa-2025.jpg', TRUE, TRUE),
  (8, 1,'Piñata Numérica Personalizada (Tema Carritos)','Piñata con el número del cumpleaños y personaje favorito (ej. carritos), reforzada y decorada a mano.', 13800.00, 5,'/assets/creaciones/pinata-numero-2-samuel.jpg', TRUE, TRUE),
  (9, 1,'Piñata Tambor Pequeña (25 cm — Técnica Churritos)','Piñata tambor de 25 cm de diámetro elaborada con técnica de churritos en papel crepé y detalles en foami.', 8500.00, 3,'/assets/creaciones/pinata-tambor-25cm.jpg', TRUE, TRUE),
  (10, 4,'Cajas para Decoración — Tema Intensamente','Cajas temáticas de Intensamente personalizadas con todos los personajes, incluyendo Vergüenza y Alegría.', 13500.00, 4,'/assets/creaciones/cajas-intensamente-verguenza.jpg', TRUE, TRUE),
  (11, 3,'Bolsitas y Cajitas para Confites en Foam Escarchado','Bolsitas y cajitas dulceras (como Conejo Bing o cualquier temática) decoradas con foam escarchado.', 1200.00, 3,'/assets/creaciones/bolsitas-confites-foam.jpg', TRUE, TRUE),
  (12, 4,'Set para Sesión de Fotos de Bebé (Gorrito, Corbatín y Topper)','Set completo en foam para sesión de fotos de meses o primer añito: gorrito, corbatín y cake topper.', 9500.00, 3,'/assets/creaciones/set-sesion-fotos-6-meses.jpg', TRUE, TRUE)
ON CONFLICT (id_producto) DO UPDATE SET
  id_categoria = EXCLUDED.id_categoria,
  nombre = EXCLUDED.nombre,
  descripcion = EXCLUDED.descripcion,
  precio_base_crc = EXCLUDED.precio_base_crc,
  tiempo_elaboracion_dias = EXCLUDED.tiempo_elaboracion_dias,
  imagen_url = EXCLUDED.imagen_url;

-- 7. PROVEEDORES DE COSTA RICA (2 Proveedores)
INSERT INTO proveedores (id_proveedor, nombre_comercial, cedula_juridica_fisica, telefono, email, activo) VALUES
  (1,'Distribuidora Papelera Central S.A.','3-101-654321','+506 2221-8090','ventas@papeleracentral.co.cr', TRUE),
  (2,'Suministros Artesanales El Taller CR','3-102-789456','+506 2253-4411','pedidos@eltallercr.com', TRUE)
ON CONFLICT (id_proveedor) DO NOTHING;

-- 8. INSUMOS DE INVENTARIO (5 Insumos obligatorios)
INSERT INTO insumos_inventario (id_insumo, id_proveedor, nombre_insumo, unidad_medida, stock_actual, stock_minimo, costo_unitario_crc) VALUES
  (1, 1,'Cartulina metalizada y opalina alto gramaje','pliego', 85.00, 20.00, 650.00),
  (2, 1,'Papel crepé italiano alta resistencia','pliego', 140.00, 30.00, 320.00),
  (3, 2,'Silicón en barra extra fuerte transparente','paquete', 18.00, 5.00, 2400.00),
  (4, 2,'Pinturas acrílicas profesionales (set colores primarios y pastel)','unidad', 32.00, 8.00, 1350.00),
  (5, 1,'Cartón presentación doble cara 3mm (75x100 cm)','lamina', 24.00, 6.00, 1950.00)
ON CONFLICT (id_insumo) DO NOTHING;

-- 9. HISTORIAL DE TIPO DE CAMBIO (1 Registro oficial BCCR)
INSERT INTO historial_tipo_cambio (id_tipo_cambio, fecha_consulta, compra_crc, venta_crc, fuente_api) VALUES
  (1,'2026-11-24', 508.50, 514.20,'BCCR')
ON CONFLICT (id_tipo_cambio) DO NOTHING;

-- 10. COTIZACIONES Y 2 PEDIDOS PERSONALIZADOS DE PRUEBA
INSERT INTO cotizaciones (id_cotizacion, id_usuario, id_producto, categoria_texto, titulo_pedido, especificaciones_personalizadas, respuesta_admin, fecha_evento, monto_estimado_crc, estado) VALUES
  (1, 3, 1,'Piñata','Piñata 3D Sirena Ariel & Topper Lucía','Piñata 3D temática Sirena Ariel en tonos turquesa y fucsia con el número 6 y nombre "Lucía".','¡Pedido aceptado con mucho gusto! Escríbeme por WhatsApp al 5714-7889 para coordinar el adelanto por SINPE.','2026-12-05', 20300.00,'aprobada'),
  (2, 3, 5,'Maqueta','Maqueta Universitaria Cuenca Hidrográfica','Maqueta universitaria de cuenca hidrográfica 80x60 cm con relieve topográfico y rotulación en español.','','2026-12-10', 18900.00,'pendiente')
ON CONFLICT (id_cotizacion) DO NOTHING;

INSERT INTO pedidos (id_pedido, id_usuario, id_cotizacion, id_tipo_cambio, fecha_entrega_comprometida, porcentaje_adelanto, estado_pedido, metodo_pago) VALUES
  (1, 3, 1, 1,'2026-12-04', 50.00,'en_produccion','sinpe_movil'),
  (2, 3, 2, 1,'2026-12-09', 60.00,'pendiente_adelanto','transferencia')
ON CONFLICT (id_pedido) DO NOTHING;

INSERT INTO detalle_pedidos (id_detalle_pedido, id_pedido, id_producto, cantidad, precio_unitario_crc, nota_personalizacion) VALUES
  (1, 1, 1, 1, 14500.00,'Temática Sirena Ariel, colores turquesa/fucsia, altura 75 cm.'),
  (2, 1, 2, 1, 5800.00,'Topper Shaker haciendo juego con leyenda: "Feliz Cumple Lucía - 6 años".'),
  (3, 2, 5, 1, 18900.00,'Maqueta cuenca hidrográfica con escala 1:500 y tarjeta de leyenda.')
ON CONFLICT (id_detalle_pedido) DO NOTHING;

-- 11. PUBLICACIONES REALES DE FACEBOOK CREACIONES YULI Y COMENTARIOS
INSERT INTO publicaciones (id_publicacion, id_usuario, titulo, categoria, cliente_referencia, precio_referencia_crc, descripcion, imagen, activa) VALUES
  (1, 1,'Hermosa Piñata Artesanal Mariposa (50 cm)','Piñata','Creaciones Yuli • Barranca, Puntarenas', 15500.00,'Hermosa piñata de 50 cm de alto con detalles en foam, flores en papel crepé y técnica con brillos. #YoLasCreoTúLasRevientas • Pedidos al 5714-7889.','/assets/creaciones/pinata-mariposa-2025.jpg', TRUE),
  (2, 1,'Cajas para Decoración — Tema Mario Bros','Decoración de fiesta','Pedido personalizado de cumpleaños', 12500.00,'Cajas para decoración tema Mario Bros confeccionadas completamente a mano para mesa principal y sesión de fotos. Creaciones Yuli • 5714-7889.','/assets/creaciones/cajas-mario-bros.jpg', TRUE),
  (3, 1,'Cajas para Decoración — Tema Intensamente (con Vergüenza)','Decoración de fiesta','Edición especial Intensamente', 13500.00,'Cajas para decoración tema Intensamente. Esta vez agregamos al personaje Vergüenza junto con el resto de emociones hechas con mucho amor.','/assets/creaciones/cajas-intensamente-verguenza.jpg', TRUE),
  (4, 1,'Piñata Cola de Sirena (50 cm) con Escamas en Foam','Piñata','Pedido entregado • Creaciones Yuli', 14500.00,'Piñata cola de sirena de 50 cm de alto, con detalles de escamas en foam escarchado y papel crepé. Somos Creaciones Yuli #YoLasCreoTúLasRevientas.','/assets/creaciones/pinata-cola-sirena-50cm.jpg', TRUE),
  (5, 1,'Piñata #2 Tema Carritos para el Pequeño Samuel','Piñata','Cumpleaños de Samuel (2 añitos)', 13800.00,'Piñata numérica del #2 con temática de carritos, elaborada a mano con detalles en foam y colores vibrantes para la fiesta de Samuel.','/assets/creaciones/pinata-numero-2-samuel.jpg', TRUE),
  (6, 1,'Set para Sesión de Fotos de 6 Meses (Gorrito, Corbatín y Topper)','Manualidad','Sesión de fotos de bebé', 9500.00,'Set personalizado para sesión de fotos de 6 meses: incluye gorrito, corbatín y cake topper hechos a mano en foam. Pedidos al 5714-7889.','/assets/creaciones/set-sesion-fotos-6-meses.jpg', TRUE),
  (7, 1,'Cake Toppers Artesanales en Foam','Toppers','Personalizados para queques', 5500.00,'Colección de cake toppers hechos a mano en foam con diferentes temáticas, colores y detalles brillantes para resaltar tu pastel.','/assets/creaciones/cake-toppers-foam.jpg', TRUE),
  (8, 1,'Centro de Mesa Aro Cola de Sirena','Decoración de fiesta','Mesa de invitados temática Sirena', 4200.00,'Centro de mesa aro cola de sirena con detalles en papel crepé. #CreacionesHechasConAmor • Para pedidos al 5714-7889.','/assets/creaciones/centro-mesa-cola-sirena.jpg', TRUE),
  (9, 1,'Bolsitas y Cajitas para Confites (Foam Escarchado & Conejo Bing)','Manualidad','Dulceros personalizados', 1200.00,'Bolsitas para confites decoradas con foam escarchado y cajitas temáticas como Conejo Bing, hechas a la medida de tu evento.','/assets/creaciones/cajita-confites-conejo-bing.jpg', TRUE),
  (10, 1,'Granja de 45 cm en Foam para Fondo de Cumpleaños','Manualidad','Fondo decorativo artesanal', 11500.00,'Granja de 45 cm de alto elaborada completamente en foam para fondo de decoración en cumpleaños infantiles.','/assets/creaciones/granja-45cm-foam.jpg', TRUE)
ON CONFLICT (id_publicacion) DO UPDATE SET
  titulo = EXCLUDED.titulo,
  categoria = EXCLUDED.categoria,
  cliente_referencia = EXCLUDED.cliente_referencia,
  precio_referencia_crc = EXCLUDED.precio_referencia_crc,
  descripcion = EXCLUDED.descripcion,
  imagen = EXCLUDED.imagen;

INSERT INTO comentarios_publicaciones (id_comentario, id_publicacion, id_usuario, autor, texto) VALUES
  (1, 1, 3,'Stephanie Jiménez','Hermoso trabajo, súper recomendada'),
  (2, 2, 2,'Valeria Solís','Las cajas de Mario Bros e Intensamente quedaron espectaculares para la mesa principal.')
ON CONFLICT (id_comentario) DO UPDATE SET
  autor = EXCLUDED.autor,
  texto = EXCLUDED.texto;

-- Sincronizar secuencias SERIAL de PostgreSQL después de insertar IDs explícitos
SELECT setval(pg_get_serial_sequence('roles','id_rol'), COALESCE((SELECT MAX(id_rol) FROM roles), 1));
SELECT setval(pg_get_serial_sequence('usuarios','id_usuario'), COALESCE((SELECT MAX(id_usuario) FROM usuarios), 1));
SELECT setval(pg_get_serial_sequence('consentimientos_legales','id_consentimiento'), COALESCE((SELECT MAX(id_consentimiento) FROM consentimientos_legales), 1));
SELECT setval(pg_get_serial_sequence('categorias','id_categoria'), COALESCE((SELECT MAX(id_categoria) FROM categorias), 1));
SELECT setval(pg_get_serial_sequence('productos','id_producto'), COALESCE((SELECT MAX(id_producto) FROM productos), 1));
SELECT setval(pg_get_serial_sequence('proveedores','id_proveedor'), COALESCE((SELECT MAX(id_proveedor) FROM proveedores), 1));
SELECT setval(pg_get_serial_sequence('insumos_inventario','id_insumo'), COALESCE((SELECT MAX(id_insumo) FROM insumos_inventario), 1));
SELECT setval(pg_get_serial_sequence('historial_tipo_cambio','id_tipo_cambio'), COALESCE((SELECT MAX(id_tipo_cambio) FROM historial_tipo_cambio), 1));
SELECT setval(pg_get_serial_sequence('cotizaciones','id_cotizacion'), COALESCE((SELECT MAX(id_cotizacion) FROM cotizaciones), 1));
SELECT setval(pg_get_serial_sequence('pedidos','id_pedido'), COALESCE((SELECT MAX(id_pedido) FROM pedidos), 1));
SELECT setval(pg_get_serial_sequence('detalle_pedidos','id_detalle_pedido'), COALESCE((SELECT MAX(id_detalle_pedido) FROM detalle_pedidos), 1));
SELECT setval(pg_get_serial_sequence('publicaciones','id_publicacion'), COALESCE((SELECT MAX(id_publicacion) FROM publicaciones), 1));
SELECT setval(pg_get_serial_sequence('comentarios_publicaciones','id_comentario'), COALESCE((SELECT MAX(id_comentario) FROM comentarios_publicaciones), 1));

-- =============================================================================
-- 12. DATOS INICIALES DEL SISTEMA DE GESTIÓN DE NEGOCIOS (ESTILO TREINTA)
-- =============================================================================

INSERT INTO gestion_sucursales (id_sucursal, nombre, tipo_negocio, moneda, telefono_whatsapp, direccion, horario, tienda_activa, tienda_slug, tienda_mensaje) VALUES
  (1,'Taller Principal — Creaciones Yuli','Piñatas, Decoración y Manualidades en Foam','CRC','+506 5714-7889','Barranca, Puntarenas, Costa Rica','Lunes a Sábado • 8:30 a.m. - 6:00 p.m.', TRUE,'creaciones-yuli-taller','¡Bienvenida/o al Catálogo Virtual de Creaciones Yuli! Yo las creo, tú las revientas. Elige tus piezas y envíanos tu pedido por WhatsApp.'),
  (2,'Punto de Venta Ferias & Eventos','Ventas de Temporada y Bazar Puntarenas','CRC','+506 5714-7889','Puntarenas, Costa Rica (Delivery disponible)','Sábados y Domingos • 9:00 a.m. - 5:00 p.m.', TRUE,'creaciones-yuli-ferias','Catálogo exprés para entregas rápidas en ferias y eventos del fin de semana.')
ON CONFLICT (id_sucursal) DO UPDATE SET
  direccion = EXCLUDED.direccion,
  tipo_negocio = EXCLUDED.tipo_negocio,
  tienda_mensaje = EXCLUDED.tienda_mensaje;

INSERT INTO gestion_productos_pos (id_producto_pos, id_sucursal, nombre, categoria, codigo_barras, precio_compra_crc, precio_venta_crc, stock_actual, stock_minimo, unidad_compra, unidad_venta, factor_conversion, variantes, receta_insumos, imagen_url, descripcion, publicado_tienda) VALUES
  (1, 1,'Piñata Cola de Sirena (50 cm)','Piñata','7441001000011', 5420.00, 14500.00, 6, 3,'unidad','unidad', 1,'[{"nombre":"Cola de Sirena Turquesa","stock":3},{"nombre":"Mariposa con Brillos","stock":3}]'::jsonb,'[{"id_insumo":2,"nombre_insumo":"Papel crepé italiano alta resistencia","cantidad":6,"unidad_medida":"pliego"},{"id_insumo":3,"nombre_insumo":"Silicón en barra extra fuerte transparente","cantidad":0.5,"unidad_medida":"paquete"},{"id_insumo":5,"nombre_insumo":"Cartón presentación doble cara 3mm (75x100 cm)","cantidad":1,"unidad_medida":"lamina"}]'::jsonb,'/assets/creaciones/pinata-cola-sirena-50cm.jpg','Piñata artesanal de 50 cm con escamas en foam escarchado y papel crepé.', TRUE),
  (2, 1,'Cake Toppers en Foam Personalizados','Toppers','7441001000028', 1800.00, 5500.00, 14, 5,'unidad','unidad', 1,'[{"nombre":"Temática Infantil","stock":8},{"nombre":"Cumpleaños Dorado / Brillos","stock":6}]'::jsonb,'[{"id_insumo":1,"nombre_insumo":"Cartulina metalizada y opalina alto gramaje","cantidad":2,"unidad_medida":"pliego"}]'::jsonb,'/assets/creaciones/cake-toppers-foam.jpg','Cake toppers hechos a mano en foam con capas y detalles brillantes.', TRUE),
  (3, 1,'Cajas para Decoración Temáticas','Decoración de fiesta','7441001000035', 4500.00, 12500.00, 4, 4,'pack','unidad', 4,'[{"nombre":"Tema Mario Bros","stock":2},{"nombre":"Tema Intensamente","stock":2}]'::jsonb,'[{"id_insumo":1,"nombre_insumo":"Cartulina metalizada y opalina alto gramaje","cantidad":4,"unidad_medida":"pliego"},{"id_insumo":5,"nombre_insumo":"Cartón presentación doble cara 3mm (75x100 cm)","cantidad":1,"unidad_medida":"lamina"}]'::jsonb,'/assets/creaciones/cajas-mario-bros.jpg','Cajas temáticas decoradas a mano para cumpleaños (Mario Bros, Intensamente y más).', TRUE),
  (4, 1,'Set Sesión de Fotos Bebé (Gorrito, Corbatín y Topper)','Manualidad','7441001000042', 3200.00, 9500.00, 5, 3,'unidad','unidad', 1,'[{"nombre":"6 Meses / Azul","stock":3},{"nombre":"1 Añito / Pastel","stock":2}]'::jsonb,'[{"id_insumo":1,"nombre_insumo":"Cartulina metalizada y opalina alto gramaje","cantidad":2,"unidad_medida":"pliego"}]'::jsonb,'/assets/creaciones/set-sesion-fotos-6-meses.jpg','Set artesanal en foam para sesión de fotos infantil.', TRUE),
  (5, 1,'Centro de Mesa Aro Cola de Sirena','Centros de mesa','7441001000059', 1500.00, 4200.00, 10, 4,'unidad','unidad', 1,'[{"nombre":"Sirena Pastel","stock":6},{"nombre":"Colores Fiesta","stock":4}]'::jsonb,'[{"id_insumo":2,"nombre_insumo":"Papel crepé italiano alta resistencia","cantidad":2,"unidad_medida":"pliego"}]'::jsonb,'/assets/creaciones/centro-mesa-cola-sirena.jpg','Centro de mesa aro cola de sirena con acabados en papel crepé.', TRUE),
  (6, 1,'Bolsitas y Cajitas para Confites en Foam','Manualidad','7441001000066', 450.00, 1200.00, 30, 10,'paquete','unidad', 12,'[{"nombre":"Foam Escarchado","stock":18},{"nombre":"Conejo Bing","stock":12}]'::jsonb,'[{"id_insumo":1,"nombre_insumo":"Cartulina metalizada y opalina alto gramaje","cantidad":1,"unidad_medida":"pliego"}]'::jsonb,'/assets/creaciones/bolsitas-confites-foam.jpg','Bolsitas y cajitas dulceras personalizadas para fiestas.', TRUE)
ON CONFLICT (id_producto_pos) DO UPDATE SET
  nombre = EXCLUDED.nombre,
  categoria = EXCLUDED.categoria,
  precio_compra_crc = EXCLUDED.precio_compra_crc,
  precio_venta_crc = EXCLUDED.precio_venta_crc,
  variantes = EXCLUDED.variantes,
  imagen_url = EXCLUDED.imagen_url,
  descripcion = EXCLUDED.descripcion;

INSERT INTO gestion_transacciones (id_transaccion, id_sucursal, tipo, categoria, concepto, cliente_nombre, cliente_telefono, id_proveedor, empleado_nombre, items, subtotal_crc, descuento_crc, impuesto_porcentaje, impuesto_crc, total_crc, monto_cobrado_crc, pagos_detalle, tipo_comprobante, numero_comprobante, notas, fecha_transaccion) VALUES
  (1, 1,'venta','Piñata','Venta POS — Piñata 3D Sirena + Cake Topper Lucía','Carlos Méndez Rojas','+506 8633-4455', NULL,'Yuliana Morales (Admin)','[{"id_producto_pos":1,"nombre":"Piñata 3D Temática Infantil (75 cm)","cantidad":1,"precio_unitario":14500},{"id_producto_pos":2,"nombre":"Cake Topper Shaker LED Personalizado","cantidad":1,"precio_unitario":5800}]'::jsonb, 20300.00, 0.00, 0.00, 0.00, 20300.00, 20300.00,'[{"metodo":"sinpe_movil","monto":12000},{"metodo":"efectivo","monto":8300}]'::jsonb,'recibo_interno','CY-00001','Pago combinado SINPE + Efectivo.', CURRENT_TIMESTAMP - INTERVAL'2 days'),
  (2, 1,'venta','Decoración de fiesta','Venta POS — Pack 6 Centros de Mesa Baby Shower','María Fernanda Araya','+506 8899-1122', NULL,'Valeria Solís (Colaboradora)','[{"id_producto_pos":3,"nombre":"Pack 6 Centros de Mesa Temáticos","cantidad":1,"precio_unitario":16800}]'::jsonb, 16800.00, 800.00, 13.00, 2080.00, 18080.00, 18080.00,'[{"metodo":"tarjeta","monto":18080}]'::jsonb,'factura_electronica','FE-506-00002','Cobro en datáfono con IVA 13%.', CURRENT_TIMESTAMP - INTERVAL'1 day'),
  (3, 1,'gasto','Mercancía e Insumos','Compra de papel crepé y cartulina metalizada', NULL, NULL, 1,'Yuliana Morales (Admin)','[]'::jsonb, 9800.00, 0.00, 0.00, 0.00, 9800.00, 9800.00,'[{"metodo":"transferencia","monto":9800}]'::jsonb,'recibo_interno','G-00001','Reposición semanal Distribuidora Papelera Central.', CURRENT_TIMESTAMP - INTERVAL'1 day'),
  (4, 1,'gasto','Transporte y Envíos','Mensajería entrega pedido Escazú', NULL, NULL, NULL,'Yuliana Morales (Admin)','[]'::jsonb, 2500.00, 0.00, 0.00, 0.00, 2500.00, 2500.00,'[{"metodo":"efectivo","monto":2500}]'::jsonb,'recibo_interno','G-00002','Gasto operativo de entrega.', CURRENT_TIMESTAMP)
ON CONFLICT (id_transaccion) DO NOTHING;

INSERT INTO gestion_deudas (id_deuda, id_sucursal, tipo, contraparte_nombre, contraparte_telefono, concepto, monto_total_crc, monto_abonado_crc, fecha_vencimiento, estado, historial_abonos) VALUES
  (1, 1,'por_cobrar','Carlos Méndez Rojas','+506 8633-4455','Saldo restante 50% Maqueta Universitaria Cuenca Hidrográfica', 18900.00, 9450.00, CURRENT_DATE + INTERVAL'5 days','parcial','[{"fecha":"2026-12-01","monto":9450,"metodo":"sinpe_movil","nota":"Adelanto inicial 50%"}]'::jsonb),
  (2, 1,'por_pagar','Distribuidora Papelera Central S.A.','+506 2221-8090','Factura crédito pliegos de cartulina espejo y cartón 3mm', 24500.00, 10000.00, CURRENT_DATE + INTERVAL'7 days','parcial','[{"fecha":"2026-11-30","monto":10000,"metodo":"transferencia","nota":"Primer abono"}]'::jsonb)
ON CONFLICT (id_deuda) DO NOTHING;

INSERT INTO gestion_cierres_caja (id_cierre, id_sucursal, responsable, monto_inicial_crc, esperado_efectivo_crc, esperado_sinpe_crc, esperado_transferencia_crc, esperado_tarjeta_crc, total_gastos_crc, efectivo_contado_crc, diferencia_crc, estado, observaciones, fecha_apertura, fecha_cierre) VALUES
  (1, 1,'Yuliana Morales (Admin)', 15000.00, 20800.00, 12000.00, 0.00, 18080.00, 12300.00, NULL, NULL,'abierta','Caja abierta del taller principal.', CURRENT_TIMESTAMP - INTERVAL'3 hours', NULL)
ON CONFLICT (id_cierre) DO NOTHING;

INSERT INTO gestion_empleados_permisos (id_empleado, id_sucursal, nombre, cargo, telefono, email, permisos, activo) VALUES
  (1, 1,'Valeria Solís','Colaboradora de Mostrador y Taller','+506 8722-3344','colaborador@creacionesyuli.cr','{"puede_vender_pos":true,"puede_ver_inventario":true,"puede_editar_inventario":true,"puede_ver_utilidades":false,"puede_gestionar_deudas":true,"puede_cerrar_caja":false,"puede_eliminar":false,"puede_ver_reportes":false}'::jsonb, TRUE),
  (2, 2,'Sofía Jiménez','Asistente de Ferias y Ventas','+506 8844-9900','sofia.ferias@creacionesyuli.cr','{"puede_vender_pos":true,"puede_ver_inventario":true,"puede_editar_inventario":false,"puede_ver_utilidades":false,"puede_gestionar_deudas":false,"puede_cerrar_caja":false,"puede_eliminar":false,"puede_ver_reportes":false}'::jsonb, TRUE)
ON CONFLICT (id_empleado) DO NOTHING;

INSERT INTO gestion_clientes_crm (id_cliente_crm, id_sucursal, nombre, telefono, email, notas) VALUES
  (1, 1,'Carlos Méndez Rojas','+506 8633-4455','cliente@correo.cr','Cliente frecuente de piñatas 3D y maquetas universitarias.'),
  (2, 1,'María Fernanda Araya','+506 8899-1122','mafe.araya@correo.cr','Prefiere tonos pastel y entregas en Escazú.')
ON CONFLICT (id_cliente_crm) DO NOTHING;

SELECT setval(pg_get_serial_sequence('gestion_sucursales','id_sucursal'), COALESCE((SELECT MAX(id_sucursal) FROM gestion_sucursales), 1));
SELECT setval(pg_get_serial_sequence('gestion_productos_pos','id_producto_pos'), COALESCE((SELECT MAX(id_producto_pos) FROM gestion_productos_pos), 1));
SELECT setval(pg_get_serial_sequence('gestion_transacciones','id_transaccion'), COALESCE((SELECT MAX(id_transaccion) FROM gestion_transacciones), 1));
SELECT setval(pg_get_serial_sequence('gestion_deudas','id_deuda'), COALESCE((SELECT MAX(id_deuda) FROM gestion_deudas), 1));
SELECT setval(pg_get_serial_sequence('gestion_cierres_caja','id_cierre'), COALESCE((SELECT MAX(id_cierre) FROM gestion_cierres_caja), 1));
SELECT setval(pg_get_serial_sequence('gestion_empleados_permisos','id_empleado'), COALESCE((SELECT MAX(id_empleado) FROM gestion_empleados_permisos), 1));
SELECT setval(pg_get_serial_sequence('gestion_clientes_crm','id_cliente_crm'), COALESCE((SELECT MAX(id_cliente_crm) FROM gestion_clientes_crm), 1));
