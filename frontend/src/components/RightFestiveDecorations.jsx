import { useLayout } from '../context/LayoutContext';
import logoOficial from '../assets/logo-creaciones-yuli.png';

function PinataArtesanalSVG() {
  return (
    <svg
      viewBox="0 0 176 236"
      className="w-[116px] 2xl:w-[136px] h-auto overflow-visible"
      style={{ filter: 'drop-shadow(0 10px 16px rgba(41, 37, 36, 0.16))' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cone-aqua" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4DD0E1" />
          <stop offset="100%" stopColor="#00838F" />
        </linearGradient>
        <linearGradient id="cone-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE082" />
          <stop offset="55%" stopColor="#FFB300" />
          <stop offset="100%" stopColor="#EF6C00" />
        </linearGradient>
        <linearGradient id="cone-purple" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#BA68C8" />
          <stop offset="100%" stopColor="#6A1B9A" />
        </linearGradient>
        <linearGradient id="cone-pink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF5CA8" />
          <stop offset="55%" stopColor="#E91E8C" />
          <stop offset="100%" stopColor="#AD1457" />
        </linearGradient>
        <radialGradient id="pinata-sheen" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="60%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#3E0022" stopOpacity="0.16" />
        </radialGradient>
      </defs>

      {/* Cuerda trenzada con lazo decorativo */}
      <line
        x1="88"
        y1="0"
        x2="88"
        y2="56"
        stroke="#007B8A"
        strokeWidth="3"
        strokeDasharray="5 3"
        strokeLinecap="round"
      />
      {/* Lazo fucsia y dorado en el nudo superior */}
      <g transform="translate(88, 52)">
        <path d="M0 0 C-12 -10, -18 2, -6 5 Z" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
        <path d="M0 0 C12 -10, 18 2, 6 5 Z" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
        <path d="M-2 3 C-6 11, -9 14, -12 16" stroke="#FFC107" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M2 3 C6 11, 9 14, 12 16" stroke="#FFC107" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="0" cy="1" r="4.2" fill="#FFC107" stroke="#ffffff" strokeWidth="1.4" />
      </g>

      <g transform="translate(13, 12)">
        {/* Tiras triples de papel crepé ondeando desde los 6 picos */}
        {/* Pico superior izquierdo */}
        <path d="M35 54 C20 49, 13 40, 8 32" stroke="#FFC107" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M34 59 C18 59, 11 52, 4 46" stroke="#E91E8C" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M36 62 C24 67, 16 66, 9 62" stroke="#26B6C6" strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {/* Pico superior derecho */}
        <path d="M114 50 C126 42, 133 34, 140 26" stroke="#E91E8C" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M116 55 C130 51, 138 46, 145 41" stroke="#26B6C6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M115 60 C128 62, 137 60, 144 57" stroke="#FFC107" strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {/* Pico derecho */}
        <path d="M131 106 C142 110, 148 119, 152 128" stroke="#FFC107" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M129 111 C138 119, 142 128, 144 138" stroke="#00A5B8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M126 115 C132 125, 134 134, 134 143" stroke="#E91E8C" strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {/* Pico inferior derecho */}
        <path d="M111 160 C117 174, 124 184, 132 192" stroke="#E91E8C" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M106 162 C109 178, 114 189, 119 199" stroke="#FFC107" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M101 163 C101 177, 103 189, 106 198" stroke="#8E44AD" strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {/* Pico inferior izquierdo */}
        <path d="M48 162 C41 177, 34 186, 26 194" stroke="#FFC107" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M53 164 C49 180, 44 191, 39 201" stroke="#E91E8C" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M58 164 C57 178, 55 190, 52 199" stroke="#26B6C6" strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {/* Pico izquierdo */}
        <path d="M20 110 C10 117, 4 126, 0 135" stroke="#7E42B4" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M22 104 C10 105, 4 111, -2 117" stroke="#FFC107" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M24 115 C15 124, 11 133, 9 143" stroke="#E91E8C" strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {/* 6 PICOS ARTESANALES CON GRADIENTE, BANDAS DE PAPEL CREPÉ Y DETALLES */}
        {/* 1. Superior izquierdo (Turquesa + bandas dorada y rosa) */}
        <g>
          <polygon points="56,84 32,52 75,72" fill="url(#cone-aqua)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
          <path d="M44 68 L62 66" stroke="#E0F7FA" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <path d="M50 76 L69 71" stroke="#FFC107" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="43" cy="60" r="2.2" fill="#FFE082" />
        </g>

        {/* 2. Superior derecho (Oro + bandas fucsia y blanco) */}
        <g>
          <polygon points="77,72 118,48 98,86" fill="url(#cone-gold)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
          <path d="M90 65 L108 69" stroke="#FFF8E1" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <path d="M84 74 L103 78" stroke="#E91E8C" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="106" cy="58" r="2.2" fill="#ffffff" />
        </g>

        {/* 3. Derecho (Morado + bandas aqua y oro) */}
        <g>
          <polygon points="99,88 134,107 97,124" fill="url(#cone-purple)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
          <path d="M111 95 L110 117" stroke="#E1BEE7" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <path d="M103 91 L102 120" stroke="#26B6C6" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="122" cy="107" r="2.4" fill="#FFC107" />
        </g>

        {/* 4. Inferior derecho (Turquesa + bandas fucsia y crema) */}
        <g>
          <polygon points="96,124 112,163 77,138" fill="url(#cone-aqua)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
          <path d="M87 145 L105 142" stroke="#E0F7FA" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <path d="M82 136 L101 133" stroke="#E91E8C" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="103" cy="152" r="2.2" fill="#FFE082" />
        </g>

        {/* 5. Inferior izquierdo (Morado + bandas oro y rosa) */}
        <g>
          <polygon points="75,138 48,165 55,124" fill="url(#cone-purple)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
          <path d="M52 146 L68 148" stroke="#FFE082" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M54 136 L72 139" stroke="#FF80AB" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <circle cx="56" cy="154" r="2.2" fill="#26B6C6" />
        </g>

        {/* 6. Izquierdo (Fucsia + bandas oro y lila) */}
        <g>
          <polygon points="55,124 18,108 55,88" fill="url(#cone-pink)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
          <path d="M40 96 L41 118" stroke="#FCE4EC" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <path d="M48 92 L49 121" stroke="#FFC107" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="30" cy="108" r="2.4" fill="#FFE082" />
        </g>

        {/* CORONA EXTERIOR DE FLECOS EN CAPAS (PAPEL CREPÉ ARTESANAL) */}
        <circle
          cx="75"
          cy="107"
          r="34"
          fill="#E91E8C"
          stroke="#ffffff"
          strokeWidth="3.5"
        />
        <circle
          cx="75"
          cy="107"
          r="31"
          fill="none"
          stroke="#FF80AB"
          strokeWidth="4.2"
          strokeDasharray="3.5 3.5"
        />
        <circle
          cx="75"
          cy="107"
          r="26"
          fill="#D81B7A"
          stroke="#FFE082"
          strokeWidth="1.8"
          strokeDasharray="2 3"
        />

        {/* MOSAICO DE COLORES DEL CENTRO (IGUAL AL LOGOTIPO OFICIAL) */}
        <g clipPath="url(#none)">
          <path d="M54 98 Q68 80 84 89 Q75 109 58 113 Z" fill="#FFC107" />
          <path d="M79 87 Q99 93 97 112 Q81 116 74 102 Z" fill="#26B6C6" />
          <path d="M58 112 Q72 105 83 123 Q67 130 56 121 Z" fill="#7E42B4" />
          <path d="M78 112 Q96 111 93 124 Q82 131 74 122 Z" fill="#FFB300" />
          {/* Detalles de flequitos y chispitas de escarcha en el centro */}
          <path d="M58 100 Q65 95 72 99" stroke="#FFF8E1" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M81 98 Q87 95 92 100" stroke="#E0F7FA" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M62 118 Q69 115 75 119" stroke="#E1BEE7" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {/* Botón central de estrella festiva */}
          <circle cx="75" cy="107" r="7.5" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.8" />
          <path
            d="M75 101.8 L76.6 105.4 L80.2 107 L76.6 108.6 L75 112.2 L73.4 108.6 L69.8 107 L73.4 105.4 Z"
            fill="#FFE082"
          />
        </g>

        {/* Brillo esférico sutil 3D */}
        <circle cx="75" cy="107" r="32" fill="url(#pinata-sheen)" />
      </g>
    </svg>
  );
}

function BanderinesFiestaSVG() {
  return (
    <svg viewBox="0 0 186 68" className="w-[162px] 2xl:w-[178px] h-auto overflow-visible" aria-hidden="true">
      {/* Cuerda principal y segunda cuerda fina dorada */}
      <path d="M4 14 Q94 38 184 8" fill="none" stroke="#007B8A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 18 Q94 42 182 12" fill="none" stroke="#FFC107" strokeWidth="1.3" strokeDasharray="3 4" opacity="0.85" />

      {/* Banderín 1: Morado con lunares */}
      <g transform="translate(12, 16) rotate(14)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#8E44AD" stroke="#ffffff" strokeWidth="2" />
        <circle cx="7" cy="9" r="2.2" fill="#FFE082" />
        <circle cx="17" cy="11" r="2.2" fill="#26B6C6" />
        <circle cx="12" cy="18" r="2" fill="#FF80AB" />
      </g>

      {/* Banderín 2: Turquesa con corazón/punto fucsia */}
      <g transform="translate(46, 23) rotate(8)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#26B6C6" stroke="#ffffff" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.5" fill="#E91E8C" />
        <circle cx="12" cy="12" r="1.8" fill="#FFE082" />
      </g>

      {/* Banderín 3: Verde lima con chevron */}
      <g transform="translate(80, 26) rotate(2)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#8BC34A" stroke="#ffffff" strokeWidth="2" />
        <path d="M3 8 L12 14 L21 8" stroke="#ffffff" strokeWidth="2" fill="none" />
        <path d="M3 15 L12 21 L21 15" stroke="#ffffff" strokeWidth="2" fill="none" />
      </g>

      {/* Banderín 4: Fucsia con rayas diagonales */}
      <g transform="translate(115, 24) rotate(-6)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#E91E8C" stroke="#ffffff" strokeWidth="2" />
        <line x1="4" y1="2" x2="21" y2="19" stroke="#ffffff" strokeWidth="2.5" />
        <line x1="12" y1="2" x2="22" y2="12" stroke="#FFE082" strokeWidth="2.2" />
      </g>

      {/* Banderín 5: Dorado con estrella */}
      <g transform="translate(148, 16) rotate(-14)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#FFB300" stroke="#ffffff" strokeWidth="2" />
        <path d="M12 6 L13.8 10.6 L18.4 12.2 L13.8 13.8 L12 18.4 L10.2 13.8 L5.6 12.2 L10.2 10.6 Z" fill="#ffffff" />
      </g>
    </svg>
  );
}

function GlobosFiestaSVG() {
  return (
    <svg viewBox="0 0 84 118" className="w-[64px] 2xl:w-[74px] h-auto overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="balloon-pink" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FF80AB" />
          <stop offset="55%" stopColor="#E91E8C" />
          <stop offset="100%" stopColor="#A3125B" />
        </radialGradient>
        <radialGradient id="balloon-teal" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#80DEEA" />
          <stop offset="55%" stopColor="#0097A7" />
          <stop offset="100%" stopColor="#005461" />
        </radialGradient>
      </defs>

      {/* Cordones rizados */}
      <path d="M28 60 C22 76, 36 86, 26 106" stroke="#FFC107" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M57 52 C64 68, 48 80, 56 100" stroke="#E91E8C" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* Globo trasero turquesa */}
      <g transform="translate(57, 29) rotate(10)">
        <ellipse cx="0" cy="0" rx="18" ry="22" fill="url(#balloon-teal)" stroke="#ffffff" strokeWidth="2" />
        <ellipse cx="-6" cy="-7" rx="4" ry="7" fill="#ffffff" opacity="0.45" transform="rotate(-18 -6 -7)" />
        <polygon points="-3,22 3,22 0,26" fill="#007B8A" />
      </g>

      {/* Globo delantero fucsia */}
      <g transform="translate(28, 36) rotate(-8)">
        <ellipse cx="0" cy="0" rx="20" ry="24" fill="url(#balloon-pink)" stroke="#ffffff" strokeWidth="2.2" />
        <ellipse cx="-7" cy="-8" rx="4.5" ry="8" fill="#ffffff" opacity="0.45" transform="rotate(-18 -7 -8)" />
        <circle cx="7" cy="4" r="2.2" fill="#FFE082" opacity="0.9" />
        <circle cx="-4" cy="10" r="1.8" fill="#ffffff" opacity="0.85" />
        <polygon points="-3.5,24 3.5,24 0,28" fill="#D81B7A" />
      </g>
    </svg>
  );
}

function RosetonPapelSVG() {
  const petalos = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 70 70" className="w-[46px] 2xl:w-[54px] h-auto" aria-hidden="true">
      <g transform="translate(35, 35)">
        {petalos.map((deg, idx) => (
          <path
            key={deg}
            d="M0 0 L-7 -28 Q0 -33 7 -28 Z"
            transform={`rotate(${deg})`}
            fill={idx % 3 === 0 ? '#26B6C6' : idx % 3 === 1 ? '#FFE082' : '#F07BB3'}
            stroke="#ffffff"
            strokeWidth="1.2"
          />
        ))}
        <circle cx="0" cy="0" r="14" fill="#D81B7A" stroke="#ffffff" strokeWidth="2" />
        <circle cx="0" cy="0" r="7" fill="#FFC107" stroke="#ffffff" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

function GorroFiestaSVG() {
  return (
    <svg viewBox="0 0 60 66" className="w-[40px] 2xl:w-[46px] h-auto" aria-hidden="true">
      {/* Cono del gorrito */}
      <polygon points="30,10 10,56 50,56" fill="#007B8A" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Franjas decorativas */}
      <path d="M22 29 L38 29" stroke="#FFC107" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M16 42 L44 42" stroke="#E91E8C" strokeWidth="4" strokeLinecap="round" />
      <circle cx="30" cy="21" r="2.2" fill="#ffffff" />
      <circle cx="24" cy="35" r="2" fill="#80DEEA" />
      <circle cx="36" cy="35" r="2" fill="#FFE082" />
      {/* Base de bolitas de papel */}
      <circle cx="14" cy="56" r="4" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="22" cy="57" r="4" fill="#FFC107" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="30" cy="57.5" r="4" fill="#26B6C6" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="38" cy="57" r="4" fill="#8E44AD" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="46" cy="56" r="4" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
      {/* Pompón superior */}
      <circle cx="30" cy="9" r="6.5" fill="#FFC107" stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
}

function CarameloSVG({ color = '#E91E8C', accent = '#FFC107', className = '' }) {
  return (
    <svg viewBox="0 0 48 30" className={className} aria-hidden="true">
      <polygon points="3,6 14,15 3,24" fill={color} stroke="#ffffff" strokeWidth="1.8" />
      <polygon points="45,6 34,15 45,24" fill={color} stroke="#ffffff" strokeWidth="1.8" />
      <ellipse cx="24" cy="15" rx="11.5" ry="8.5" fill={color} stroke="#ffffff" strokeWidth="2" />
      <path d="M19 8 Q24 15 19 22" stroke={accent} strokeWidth="2.4" fill="none" />
      <path d="M27 8 Q32 15 27 22" stroke="#ffffff" strokeWidth="1.9" fill="none" opacity="0.88" />
      <ellipse cx="21" cy="11.5" rx="3" ry="1.4" fill="#ffffff" opacity="0.45" />
    </svg>
  );
}

export default function RightFestiveDecorations() {
  const { esBarraLateral } = useLayout();

  return (
    <div
      aria-hidden="true"
      className="hidden lg:block fixed top-0 right-0 h-screen w-32 2xl:w-40 pointer-events-none z-30 select-none overflow-visible"
    >
      {/* 1. Banderines festivos detallados en la esquina superior derecha */}
      <div
        className={`yuli-bunting-corner absolute right-0 transition-[top] duration-300 ${
          esBarraLateral ? 'top-0' : 'top-[78px]'
        }`}
      >
        <BanderinesFiestaSVG />
      </div>

      {/* 2. Piñata artesanal de estrella estilo logotipo balanceándose suavemente */}
      <div
        className={`absolute right-1.5 2xl:right-3 transition-[top] duration-300 ${
          esBarraLateral ? 'top-5' : 'top-[86px]'
        }`}
      >
        <div className="yuli-pinata-pendulum">
          <PinataArtesanalSVG />
        </div>
      </div>

      {/* 3. Ramo de globos festivos flotando suavemente */}
      <div className="yuli-balloon absolute top-[41%] right-2 2xl:right-4 opacity-95">
        <GlobosFiestaSVG />
      </div>

      {/* Estrellita brillante dorada y confeti */}
      <svg
        viewBox="0 0 24 24"
        className="yuli-sparkle absolute top-[54%] right-14 2xl:right-20 w-5 h-5 text-[#FFC107] drop-shadow-sm"
      >
        <path
          fill="currentColor"
          d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
        />
      </svg>

      {/* 4. Rosetón de papel artesanal girando despacio */}
      <div className="yuli-rosette absolute top-[57%] right-3 2xl:right-5 opacity-95 drop-shadow-sm">
        <RosetonPapelSVG />
      </div>

      {/* 5. Caramelo fucsia + serpentina festiva */}
      <div className="yuli-float-1 absolute top-[66%] right-10 2xl:right-14 opacity-95">
        <CarameloSVG color="#E91E8C" accent="#FFC107" className="w-10 h-auto drop-shadow-sm" />
      </div>

      <svg
        viewBox="0 0 46 66"
        className="yuli-float-2 absolute top-[68%] right-1 2xl:right-3 w-9 h-14 opacity-90"
      >
        <path
          d="M24 4 C8 14, 38 26, 18 40 C6 48, 26 55, 21 62"
          stroke="#26B6C6"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="10" cy="24" r="3.6" fill="#E91E8C" />
        <polygon points="34,40 40,46 32,48" fill="#FFC107" />
        <circle cx="14" cy="54" r="2.8" fill="#8E44AD" />
      </svg>

      {/* 6. Gorrito de fiesta artesanal + caramelo turquesa */}
      <div className="yuli-float-3 absolute top-[72%] right-4 2xl:right-7 opacity-95 drop-shadow-sm">
        <GorroFiestaSVG />
      </div>

      <div className="yuli-float-2 absolute top-[77%] right-14 2xl:right-20 opacity-90">
        <CarameloSVG color="#26B6C6" accent="#E91E8C" className="w-8 h-auto drop-shadow-sm" />
      </div>

      <svg
        viewBox="0 0 24 24"
        className="yuli-sparkle absolute top-[79%] right-4 2xl:right-6 w-4 h-4 text-[#D81B7A]"
        style={{ animationDelay: '1.2s' }}
      >
        <path
          fill="currentColor"
          d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
        />
      </svg>

      {/* 7. Sello decorativo flotante del logotipo oficial (ubicado arriba del botón flotante de Molly) */}
      <div className="yuli-logo-surface yuli-float-1 absolute bottom-28 right-3 2xl:right-5 w-[72px] h-[48px] rounded-2xl bg-white px-1.5 py-1 border-2 border-primary-fixed-dim/90 shadow-[0_8px_20px_rgba(0,123,138,0.18)] flex items-center justify-center">
        <img
          src={logoOficial}
          alt=""
          className="w-full h-full object-contain rounded-lg"
        />
      </div>
    </div>
  );
}
