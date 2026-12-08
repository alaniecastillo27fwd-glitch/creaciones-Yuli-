import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FeedbackBanner from '../../components/FeedbackBanner';

const rutaInicioPorRol = (rol) => {
  if (rol === 'Administrador') return '/admin';
  if (rol === 'Colaborador') return '/colaborador';
  if (rol === 'Auditor') return '/auditor';
  if (rol === 'Cliente') return '/cliente';
  return '/';
};

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { estaAutenticado, rol, cargando } = useAuth();
  const location = useLocation();

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface px-4">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant px-6 py-5 shadow-sm inline-flex items-center gap-3 text-sm font-semibold text-on-surface">
          <span className="material-symbols-outlined text-primary animate-spin">
            progress_activity
          </span>
          <span>Verificando tu sesión segura en Creaciones Yuli...</span>
        </div>
      </div>
    );
  }

  if (!estaAutenticado) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(rol)) {
    return (
      <div className="flex flex-col min-h-screen bg-surface">
        <Navbar />
        <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-14">
          <section className="bg-surface-container-lowest rounded-3xl border border-outline-variant p-6 sm:p-8 shadow-sm space-y-4">
            <FeedbackBanner
              tipo="aviso"
              titulo="Espacio reservado del taller"
              mensaje={`Esta sección está habilitada únicamente para el perfil ${allowedRoles.join(', ')}. Tu sesión actual corresponde al rol ${rol}.`}
            />
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                to={rutaInicioPorRol(rol)}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
              >
                Ir a mi panel
              </Link>
              <Link
                to="/"
                className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-xs font-bold hover:bg-surface-container transition-colors"
              >
                Volver al inicio
              </Link>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  return children;
}
