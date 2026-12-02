import { useState, useEffect } from'react';
import Navbar from'../components/Navbar';
import BuntingGarland from'../components/BuntingGarland';
import Footer from'../components/Footer';
import Button from'../components/Button';
import FeedbackBanner from'../components/FeedbackBanner';
import { useAuth } from'../context/AuthContext';

export default function ProfileDeleteAccountPage() {
  const { usuario, rol, actualizarPerfil, solicitarEliminacionCuenta } = useAuth();

  const [nombreCompleto, setNombreCompleto] = useState(usuario?.nombre_completo ||'');
  const [email, setEmail] = useState(usuario?.email ||'');
  const [telefono, setTelefono] = useState(usuario?.telefono ||'');
  const [passwordActualPerfil, setPasswordActualPerfil] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);

  const [motivo, setMotivo] = useState('');
  const [passwordConfirmacion, setPasswordConfirmacion] = useState('');
  const [enviandoEliminacion, setEnviandoEliminacion] = useState(false);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (usuario) {
      setNombreCompleto(usuario.nombre_completo ||'');
      setEmail(usuario.email ||'');
      setTelefono(usuario.telefono ||'');
    }
  }, [usuario]);

  const handleGuardarPerfil = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!nombreCompleto.trim() || nombreCompleto.trim().length < 3) {
      setFeedback({
        tipo:'aviso',
        titulo:'Nombre inválido',
        mensaje:'El nombre completo debe tener al menos 3 caracteres.'
      });
      return;
    }

    if (!email.trim() ||!email.includes('@')) {
      setFeedback({
        tipo:'aviso',
        titulo:'Correo inválido',
        mensaje:'Ingresa un correo electrónico válido.'
      });
      return;
    }

    if (nuevaPassword.trim() &&!passwordActualPerfil) {
      setFeedback({
        tipo:'aviso',
        titulo:'Confirma tu contraseña actual',
        mensaje:'Para cambiar tu contraseña debes ingresar primero tu contraseña actual.'
      });
      return;
    }

    setGuardandoPerfil(true);
    try {
      await actualizarPerfil({
        nombre_completo: nombreCompleto.trim(),
        email: email.trim(),
        telefono: telefono.trim(),
        password_actual: passwordActualPerfil,
        nueva_password: nuevaPassword.trim()
      });

      setPasswordActualPerfil('');
      setNuevaPassword('');
      setFeedback({
        tipo:'exito',
        titulo:'Información personal actualizada',
        mensaje:'Tus cambios fueron guardados correctamente.'
      });
    } catch (error) {
      const errores = error.response?.data?.errores;
      setFeedback({
        tipo:'error',
        titulo:'No se pudieron guardar los cambios',
        mensaje: Array.isArray(errores)
         ? errores.join('')
          : error.response?.data?.mensaje ||'Verifica tu contraseña actual e inténtalo de nuevo.'
      });
    } finally {
      setGuardandoPerfil(false);
    }
  };

  const handleSolicitarEliminacion = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!passwordConfirmacion) {
      setFeedback({
        tipo:'aviso',
        titulo:'Reconfirma tu contraseña por seguridad',
        mensaje:'Debes ingresar tu contraseña actual para registrar la solicitud de eliminación (Ley N.º 8968).'
      });
      return;
    }

    setEnviandoEliminacion(true);
    try {
      const res = await solicitarEliminacionCuenta({
        password_actual: passwordConfirmacion,
        motivo_solicitud: motivo
      });
      setSolicitudEnviada(true);
      setPasswordConfirmacion('');
      setFeedback({
        tipo:'exito',
        titulo:'Solicitud de eliminación registrada',
        mensaje: res?.mensaje ||'Tu solicitud de eliminación fue registrada conforme a la Ley N.º 8968.'
      });
    } catch (error) {
      setFeedback({
        tipo:'error',
        titulo:'No se pudo registrar la solicitud',
        mensaje: error.response?.data?.mensaje ||'Contraseña actual incorrecta.'
      });
    } finally {
      setEnviandoEliminacion(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Mi Perfil Personal • Actualiza tu información y gestiona tus derechos ARCO (Ley N.º 8968)" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-8 py-8">
        <div className="mb-6">
          <span className="inline-block px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold mb-2">
            Rol Activo: {rol || usuario?.rol ||'Usuario'}
          </span>
          <h1 className="font-display text-3xl text-on-surface mb-1">
            Mi Perfil e Información Personal
          </h1>
          <p className="text-sm text-on-surface-variant mb-0">
            Actualiza tus datos de contacto o cambia tu contraseña de forma segura.
          </p>
        </div>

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
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
              />
            </div>

            <div>
              <label htmlFor="perf-telefono" className="block text-sm font-bold text-on-surface mb-1">
                Teléfono / WhatsApp
              </label>
              <input
                id="perf-telefono"
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+506 8888-8888"
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
              />
            </div>

            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 space-y-3">
              <strong className="text-xs text-primary block">
                Cambio de contraseña (opcional — requiere confirmar tu contraseña actual)
              </strong>
              <div>
                <label htmlFor="perf-pass-actual" className="block text-xs font-bold text-on-surface mb-1">
                  Contraseña actual
                </label>
                <input
                  id="perf-pass-actual"
                  type="password"
                  value={passwordActualPerfil}
                  onChange={(e) => setPasswordActualPerfil(e.target.value)}
                  placeholder="Tu contraseña actual"
                  className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-white text-sm"
                />
              </div>
              <div>
                <label htmlFor="perf-pass-nueva" className="block text-xs font-bold text-on-surface mb-1">
                  Nueva contraseña (mín. 8 caracteres, mayúscula, minúscula y número)
                </label>
                <input
                  id="perf-pass-nueva"
                  type="password"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  placeholder="Déjalo vacío si no deseas cambiarla"
                  className="w-full px-3.5 py-2 rounded-xl border border-outline-variant bg-white text-sm"
                />
              </div>
            </div>

            <Button type="submit" variant="secondary" disabled={guardandoPerfil}>
              {guardandoPerfil?'Guardando cambios...' :'Guardar cambios de información personal'}
            </Button>
          </form>
        </section>

        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-sm">
          <span className="inline-block px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold mb-2">
            Derecho al Olvido / Supresión (Ley N.º 8968)
          </span>
          <h2 className="text-xl font-bold text-on-surface mb-2">
            Solicitar eliminación de mi cuenta
          </h2>
          <p className="text-sm text-on-surface-variant mb-4">
            Tu solicitud quedará registrada de forma segura tras confirmar tu contraseña actual.
          </p>

          <form onSubmit={handleSolicitarEliminacion} className="space-y-4">
            <div>
              <label htmlFor="del-motivo" className="block text-sm font-bold text-on-surface mb-1">
                Motivo de la solicitud (opcional)
              </label>
              <textarea
                id="del-motivo"
                rows="3"
                placeholder="Comentario opcional..."
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
              />
            </div>

            <div>
              <label htmlFor="del-password" className="block text-sm font-bold text-on-surface mb-1">
                Reconfirma tu contraseña actual *
              </label>
              <input
                id="del-password"
                type="password"
                placeholder="Escribe tu contraseña actual"
                value={passwordConfirmacion}
                onChange={(e) => setPasswordConfirmacion(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={!passwordConfirmacion.trim() || solicitudEnviada || enviandoEliminacion}
            >
              {solicitudEnviada
               ?'Solicitud registrada'
                : enviandoEliminacion
                 ?'Validando contraseña...'
                  :'Confirmar solicitud de eliminación de cuenta'}
            </Button>
          </form>
        </section>
      </main>

      <Footer />
    </div>
  );
}
