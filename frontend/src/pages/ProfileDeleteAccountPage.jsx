import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BuntingGarland from '../components/BuntingGarland';
import Footer from '../components/Footer';
import Button from '../components/Button';
import FeedbackBanner from '../components/FeedbackBanner';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function ProfileDeleteAccountPage() {
  const navigate = useNavigate();
  const { usuario, rol, refrescarPerfil, actualizarPerfil, solicitarEliminacionCuenta, logout } =
    useAuth();

  const [nombreCompleto, setNombreCompleto] = useState(usuario?.nombre_completo || '');
  const [email, setEmail] = useState(usuario?.email || '');
  const [telefono, setTelefono] = useState(usuario?.telefono || '');
  const [passwordActualPerfil, setPasswordActualPerfil] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [cargandoPerfil, setCargandoPerfil] = useState(true);
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);

  const [motivo, setMotivo] = useState('');
  const [emailConfirmacion, setEmailConfirmacion] = useState('');
  const [passwordConfirmacion, setPasswordConfirmacion] = useState('');
  const [fraseConfirmacion, setFraseConfirmacion] = useState('');
  const [aceptaEfectosLegales, setAceptaEfectosLegales] = useState(false);
  const [enviandoEliminacion, setEnviandoEliminacion] = useState(false);
  const [notificacionFinal, setNotificacionFinal] = useState(null);
  const [cuentaCerradaDefinitiva, setCuentaCerradaDefinitiva] = useState(false);
  const [misSolicitudes, setMisSolicitudes] = useState([]);
  const [misConsentimientos, setMisConsentimientos] = useState([]);
  const [exportandoDatos, setExportandoDatos] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Carga los datos más recientes directamente desde el servidor al entrar a Mi Perfil
  useEffect(() => {
    let activo = true;
    setCargandoPerfil(true);
    refrescarPerfil()
      .then((perfilActual) => {
        if (!activo || !perfilActual) return;
        setNombreCompleto(perfilActual.nombre_completo || '');
        setEmail(perfilActual.email || '');
        setTelefono(perfilActual.telefono || '');
      })
      .catch(() => {
        // Mantiene los datos actuales si hay fallo temporal de conexión
      })
      .finally(() => {
        if (activo) setCargandoPerfil(false);
      });

    api
      .get('/auth/delete-request/mine')
      .then((res) => {
        if (activo && Array.isArray(res.data?.data)) {
          setMisSolicitudes(res.data.data);
        }
      })
      .catch(() => {});

    api
      .get('/auth/my-data')
      .then((res) => {
        if (activo && Array.isArray(res.data?.data?.consentimientos_informados)) {
          setMisConsentimientos(res.data.data.consentimientos_informados);
        }
      })
      .catch(() => {});

    return () => {
      activo = false;
    };
  }, [refrescarPerfil]);

  useEffect(() => {
    if (usuario) {
      setNombreCompleto(usuario.nombre_completo || '');
      setEmail(usuario.email || '');
      setTelefono(usuario.telefono || '');
    }
  }, [usuario]);

  const hayCambiosPerfil =
    nombreCompleto.trim() !== (usuario?.nombre_completo || '').trim() ||
    email.trim().toLowerCase() !== (usuario?.email || '').trim().toLowerCase() ||
    telefono.trim() !== (usuario?.telefono || '').trim() ||
    nuevaPassword.trim().length > 0;

  const handleExportarMisDatos = async () => {
    setExportandoDatos(true);
    setFeedback(null);
    try {
      const res = await api.get('/auth/my-data');
      const payload = res.data?.data || {
        marco_legal: 'Ley N.º 8968 CR',
        perfil: {
          nombre_completo: usuario?.nombre_completo,
          email: usuario?.email,
          telefono: usuario?.telefono || null,
          rol
        },
        consentimientos_informados: misConsentimientos,
        solicitudes_arco: misSolicitudes
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mis-datos-creaciones-yuli-${usuario?.id_usuario || 'cuenta'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setFeedback({
        tipo: 'exito',
        titulo: 'Copia de datos personales generada (Derecho de Acceso)',
        mensaje:
          'Descargaste tu archivo JSON con tus datos de perfil, consentimientos informados, historial y política de conservación conforme al Art. 7 de la Ley N.º 8968.'
      });
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo exportar tu información',
        mensaje:
          error.response?.data?.mensaje ||
          'No se pudo obtener tu reporte de datos personales en este momento.'
      });
    } finally {
      setExportandoDatos(false);
    }
  };

  const handleGuardarPerfil = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!nombreCompleto.trim() || nombreCompleto.trim().length < 3) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Nombre inválido',
        mensaje: 'El nombre completo debe tener al menos 3 caracteres.'
      });
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Correo inválido',
        mensaje: 'Ingresa un correo electrónico válido.'
      });
      return;
    }

    if (nuevaPassword.trim() && !passwordActualPerfil) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Confirma tu contraseña actual',
        mensaje: 'Para cambiar tu contraseña debes ingresar primero tu contraseña actual.'
      });
      return;
    }

    if (!hayCambiosPerfil) {
      setFeedback({
        tipo: 'info',
        titulo: 'Sin cambios pendientes',
        mensaje: 'Tu información personal ya está actualizada con esos datos.'
      });
      return;
    }

    setGuardandoPerfil(true);
    try {
      const actualizado = await actualizarPerfil({
        nombre_completo: nombreCompleto.trim(),
        email: email.trim().toLowerCase(),
        telefono: telefono.trim(),
        password_actual: passwordActualPerfil,
        nueva_password: nuevaPassword.trim()
      });

      if (actualizado) {
        setNombreCompleto(actualizado.nombre_completo || '');
        setEmail(actualizado.email || '');
        setTelefono(actualizado.telefono || '');
      }

      setPasswordActualPerfil('');
      setNuevaPassword('');
      setFeedback({
        tipo: 'exito',
        titulo: 'Información personal actualizada',
        mensaje:
          'Tus cambios fueron guardados de forma permanente y ya se reflejan en toda la página.'
      });
    } catch (error) {
      const errores = error.response?.data?.errores;
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudieron guardar los cambios',
        mensaje: Array.isArray(errores)
          ? errores.join(' • ')
          : error.response?.data?.mensaje ||
            error.message ||
            'No se pudo conectar con el servidor. Verifica e inténtalo de nuevo.'
      });
    } finally {
      setGuardandoPerfil(false);
    }
  };

  const handleSolicitarEliminacion = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (
      !emailConfirmacion.trim() ||
      emailConfirmacion.trim().toLowerCase() !== String(usuario?.email || '').toLowerCase()
    ) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Confirmación de identidad requerida',
        mensaje:
          'Escribe exactamente el correo electrónico de tu cuenta para verificar tu identidad antes de procesar la solicitud.'
      });
      return;
    }

    if (!passwordConfirmacion) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Reconfirma tu contraseña por seguridad',
        mensaje:
          'Debes ingresar tu contraseña actual para confirmar tu identidad (Ley N.º 8968).'
      });
      return;
    }

    if (fraseConfirmacion.trim().toUpperCase() !== 'ELIMINAR MI CUENTA') {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Frase de confirmación incompleta',
        mensaje: 'Escribe exactamente "ELIMINAR MI CUENTA" para confirmar el proceso.'
      });
      return;
    }

    if (!aceptaEfectosLegales) {
      setFeedback({
        tipo: 'aviso',
        titulo: 'Confirmación pendiente',
        mensaje:
          'Marca la casilla indicando que comprendes qué datos se eliminan/anonimizan y cuáles se conservan únicamente por ley.'
      });
      return;
    }

    setEnviandoEliminacion(true);
    try {
      const res = await solicitarEliminacionCuenta({
        email_confirmacion: emailConfirmacion.trim(),
        password_actual: passwordConfirmacion,
        confirmacion_identidad: fraseConfirmacion.trim(),
        motivo_solicitud: motivo
      });
      setNotificacionFinal(res?.notificacion || null);
      setCuentaCerradaDefinitiva(Boolean(res?.cuenta_cerrada));
      if (res?.data) {
        setMisSolicitudes((prev) => [res.data, ...prev]);
      }
      setPasswordConfirmacion('');
      setFraseConfirmacion('');
      setFeedback({
        tipo: 'exito',
        titulo: res?.cuenta_cerrada
          ? 'Cuenta eliminada/anonimizada y notificación emitida'
          : 'Solicitud ARCO registrada en la base de datos',
        mensaje:
          res?.mensaje ||
          'Tu solicitud de eliminación fue procesada y registrada conforme a la Ley N.º 8968.'
      });
    } catch (error) {
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo procesar la solicitud',
        mensaje: error.response?.data?.mensaje || 'Verifica tu identidad e intenta nuevamente.'
      });
    } finally {
      setEnviandoEliminacion(false);
    }
  };

  const descargarComprobanteARCO = () => {
    if (!notificacionFinal) return;
    const lineas = [
      'CREACIONES YULI — CONSTANCIA OFICIAL DE GOBERNANZA DE DATOS (LEY N.º 8968 CR)',
      '========================================================================',
      `Radicado BD: ${notificacionFinal.radicado}`,
      `Estado: ${notificacionFinal.estado}`,
      `Correo notificado: ${notificacionFinal.correo_notificado}`,
      `Fecha y hora: ${notificacionFinal.fecha_notificacion}`,
      '',
      `Resumen: ${notificacionFinal.resumen}`,
      '',
      'DATOS ELIMINADOS:',
      ...(notificacionFinal.datos_eliminados || []).map((d) => `- ${d}`),
      '',
      'DATOS ANONIMIZADOS:',
      ...(notificacionFinal.datos_anonimizados || []).map((d) => `- ${d}`),
      '',
      'DATOS CONSERVADOS ÚNICAMENTE POR OBLIGACIÓN LEGAL Y MOTIVO:',
      ...(notificacionFinal.datos_conservados_por_ley || []).map(
        (d) => `- ${d.dato} | Motivo legal: ${d.motivo_legal}`
      ),
      '',
      'Contacto de privacidad: yuli.rv@hotmail.com | WhatsApp: +506 5714-7889 | PRODHAB Costa Rica'
    ];
    const blob = new Blob([lineas.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `constancia-${String(notificacionFinal.radicado || 'arco').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFinalizarYSalir = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Mi Perfil Personal • Actualiza tu información y gestiona tus derechos ARCO (Ley N.º 8968)" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-8 py-8">
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-block px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold">
              Rol Activo: {rol || usuario?.rol || 'Usuario'}
            </span>
            {cargandoPerfil && (
              <span className="text-xs font-semibold text-on-surface-variant">
                Sincronizando datos guardados...
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl text-on-surface mb-1">
            Mi Perfil e Información Personal
          </h1>
          <p className="text-sm text-on-surface-variant mb-0">
            Actualiza tus datos de contacto o cambia tu contraseña de forma segura.
          </p>
        </div>

        {/* Resumen en vivo de los datos guardados actualmente */}
        {usuario && (
          <section className="bg-surface-container-low rounded-2xl border border-outline-variant/80 p-4 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">
                Nombre actual
              </span>
              <strong className="text-sm text-on-surface break-words">
                {usuario.nombre_completo || 'Sin registrar'}
              </strong>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">
                Correo actual
              </span>
              <strong className="text-sm text-on-surface break-all">
                {usuario.email || 'Sin registrar'}
              </strong>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">
                Teléfono actual
              </span>
              <strong className="text-sm text-on-surface">
                {usuario.telefono || 'Sin registrar'}
              </strong>
            </div>
          </section>
        )}

        {feedback && (
          <FeedbackBanner
            tipo={feedback.tipo}
            titulo={feedback.titulo}
            mensaje={feedback.mensaje}
            onClose={() => setFeedback(null)}
          />
        )}

        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm mb-8">
          <h2 className="text-xl font-bold text-primary mb-4">Editar mi información personal</h2>

          <form onSubmit={handleGuardarPerfil} className="space-y-4">
            <div>
              <label htmlFor="perf-nombre" className="block text-sm font-bold text-on-surface mb-1">
                Nombre completo *
              </label>
              <input
                id="perf-nombre"
                type="text"
                value={nombreCompleto}
                onChange={(e) => setNombreCompleto(e.target.value)}
                required
                maxLength={120}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
              />
            </div>

            <div>
              <label htmlFor="perf-email" className="block text-sm font-bold text-on-surface mb-1">
                Correo electrónico *
              </label>
              <input
                id="perf-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={150}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="perf-telefono"
                className="block text-sm font-bold text-on-surface mb-1"
              >
                Teléfono / WhatsApp
              </label>
              <input
                id="perf-telefono"
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+506 8888-8888"
                maxLength={25}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
              />
            </div>

            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-3">
              <strong className="text-xs text-primary block">
                Cambio de contraseña (opcional — requiere confirmar tu contraseña actual)
              </strong>
              <div>
                <label
                  htmlFor="perf-pass-actual"
                  className="block text-xs font-bold text-on-surface mb-1"
                >
                  Contraseña actual
                </label>
                <input
                  id="perf-pass-actual"
                  type="password"
                  autoComplete="current-password"
                  value={passwordActualPerfil}
                  onChange={(e) => setPasswordActualPerfil(e.target.value)}
                  placeholder="Tu contraseña actual"
                  className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-white text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="perf-pass-nueva"
                  className="block text-xs font-bold text-on-surface mb-1"
                >
                  Nueva contraseña (mín. 8 caracteres, mayúscula, minúscula y número)
                </label>
                <input
                  id="perf-pass-nueva"
                  type="password"
                  autoComplete="new-password"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  placeholder="Déjalo vacío si no deseas cambiarla"
                  className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-white text-sm"
                />
              </div>
            </div>

            <Button type="submit" variant="secondary" disabled={guardandoPerfil || !hayCambiosPerfil}>
              {guardandoPerfil
                ? 'Guardando cambios...'
                : 'Guardar cambios de información personal'}
            </Button>
          </form>
        </section>

        {/* Sección de Gobernanza: Derecho de Acceso, Portabilidad y Consentimientos Informados */}
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm mb-8 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold mb-2">
                Gobernanza de Datos • Derecho de Acceso y Portabilidad (Art. 7 Ley N.º 8968 CR)
              </span>
              <h2 className="text-xl font-bold text-on-surface mb-1">
                Mis Datos Personales y Consentimientos Informados
              </h2>
              <p className="text-sm text-on-surface-variant mb-0">
                Consulta las autorizaciones de privacidad que has otorgado y descarga en cualquier momento una copia portátil de todos los datos asociados a tu cuenta.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportarMisDatos}
              disabled={exportandoDatos}
              className="px-4 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold shadow-sm hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
            >
              {exportandoDatos
                ? 'Preparando archivo...'
                : 'Descargar mis datos personales (.json)'}
            </button>
          </div>

          {misConsentimientos.length > 0 ? (
            <div className="space-y-2">
              <strong className="text-xs uppercase text-primary block">
                Historial de consentimientos registrados ({misConsentimientos.length})
              </strong>
              <div className="grid grid-cols-1 gap-2">
                {misConsentimientos.map((c) => (
                  <div
                    key={c.id_consentimiento}
                    className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <strong className="text-on-surface block">
                        Versión {c.version_politica || 'v1.0-2026'}
                      </strong>
                      <span className="text-on-surface-variant">
                        {c.finalidad_tratamiento || 'Gestión de cuenta y pedidos personalizados'}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
                        c.aceptado
                          ? 'bg-[#e6f4ea] text-[#137333]'
                          : 'bg-secondary-fixed text-secondary'
                      }`}
                    >
                      {c.aceptado ? 'Consentimiento vigente' : 'Revocado'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-on-surface-variant bg-surface-container-low p-3 rounded-xl border border-outline-variant/60 mb-0">
              Tu cuenta opera bajo el consentimiento informado vigente de la{' '}
              <Link to="/privacidad" className="text-primary underline font-bold">
                Política de Privacidad
              </Link>{' '}
              y los{' '}
              <Link to="/terminos" className="text-primary underline font-bold">
                Términos y Condiciones
              </Link>{' '}
              (Ley N.º 8968 de Costa Rica).
            </p>
          )}
        </section>

        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm space-y-5">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold mb-2">
              Gobernanza de Datos • Derecho al Olvido / Supresión (Ley N.º 8968 CR)
            </span>
            <h2 className="text-xl font-bold text-on-surface mb-1">
              Solicitar eliminación o anonimización de mi cuenta
            </h2>
            <p className="text-sm text-on-surface-variant mb-0">
              Antes de procesar tu solicitud confirmamos tu identidad, registramos el radicado en la base de datos y te entregamos tu notificación oficial de resolución.
            </p>
          </div>

          {/* Explicación transparente de eliminación vs conservación legal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/70 space-y-1">
              <strong className="text-primary block">Qué se elimina o anonimiza de inmediato</strong>
              <ul className="list-disc pl-4 space-y-1 text-on-surface-variant mb-0">
                <li>Tu correo electrónico, teléfono y contraseña (acceso desactivado y cookie revocada).</li>
                <li>Todo tu historial personal de conversaciones con Molly.</li>
                <li>Tu nombre en el perfil y en comentarios del muro (pasa a Usuario Anonimizado).</li>
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-primary-fixed/35 border border-primary/30 space-y-1">
              <strong className="text-secondary block">Qué se conserva únicamente por ley y por qué</strong>
              <ul className="list-disc pl-4 space-y-1 text-on-surface-variant mb-0">
                <li>
                  <strong>Pedidos/cotizaciones (5 años):</strong> sin tu nombre, correo ni teléfono, exigido por el Art. 109 del Código de Normas y Procedimientos Tributarios de Costa Rica.
                </li>
                <li>
                  <strong>Constancia ARCO y consentimiento previo:</strong> prueba legal de cumplimiento ante la PRODHAB (Ley N.º 8968).
                </li>
              </ul>
            </div>
          </div>

          {/* Notificación oficial al finalizar */}
          {notificacionFinal ? (
            <div className="p-5 rounded-2xl bg-[#e6f4ea] border border-[#137333]/35 space-y-3 text-xs sm:text-sm text-[#0f5132]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-base">
                  Notificación Oficial de Resolución — {notificacionFinal.radicado}
                </strong>
                <span className="px-3 py-1 rounded-full bg-white text-[#137333] text-xs font-bold uppercase">
                  {String(notificacionFinal.estado || '').replace(/_/g, ' ')}
                </span>
              </div>

              <p className="mb-0">
                <strong>Asunto:</strong> {notificacionFinal.asunto}
              </p>
              <p className="mb-0">
                <strong>Titular / Correo notificado:</strong> {notificacionFinal.correo_notificado} •{' '}
                <strong>Fecha:</strong>{' '}
                {new Date(notificacionFinal.fecha_notificacion).toLocaleString('es-CR')}
              </p>
              <p className="mb-0">{notificacionFinal.resumen}</p>

              {notificacionFinal.datos_eliminados?.length > 0 && (
                <div>
                  <strong className="block mb-1">Datos eliminados:</strong>
                  <ul className="list-disc pl-5 space-y-0.5 mb-0">
                    {notificacionFinal.datos_eliminados.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {notificacionFinal.datos_anonimizados?.length > 0 && (
                <div>
                  <strong className="block mb-1">Datos anonimizados:</strong>
                  <ul className="list-disc pl-5 space-y-0.5 mb-0">
                    {notificacionFinal.datos_anonimizados.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {notificacionFinal.datos_conservados_por_ley?.length > 0 && (
                <div className="p-3 rounded-xl bg-white/80 border border-[#137333]/25">
                  <strong className="block mb-1">
                    Conservado únicamente por obligación legal (motivo explicado):
                  </strong>
                  <ul className="list-disc pl-5 space-y-1 mb-0">
                    {notificacionFinal.datos_conservados_por_ley.map((item, i) => (
                      <li key={i}>
                        <strong>{item.dato}:</strong> {item.motivo_legal}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={descargarComprobanteARCO}
                  className="px-4 py-2 rounded-full bg-[#137333] text-white text-xs font-bold cursor-pointer"
                >
                  Descargar comprobante (.txt)
                </button>
                {cuentaCerradaDefinitiva && (
                  <button
                    type="button"
                    onClick={handleFinalizarYSalir}
                    className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold cursor-pointer"
                  >
                    Finalizar y volver al inicio
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSolicitarEliminacion} className="space-y-4">
              <div>
                <label htmlFor="del-motivo" className="block text-sm font-bold text-on-surface mb-1">
                  Motivo de la solicitud (opcional)
                </label>
                <textarea
                  id="del-motivo"
                  rows="2"
                  placeholder="Cuéntanos opcionalmente por qué solicitas la eliminación..."
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                />
              </div>

              {/* Bloque obligatorio de Confirmación de Identidad */}
              <div className="p-4 rounded-2xl bg-secondary-fixed/25 border border-secondary/30 space-y-3">
                <strong className="text-xs uppercase text-secondary block">
                  Paso obligatorio: Confirmación de Identidad (Ley N.º 8968)
                </strong>

                <div>
                  <label htmlFor="del-email" className="block text-xs font-bold text-on-surface mb-1">
                    1. Confirma el correo electrónico de tu cuenta *
                  </label>
                  <input
                    id="del-email"
                    type="email"
                    autoComplete="off"
                    placeholder={usuario?.email || 'tu@correo.cr'}
                    value={emailConfirmacion}
                    onChange={(e) => setEmailConfirmacion(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="del-password"
                    className="block text-xs font-bold text-on-surface mb-1"
                  >
                    2. Reconfirma tu contraseña actual *
                  </label>
                  <input
                    id="del-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Escribe tu contraseña actual"
                    value={passwordConfirmacion}
                    onChange={(e) => setPasswordConfirmacion(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="del-frase" className="block text-xs font-bold text-on-surface mb-1">
                    3. Escribe exactamente la frase <strong>ELIMINAR MI CUENTA</strong> *
                  </label>
                  <input
                    id="del-frase"
                    type="text"
                    autoComplete="off"
                    placeholder="ELIMINAR MI CUENTA"
                    value={fraseConfirmacion}
                    onChange={(e) => setFraseConfirmacion(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-on-surface cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={aceptaEfectosLegales}
                    onChange={(e) => setAceptaEfectosLegales(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Comprendo que mi cuenta será desactivada y anonimizada, conservándose únicamente los registros exigidos por la legislación de Costa Rica (Ley N.º 8968 y Art. 109 CNPT), según la{' '}
                    <Link to="/privacidad" className="text-primary underline font-bold">
                      Política de Privacidad
                    </Link>
                    .
                  </span>
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={
                  !emailConfirmacion.trim() ||
                  !passwordConfirmacion.trim() ||
                  fraseConfirmacion.trim().toUpperCase() !== 'ELIMINAR MI CUENTA' ||
                  !aceptaEfectosLegales ||
                  enviandoEliminacion
                }
              >
                {enviandoEliminacion
                  ? 'Verificando identidad y procesando...'
                  : 'Confirmar identidad y eliminar/anonimizar mi cuenta'}
              </Button>
            </form>
          )}

          {/* Historial de solicitudes registradas en BD para este usuario */}
          {misSolicitudes.length > 0 && (
            <div className="pt-4 border-t border-outline-variant/60 space-y-2">
              <strong className="text-xs uppercase text-primary block">
                Solicitudes ARCO registradas en la base de datos ({misSolicitudes.length})
              </strong>
              <div className="space-y-2">
                {misSolicitudes.map((s) => (
                  <div
                    key={s.id_solicitud}
                    className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <strong>Radicado ARCO-{s.id_solicitud}</strong>
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary font-bold">
                        {String(s.estado_solicitud || '').replace(/_/g, ' ')}
                      </span>
                    </div>
                    {s.resolucion_observacion && (
                      <p className="text-on-surface-variant mb-0">{s.resolucion_observacion}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
