# Flujos de Trabajo n8n — Creaciones Yuli

Esta carpeta contiene las dependencias locales reales de **n8n** (`n8n@1.123.104`) y los **3 flujos de trabajo oficiales** diseñados para el proyecto **Creaciones Yuli**, integrados con el backend local (`http://localhost:4000`), las APIs del Ministerio de Hacienda de Costa Rica y los agentes de IA del taller (incluida **Molly** y el **Estudio Fotográfico IA**).

## Flujos incluidos en `workflows/`

1. **`01_estudio_fotografico_ia_y_publicacion.json`** — *Estudio Fotográfico IA + Publicación Automática y Hacienda CR*
   - Recibe una foto real nueva y la ficha de la artesanía por Webhook (`POST /webhook/creaciones-yuli/nueva-publicacion-ia`).
   - Consulta el tipo de cambio oficial del dólar en `https://api.hacienda.go.cr/indicadores/tc/dolar` y calcula el equivalente en USD.
   - Inicia sesión con cookie `HttpOnly` en el backend y envía la foto al **Estudio Fotográfico IA** (`POST /api/ia/estudio-imagenes/previsualizar`) con modelo neuronal `medium` y auditoría automática de calidad visual.
   - Si la portada IA se genera y audita correctamente, publica automáticamente en `/api/publicaciones` guardando la portada IA para espectadores, la foto real original para el detalle y las especificaciones completas.

2. **`02_seguimiento_diario_molly_stock_y_pedidos.json`** — *Seguimiento Diario con Molly (Stock Crítico y Pedidos Pendientes)*
   - Se ejecuta automáticamente de lunes a sábado a las **8:00 a.m.**
   - Autentica la sesión de Administradora con cookie `HttpOnly` y consulta en paralelo `/api/inventario` y `/api/pedidos`.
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
# Instalar dependencias locales de n8n
npm --prefix n8n install

# Verificar versión de n8n instalada
npm --prefix n8n run version

# Importar los 3 flujos en la instancia local de n8n
npm --prefix n8n run import:workflows

# Listar los flujos registrados en la base de datos local de n8n
npm --prefix n8n run list:workflows

# Iniciar la interfaz visual de n8n en http://localhost:5678
npm --prefix n8n start
```
