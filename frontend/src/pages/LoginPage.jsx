import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from'react-router-dom';
import Navbar from'../components/Navbar';
import BuntingGarland from'../components/BuntingGarland';
import Footer from'../components/Footer';
import FeedbackBanner from'../components/FeedbackBanner';
import { useAuth } from'../context/AuthContext';
import { buscarContribuyentePorCedula } from '../services/haciendaService';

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
  const [mostrarPasswordLogin, setMostrarPasswordLogin] = useState(false);
  const [camposDesbloqueados, setCamposDesbloqueados] = useState(false);

  // Campos de registro de nuevo usuario (cédula verificada con Hacienda + casillas Ley N.º 8968)
  const [cedulaReg, setCedulaReg] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [tipoIdentificacion, setTipoIdentificacion] = useState('');
  const [consultandoCedula, setConsultandoCedula] = useState(false);
  const [errorCedula, setErrorCedula] = useState('');
  const [ingresoManualNombre, setIngresoManualNombre] = useState(false);
  const [emailReg, setEmailReg] = useState('');
  const [telefono, setTelefono] = useState('');
  const [passwordReg, setPasswordReg] = useState('');
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(false);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const consultarCedulaHacienda = useCallback(async (valorRaw) => {
    const digits = String(valorRaw || '').replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 12) {
      setErrorCedula('Ingresa una cédula o identificación de 9 a 12 dígitos.');
      setNombreCompleto('');
      setTipoIdentificacion('');
      return;
    }

    setConsultandoCedula(true);
    setErrorCedula('');
    try {
      const datos = await buscarContribuyentePorCedula(digits);
      setNombreCompleto(datos.nombre || '');
      setTipoIdentificacion(datos.tipo_identificacion || 'Identificación CR');
      setIngresoManualNombre(false);
    } catch (err) {
      setNombreCompleto('');
      setTipoIdentificacion('');
      setErrorCedula(err.message || 'No encontramos esa cédula registrada en Hacienda.');
    } finally {
      setConsultandoCedula(false);
    }
  }, []);

  // Consulta automática al completar 9 a 12 dígitos de cédula en la pestaña de registro
  useEffect(() => {
    if (modo !== 'registro' || ingresoManualNombre) return;
    const digits = cedulaReg.replace(/\D/g, '');
    if (digits.length < 9) {
      setNombreCompleto('');
      setTipoIdentificacion('');
      setErrorCedula('');
      return;
    }
    if (digits.length > 12) {
      setErrorCedula('La identificación debe tener máximo 12 dígitos.');
      return;
    }

    const timer = setTimeout(() => {
      consultarCedulaHacienda(digits);
    }, 550);

    return () => clearTimeout(timer);
  }, [cedulaReg, modo, ingresoManualNombre, consultarCedulaHacienda]);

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
      const usuarioAutenticado = await login(emailLogin.trim(), passwordLogin.trim());
      redirigirPorRol(usuarioAutenticado.rol);
    } catch (error) {
      const status = error.response?.status;
      const rawMsg = String(error.response?.data?.mensaje || '');
      const esErrorTecnico =
        !error.response ||
        status === 404 ||
        (status && status >= 500) ||
        /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|Network Error|127\.0\.0\.1|localhost|Sequelize/i.test(rawMsg);
      const msg = esErrorTecnico
        ? 'No pudimos conectar con el servicio de acceso en este momento. Intenta nuevamente en unos segundos.'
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
        tipo: 'aviso',
        titulo: 'Identificación sin verificar',
        mensaje:
          'Ingresa tu número de cédula para obtener tu nombre desde Hacienda antes de crear la cuenta.'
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
      const status = error.response?.status;
      const errores = error.response?.data?.errores;
      const rawMsg = String(error.response?.data?.mensaje || '');
      const esErrorTecnico =
        !error.response ||
        status === 404 ||
        (status && status >= 500) ||
        /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|Network Error|127\.0\.0\.1|localhost|Sequelize/i.test(rawMsg);
      const msg = Array.isArray(errores)
        ? errores.join(' • ')
        : esErrorTecnico
          ? 'No pudimos conectar con el servidor de registro en este momento. Verifica que el backend esté activo e intenta de nuevo.'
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
                  <div className="relative">
                    <input
                      id="login-password"
                      name="cy_acceso_clave"
                      type={mostrarPasswordLogin ? 'text' : 'password'}
                      autoComplete="new-password"
                      readOnly={!camposDesbloqueados}
                      onFocus={() => setCamposDesbloqueados(true)}
                      onMouseDown={() => setCamposDesbloqueados(true)}
                      value={passwordLogin}
                      onChange={(e) => setPasswordLogin(e.target.value)}
                      placeholder="Ingresa tu contraseña"
                      required
                      className="w-full pl-4 pr-12 py-3 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarPasswordLogin((prev) => !prev)}
                      aria-label={mostrarPasswordLogin ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      title={mostrarPasswordLogin ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary cursor-pointer bg-transparent border-0 p-1 flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-xl">
                        {mostrarPasswordLogin ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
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
                <div className="space-y-2">
                  <label htmlFor="reg-cedula" className="block text-sm font-bold text-on-surface mb-1">
                    Número de cédula / identificación *
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="reg-cedula"
                      name="cy_registro_cedula"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={cedulaReg}
                      onChange={(e) => {
                        setCedulaReg(e.target.value);
                        if (ingresoManualNombre) setIngresoManualNombre(false);
                      }}
                      placeholder="Ej. 604560789 o 2100042005"
                      required={!ingresoManualNombre}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      disabled={consultandoCedula || cedulaReg.replace(/\D/g, '').length < 9}
                      onClick={() => consultarCedulaHacienda(cedulaReg)}
                      className="px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container disabled:opacity-50 text-xs font-bold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-base">search</span>
                      <span>{consultandoCedula ? 'Buscando...' : 'Consultar'}</span>
                    </button>
                  </div>

                  {/* Nombre obtenido automáticamente desde Hacienda */}
                  {nombreCompleto && !ingresoManualNombre && (
                    <div className="p-3 rounded-xl bg-[#e6f4ea] border border-[#137333]/30 flex items-start gap-2.5 text-xs">
                      <span className="material-symbols-outlined text-base text-[#137333] mt-0.5">
                        verified
                      </span>
                      <div className="min-w-0">
                        <span className="block text-[11px] font-bold uppercase text-[#137333]">
                          Nombre verificado ({tipoIdentificacion || 'Hacienda CR'})
                        </span>
                        <strong className="text-sm text-[#0f5132] block break-words">
                          {nombreCompleto}
                        </strong>
                      </div>
                    </div>
                  )}

                  {errorCedula && !ingresoManualNombre && (
                    <p className="text-xs text-[#c5221f] font-semibold mb-0">{errorCedula}</p>
                  )}

                  {!ingresoManualNombre ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIngresoManualNombre(true);
                        setErrorCedula('');
                      }}
                      className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                    >
                      ¿No tienes cédula de Costa Rica? Ingresar nombre manualmente
                    </button>
                  ) : (
                    <div className="pt-1 space-y-1">
                      <label htmlFor="reg-nombre-manual" className="block text-xs font-bold text-on-surface">
                        Nombre completo (sin cédula CR) *
                      </label>
                      <input
                        id="reg-nombre-manual"
                        name="cy_registro_nombre_manual"
                        type="text"
                        autoComplete="off"
                        value={nombreCompleto}
                        onChange={(e) => setNombreCompleto(e.target.value)}
                        placeholder="Escribe tu nombre completo"
                        required
                        className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-sm text-on-surface"
                      />
                    </div>
                  )}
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
                      He leído y acepto la{' '}
                      <Link to="/privacidad" className="text-primary underline font-bold">
                        Política de Privacidad
                      </Link>{' '}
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
                      Acepto los{' '}
                      <Link to="/terminos" className="text-primary underline font-bold">
                        Términos y Condiciones
                      </Link>{' '}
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
