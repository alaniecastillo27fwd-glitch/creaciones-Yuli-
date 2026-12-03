import { useId } from 'react';

const SIZE_MAP = {
  xs: 'w-6 h-6',
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16'
};

export default function MollyPoodleAvatar({ size = 'md', className = '' }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `mollyBg-${uid}`;
  const furId = `mollyFur-${uid}`;
  const earId = `mollyEarFur-${uid}`;
  const bowId = `mollyBow-${uid}`;
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full shrink-0 overflow-hidden bg-[#FFF4F9] border-2 border-secondary/40 shadow-sm ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        role="img"
        aria-label="Molly, perrita French Poodle mascota de Creaciones Yuli"
      >
        <defs>
          <radialGradient id={bgId} cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#FFFBFD" />
            <stop offset="68%" stopColor="#FCE6F0" />
            <stop offset="100%" stopColor="#F5CFE1" />
          </radialGradient>
          <linearGradient id={furId} x1="60" y1="16" x2="60" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="75%" stopColor="#FFF9F3" />
            <stop offset="100%" stopColor="#F2E4D8" />
          </linearGradient>
          <linearGradient id={earId} x1="20" y1="45" x2="20" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFDFB" />
            <stop offset="100%" stopColor="#EEDCD0" />
          </linearGradient>
          <linearGradient id={bowId} x1="42" y1="12" x2="78" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EB3D92" />
            <stop offset="100%" stopColor="#B81466" />
          </linearGradient>
        </defs>

        {/* Fondo cálido */}
        <circle cx="60" cy="60" r="60" fill={`url(#${bgId})`} />

        {/* Pecho esponjoso */}
        <path
          d="M34 112 C34 94, 44 86, 60 86 C76 86, 86 94, 86 112 Z"
          fill={`url(#${furId})`}
          stroke="#D7C1B2"
          strokeWidth="1.6"
        />
        <circle cx="46" cy="105" r="8" fill="#FFFDF9" />
        <circle cx="60" cy="107" r="9" fill="#FFFDF9" />
        <circle cx="74" cy="105" r="8" fill="#FFFDF9" />

        {/* Oreja izquierda rizada (estilo French Poodle) */}
        <g stroke="#D4BDB0" strokeWidth="1.5">
          <circle cx="27" cy="56" r="10.5" fill={`url(#${earId})`} />
          <circle cx="23" cy="68" r="10.5" fill={`url(#${earId})`} />
          <circle cx="27" cy="80" r="9.5" fill={`url(#${earId})`} />
          <circle cx="34" cy="72" r="8.5" fill={`url(#${earId})`} />
        </g>
        {/* Suavizado interno oreja izquierda */}
        <circle cx="28" cy="66" r="9" fill="#FFFDF9" />

        {/* Oreja derecha rizada (estilo French Poodle) */}
        <g stroke="#D4BDB0" strokeWidth="1.5">
          <circle cx="93" cy="56" r="10.5" fill={`url(#${earId})`} />
          <circle cx="97" cy="68" r="10.5" fill={`url(#${earId})`} />
          <circle cx="93" cy="80" r="9.5" fill={`url(#${earId})`} />
          <circle cx="86" cy="72" r="8.5" fill={`url(#${earId})`} />
        </g>
        {/* Suavizado interno oreja derecha */}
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

        {/* Pompón / copete rizado característico de French Poodle */}
        <g stroke="#D4BDB0" strokeWidth="1.5">
          <circle cx="41" cy="40" r="10.5" fill="#FFFFFF" />
          <circle cx="52" cy="33" r="11.5" fill="#FFFFFF" />
          <circle cx="66" cy="33" r="11.5" fill="#FFFFFF" />
          <circle cx="79" cy="40" r="10.5" fill="#FFFFFF" />
          <circle cx="60" cy="41" r="11.5" fill="#FFFFFF" />
        </g>
        {/* Relleno continuo del copete para ocultar trazos internos */}
        <ellipse cx="60" cy="39" rx="21" ry="10.5" fill="#FFFFFF" />
        {/* Detalles suaves de rizos */}
        <path
          d="M44 38 C46 34, 51 34, 53 37 M67 37 C69 34, 74 34, 76 38 M55 32 C58 29, 62 29, 65 32"
          stroke="#E5D3C7"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Lacito fucsia de Creaciones Yuli sobre el copete */}
        <g transform="translate(60, 23) rotate(-6)">
          {/* Cintas colgantes del lazo */}
          <path d="M-3 3 L-9 13 L-2 11 Z" fill="#B81466" />
          <path d="M3 3 L9 13 L2 11 Z" fill="#B81466" />
          {/* Ala izquierda del lazo */}
          <path
            d="M-2 0 C-9 -8, -19 -6, -18 2 C-17 9, -8 9, -2 3 Z"
            fill={`url(#${bowId})`}
            stroke="#941052"
            strokeWidth="1.2"
          />
          {/* Ala derecha del lazo */}
          <path
            d="M2 0 C9 -8, 19 -6, 18 2 C17 9, 8 9, 2 3 Z"
            fill={`url(#${bowId})`}
            stroke="#941052"
            strokeWidth="1.2"
          />
          {/* Brillos suaves del lazo */}
          <path d="M-12 -1 C-9 -3, -6 -2, -5 0" stroke="#FF97CA" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M12 -1 C9 -3, 6 -2, 5 0" stroke="#FF97CA" strokeWidth="1.3" strokeLinecap="round" />
          {/* Nudo central */}
          <ellipse cx="0" cy="1.5" rx="4.2" ry="3.8" fill="#D11D78" stroke="#941052" strokeWidth="1.2" />
        </g>

        {/* Mejillas esponjosas y rubor rosado */}
        <ellipse cx="42" cy="69" rx="5.5" ry="3.3" fill="#F8A8C8" opacity="0.6" />
        <ellipse cx="78" cy="69" rx="5.5" ry="3.3" fill="#F8A8C8" opacity="0.6" />

        {/* Pestañas delicadas */}
        <path d="M41 58 L37.5 55.5 M42.5 55.5 L39.5 52.8" stroke="#3A252C" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M79 58 L82.5 55.5 M77.5 55.5 L80.5 52.8" stroke="#3A252C" strokeWidth="1.4" strokeLinecap="round" />

        {/* Ojos brillantes expresivos */}
        <circle cx="48" cy="60" r="5.1" fill="#2A1D22" />
        <circle cx="72" cy="60" r="5.1" fill="#2A1D22" />
        <circle cx="46.4" cy="58.2" r="1.9" fill="#FFFFFF" />
        <circle cx="70.4" cy="58.2" r="1.9" fill="#FFFFFF" />
        <circle cx="49.7" cy="62" r="0.9" fill="#FFFFFF" opacity="0.85" />
        <circle cx="73.7" cy="62" r="0.9" fill="#FFFFFF" opacity="0.85" />

        {/* Hocico tierno */}
        <ellipse cx="60" cy="70.5" rx="11.5" ry="8.5" fill="#FFFFFF" />

        {/* Naricita de botón */}
        <ellipse cx="60" cy="67.2" rx="4.4" ry="3.2" fill="#3C272C" />
        <ellipse cx="58.6" cy="66.2" rx="1.4" ry="0.8" fill="#FFFFFF" opacity="0.7" />

        {/* Sonrisa alegre y lengüita rosada */}
        <path
          d="M54 73.2 C56 76.2, 59 75.5, 60 72.8 C61 75.5, 64 76.2, 66 73.2"
          stroke="#4A3036"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M57.6 74.8 C57.6 78.6, 62.4 78.6, 62.4 74.8 Z"
          fill="#F26B9E"
        />

        {/* Collar turquesa de Creaciones Yuli */}
        <path
          d="M42 86.5 Q60 94.5 78 86.5"
          stroke="#006B7D"
          strokeWidth="5.2"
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

        {/* Medallita dorada en forma de corazón */}
        <path
          d="M60 99.5 C57.2 97.2, 54.4 95.3, 54.4 92.8 C54.4 91.1, 55.7 89.9, 57.3 89.9 C58.4 89.9, 59.4 90.5, 60 91.5 C60.6 90.5, 61.6 89.9, 62.7 89.9 C64.3 89.9, 65.6 91.1, 65.6 92.8 C65.6 95.3, 62.8 97.2, 60 99.5 Z"
          fill="#F4B924"
          stroke="#B8820A"
          strokeWidth="1"
        />
        <circle cx="57.4" cy="92.2" r="0.9" fill="#FFF4C2" />
      </svg>
    </span>
  );
}
