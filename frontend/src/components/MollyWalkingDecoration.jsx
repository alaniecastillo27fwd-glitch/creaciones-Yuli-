import { useState, useEffect, useRef, useCallback, useId } from 'react';

export const MOLLY_FIRST_WALK_DELAY_MS = 9000;
export const MOLLY_WALK_DURATION_MS = 16000;
export const MOLLY_WALK_INTERVAL_MS = 34000;

/**
 * Ilustración de Molly (French Poodle oficial de Creaciones Yuli) caminando,
 * conservando fielmente el rostro, orejas rizadas, copete, lacito fucsia,
 * pestañas, lengüita rosada y collar turquesa con corazón dorado de MollyPoodleAvatar.
 */
function MollyCaminandoSVG() {
  const uid = useId().replace(/:/g, '');
  const furId = `mollyWalkFur-${uid}`;
  const earId = `mollyWalkEar-${uid}`;
  const bowId = `mollyWalkBow-${uid}`;

  return (
    <svg
      viewBox="0 0 164 134"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto overflow-visible"
      style={{ filter: 'drop-shadow(0 5px 10px rgba(41, 37, 36, 0.15))' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={furId} x1="80" y1="16" x2="80" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="74%" stopColor="#FFF9F3" />
          <stop offset="100%" stopColor="#F2E4D8" />
        </linearGradient>
        <linearGradient id={earId} x1="60" y1="36" x2="60" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDFB" />
          <stop offset="100%" stopColor="#EEDCD0" />
        </linearGradient>
        <linearGradient id={bowId} x1="86" y1="4" x2="122" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EB3D92" />
          <stop offset="100%" stopColor="#B81466" />
        </linearGradient>
      </defs>

      {/* Sombra suave en el suelo */}
      <ellipse cx="78" cy="126" rx="46" ry="5.5" fill="#292524" opacity="0.12" />

      {/* Patitas traseras (par de fondo) */}
      <g className="yuli-molly-leg-b">
        <rect x="44" y="88" width="11.5" height="29" rx="5.5" fill="#F2E4D8" stroke="#D4BDB0" strokeWidth="1.5" />
        <circle cx="49.8" cy="112" r="6.8" fill="#FFFDF9" stroke="#D4BDB0" strokeWidth="1.4" />
      </g>
      <g className="yuli-molly-leg-a">
        <rect x="88" y="87" width="11.5" height="30" rx="5.5" fill="#F2E4D8" stroke="#D4BDB0" strokeWidth="1.5" />
        <circle cx="93.8" cy="112" r="6.8" fill="#FFFDF9" stroke="#D4BDB0" strokeWidth="1.4" />
      </g>

      {/* Colita rizada con pompón alegre */}
      <g className="yuli-molly-tail-wag">
        <path d="M35 80 C23 73, 19 63, 22 54" stroke="#D4BDB0" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M35 80 C23 73, 19 63, 22 54" stroke="#FFFDF9" strokeWidth="4" strokeLinecap="round" />
        <circle cx="20" cy="49" r="10.5" fill="#FFFFFF" stroke="#D4BDB0" strokeWidth="1.5" />
        <circle cx="17" cy="47" r="5.5" fill="#FFFDF9" />
      </g>

      {/* Cuerpo esponjoso de French Poodle */}
      <g stroke="#D4BDB0" strokeWidth="1.6">
        <ellipse cx="70" cy="83" rx="34" ry="20" fill={`url(#${furId})`} />
        <circle cx="44" cy="79" r="13" fill="#FFFFFF" />
        <circle cx="62" cy="73" r="14" fill="#FFFFFF" />
        <circle cx="82" cy="74" r="14.5" fill="#FFFFFF" />
        <circle cx="96" cy="82" r="12.5" fill="#FFFDF9" />
      </g>
      {/* Suavizado interno del pelaje corporal */}
      <ellipse cx="71" cy="82" rx="30" ry="16.5" fill={`url(#${furId})`} />
      <circle cx="57" cy="86" r="8" fill="#FFFDF9" />
      <circle cx="76" cy="86" r="9" fill="#FFFDF9" />
      <circle cx="93" cy="84" r="8" fill="#FFFDF9" />

      {/* Patitas delanteras principales con pompones */}
      <g className="yuli-molly-leg-a">
        <rect x="37" y="90" width="12.5" height="30" rx="6" fill="#FFFFFF" stroke="#D4BDB0" strokeWidth="1.5" />
        <circle cx="43.2" cy="114" r="7.2" fill="#FFFFFF" stroke="#D4BDB0" strokeWidth="1.4" />
      </g>
      <g className="yuli-molly-leg-b">
        <rect x="81" y="89" width="12.5" height="31" rx="6" fill="#FFFFFF" stroke="#D4BDB0" strokeWidth="1.5" />
        <circle cx="87.2" cy="114" r="7.2" fill="#FFFFFF" stroke="#D4BDB0" strokeWidth="1.4" />
      </g>

      {/* Cabeza idéntica al avatar oficial de Molly (vista 3/4 mirando al frente/avance) */}
      <g transform="translate(54, -2) scale(0.84)">
        {/* Oreja izquierda rizada */}
        <g stroke="#D4BDB0" strokeWidth="1.6">
          <circle cx="27" cy="56" r="10.5" fill={`url(#${earId})`} />
          <circle cx="23" cy="68" r="10.5" fill={`url(#${earId})`} />
          <circle cx="27" cy="80" r="9.5" fill={`url(#${earId})`} />
          <circle cx="34" cy="72" r="8.5" fill={`url(#${earId})`} />
        </g>
        <circle cx="28" cy="66" r="9" fill="#FFFDF9" />

        {/* Oreja derecha rizada */}
        <g stroke="#D4BDB0" strokeWidth="1.6">
          <circle cx="93" cy="56" r="10.5" fill={`url(#${earId})`} />
          <circle cx="97" cy="68" r="10.5" fill={`url(#${earId})`} />
          <circle cx="93" cy="80" r="9.5" fill={`url(#${earId})`} />
          <circle cx="86" cy="72" r="8.5" fill={`url(#${earId})`} />
        </g>
        <circle cx="92" cy="66" r="9" fill="#FFFDF9" />

        {/* Rostro principal */}
        <ellipse
          cx="60"
          cy="64"
          rx="27"
          ry="24"
          fill={`url(#${furId})`}
          stroke="#D4BDB0"
          strokeWidth="1.6"
        />

        {/* Copete rizado de French Poodle */}
        <g stroke="#D4BDB0" strokeWidth="1.6">
          <circle cx="41" cy="40" r="10.5" fill="#FFFFFF" />
          <circle cx="52" cy="33" r="11.5" fill="#FFFFFF" />
          <circle cx="66" cy="33" r="11.5" fill="#FFFFFF" />
          <circle cx="79" cy="40" r="10.5" fill="#FFFFFF" />
          <circle cx="60" cy="41" r="11.5" fill="#FFFFFF" />
        </g>
        <ellipse cx="60" cy="39" rx="21" ry="10.5" fill="#FFFFFF" />
        <path
          d="M44 38 C46 34, 51 34, 53 37 M67 37 C69 34, 74 34, 76 38 M55 32 C58 29, 62 29, 65 32"
          stroke="#E5D3C7"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Lacito fucsia oficial sobre el copete */}
        <g transform="translate(60, 23) rotate(-6)">
          <path d="M-3 3 L-9 13 L-2 11 Z" fill="#B81466" />
          <path d="M3 3 L9 13 L2 11 Z" fill="#B81466" />
          <path
            d="M-2 0 C-9 -8, -19 -6, -18 2 C-17 9, -8 9, -2 3 Z"
            fill={`url(#${bowId})`}
            stroke="#941052"
            strokeWidth="1.2"
          />
          <path
            d="M2 0 C9 -8, 19 -6, 18 2 C17 9, 8 9, 2 3 Z"
            fill={`url(#${bowId})`}
            stroke="#941052"
            strokeWidth="1.2"
          />
          <path d="M-12 -1 C-9 -3, -6 -2, -5 0" stroke="#FF97CA" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M12 -1 C9 -3, 6 -2, 5 0" stroke="#FF97CA" strokeWidth="1.3" strokeLinecap="round" />
          <ellipse cx="0" cy="1.5" rx="4.2" ry="3.8" fill="#D11D78" stroke="#941052" strokeWidth="1.2" />
        </g>

        {/* Rubor rosado */}
        <ellipse cx="42" cy="69" rx="5.5" ry="3.3" fill="#F8A8C8" opacity="0.65" />
        <ellipse cx="78" cy="69" rx="5.5" ry="3.3" fill="#F8A8C8" opacity="0.65" />

        {/* Pestañas delicadas */}
        <path d="M41 58 L37.5 55.5 M42.5 55.5 L39.5 52.8" stroke="#3A252C" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M79 58 L82.5 55.5 M77.5 55.5 L80.5 52.8" stroke="#3A252C" strokeWidth="1.5" strokeLinecap="round" />

        {/* Ojos brillantes expresivos */}
        <circle cx="48" cy="60" r="5.1" fill="#2A1D22" />
        <circle cx="72" cy="60" r="5.1" fill="#2A1D22" />
        <circle cx="46.4" cy="58.2" r="1.9" fill="#FFFFFF" />
        <circle cx="70.4" cy="58.2" r="1.9" fill="#FFFFFF" />
        <circle cx="49.7" cy="62" r="0.9" fill="#FFFFFF" opacity="0.85" />
        <circle cx="73.7" cy="62" r="0.9" fill="#FFFFFF" opacity="0.85" />

        {/* Hocico tierno, naricita, sonrisa y lengüita rosada */}
        <ellipse cx="60" cy="70.5" rx="11.5" ry="8.5" fill="#FFFFFF" />
        <ellipse cx="60" cy="67.2" rx="4.4" ry="3.2" fill="#3C272C" />
        <ellipse cx="58.6" cy="66.2" rx="1.4" ry="0.8" fill="#FFFFFF" opacity="0.7" />
        <path
          d="M54 73.2 C56 76.2, 59 75.5, 60 72.8 C61 75.5, 64 76.2, 66 73.2"
          stroke="#4A3036"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M57.6 74.8 C57.6 78.6, 62.4 78.6, 62.4 74.8 Z" fill="#F26B9E" />

        {/* Collar turquesa de Creaciones Yuli con corazón dorado */}
        <path
          d="M42 86.5 Q60 94.5 78 86.5"
          stroke="#006B7D"
          strokeWidth="5.4"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M44 86.2 Q60 93.4 76 86.2"
          stroke="#26A6B8"
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M60 99.5 C57.2 97.2, 54.4 95.3, 54.4 92.8 C54.4 91.1, 55.7 89.9, 57.3 89.9 C58.4 89.9, 59.4 90.5, 60 91.5 C60.6 90.5, 61.6 89.9, 62.7 89.9 C64.3 89.9, 65.6 91.1, 65.6 92.8 C65.6 95.3, 62.8 97.2, 60 99.5 Z"
          fill="#F4B924"
          stroke="#B8820A"
          strokeWidth="1"
        />
        <circle cx="57.4" cy="92.2" r="0.9" fill="#FFF4C2" />
      </g>
    </svg>
  );
}

export default function MollyWalkingDecoration() {
  const [paseo, setPaseo] = useState(null); // { id, direccion: 'ltr' | 'rtl' }
  const [saltando, setSaltando] = useState(false);

  const timersRef = useRef([]);
  const direccionRef = useRef('ltr');
  const walkIdRef = useRef(0);

  const agendar = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    const iniciarPaseo = () => {
      walkIdRef.current += 1;
      const direccionActual = direccionRef.current;
      direccionRef.current = direccionActual === 'ltr' ? 'rtl' : 'ltr';

      setPaseo({ id: walkIdRef.current, direccion: direccionActual });

      agendar(() => {
        setPaseo(null);
        agendar(iniciarPaseo, MOLLY_WALK_INTERVAL_MS);
      }, MOLLY_WALK_DURATION_MS);
    };

    agendar(iniciarPaseo, MOLLY_FIRST_WALK_DELAY_MS);

    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, [agendar]);

  const handleSaludarMolly = () => {
    setSaltando(true);
    agendar(() => setSaltando(false), 650);
  };

  if (!paseo) return null;

  const esDerechaAIzquierda = paseo.direccion === 'rtl';

  return (
    <div
      data-testid="molly-walking-track"
      className="yuli-molly-walker-track fixed bottom-1.5 left-0 right-0 pointer-events-none z-20 overflow-hidden select-none h-[112px] sm:h-[126px]"
    >
      <div
        key={paseo.id}
        data-testid="molly-walker"
        data-direction={paseo.direccion}
        className={`absolute bottom-0 left-0 ${
          esDerechaAIzquierda ? 'yuli-molly-walk-rtl' : 'yuli-molly-walk-ltr'
        }`}
        style={{ width: 'clamp(92px, 8.5vw, 126px)' }}
      >
        <button
          type="button"
          onClick={handleSaludarMolly}
          aria-label="Saludar a Molly caminando"
          title="Molly paseando por el taller"
          className="yuli-interactive-toy relative block w-full opacity-92 hover:opacity-100"
        >
          {saltando && (
            <span
              data-testid="molly-walk-greeting"
              className="yuli-pop-label pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-white/95 border border-secondary/40 text-[11px] font-extrabold text-secondary shadow-sm"
            >
              Guau!
            </span>
          )}
          <div className={saltando ? 'yuli-molly-hop' : 'yuli-molly-stride'}>
            <div style={esDerechaAIzquierda ? { transform: 'scaleX(-1)' } : undefined}>
              <MollyCaminandoSVG />
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
