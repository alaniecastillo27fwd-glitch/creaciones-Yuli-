import { useState } from'react';
import { Link, useNavigate } from'react-router-dom';
import Navbar from'../components/Navbar';
import BuntingGarland from'../components/BuntingGarland';
import Footer from'../components/Footer';
import FeedbackBanner from'../components/FeedbackBanner';
import { useAuth } from'../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  // Dos modos limpios y seguros:'login' (todos los roles: Cliente, Admin, Colaborador, Auditor) |'registro' (nuevo Cliente)
  const [modo, setModo] = useState('login');

  // Campos de inicio de sesión (siempre en blanco, bloqueando autorrelleno automático del navegador)
  const [emailLogin, setEmailLogin] = useState('');
  const [passwordLogin, setPasswordLogin] = useState('');
  const [camposDesbloqueados, setCamposDesbloqueados] = useState(false);

  // Campos de registro de nuevo usuario (casillas Ley N.º 8968 desmarcadas por defecto: opt-in expreso)
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [emailReg, setEmailReg] = useState('');
  const [telefono, setTelefono] = useState('');
  const [passwordReg, setPasswordReg] = useState('');
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(false);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const redirigirPorRol = (rol) => {
    if (rol ==='Administrador') navigate('/admin');
    else if (rol ==='Colaborador') navigate('/colaborador');
    else if (rol ==='Auditor') navigate('/auditor');
    else navigate('/cliente');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!EMAIL_REGEX.test(emailLogin.trim()) ||!passwordLogin) {
      setFeedback({
        tipo:'aviso',
        titulo:'Revisa tus credenciales',
        mensaje:'Ingresa un correo electrónico válido y tu contraseña.'
      });
      return;
    }

    setEnviando(true);
    try {
      const usuarioAutenticado = await login(emailLogin.trim(), passwordLogin);
      redirigirPorRol(usuarioAutenticado.rol);
    } catch (error) {
      const rawMsg = String(error.response?.data?.mensaje || '');
      const esErrorTecnico =
        !error.response ||
        /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|Network Error|127\.0\.0\.1|localhost|Sequelize/i.test(rawMsg);
      const msg = esErrorTecnico
        ? 'No pudimos conectar en este momento. Intenta nuevamente en unos segundos.'
        : rawMsg || 'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';
      setFeedback({
        tipo: 'error',
        titulo: 'No se pudo iniciar sesión',
        mensaje: msg
      });
    } finally {
      setEnviando(false);
    }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!nombreCompleto.trim() || nombreCompleto.trim().length < 3) {
      setFeedback({
        tipo:'aviso',
        titulo:'Nombre incompleto',
        mensaje:'El nombre completo debe tener al menos 3 caracteres.'
      });
      return;
    }

    if (!EMAIL_REGEX.test(emailReg.trim())) {
      setFeedback({
        tipo:'aviso',
        titulo:'Correo inválido',
        mensaje:'Escribe un correo electrónico válido.'
      });
      return;
    }

    if (!PASSWORD_REGEX.test(passwordReg)) {
      setFeedback({
        tipo:'aviso',
        titulo:'Contraseña insegura',
        mensaje:
'La contraseña debe tener mínimo 8 caracteres, incluyendo al menos una mayúscula, una minúscula y un número.'
      });
      return;
    }

    if (!aceptaPrivacidad ||!aceptaTerminos) {
      setFeedback({
        tipo:'aviso',
        titulo:'Consentimiento informado requerido (Ley N.º 8968)',
        mensaje:
'Debes marcar explícitamente ambas casillas de Política de Privacidad y Términos y Condiciones.'
      });
      return;
    }

    setEnviando(true);
    try {
      const resultado = await register({
        nombre_completo: nombreCompleto.trim(),
        email: emailReg.trim(),
        telefono: telefono.trim(),
        password: passwordReg,
        acepta_privacidad: aceptaPrivacidad,
        acepta_terminos: aceptaTerminos
      });
      redirigirPorRol(resultado.usuario?.rol ||'Cliente');
    } catch (error) {
      const errores = error.response?.data?.errores;
      const rawMsg = String(error.response?.data?.mensaje || '');
      const esErrorTecnico =
        !error.response ||
        /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|Network Error|127\.0\.0\.1|localhost|Sequelize/i.test(rawMsg);
      const msg = Array.isArray(errores)
        ? errores.join(' • ')
        : esErrorTecnico
          ? 'No pudimos conectar en este momento. Intenta nuevamente en unos segundos.'
          : rawMsg || 'No se pudo completar el registro.';
      setFeedback({
        tipo: 'error',
        titulo: 'Error al crear la cuenta',
        mensaje: msg
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Navbar />
      <BuntingGarland mensaje="Acceso Privado y Seguro • Protección de Datos Ley N.º 8968 CR" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-10 flex items-center justify-center">
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-lg w-full max-w-lg p-6 sm:p-8">
          {/* Selector de Pestaña: Iniciar Sesión vs Crear Cuenta */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-full bg-surface-container mb-6">
            <button
              type="button"
              onClick={() => {
                setModo('login');
                setFeedback(null);
              }}
              className={`py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                modo ==='login'
                 ?'bg-primary text-on-primary shadow-sm'
                  :'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">login</span>
              <span>Iniciar Sesión</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModo('registro');
                setFeedback(null);
              }}
              className={`py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                modo ==='registro'
                 ?'bg-secondary text-on-secondary shadow-sm'
                  :'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-base">person_add</span>
              <span>Crear Cuenta</span>
            </button>
          </div>

          {feedback && (
            <FeedbackBanner
              tipo={feedback.tipo}
              titulo={feedback.titulo}
              mensaje={feedback.mensaje}
              onClose={() => setFeedback(null)}
            />
          )}

          {modo ==='login'? (
            <>
              <div className="text-center mb-6">
                <h1 className="font-display text-3xl text-on-surface mb-1">
                  Ingreso a Creaciones Yuli
                </h1>
                <p className="text-sm text-on-surface-variant mb-0">
                  Inicia sesión con tu cuenta de Usuario, Administradora (Dueña), Colaborador o Auditor para acceder a tu panel correspondiente.
                </p>
              </div>

              <form onSubmit={handleLogin} autoComplete="off" noValidate className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-bold text-on-surface mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    id="login-email"
                    name="cy_acceso_correo"
                    type="email"
                    autoComplete="off"
                    readOnly={!camposDesbloqueados}
                    onFocus={() => setCamposDesbloqueados(true)}
                    onMouseDown={() => setCamposDesbloqueados(true)}
                    value={emailLogin}
                    onChange={(e) => setEmailLogin(e.target.value)}
                    placeholder="tu.correo@ejemplo.com"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-sm font-bold text-on-surface mb-1">
                    Contraseña *
                  </label>
                  <input
                    id="login-password"
                    name="cy_acceso_clave"
                    type="password"
                    autoComplete="new-password"
                    readOnly={!camposDesbloqueados}
                    onFocus={() => setCamposDesbloqueados(true)}
                    onMouseDown={() => setCamposDesbloqueados(true)}
                    value={passwordLogin}
                    onChange={(e) => setPasswordLogin(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full py-3.5 px-6 rounded-full bg-primary hover:bg-primary-container font-bold text-sm text-white shadow-md transition-all cursor-pointer"
                >
                  {enviando?'Verificando acceso...' :'Iniciar Sesión'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="text-center mb-6">
                <h1 className="font-display text-3xl text-secondary mb-1">
                  Crear Cuenta de Usuario
                </h1>
                <p className="text-sm text-on-surface-variant mb-0">
                  Regístrate para explorar el muro de trabajos realizados y solicitar pedidos personalizados con fotos.
                </p>
              </div>

              <form onSubmit={handleRegistro} autoComplete="off" noValidate className="space-y-3.5">
                <div>
                  <label htmlFor="reg-nombre" className="block text-sm font-bold text-on-surface mb-1">
                    Nombre completo *
                  </label>
                  <input
                    id="reg-nombre"
                    type="text"
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    placeholder="Ej. Alanie Castillo"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-bold text-on-surface mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    id="reg-email"
                    name="cy_registro_correo"
                    type="email"
                    autoComplete="off"
                    value={emailReg}
                    onChange={(e) => setEmailReg(e.target.value)}
                    placeholder="correo@ejemplo.cr"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="reg-tel" className="block text-sm font-bold text-on-surface mb-1">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    id="reg-tel"
                    type="tel"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="+506 8888-8888"
                    className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="reg-pass" className="block text-sm font-bold text-on-surface mb-1">
                    Contraseña segura *
                  </label>
                  <input
                    id="reg-pass"
                    name="cy_registro_clave"
                    type="password"
                    autoComplete="new-password"
                    value={passwordReg}
                    onChange={(e) => setPasswordReg(e.target.value)}
                    placeholder="Mínimo 8 caracteres, 1 mayúscula, 1 minúscula y 1 número"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm"
                  />
                </div>

                {/* Consentimiento informado opt-in (desmarcado por defecto, Ley N.º 8968 CR) */}
                <div className="p-4 rounded-xl bg-primary-fixed/50 border border-primary/30 space-y-2 text-xs">
                  <p className="font-bold text-primary-container mb-1">
                    Consentimiento Informado — Ley N.º 8968 (Costa Rica)
                  </p>
                  <label htmlFor="chk-priv" className="flex items-start gap-2 cursor-pointer">
                    <input
                      id="chk-priv"
                      type="checkbox"
                      checked={aceptaPrivacidad}
                      onChange={(e) => setAceptaPrivacidad(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      He leído y acepto la{''}
                      <Link to="/privacidad" className="text-primary underline font-bold">
                        Política de Privacidad
                      </Link>{''}
                      para el tratamiento de mis datos. *
                    </span>
                  </label>

                  <label htmlFor="chk-term" className="flex items-start gap-2 cursor-pointer">
                    <input
                      id="chk-term"
                      type="checkbox"
                      checked={aceptaTerminos}
                      onChange={(e) => setAceptaTerminos(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      Acepto los{''}
                      <Link to="/terminos" className="text-primary underline font-bold">
                        Términos y Condiciones
                      </Link>{''}
                      de Creaciones Yuli. *
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={enviando ||!aceptaPrivacidad ||!aceptaTerminos}
                  className="w-full py-3.5 px-6 rounded-full bg-secondary hover:bg-[#A3125B] disabled:opacity-60 font-bold text-sm text-white shadow-md transition-all cursor-pointer"
                >
                  {enviando
                   ?'Creando tu cuenta...'
                    : aceptaPrivacidad && aceptaTerminos
                     ?'Crear Cuenta e Ingresar'
                      :'Marca las 2 casillas legales para continuar'}
                </button>
              </form>
            </>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
