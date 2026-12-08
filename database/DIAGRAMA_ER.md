# Diagrama Entidad-Relación (ER) — Creaciones Yuli

Modelo relacional completo de las **26 tablas** definidas en [01_schema_postgres.sql](./01_schema_postgres.sql) (PostgreSQL, normalizado hasta Tercera Forma Normal — 3FN).

## Diagrama Entidad-Relación Completo

```mermaid
erDiagram
    roles {
        INT id_rol PK
        VARCHAR nombre UK
        VARCHAR descripcion
        TIMESTAMP created_at
    }

    usuarios {
        INT id_usuario PK
        VARCHAR nombre_completo
        VARCHAR email UK
        VARCHAR telefono
        VARCHAR password_hash
        BOOLEAN activo
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    usuario_roles {
        INT id_usuario PK,FK
        INT id_rol PK,FK
        TIMESTAMP created_at
    }

    consentimientos_legales {
        INT id_consentimiento PK
        INT id_usuario FK
        VARCHAR version_politica
        VARCHAR finalidad_tratamiento
        BOOLEAN aceptado
        CHAR ip_hash_auditoria
        TIMESTAMP created_at
    }

    solicitudes_eliminacion {
        INT id_solicitud PK
        INT id_usuario FK
        TEXT motivo_solicitud
        VARCHAR estado_solicitud
        TIMESTAMP fecha_resolucion
        VARCHAR resolucion_observacion
        TIMESTAMP created_at
    }

    bitacora_agentes_ia {
        BIGINT id_bitacora PK
        INT id_usuario FK
        VARCHAR nombre_agente
        VARCHAR accion_ejecutada
        CHAR hash_contexto_anonimo
        INT tokens_consumidos
        INT tiempo_respuesta_ms
        VARCHAR estado_ejecucion
        TIMESTAMP created_at
    }

    mensajes_chat_molly {
        BIGINT id_mensaje PK
        INT id_usuario FK
        VARCHAR sesion_chat
        VARCHAR emisor
        TEXT contenido
        TIMESTAMP created_at
    }

    categorias {
        INT id_categoria PK
        VARCHAR nombre UK
        VARCHAR descripcion
        BOOLEAN activa
        TIMESTAMP created_at
    }

    productos {
        INT id_producto PK
        INT id_categoria FK
        VARCHAR nombre
        TEXT descripcion
        DECIMAL precio_base_crc
        SMALLINT tiempo_elaboracion_dias
        VARCHAR imagen_url
        BOOLEAN personalizable
        BOOLEAN disponible
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    cotizaciones {
        INT id_cotizacion PK
        INT id_usuario FK
        INT id_producto FK
        VARCHAR categoria_texto
        VARCHAR titulo_pedido
        TEXT especificaciones_personalizadas
        JSONB fotos_referencia
        TEXT respuesta_admin
        DATE fecha_evento
        DECIMAL monto_estimado_crc
        VARCHAR estado
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    pedidos {
        INT id_pedido PK
        INT id_usuario FK
        INT id_cotizacion FK,UK
        INT id_tipo_cambio FK
        DATE fecha_entrega_comprometida
        DECIMAL porcentaje_adelanto
        VARCHAR estado_pedido
        VARCHAR metodo_pago
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    detalle_pedidos {
        INT id_detalle_pedido PK
        INT id_pedido FK
        INT id_producto FK
        SMALLINT cantidad
        DECIMAL precio_unitario_crc
        VARCHAR nota_personalizacion
        TIMESTAMP created_at
    }

    publicaciones {
        INT id_publicacion PK
        INT id_usuario FK
        VARCHAR titulo
        VARCHAR categoria
        VARCHAR cliente_referencia
        DECIMAL precio_referencia_crc
        TEXT descripcion
        TEXT imagen
        VARCHAR facebook_post_id UK
        TEXT facebook_permalink
        BOOLEAN activa
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    comentarios_publicaciones {
        INT id_comentario PK
        INT id_publicacion FK
        INT id_usuario FK
        VARCHAR autor
        TEXT texto
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    proveedores {
        INT id_proveedor PK
        VARCHAR nombre_comercial
        VARCHAR cedula_juridica_fisica UK
        VARCHAR telefono
        VARCHAR email
        BOOLEAN activo
        TIMESTAMP created_at
    }

    insumos_inventario {
        INT id_insumo PK
        INT id_proveedor FK
        VARCHAR nombre_insumo
        VARCHAR unidad_medida
        DECIMAL stock_actual
        DECIMAL stock_minimo
        DECIMAL costo_unitario_crc
        TIMESTAMP updated_at
    }

    historial_tipo_cambio {
        INT id_tipo_cambio PK
        DATE fecha_consulta UK
        DECIMAL compra_crc
        DECIMAL venta_crc
        VARCHAR fuente_api
        TIMESTAMP created_at
    }

    facturas_gastos {
        INT id_factura_gasto PK
        INT id_proveedor FK
        INT id_tipo_cambio FK
        VARCHAR numero_comprobante UK
        DATE fecha_emision
        VARCHAR moneda_original
        DECIMAL monto_neto
        DECIMAL monto_impuesto
        VARCHAR concepto_gasto
        TIMESTAMP created_at
    }

    gestion_sucursales {
        INT id_sucursal PK
        VARCHAR nombre
        VARCHAR tipo_negocio
        VARCHAR moneda
        VARCHAR telefono_whatsapp
        VARCHAR direccion
        VARCHAR horario
        BOOLEAN tienda_activa
        VARCHAR tienda_slug UK
        TEXT tienda_mensaje
        BOOLEAN activa
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    gestion_productos_pos {
        INT id_producto_pos PK
        INT id_sucursal FK
        VARCHAR nombre
        VARCHAR categoria
        VARCHAR codigo_barras
        DECIMAL precio_compra_crc
        DECIMAL precio_venta_crc
        DECIMAL stock_actual
        DECIMAL stock_minimo
        VARCHAR unidad_compra
        VARCHAR unidad_venta
        DECIMAL factor_conversion
        JSONB variantes
        JSONB receta_insumos
        TEXT imagen_url
        TEXT descripcion
        BOOLEAN publicado_tienda
        BOOLEAN activo
    }

    gestion_transacciones {
        INT id_transaccion PK
        INT id_sucursal FK
        INT id_proveedor FK
        VARCHAR tipo
        VARCHAR categoria
        VARCHAR concepto
        VARCHAR cliente_nombre
        VARCHAR cliente_telefono
        VARCHAR empleado_nombre
        JSONB items
        DECIMAL subtotal_crc
        DECIMAL descuento_crc
        DECIMAL impuesto_porcentaje
        DECIMAL impuesto_crc
        DECIMAL total_crc
        DECIMAL monto_cobrado_crc
        JSONB pagos_detalle
        VARCHAR tipo_comprobante
        VARCHAR numero_comprobante
        TIMESTAMP fecha_transaccion
    }

    gestion_deudas {
        INT id_deuda PK
        INT id_sucursal FK
        VARCHAR tipo
        VARCHAR contraparte_nombre
        VARCHAR contraparte_telefono
        VARCHAR concepto
        DECIMAL monto_total_crc
        DECIMAL monto_abonado_crc
        DATE fecha_vencimiento
        VARCHAR estado
        JSONB historial_abonos
    }

    gestion_cierres_caja {
        INT id_cierre PK
        INT id_sucursal FK
        VARCHAR responsable
        DECIMAL monto_inicial_crc
        DECIMAL esperado_efectivo_crc
        DECIMAL esperado_sinpe_crc
        DECIMAL esperado_transferencia_crc
        DECIMAL esperado_tarjeta_crc
        DECIMAL total_gastos_crc
        DECIMAL efectivo_contado_crc
        DECIMAL diferencia_crc
        VARCHAR estado
        TIMESTAMP fecha_apertura
        TIMESTAMP fecha_cierre
    }

    gestion_empleados_permisos {
        INT id_empleado PK
        INT id_sucursal FK
        VARCHAR nombre
        VARCHAR cargo
        VARCHAR telefono
        VARCHAR email
        JSONB permisos
        BOOLEAN activo
    }

    gestion_clientes_crm {
        INT id_cliente_crm PK
        INT id_sucursal FK
        VARCHAR nombre
        VARCHAR telefono
        VARCHAR email
        TEXT notas
        BOOLEAN activo
    }

    facebook_sync_config {
        INT id_config PK
        VARCHAR page_id
        VARCHAR page_name
        VARCHAR page_url
        TEXT access_token
        TEXT app_secret
        VARCHAR webhook_verify_token
        BOOLEAN auto_sync_activo
        INT intervalo_minutos
        TIMESTAMP ultima_sincronizacion
        VARCHAR ultimo_estado
        INT total_importadas
    }

    usuarios ||--o{ usuario_roles : "tiene asignados"
    roles ||--o{ usuario_roles : "se asigna en"
    usuarios ||--o{ consentimientos_legales : "otorga"
    usuarios ||--o{ solicitudes_eliminacion : "presenta"
    usuarios |o--o{ bitacora_agentes_ia : "genera eventos"
    usuarios |o--o{ mensajes_chat_molly : "conversa con Molly"

    categorias ||--o{ productos : "clasifica"
    usuarios ||--o{ cotizaciones : "solicita"
    productos |o--o{ cotizaciones : "sirve de base"
    usuarios ||--o{ pedidos : "realiza"
    cotizaciones |o--o| pedidos : "origina 1 a 1"
    historial_tipo_cambio |o--o{ pedidos : "referencia cambio"
    pedidos ||--o{ detalle_pedidos : "contiene lineas"
    productos ||--o{ detalle_pedidos : "incluido en"

    usuarios ||--o{ publicaciones : "publica"
    publicaciones ||--o{ comentarios_publicaciones : "recibe"
    usuarios |o--o{ comentarios_publicaciones : "escribe"

    proveedores ||--o{ insumos_inventario : "abastece"
    proveedores ||--o{ facturas_gastos : "emite"
    historial_tipo_cambio ||--o{ facturas_gastos : "valoriza"

    gestion_sucursales ||--o{ gestion_productos_pos : "ofrece"
    gestion_sucursales ||--o{ gestion_transacciones : "registra"
    proveedores |o--o{ gestion_transacciones : "asociado a gasto"
    gestion_sucursales ||--o{ gestion_deudas : "controla"
    gestion_sucursales ||--o{ gestion_cierres_caja : "arquea"
    gestion_sucursales ||--o{ gestion_empleados_permisos : "administra"
    gestion_sucursales ||--o{ gestion_clientes_crm : "registra"
```
