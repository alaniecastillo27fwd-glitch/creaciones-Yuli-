# Marco de Gobernanza de Datos — Creaciones Yuli (Ley N.º 8968 de Costa Rica)

## 1. Propósito y Marco Normativo
Este documento define las políticas, controles técnicos, roles y procedimientos que rigen el ciclo de vida de los datos personales y operativos en la plataforma **Creaciones Yuli** (Barranca, Puntarenas, Costa Rica), en cumplimiento estricto de:

- **Ley N.º 8968:** Ley de Protección de la Persona frente al Tratamiento de sus Datos Personales (Costa Rica).
- **Decreto Ejecutivo N.º 37554-JP:** Reglamento a la Ley N.º 8968 y supervisión ante la **PRODHAB**.
- **Art. 109 del Código de Normas y Procedimientos Tributarios (Ley N.º 4755):** obligación de conservación de respaldos comerciales y contables durante 5 años.

---

## 2. Gobierno, Roles y Separación de Permisos (RBAC)

| Rol | Alcance sobre datos | Restricciones de gobernanza |
|---|---|---|
| **Administrador (Dueña del taller)** | Gestión integral de catálogo, pedidos, cotizaciones, inventario, auditoría y seguimiento operativo con Molly. | Cuenta única protegida contra auto-eliminación accidental (`en_revision` hasta transferir administración). |
| **Colaborador** | Apoyo operativo de taller (pedidos, catálogo, cotizador, contenido multimedia y atención al cliente). | Sin acceso a auditoría de consentimientos ni a eliminación de registros legales. |
| **Cliente** | Gestión de su propio perfil, pedidos/cotizaciones, comentarios, exportación de sus datos y solicitud de supresión ARCO. | Molly opera en modo comercial/publicidad con bloqueo estricto de datos privados o financieros internos. |
| **Auditor** | Acceso estrictamente de **solo lectura** (`/auditor`, `GET /api/auth/audit`) sobre consentimientos, solicitudes ARCO y bitácora IA. | Sin permisos de escritura sobre usuarios, pedidos ni inventario. |

---

## 3. Clasificación de Datos e Inventario en Base de Datos

| Categoría | Tablas / Campos | Clasificación | Medida de protección | Conservación |
|---|---|---|---|---|
| **Identidad y acceso** | `usuarios` (`nombre_completo`, `email`, `telefono`, `password_hash`) | Confidencial (PII) | Hash `bcrypt`, sesión exclusiva en cookie `HttpOnly` (`cy_auth_token`), `SameSite=Lax`, sin credenciales en `localStorage`. | Mientras la cuenta esté activa; anonimización irreversible al solicitar baja ARCO. |
| **Consentimientos legales** | `consentimientos_legales` (`version_politica`, `finalidad_tratamiento`, `aceptado`, `ip_hash_auditoria`) | Restringido / Auditoría | IP hasheada con `HMAC-SHA256` no reversible; trazabilidad por versión de política. | Conservado como respaldo probatorio ante PRODHAB (marcado `aceptado: false` al revocar/eliminar). |
| **Solicitudes ARCO** | `solicitudes_eliminacion` (`motivo_solicitud`, `estado_solicitud`, `fecha_resolucion`, `resolucion_observacion`) | Restringido / Auditoría | Persistencia obligatoria en transacción atómica PostgreSQL y emisión de radicado `ARCO-<id>`. | Conservado como evidencia legal de atención oportuna (Ley N.º 8968). |
| **Operación comercial** | `pedidos`, `detalle_pedidos`, `cotizaciones`, `facturas_gastos` | Confidencial / Tributario | Acceso controlado por rol y propietario del pedido. | **5 años** (Art. 109 CNPT CR), desvinculados de PII tras la anonimización del usuario. |
| **Interacción con IA** | `mensajes_chat_molly`, `bitacora_agentes_ia` | Interno / Minimizado | Minimización previa de PII (`aiPrivacyService.js`) y filtro contra inyección de prompts antes de llamar a DeepSeek. | `mensajes_chat_molly` se eliminan de inmediato al procesar baja ARCO; bitácora almacena solo metadatos sin PII. |
| **Catálogo público** | `publicaciones`, `productos`, `categorias`, `comentarios_publicacion` | Público | Al eliminar cuenta, los comentarios se desvinculan (`autor: 'Usuario Anonimizado'`, `id_usuario: null`). | Permanente mientras la publicación esté activa. |

