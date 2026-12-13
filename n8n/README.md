# Flujos de Trabajo n8n — Creaciones Yuli

Esta carpeta contiene las dependencias locales de **n8n** y los **3 flujos de trabajo oficiales** diseñados para el proyecto **Creaciones Yuli**, integrados con el backend local (`http://localhost:4000`), las APIs del Ministerio de Hacienda de Costa Rica y los agentes de IA del taller (incluida **Molly**).

## Flujos incluidos en `workflows/`

1. **`01_lector_facturas_insumos_hacienda.json`** — *Lector Automático de Facturas de Insumos + Hacienda CR*
   - Recibe una factura XML o correo por Webhook (`POST /webhook/creaciones-yuli/factura-insumos`).
   - Consulta el tipo de cambio oficial del dólar en `https://api.hacienda.go.cr/indicadores/tc/dolar`.
   - Inicia sesión con cookie `HttpOnly` en el backend y envía la factura al **Lector de Facturas de Insumos** (`/api/ia/agentes/lector_facturas/consultar`) para registrar el comprobante automáticamente en `facturas_gastos`.
   - Bifurca en confirmación `200 OK` o revisión manual `422`.

2. **`02_seguimiento_diario_molly_stock_y_pedidos.json`** — *Seguimiento Diario con Molly (Stock Crítico y Pedidos Pendientes)*
   - Se ejecuta automáticamente de lunes a sábado a las **8:00 a.m.**
   - Consulta en paralelo `/api/inventario` y `/api/pedidos` del backend.
   - Si detecta insumos con stock cercano/debajo del mínimo o cotizaciones pendientes del adelanto del 50%, consulta a **Molly en Modo Administradora** (`POST /api/ia/molly`) para redactar el reporte diario accionable dirigido a Yulieth.

3. **`03_cotizacion_y_publicidad_automatica_por_pedido.json`** — *Cotización a Medida (2 Personas) + Campaña de Temporada IA*
   - Recibe una solicitud de pedido por Webhook (`POST /webhook/creaciones-yuli/nuevo-pedido`).
   - Valida la cédula del cliente en `https://api.hacienda.go.cr/fe/ae`.
   - Ejecuta en paralelo dos agentes del proyecto:
     - **Cotizador Inteligente a Medida** (`/api/ia/agentes/cotizador_medida/consultar`) con materiales reales y capacidad de 2 personas.
     - **Generador de Contenido Multimedia** (`/api/ia/agentes/generador_contenido/consultar`) para preparar copy, guion corto, hashtags y propuesta visual de esa temática.
   - Consolida y devuelve el paquete listo para aprobación de la dueña.

## Comandos

```powershell
# Importar los 3 flujos en la instancia local de n8n
npm --prefix n8n run import:workflows

# Iniciar la interfaz visual de n8n en http://localhost:5678
npm --prefix n8n start
```
