import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BuntingGarland from '../components/BuntingGarland';
import Footer from '../components/Footer';

const SECCIONES_TERMINOS = [
  { id: 'aceptacion', label: '1. Objeto y aceptación' },
  { id: 'cuenta', label: '2. Registro y seguridad' },
  { id: 'uso-datos', label: '3. Uso de datos de usuarios' },
  { id: 'cotizaciones-pagos', label: '4. Cotizaciones y pagos' },
  { id: 'tiempos-entregas', label: '5. Tiempos y entregas' },
  { id: 'cambios-garantia', label: '6. Cambios y cancelaciones' },
  { id: 'asistentes-ia', label: '7. Molly y asistentes inteligentes' },
  { id: 'conducta', label: '8. Conducta y comentarios' },
  { id: 'propiedad', label: '9. Propiedad intelectual' },
  { id: 'disponibilidad', label: '10. Disponibilidad y fuerza mayor' },
  { id: 'modificaciones', label: '11. Modificaciones' },
  { id: 'legislacion', label: '12. Legislación y contacto' }
];

export default function TermsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Condiciones de Uso del Servicio Artesanal • Creaciones Yuli, Barranca, Puntarenas" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        {/* Encabezado Principal */}
        <header className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-6 sm:p-10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold">
              <span className="material-symbols-outlined text-sm">gavel</span>
              <span>Versión v2.0-2026 • Vigente en Costa Rica</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold">
              <span className="material-symbols-outlined text-sm">verified_user</span>
              <span>Ley N.º 7472 y Ley N.º 8968</span>
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl text-on-surface mb-0">
            Términos y Condiciones de Uso — Creaciones Yuli
          </h1>

          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed mb-0">
            Te damos la bienvenida a la plataforma oficial de <strong>Creaciones Yuli</strong> («Yo las creo, tú las revientas • Hecho con amor»), taller artesanal ubicado en <strong>Barranca, Puntarenas, Costa Rica</strong>. Este documento establece de manera clara y transparente las reglas de uso de nuestro sitio web, las condiciones para cotizar y encargar creaciones personalizadas y la forma en que se utilizan los datos proporcionados por los usuarios.
          </p>

          <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70 text-xs text-on-surface-variant flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong className="text-on-surface">Canales oficiales de atención:</strong> WhatsApp{' '}
              <strong>5714-7889</strong> • Correo <strong>yuli.rv@hotmail.com</strong> • Horario: Lunes a Viernes de 8:30 a.m. a 6:30 p.m. y Sábados de 9:00 a.m. a 3:00 p.m.
            </div>
            <Link
              to="/privacidad"
              className="px-4 py-1.5 rounded-full bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
            >
              Ver Política de Privacidad completa
            </Link>
          </div>

          {/* Índice de navegación rápida */}
          <nav aria-label="Índice de cláusulas" className="pt-2 flex flex-wrap gap-2">
            {SECCIONES_TERMINOS.map((sec) => (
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

        {/* Cuerpo de Cláusulas */}
        <article className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-6 sm:p-10 shadow-sm space-y-8 text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
          <section id="aceptacion" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              1. Objeto de la Plataforma y Aceptación de los Términos
            </h2>
            <p className="mb-0">
              La plataforma web de <strong>Creaciones Yuli</strong> permite a visitantes y clientes registrados explorar el catálogo de trabajos realizados (piñatas tradicionales, numéricas y 3D, cake toppers en foam escarchado, centros de mesa, cajitas y bolsitas dulceras, arreglos de graduación, ramos de rosas eternas, lazos artesanales, faroles, decoraciones con globos, maquetas y trifoliares escolares), interactuar con la mascota orientadora <strong>Molly</strong>, comentar publicaciones y enviar solicitudes de cotización personalizada con fotografías de referencia.
            </p>
            <p className="mb-0">
              Al navegar en el sitio, crear una cuenta o marcar la casilla de aceptación expresa durante el registro, declaras haber leído, comprendido y aceptado estos Términos y Condiciones, así como nuestra{' '}
              <Link to="/privacidad" className="text-primary font-bold underline">
                Política de Privacidad y Protección de Datos
              </Link>
              . Si no estás de acuerdo con alguna disposición, te solicitamos abstenerte de registrar una cuenta o enviar solicitudes.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="cuenta" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              2. Registro de Cuenta, Veracidad y Seguridad de Credenciales
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Requisitos de registro:</strong> Para crear una cuenta de usuario debes ser mayor de 18 años (o contar con autorización y supervisión de tu padre, madre o representante legal) y proporcionar información veraz, actualizada y verificable (nombre completo, correo electrónico y teléfono de contacto).
              </li>
              <li>
                <strong>Custodia de la contraseña:</strong> Tu cuenta es personal e intransferible. Eres responsable de mantener la confidencialidad de tu contraseña y de todas las solicitudes o comentarios realizados desde tu sesión. Si sospechas de un acceso no autorizado, debes cambiar tu contraseña desde <strong>Mi Perfil</strong> o avisarnos de inmediato al WhatsApp <strong>5714-7889</strong>.
              </li>
              <li>
                <strong>Separación de perfiles:</strong> La plataforma opera con acceso estrictamente diferenciado entre cuentas de Clientes y herramientas internas de Administración. Cualquier intento de acceder sin autorización a paneles administrativos o datos ajenos faculta la suspensión inmediata de la cuenta.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="uso-datos" className="space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              3. Cómo se Usarán los Datos de los Usuarios en Creaciones Yuli
            </h2>
            <p className="mb-0">
              En estricto apego a la <strong>Ley N.º 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales</strong>, Creaciones Yuli utiliza la información de sus usuarios exclusivamente para fines legítimos, transparentes y directamente vinculados con el servicio artesanal contratado:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70 space-y-1">
                <strong className="text-on-surface text-sm block">
                  Nombre completo, correo y teléfono
                </strong>
                <p className="text-xs mb-0">
                  Se emplean para identificar tu cuenta, enviar avisos sobre el estado de tus cotizaciones, coordinar detalles finales por WhatsApp al aprobar un pedido y entregar comprobantes de tu orden.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70 space-y-1">
                <strong className="text-on-surface text-sm block">
                  Fotos de referencia y especificaciones
                </strong>
                <p className="text-xs mb-0">
                  Las imágenes, colores, medidas, temáticas y nombres para personalizar (por ejemplo, el nombre y edad del cumpleañero) se utilizan únicamente para cotizar, planificar materiales y confeccionar tu pieza.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70 space-y-1">
                <strong className="text-on-surface text-sm block">
                  Comentarios en el muro de trabajos
                </strong>
                <p className="text-xs mb-0">
                  Los comentarios que decidas escribir en las publicaciones del taller se muestran públicamente junto a tu nombre de perfil para enriquecer la comunidad; puedes solicitar su corrección o retiro cuando gustes.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/70 space-y-1">
                <strong className="text-on-surface text-sm block">
                  Historial de chat con Molly
                </strong>
                <p className="text-xs mb-0">
                  Los mensajes enviados a la mascota Molly se guardan únicamente para conservar la continuidad de tu conversación al recargar o navegar la página. Puedes borrar tu charla en cualquier momento con el botón <strong>Nueva charla</strong>.
                </p>
              </div>
            </div>
            <p className="mb-0">
              <strong>Compromiso de no comercialización:</strong> Creaciones Yuli <strong>nunca vende, alquila ni cede</strong> listas de usuarios, teléfonos, correos electrónicos ni fotografías privadas a terceros con fines publicitarios. Para conocer los plazos de conservación, medidas de seguridad y el ejercicio de tus derechos <strong>ARCO</strong> (Acceso, Rectificación, Cancelación y Oposición), consulta nuestra{' '}
              <Link to="/privacidad" className="text-primary font-bold underline">
                Política de Privacidad
              </Link>
              .
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="cotizaciones-pagos" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              4. Proceso de Cotización, Precios, Anticipos y Pagos
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Precios de referencia y cotización formal:</strong> Los montos visibles en el catálogo y en el muro son referenciales en colones costarricenses (<strong>₡</strong>). El precio final depende del tamaño, nivel de detalle, materiales especiales y complejidad de la personalización solicitada.
              </li>
              <li>
                <strong>Vigencia de la cotización:</strong> Toda cotización emitida por la Administradora tiene una vigencia de <strong>7 días calendario</strong>, sujeta a disponibilidad de agenda y variación extraordinaria en el costo de materiales.
              </li>
              <li>
                <strong>Adelanto obligatorio del 50%:</strong> Debido a que cada creación se elabora desde cero y de forma personalizada, el pedido se considera formalmente reservado únicamente al recibir un <strong>adelanto mínimo del 50%</strong> mediante SINPE Móvil, transferencia bancaria o efectivo.
              </li>
              <li>
                <strong>Cancelación del saldo:</strong> El 50% restante se cancela contra entrega de la creación terminada en la fecha acordada. No se entregan pedidos con saldos pendientes salvo acuerdo expreso por escrito con la Administradora.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="tiempos-entregas" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              5. Tiempos de Elaboración, Pedidos Urgentes y Entregas
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Anticipación recomendada:</strong> Se recomienda realizar solicitudes con <strong>5 a 10 días calendario de anticipación</strong> (y hasta 15 días en temporadas altas como Navidad, graduaciones, Día del Niño o ferias científicas) para garantizar secado adecuado y acabados de calidad.
              </li>
              <li>
                <strong>Pedidos con urgencia:</strong> Si solicitas una pieza con menor plazo al recomendado, la Administradora evaluará la carga actual del taller y podrá informarte un ajuste por elaboración prioritaria antes de que confirmes el adelanto.
              </li>
              <li>
                <strong>Retiro y entregas:</strong> Las piezas pueden retirarse directamente en nuestro taller en <strong>Barranca, Puntarenas</strong> dentro del horario hábil, o mediante entrega coordinada (el costo de mensajería o transporte externo, cuando aplique, corre por cuenta del cliente y se informa previamente).
              </li>
              <li>
                <strong>Revisión al recibir:</strong> Te invitamos a verificar el estado, nombre y detalles de tu creación al momento de retirarla o recibirla. Una vez entregada en óptimas condiciones, el cuidado durante el traslado y almacenamiento posterior corresponde al cliente.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="cambios-garantia" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              6. Modificaciones, Cancelaciones y Garantía Artesanal
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Cambios en el diseño:</strong> Puedes solicitar ajustes de colores, leyenda o detalles adicionales <strong>antes</strong> de que tu pedido pase al estado <em>«En Producción»</em>. Si el cambio implica materiales extra o mayor tamaño, se recalculará el monto y se te comunicará para aprobación.
              </li>
              <li>
                <strong>Cancelaciones por parte del cliente:</strong> Si cancelas antes de que se hayan comprado materiales específicos o iniciado el armado, podremos coordinar la devolución o acreditación del adelanto para un próximo pedido. Una vez iniciada la fabricación personalizada o adquiridos insumos exclusivos, el adelanto del 50% cubre los materiales y horas invertidas y no es reembolsable.
              </li>
              <li>
                <strong>Acabado 100% hecho a mano:</strong> Cada piñata, topper, centro de mesa o maqueta es elaborada artesanalmente sin moldes industriales en serie; por ello pueden existir ligeras variaciones naturales en tonalidades de papel crepé, textura o trazos respecto a fotografías de referencia, lo cual es parte del valor único de la artesanía.
              </li>
              <li>
                <strong>Garantía de calidad:</strong> Si al recibir tu pedido existiera un error atribuible al taller (por ejemplo, una falta ortográfica en el nombre proporcionado correctamente o un desperfecto estructural previo a la entrega), Creaciones Yuli lo corregirá sin costo adicional antes del evento o acordará una solución justa conforme a la <strong>Ley N.º 7472</strong>.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="asistentes-ia" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              7. Alcance y Límites de la Inteligencia Artificial (Molly y Herramientas de Apoyo)
            </h2>
            <p className="mb-0">
              La plataforma incorpora a <strong>Molly</strong> (chatbot orientador) y herramientas inteligentes de apoyo interno para la Administradora. Su uso está sujeto a los siguientes <strong>límites obligatorios</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>
                <strong>Carácter informativo y sin compromiso contractual automático:</strong> Las respuestas de Molly orientan sobre el catálogo, tiempos y políticas, pero no sustituyen la confirmación humana de precios, disponibilidad ni fechas de entrega por parte de la Administradora.
              </li>
              <li>
                <strong>Restricción de privacidad por rol:</strong> Con usuarios y clientes, Molly está limitada exclusivamente a publicidad y asesoría de la página y tiene estrictamente prohibido revelar datos privados, finanzas, inventario interno o pedidos de terceros.
              </li>
              <li>
                <strong>No constituye asesoría profesional vinculante:</strong> Ninguna salida generada por IA equivale a dictamen legal, contable, tributario o médico oficial; toda decisión relevante pasa por revisión humana.
              </li>
              <li>
                <strong>Transparencia en imágenes de portada:</strong> Las portadas con fondo de marca generadas por el Estudio Fotográfico IA sirven para una visualización uniforme en el catálogo; al ingresar a cada publicación se muestra siempre primero la fotografía real original del trabajo artesanal.
              </li>
            </ul>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="conducta" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              8. Uso Aceptable, Normas de Conducta y Responsabilidades
            </h2>
            <p className="mb-0">
              Al participar en la plataforma te comprometes a utilizarla de manera respetuosa y lícita. Queda prohibido:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mb-0">
              <li>Publicar comentarios ofensivos, difamatorios, discriminatorios, publicidad no autorizada o enlaces maliciosos en el muro de trabajos.</li>
              <li>Subir fotografías que vulneren derechos de terceros, contengan contenido inapropiado o excedan los formatos permitidos (JPEG, PNG o WebP hasta 2 MB).</li>
              <li>Intentar alterar el funcionamiento de la plataforma, enviar instrucciones malintencionadas al chat de Molly o suplantar la identidad de otra persona.</li>
            </ul>
            <p className="mb-0">
              Creaciones Yuli se reserva el derecho de moderar o retirar comentarios que incumplan estas normas y de restringir cuentas en caso de uso abusivo reiterado.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="propiedad" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              9. Propiedad Intelectual y Portafolio Fotográfico
            </h2>
            <p className="mb-0">
              El nombre comercial <strong>Creaciones Yuli</strong>, el logotipo oficial, la ilustración de nuestra mascota <strong>Molly</strong>, los textos originales y las fotografías producidas por el taller son propiedad de Creaciones Yuli y no pueden ser reutilizados comercialmente por terceros sin autorización escrita.
            </p>
            <p className="mb-0">
              Las creaciones inspiradas en personajes animados, deportes o temáticas específicas se realizan de manera artesanal y personalizada por encargo individual del cliente para eventos privados. Con respecto a fotografías de piezas terminadas para nuestro portafolio, si prefieres que una creación que incluya el nombre completo de una persona o menor no se publique en redes ni en el muro, puedes indicarlo en las notas de tu pedido y respetaremos tu preferencia.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="disponibilidad" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              10. Disponibilidad del Sitio y Causas de Fuerza Mayor
            </h2>
            <p className="mb-0">
              Procuramos mantener la plataforma disponible de forma continua; no obstante, pueden presentarse interrupciones breves por mantenimiento, mejoras técnicas o fallos de conectividad externos. En caso de eventos de fuerza mayor (emergencias climáticas, interrupciones eléctricas prolongadas o desabastecimiento imprevisto de materias primas) que afecten un pedido en curso, nos comunicaremos contigo de inmediato para ofrecer reprogramación, sustitución equivalente de materiales o devolución del adelanto si la entrega ya no resultara oportuna para tu evento.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="modificaciones" className="space-y-2.5 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              11. Actualizaciones de estos Términos
            </h2>
            <p className="mb-0">
              Creaciones Yuli podrá actualizar estos Términos y Condiciones para reflejar mejoras en los servicios, nuevos métodos de pago o cambios legales vigentes en Costa Rica. Toda actualización indicará su número de versión en la parte superior de esta página y no afectará retroactivamente pedidos que ya cuenten con adelanto confirmado bajo condiciones anteriores.
            </p>
          </section>

          <hr className="border-outline-variant/60" />

          <section id="legislacion" className="space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-on-surface mb-1">
              12. Legislación Aplicable y Canales Oficiales de Contacto
            </h2>
            <p className="mb-0">
              Estos Términos y Condiciones se rigen por las leyes de la <strong>República de Costa Rica</strong>, en particular la <strong>Ley N.º 7472</strong> (Promoción de la Competencia y Defensa Efectiva del Consumidor) y la <strong>Ley N.º 8968</strong> (Protección de la Persona frente al Tratamiento de sus Datos Personales). Ante cualquier consulta, reclamo o solicitud, priorizaremos siempre el diálogo directo y una solución pronta y cordial.
            </p>

            <div className="p-5 rounded-2xl bg-primary-fixed/45 border border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-xs sm:text-sm">
                <strong className="text-on-surface block">Creaciones Yuli — Taller Artesanal</strong>
                <p className="mb-0">Barranca, Puntarenas, Costa Rica</p>
                <p className="mb-0">
                  WhatsApp: <strong>+506 5714-7889</strong> • Correo: <strong>yuli.rv@hotmail.com</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/privacidad"
                  className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
                >
                  Política de Privacidad
                </Link>
                <Link
                  to="/perfil"
                  className="px-4 py-2 rounded-full bg-secondary text-on-secondary text-xs font-bold hover:bg-[#A3125B] transition-colors"
                >
                  Gestionar mis datos (Perfil)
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
