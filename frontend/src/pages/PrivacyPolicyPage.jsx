import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BuntingGarland from '../components/BuntingGarland';
import Footer from '../components/Footer';

const SECCIONES_PRIVACIDAD = [
  { id: 'responsable', label: '1. Responsable' },
  { id: 'datos-recolectados', label: '2. Qué datos recolectamos' },
  { id: 'como-usamos', label: '3. Cómo usamos tus datos' },
  { id: 'consentimiento', label: '4. Consentimiento informado' },
  { id: 'ia-externos', label: '5. Molly, IA y terceros' },
  { id: 'seguridad', label: '6. Seguridad y resguardo' },
  { id: 'conservacion', label: '7. Plazos de conservación' },
  { id: 'derechos-arco', label: '8. Derechos ARCO' },
  { id: 'menores', label: '9. Protección de menores' },
  { id: 'contacto-privacidad', label: '10. Vigencia y contacto' }
];

export default function PrivacyPolicyPage() {
  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Protección de Datos Personales • Ley N.º 8968 de la República de Costa Rica" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        {/* Encabezado */}
        <header className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-6 sm:p-10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold">
              <span className="material-symbols-outlined text-sm">shield_person</span>
              <span>Versión v2.0-2026 • Ley N.º 8968 (Costa Rica)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold">
              <span className="material-symbols-outlined text-sm">lock</span>
              <span>Transparencia Total y Derechos ARCO</span>
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl text-on-surface mb-0">
            Política de Privacidad y Uso de Datos de los Usuarios
          </h1>

          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed mb-0">
            En <strong>Creaciones Yuli</strong> respetamos tu privacidad y protegemos tu información personal conforme a la <strong>Ley N.º 8968</strong> (Ley de Protección de la Persona frente al Tratamiento de sus Datos Personales) y su Reglamento (Decreto Ejecutivo N.º 37554-JP). Aquí te explicamos con detalle qué datos recolectamos, exactamente cómo los utilizamos, cómo los protegemos y de qué manera puedes controlarlos en todo momento.
          </p>

          <nav aria-label="Índice de privacidad" className="pt-2 flex flex-wrap gap-2">
            {SECCIONES_PRIVACIDAD.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant/60 hover:border-primary hover:text-primary text-xs font-semibold text-on-surface-variant transition-colors"
              >
                {sec.label}
              </a>
            ))}
          </nav>
        </header>

        {/* Contenido Detallado */}
        <article className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-6 sm:p-10 shadow-sm space-y-8 text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
          <section id="responsable" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              1. Responsable del Tratamiento de Datos
            </h2>
            <p className="mb-0">
              La responsable de la base de datos de clientes y pedidos es <strong>Creaciones Yuli</strong>, taller artesanal ubicado en <strong>Barranca, Puntarenas, Costa Rica</strong>. Para cualquier consulta relacionada con la protección de tus datos personales puedes comunicarte al correo oficial <strong>yuli.rv@hotmail.com</strong> o vía WhatsApp al <strong>+506 5714-7889</strong>.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="datos-recolectados" className="space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              2. Categorías de Datos Personales que Recolectamos
            </h2>
            <p className="mb-0">
              Aplicamos el principio de <strong>minimización de datos</strong>: solicitamos únicamente la información indispensable para brindarte un servicio artesanal personalizado, seguro y puntual.
            </p>

            <div className="overflow-x-auto rounded-2xl border border-outline-variant">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-surface-container-low text-on-surface">
                  <tr>
                    <th className="p-3.5 font-bold border-b border-outline-variant">Categoría</th>
                    <th className="p-3.5 font-bold border-b border-outline-variant">Datos específicos</th>
                    <th className="p-3.5 font-bold border-b border-outline-variant">Finalidad principal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  <tr>
                    <td className="p-3.5 font-bold text-on-surface">Identificación y contacto</td>
                    <td className="p-3.5">Nombre completo, correo electrónico y número de teléfono o WhatsApp.</td>
                    <td className="p-3.5">Crear tu cuenta, autenticarte y coordinar cotizaciones y entregas.</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-bold text-on-surface">Credenciales y cumplimiento legal</td>
                    <td className="p-3.5">Contraseña cifrada (nunca en texto visible), fecha de aceptación de políticas y huella anónima de auditoría.</td>
                    <td className="p-3.5">Proteger el acceso a tu perfil y acreditar tu consentimiento informado (Ley N.º 8968).</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-bold text-on-surface">Detalles de cotizaciones y pedidos</td>
                    <td className="p-3.5">Categoría, temática, colores, medidas, fecha del evento, presupuesto estimado y fotografías de referencia.</td>
                    <td className="p-3.5">Estimar materiales, cotizar con precisión y elaborar tu creación a medida.</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-bold text-on-surface">Interacción en muro y chat con Molly</td>
                    <td className="p-3.5">Comentarios voluntarios en publicaciones y mensajes intercambiados con la mascota Molly.</td>
                    <td className="p-3.5">Mostrar tus comentarios en la comunidad y conservar el hilo de tu conversación con Molly.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-2xl bg-primary-fixed/40 border border-primary/30 text-xs sm:text-sm">
              <strong className="text-on-surface">Datos que NUNCA solicitamos ni almacenamos:</strong> Creaciones Yuli no recolecta números de tarjetas de crédito o débito, códigos CVV, contraseñas bancarias ni datos sensibles (estado de salud, afiliación política, religión, origen étnico o datos biométricos).
            </div>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="como-usamos" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              3. Cómo y Para Qué Utilizamos tu Información
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Gestión de pedidos personalizados:</strong> Analizar lo que solicitas, comprobar la disponibilidad de materiales en el taller, calcular el presupuesto y programar tu fecha de entrega.
              </li>
              <li>
                <strong>Comunicación directa de servicio:</strong> Informarte dentro de la plataforma cuando tu pedido es aceptado o requiere ajustes, y habilitar el enlace directo a nuestro WhatsApp oficial para coordinar adelantos por SINPE Móvil y retiro o entrega.
              </li>
              <li>
                <strong>Atención mediante nuestra mascota Molly:</strong> Responder dudas sobre horarios, tipos de creaciones, anticipación recomendada y pagos, recordando el contexto reciente de tu charla para que no tengas que repetir tu consulta.
              </li>
              <li>
                <strong>Control administrativo y contable:</strong> Emitir recibos internos, llevar el registro de ventas, adelantos y saldos, y cumplir obligaciones fiscales vigentes en Costa Rica.
              </li>
              <li>
                <strong>Seguridad de la plataforma:</strong> Prevenir accesos no autorizados, proteger la integridad de los pedidos y evitar abusos o envíos automatizados masivos.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="consentimiento" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              4. Consentimiento Informado y Prohibición de Venta de Datos
            </h2>
            <p className="mb-0">
              El tratamiento de tus datos personales se basa en tu <strong>consentimiento libre, expreso e informado</strong>, otorgado mediante casillas desmarcadas por defecto al crear tu cuenta. Cada aceptación queda registrada con la versión de la política vigente y la fecha correspondiente.
            </p>
            <p className="mb-0">
              Tus datos <strong>no son objeto de venta, alquiler, intercambio ni transferencia comercial</strong> a bases de datos de mercadeo de terceros. Solo acceden a ellos las personas autorizadas dentro del taller de Creaciones Yuli en la medida estrictamente necesaria para atender tu pedido.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="ia-externos" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              5. Terceros, Inteligencia Artificial (DeepSeek) y APIs Externas
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Proveedor de Inteligencia Artificial (DeepSeek API):</strong> Se utiliza únicamente para procesar las consultas hacia <strong>Molly</strong> y las herramientas internas del taller. Antes de enviar cualquier mensaje al proveedor externo, aplicamos <strong>minimización automática de datos personales</strong> (ocultando correos personales, teléfonos de 8 dígitos, cédulas y tarjetas) y nunca compartimos contraseñas ni credenciales.
              </li>
              <li>
                <strong>API Pública del Ministerio de Hacienda de Costa Rica (api.hacienda.go.cr):</strong> Al registrarte, si consultas tu cédula de forma voluntaria, enviamos únicamente el número de identificación a Hacienda para obtener tu nombre oficial y evitar errores de digitación. También consultamos el indicador público del <strong>tipo de cambio oficial del dólar</strong> sin transmitir ningún dato personal del usuario.
              </li>
              <li>
                <strong>Estudio Fotográfico IA (procesamiento local):</strong> Las portadas con fondo de marca sobre fotografías de productos del taller se procesan localmente en nuestro servidor sin enviar imágenes a plataformas externas.
              </li>
              <li>
                <strong>Servicios externos voluntarios (WhatsApp / Facebook):</strong> Si decides abrir un enlace hacia WhatsApp o visitar nuestra página oficial de Facebook, la interacción dentro de dichas aplicaciones se regirá por sus respectivas políticas de privacidad.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="seguridad" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              6. Medidas de Seguridad y Resguardo de la Información
            </h2>
            <p className="mb-0">
              Implementamos controles técnicos y organizativos razonables para resguardar tus datos frente a pérdida, uso indebido o acceso no autorizado:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>Cifrado irreversible de contraseñas (bcrypt) desde el momento de su creación o cambio.</li>
              <li>Credenciales de sesión guardadas exclusivamente en <strong>cookies HttpOnly</strong> firmadas (<code>cy_auth_token</code>), nunca en almacenamiento local del navegador, con expiración controlada de 8 horas.</li>
              <li>Aislamiento estricto por rol: cada cliente únicamente puede ver sus propios pedidos y cotizaciones; nunca tiene visibilidad sobre solicitudes, teléfonos ni correos de otros usuarios.</li>
              <li>Validación de tipo y tamaño de archivos en fotografías subidas y límites de frecuencia contra usos abusivos.</li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="conservacion" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              7. Plazos de Conservación de los Datos
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Cuenta de usuario y preferencias:</strong> Se conservan mientras tu cuenta permanezca activa o hasta que solicites su eliminación.
              </li>
              <li>
                <strong>Historial de pedidos, facturas y recibos:</strong> Se conservan durante el plazo legal mínimo exigido por la normativa tributaria y contable de Costa Rica (<strong>5 años</strong>), tras lo cual pueden anonimizarse de manera irreversible.
              </li>
              <li>
                <strong>Conversaciones con Molly:</strong> Se mantienen para tu comodidad al navegar, pero puedes eliminarlas inmediatamente pulsando <strong>Nueva charla / Reiniciar</strong> dentro del chat.
              </li>
              <li>
                <strong>Preferencias visuales (modo oscuro, tamaño de letra y accesibilidad):</strong> Se guardan únicamente en tu propio navegador para recordar tu configuración de lectura.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="derechos-arco" className="space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              8. Tus Derechos ARCO y Cómo Ejercerlos
            </h2>
            <p className="mb-0">
              Conforme a la <strong>Ley N.º 8968</strong>, eres titular absoluto de tus datos personales y puedes ejercer en cualquier momento y de forma gratuita los siguientes derechos:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70">
                <strong className="text-primary text-sm block mb-1">Acceso</strong>
                <p className="text-xs mb-0">
                  Consultar qué datos personales tuyos están registrados en Creaciones Yuli, su origen y las finalidades para las que se utilizan.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70">
                <strong className="text-primary text-sm block mb-1">Rectificación</strong>
                <p className="text-xs mb-0">
                  Corregir o actualizar en cualquier momento tu nombre, correo, teléfono o contraseña directamente desde la sección <strong>Mi Perfil</strong>.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70">
                <strong className="text-secondary text-sm block mb-1">Cancelación / Eliminación</strong>
                <p className="text-xs mb-0">
                  Solicitar el borrado o anonimización de tu cuenta desde <strong>Mi Perfil</strong> cuando ya no desees utilizar la plataforma (respetando los plazos legales de comprobantes contables).
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70">
                <strong className="text-secondary text-sm block mb-1">Oposición y Revocación</strong>
                <p className="text-xs mb-0">
                  Oponerte a usos opcionales (como publicación de fotografías de tu pedido en el portafolio o comunicaciones informativas) y revocar tu consentimiento sin efecto retroactivo.
                </p>
              </div>
            </div>
            <p className="mb-0">
              Toda solicitud ARCO será atendida en un plazo máximo de <strong>5 días hábiles</strong> desde su recepción. Asimismo, si consideras que tus derechos no han sido respetados, tienes derecho a acudir ante la <strong>Agencia de Protección de Datos de los Habitantes (PRODHAB)</strong> de Costa Rica.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="menores" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              9. Protección de Datos de Personas Menores de Edad
            </h2>
            <p className="mb-0">
              El registro de cuentas y la contratación de pedidos están dirigidos a personas mayores de 18 años o acompañadas por su madre, padre o representante legal. Cuando un cliente adulto proporciona el nombre de pila o la edad de un niño o niña para personalizar una piñata, cake topper o centro de mesa, dicha información se utiliza exclusivamente para confeccionar la pieza solicitada y no se crea ningún perfil sobre menores de edad.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="contacto-privacidad" className="space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              10. Vigencia, Actualizaciones y Contacto de Privacidad
            </h2>
            <p className="mb-0">
              Esta Política de Privacidad corresponde a la versión <strong>v2.0-2026</strong>. En caso de cambios sustanciales en la forma en que tratamos los datos personales, publicaremos la nueva versión de forma visible en esta misma dirección antes de su entrada en vigor.
            </p>

            <div className="p-5 rounded-2xl bg-secondary-fixed/40 border border-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-xs sm:text-sm">
                <strong className="text-on-surface block">
                  Atención de Privacidad y Derechos ARCO — Creaciones Yuli
                </strong>
                <p className="mb-0">
                  Correo: <strong>yuli.rv@hotmail.com</strong> • WhatsApp: <strong>+506 5714-7889</strong>
                </p>
                <p className="mb-0">Barranca, Puntarenas, Costa Rica</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/perfil"
                  className="px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-bold hover:bg-[#A3125B] transition-colors"
                >
                  Ejercer Derechos ARCO en Mi Perfil
                </Link>
                <Link
                  to="/terminos"
                  className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
                >
                  Leer Términos y Condiciones
                </Link>
              </div>
            </div>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}