---

## 4. Terceros, APIs Externas y Límites de Inteligencia Artificial

1. **DeepSeek API (Agentes IA y Molly):** Antes de enviar cualquier consulta se ejecuta `minimizarDatosPersonales()` en `backend/services/aiPrivacyService.js` para enmascarar correos, teléfonos, cédulas y direcciones. Las respuestas de IA son orientativas y no constituyen contratos ni asesoría legal/tributaria vinculante.
2. **API Pública del Ministerio de Hacienda de Costa Rica:**
   - Consulta de nombre por cédula (`https://api.hacienda.go.cr/fe/ae`) únicamente bajo acción explícita del usuario durante el registro.
   - Consulta de tipo de cambio oficial del dólar (`https://api.hacienda.go.cr/indicadores/tc/dolar`) sin envío de datos personales.
3. **Estudio Fotográfico IA (`estudio_imagenes`):** Ejecutado localmente en el servidor (`@imgly/background-removal-node` + `sharp`) sobre fotos de artesanías del taller; no envía datos personales de clientes a terceros. Al abrir cada publicación, el espectador siempre visualiza primero la foto real original.
4. **Cookies Técnicas:** Se emplean únicamente cookies técnicas (`cy_auth_token` `HttpOnly` para autenticación y `cy_privacy_notice` para recordar la lectura del aviso de privacidad). No se utilizan cookies de seguimiento publicitario.

---

## 5. Derechos ARCO Implementados

| Derecho | Mecanismo en Creaciones Yuli | Endpoints / Pantallas |
|---|---|---|
| **Acceso y Portabilidad** | Visualización de perfil, historial de consentimientos vigentes/revocados y descarga completa en formato JSON (`mis-datos-creaciones-yuli.json`). | `GET /api/auth/my-data`, `/perfil` (`ProfileDeleteAccountPage.jsx`) |
| **Rectificación** | Actualización directa de nombre, correo, teléfono y contraseña (requiere contraseña actual para cambios sensibles). | `PUT /api/auth/profile`, `/perfil` |
| **Cancelación / Supresión (Derecho al Olvido)** | Triple confirmación de identidad (correo exacto + contraseña actual validada con `bcrypt` + frase literal `ELIMINAR MI CUENTA`), transacción atómica de eliminación/anonimización, explicación explícita de lo conservado por ley, registro en BD y notificación oficial con comprobante descargable `.txt`. | `POST /api/auth/delete-request`, `GET /api/auth/delete-request/mine`, `/perfil` |
| **Oposición / Auditoría** | Revocación de consentimientos al ejercer baja ARCO, política de transparencia en `/privacidad` y `/terminos`, y fiscalización solo lectura para el rol `Auditor`. | `/privacidad`, `/terminos`, `/auditor`, `GET /api/auth/audit` |

---

## 6. Cumplimiento de Criterios Obligatorios (Rúbrica Ley N.º 8968)

- **#78 Política de privacidad en el sitio:** `/privacidad` (`PrivacyPolicyPage.jsx`) cubre datos recolectados, finalidades, terceros (IA/APIs), medidas de protección y conservación.
- **#79 Términos y condiciones:** `/terminos` (`TermsPage.jsx`) cubre reglas de uso, responsabilidades, uso aceptable y límites explícitos de la IA.
- **#80 Opción en el perfil para solicitar eliminación:** `/perfil` (`ProfileDeleteAccountPage.jsx`).
- **#81 Confirmación de identidad previa:** triple validación en frontend, backend (`authController.js`) y Vercel (`frontend/api/auth/delete-request.js`).
- **#82 Eliminación o anonimización conservando solo lo exigido por ley con explicación:** eliminación de chat Molly + anonimización irreversible de perfil y comentarios + conservación explicada de 5 años (Art. 109 CNPT) y constancia PRODHAB (Ley N.º 8968).
- **#83 Notificación al usuario al finalizar y registro en BD:** inserción en `solicitudes_eliminacion`, registro `[NOTIFICACIÓN ARCO LEY 8968]`, tarjeta de Notificación Oficial con radicado `ARCO-<id>` y descarga de comprobante `.txt`.
