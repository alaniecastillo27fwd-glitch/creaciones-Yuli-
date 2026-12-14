import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const PRIVACY_NOTICE_COOKIE = 'cy_privacy_notice=accepted';

const hasAcceptedPrivacyNotice = () => {
  if (typeof document === 'undefined') return true;
  return document.cookie.split(';').some((c) => c.trim() === PRIVACY_NOTICE_COOKIE);
};

export default function CookiePrivacyBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!hasAcceptedPrivacyNotice()) {
      setVisible(true);
    }
  }, []);

  const handleAceptar = () => {
    if (typeof document !== 'undefined') {
      const maxAgeSeconds = 60 * 60 * 24 * 180; // 180 días
      document.cookie = `${PRIVACY_NOTICE_COOKIE}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label="Aviso de privacidad y cookies técnicas"
      className="fixed bottom-4 left-4 right-4 md:right-auto md:max-w-lg z-40 bg-surface-container-lowest border border-outline-variant shadow-xl rounded-2xl p-4 text-xs text-on-surface"
    >
      <div className="space-y-2">
        <strong className="text-primary text-sm block">
          Privacidad y Cookies Técnicas (Ley N.º 8968 CR)
        </strong>
        <p className="text-on-surface-variant leading-relaxed mb-0">
          Creaciones Yuli utiliza únicamente cookies técnicas seguras (<code>HttpOnly</code>) para gestionar tu sesión y proteger tu cuenta, sin rastreadores publicitarios de terceros. Consulta nuestra{' '}
          <Link to="/privacidad" className="text-primary font-bold underline">
            Política de Privacidad
          </Link>{' '}
          y los{' '}
          <Link to="/terminos" className="text-primary font-bold underline">
            Términos y Condiciones
          </Link>
          .
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleAceptar}
            className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-bold text-xs cursor-pointer hover:opacity-90 transition-opacity"
          >
            Entendido
          </button>
          <Link
            to="/privacidad"
            className="px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant text-on-surface font-semibold text-xs no-underline hover:bg-primary-fixed transition-colors"
          >
            Ver gobernanza de datos
          </Link>
        </div>
      </div>
    </aside>
  );
}
