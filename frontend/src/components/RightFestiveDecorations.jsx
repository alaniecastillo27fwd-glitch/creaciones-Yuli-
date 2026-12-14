import { useState, useRef, useEffect, useCallback } from 'react';
import { useLayout } from '../context/LayoutContext';
import logoOficial from '../assets/logo-creaciones-yuli.png';

export const PINATA_HITS_TO_BREAK = 5;
export const PINATA_RESPAWN_MS = 4000;
export const BALLOON_RESPAWN_MS = 3500;

const PINATA_CONFETTI = [
  { id: 1, tx: '-74px', ty: '-26px', rot: '-210deg', color: '#E91E8C', shape: 'candy' },
  { id: 2, tx: '-56px', ty: '48px', rot: '185deg', color: '#FFC107', shape: 'rect' },
  { id: 3, tx: '-38px', ty: '84px', rot: '-160deg', color: '#26B6C6', shape: 'circle' },
  { id: 4, tx: '-18px', ty: '96px', rot: '260deg', color: '#8E44AD', shape: 'candy' },
  { id: 5, tx: '10px', ty: '102px', rot: '-240deg', color: '#E91E8C', shape: 'rect' },
  { id: 6, tx: '34px', ty: '82px', rot: '190deg', color: '#8BC34A', shape: 'circle' },
  { id: 7, tx: '52px', ty: '42px', rot: '-175deg', color: '#FFC107', shape: 'candy' },
  { id: 8, tx: '-68px', ty: '12px', rot: '150deg', color: '#26B6C6', shape: 'rect' },
  { id: 9, tx: '48px', ty: '-18px', rot: '-220deg', color: '#8E44AD', shape: 'circle' },
  { id: 10, tx: '-26px', ty: '-44px', rot: '290deg', color: '#FFC107', shape: 'star' },
  { id: 11, tx: '24px', ty: '-36px', rot: '-190deg', color: '#E91E8C', shape: 'star' },
  { id: 12, tx: '-6px', ty: '64px', rot: '310deg', color: '#0097A7', shape: 'candy' },
  { id: 13, tx: '-48px', ty: '68px', rot: '-270deg', color: '#FF80AB', shape: 'rect' },
  { id: 14, tx: '36px', ty: '62px', rot: '215deg', color: '#FFB300', shape: 'circle' }
];

const BALLOON_SHARDS = [
  { id: 1, tx: '-34px', ty: '-22px', rot: '-140deg' },
  { id: 2, tx: '32px', ty: '-24px', rot: '160deg' },
  { id: 3, tx: '-28px', ty: '24px', rot: '-190deg' },
  { id: 4, tx: '30px', ty: '26px', rot: '175deg' },
  { id: 5, tx: '0px', ty: '-36px', rot: '90deg' },
  { id: 6, tx: '2px', ty: '34px', rot: '-110deg' },
  { id: 7, tx: '-38px', ty: '2px', rot: '120deg' },
  { id: 8, tx: '38px', ty: '0px', rot: '-120deg' }
];

function PinataArtesanalSVG({ golpes = 0, rota = false }) {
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

      {/* Cuerda trenzada con lazo decorativo (permanece colgando cuando se rompe) */}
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
      <g transform="translate(88, 52)">
        <path d="M0 0 C-12 -10, -18 2, -6 5 Z" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
        <path d="M0 0 C12 -10, 18 2, 6 5 Z" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
        <path d="M-2 3 C-6 11, -9 14, -12 16" stroke="#FFC107" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M2 3 C6 11, 9 14, 12 16" stroke="#FFC107" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="0" cy="1" r="4.2" fill="#FFC107" stroke="#ffffff" strokeWidth="1.4" />
      </g>

      {!rota && (
        <g transform="translate(13, 12)">
          {/* Tiras triples de papel crepé ondeando desde los 6 picos */}
          <path d="M35 54 C20 49, 13 40, 8 32" stroke="#FFC107" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M34 59 C18 59, 11 52, 4 46" stroke="#E91E8C" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M36 62 C24 67, 16 66, 9 62" stroke="#26B6C6" strokeWidth="2.2" fill="none" strokeLinecap="round" />

          <path d="M114 50 C126 42, 133 34, 140 26" stroke="#E91E8C" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M116 55 C130 51, 138 46, 145 41" stroke="#26B6C6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M115 60 C128 62, 137 60, 144 57" stroke="#FFC107" strokeWidth="2.2" fill="none" strokeLinecap="round" />

          <path d="M131 106 C142 110, 148 119, 152 128" stroke="#FFC107" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M129 111 C138 119, 142 128, 144 138" stroke="#00A5B8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M126 115 C132 125, 134 134, 134 143" stroke="#E91E8C" strokeWidth="2.2" fill="none" strokeLinecap="round" />

          <path d="M111 160 C117 174, 124 184, 132 192" stroke="#E91E8C" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M106 162 C109 178, 114 189, 119 199" stroke="#FFC107" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M101 163 C101 177, 103 189, 106 198" stroke="#8E44AD" strokeWidth="2.2" fill="none" strokeLinecap="round" />

          <path d="M48 162 C41 177, 34 186, 26 194" stroke="#FFC107" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M53 164 C49 180, 44 191, 39 201" stroke="#E91E8C" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M58 164 C57 178, 55 190, 52 199" stroke="#26B6C6" strokeWidth="2.2" fill="none" strokeLinecap="round" />

          <path d="M20 110 C10 117, 4 126, 0 135" stroke="#7E42B4" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M22 104 C10 105, 4 111, -2 117" stroke="#FFC107" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M24 115 C15 124, 11 133, 9 143" stroke="#E91E8C" strokeWidth="2.2" fill="none" strokeLinecap="round" />

          {/* 6 PICOS ARTESANALES */}
          <g>
            <polygon points="56,84 32,52 75,72" fill="url(#cone-aqua)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M44 68 L62 66" stroke="#E0F7FA" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
            <path d="M50 76 L69 71" stroke="#FFC107" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="43" cy="60" r="2.2" fill="#FFE082" />
          </g>

          <g>
            <polygon points="77,72 118,48 98,86" fill="url(#cone-gold)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M90 65 L108 69" stroke="#FFF8E1" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
            <path d="M84 74 L103 78" stroke="#E91E8C" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="106" cy="58" r="2.2" fill="#ffffff" />
          </g>

          <g>
            <polygon points="99,88 134,107 97,124" fill="url(#cone-purple)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M111 95 L110 117" stroke="#E1BEE7" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
            <path d="M103 91 L102 120" stroke="#26B6C6" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="122" cy="107" r="2.4" fill="#FFC107" />
          </g>

          <g>
            <polygon points="96,124 112,163 77,138" fill="url(#cone-aqua)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M87 145 L105 142" stroke="#E0F7FA" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
            <path d="M82 136 L101 133" stroke="#E91E8C" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="103" cy="152" r="2.2" fill="#FFE082" />
          </g>

          <g>
            <polygon points="75,138 48,165 55,124" fill="url(#cone-purple)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M52 146 L68 148" stroke="#FFE082" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M54 136 L72 139" stroke="#FF80AB" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
            <circle cx="56" cy="154" r="2.2" fill="#26B6C6" />
          </g>

          <g>
            <polygon points="55,124 18,108 55,88" fill="url(#cone-pink)" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M40 96 L41 118" stroke="#FCE4EC" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
            <path d="M48 92 L49 121" stroke="#FFC107" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="30" cy="108" r="2.4" fill="#FFE082" />
          </g>

          {/* CORONA EXTERIOR DE FLECOS EN CAPAS */}
          <circle cx="75" cy="107" r="34" fill="#E91E8C" stroke="#ffffff" strokeWidth="3.5" />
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

          {/* MOSAICO DE COLORES DEL CENTRO */}
          <g>
            <path d="M54 98 Q68 80 84 89 Q75 109 58 113 Z" fill="#FFC107" />
            <path d="M79 87 Q99 93 97 112 Q81 116 74 102 Z" fill="#26B6C6" />
            <path d="M58 112 Q72 105 83 123 Q67 130 56 121 Z" fill="#7E42B4" />
            <path d="M78 112 Q96 111 93 124 Q82 131 74 122 Z" fill="#FFB300" />
            <path d="M58 100 Q65 95 72 99" stroke="#FFF8E1" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M81 98 Q87 95 92 100" stroke="#E0F7FA" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M62 118 Q69 115 75 119" stroke="#E1BEE7" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <circle cx="75" cy="107" r="7.5" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.8" />
            <path
              d="M75 101.8 L76.6 105.4 L80.2 107 L76.6 108.6 L75 112.2 L73.4 108.6 L69.8 107 L73.4 105.4 Z"
              fill="#FFE082"
            />
          </g>

          <circle cx="75" cy="107" r="32" fill="url(#pinata-sheen)" />

          {/* Grietas progresivas al golpear la piñata (golpes 2, 3 y 4) */}
          {golpes >= 2 && (
            <path
              d="M62 86 L69 96 L64 104"
              stroke="#3E0022"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {golpes >= 3 && (
            <path
              d="M90 92 L82 103 L88 114 L79 124"
              stroke="#3E0022"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {golpes >= 4 && (
            <path
              d="M52 114 L65 110 L75 121 L86 116 L98 122"
              stroke="#3E0022"
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      )}
    </svg>
  );
}

function BanderinesFiestaSVG() {
  return (
    <svg viewBox="0 0 186 68" className="w-[162px] 2xl:w-[178px] h-auto overflow-visible" aria-hidden="true">
      <path d="M4 14 Q94 38 184 8" fill="none" stroke="#007B8A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 18 Q94 42 182 12" fill="none" stroke="#FFC107" strokeWidth="1.3" strokeDasharray="3 4" opacity="0.85" />

      <g transform="translate(12, 16) rotate(14)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#8E44AD" stroke="#ffffff" strokeWidth="2" />
        <circle cx="7" cy="9" r="2.2" fill="#FFE082" />
        <circle cx="17" cy="11" r="2.2" fill="#26B6C6" />
        <circle cx="12" cy="18" r="2" fill="#FF80AB" />
      </g>

      <g transform="translate(46, 23) rotate(8)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#26B6C6" stroke="#ffffff" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.5" fill="#E91E8C" />
        <circle cx="12" cy="12" r="1.8" fill="#FFE082" />
      </g>

      <g transform="translate(80, 26) rotate(2)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#8BC34A" stroke="#ffffff" strokeWidth="2" />
        <path d="M3 8 L12 14 L21 8" stroke="#ffffff" strokeWidth="2" fill="none" />
        <path d="M3 15 L12 21 L21 15" stroke="#ffffff" strokeWidth="2" fill="none" />
      </g>

      <g transform="translate(115, 24) rotate(-6)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#E91E8C" stroke="#ffffff" strokeWidth="2" />
        <line x1="4" y1="2" x2="21" y2="19" stroke="#ffffff" strokeWidth="2.5" />
        <line x1="12" y1="2" x2="22" y2="12" stroke="#FFE082" strokeWidth="2.2" />
      </g>

      <g transform="translate(148, 16) rotate(-14)">
        <polygon points="0,0 24,0 24,30 12,22 0,30" fill="#FFB300" stroke="#ffffff" strokeWidth="2" />
        <path d="M12 6 L13.8 10.6 L18.4 12.2 L13.8 13.8 L12 18.4 L10.2 13.8 L5.6 12.2 L10.2 10.6 Z" fill="#ffffff" />
      </g>
    </svg>
  );
}

function GloboIndividualSVG({ variante = 'fucsia' }) {
  const esFucsia = variante === 'fucsia';
  const gradId = esFucsia ? 'balloon-pink-solo' : 'balloon-teal-solo';

  return (
    <svg
      viewBox="0 0 54 106"
      className={esFucsia ? 'w-[44px] 2xl:w-[50px] h-auto overflow-visible' : 'w-[40px] 2xl:w-[46px] h-auto overflow-visible'}
      aria-hidden="true"
    >
      <defs>
        {esFucsia ? (
          <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FF80AB" />
            <stop offset="55%" stopColor="#E91E8C" />
            <stop offset="100%" stopColor="#A3125B" />
          </radialGradient>
        ) : (
          <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#80DEEA" />
            <stop offset="55%" stopColor="#0097A7" />
            <stop offset="100%" stopColor="#005461" />
          </radialGradient>
        )}
      </defs>

      {/* Cordón rizado */}
      <path
        d={esFucsia ? 'M27 54 C21 70, 35 80, 25 100' : 'M27 50 C34 66, 18 78, 26 98'}
        stroke={esFucsia ? '#FFC107' : '#E91E8C'}
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Cuerpo del globo */}
      <g transform={esFucsia ? 'translate(27, 29) rotate(-8)' : 'translate(27, 26) rotate(10)'}>
        <ellipse
          cx="0"
          cy="0"
          rx={esFucsia ? 20 : 18}
          ry={esFucsia ? 24 : 22}
          fill={`url(#${gradId})`}
          stroke="#ffffff"
          strokeWidth="2.2"
        />
        <ellipse
          cx="-6.5"
          cy="-7.5"
          rx="4.2"
          ry="7.5"
          fill="#ffffff"
          opacity="0.45"
          transform="rotate(-18 -6.5 -7.5)"
        />
        {esFucsia && (
          <>
            <circle cx="7" cy="4" r="2.2" fill="#FFE082" opacity="0.9" />
            <circle cx="-4" cy="10" r="1.8" fill="#ffffff" opacity="0.85" />
          </>
        )}
        <polygon
          points={esFucsia ? '-3.5,24 3.5,24 0,28' : '-3,22 3,22 0,26'}
          fill={esFucsia ? '#D81B7A' : '#007B8A'}
        />
      </g>
    </svg>
  );
}

function ExplosionGloboFX({ color = '#E91E8C' }) {
  return (
    <div
      className="relative w-[44px] h-[56px] flex items-center justify-center pointer-events-none"
      data-testid="explosion-globo"
    >
      <span
        className="yuli-burst-ring absolute w-10 h-10 rounded-full border-2"
        style={{ borderColor: color }}
      />
      {BALLOON_SHARDS.map((s) => (
        <span
          key={s.id}
          className="yuli-burst-particle absolute w-2 h-2 rounded-sm"
          style={{
            backgroundColor: s.id % 2 === 0 ? '#FFC107' : color,
            '--tx': s.tx,
            '--ty': s.ty,
            '--rot': s.rot
          }}
        />
      ))}
      <span
        className="yuli-pop-label relative text-[11px] font-extrabold tracking-wide px-1.5 py-0.5 rounded-full bg-white/95 shadow-sm border"
        style={{ color, borderColor: color }}
      >
        PUM!
      </span>
    </div>
  );
}

function ExplosionPinataFX() {
  return (
    <div
      className="absolute left-1/2 top-[94px] -translate-x-1/2 pointer-events-none z-20"
      data-testid="explosion-pinata"
    >
      <span className="yuli-burst-ring absolute -left-8 -top-8 w-16 h-16 rounded-full border-[3px] border-[#E91E8C]" />
      {PINATA_CONFETTI.map((p) => (
        <span
          key={p.id}
          className="yuli-burst-particle absolute"
          style={{
            left: 0,
            top: 0,
            width: p.shape === 'candy' ? '12px' : p.shape === 'rect' ? '9px' : '8px',
            height: p.shape === 'candy' ? '7px' : p.shape === 'rect' ? '5px' : '8px',
            borderRadius: p.shape === 'circle' || p.shape === 'candy' ? '9999px' : '2px',
            backgroundColor: p.color,
            border: '1px solid #ffffff',
            '--tx': p.tx,
            '--ty': p.ty,
            '--rot': p.rot
          }}
        />
      ))}
      <span className="yuli-pop-label block whitespace-nowrap -translate-x-1/2 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-white/95 text-[#E91E8C] border border-[#E91E8C]/40 shadow-md">
        Se rompió!
      </span>
    </div>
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
      <polygon points="30,10 10,56 50,56" fill="#007B8A" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M22 29 L38 29" stroke="#FFC107" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M16 42 L44 42" stroke="#E91E8C" strokeWidth="4" strokeLinecap="round" />
      <circle cx="30" cy="21" r="2.2" fill="#ffffff" />
      <circle cx="24" cy="35" r="2" fill="#80DEEA" />
      <circle cx="36" cy="35" r="2" fill="#FFE082" />
      <circle cx="14" cy="56" r="4" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="22" cy="57" r="4" fill="#FFC107" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="30" cy="57.5" r="4" fill="#26B6C6" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="38" cy="57" r="4" fill="#8E44AD" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="46" cy="56" r="4" fill="#E91E8C" stroke="#ffffff" strokeWidth="1.4" />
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

  // Estado interactivo de la piñata
  const [golpesPinata, setGolpesPinata] = useState(0);
  const [pinataRota, setPinataRota] = useState(false);
  const [pinataHitKey, setPinataHitKey] = useState(0);
  const [pinataRespawnAnim, setPinataRespawnAnim] = useState(false);

  // Estado interactivo independiente para cada globo
  const [globoFucsiaExplotado, setGloboFucsiaExplotado] = useState(false);
  const [globoTurquesaExplotado, setGloboTurquesaExplotado] = useState(false);
  const [globoFucsiaRespawn, setGloboFucsiaRespawn] = useState(false);
  const [globoTurquesaRespawn, setGloboTurquesaRespawn] = useState(false);

  // Interacciones extra divertidas: rosetón, caramelos y gorrito
  const [rosetonTurbo, setRosetonTurbo] = useState(false);
  const [carameloSaltando, setCarameloSaltando] = useState(false);
  const [gorroSaltando, setGorroSaltando] = useState(false);

  const timersRef = useRef([]);

  const agendar = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const handleClickPinata = () => {
    if (pinataRota) return;
    const siguiente = golpesPinata + 1;
    setPinataHitKey((k) => k + 1);

    if (siguiente >= PINATA_HITS_TO_BREAK) {
      setGolpesPinata(PINATA_HITS_TO_BREAK);
      setPinataRota(true);
      agendar(() => {
        setPinataRota(false);
        setGolpesPinata(0);
        setPinataRespawnAnim(true);
        agendar(() => setPinataRespawnAnim(false), 600);
      }, PINATA_RESPAWN_MS);
    } else {
      setGolpesPinata(siguiente);
    }
  };

  const handleExplotarGlobo = (color) => {
    if (color === 'fucsia') {
      if (globoFucsiaExplotado) return;
      setGloboFucsiaExplotado(true);
      agendar(() => {
        setGloboFucsiaExplotado(false);
        setGloboFucsiaRespawn(true);
        agendar(() => setGloboFucsiaRespawn(false), 650);
      }, BALLOON_RESPAWN_MS);
    } else {
      if (globoTurquesaExplotado) return;
      setGloboTurquesaExplotado(true);
      agendar(() => {
        setGloboTurquesaExplotado(false);
        setGloboTurquesaRespawn(true);
        agendar(() => setGloboTurquesaRespawn(false), 650);
      }, BALLOON_RESPAWN_MS);
    }
  };

  const handleGirarRoseton = () => {
    if (rosetonTurbo) return;
    setRosetonTurbo(true);
    agendar(() => setRosetonTurbo(false), 1100);
  };

  const handleSaltarCaramelo = () => {
    setCarameloSaltando(true);
    agendar(() => setCarameloSaltando(false), 560);
  };

  const handleSaltarGorro = () => {
    setGorroSaltando(true);
    agendar(() => setGorroSaltando(false), 560);
  };

  return (
    <div
      className="hidden lg:block fixed top-0 right-0 h-screen w-32 2xl:w-40 pointer-events-none z-30 select-none overflow-visible"
    >
      {/* 1. Banderines festivos detallados en la esquina superior derecha */}
      <div
        aria-hidden="true"
        className={`yuli-bunting-corner absolute right-0 transition-[top] duration-300 ${
          esBarraLateral ? 'top-0' : 'top-[78px]'
        }`}
      >
        <BanderinesFiestaSVG />
      </div>

      {/* 2. Piñata artesanal interactiva: se rompe al quinto click y vuelve a aparecer */}
      <div
        className={`absolute right-1.5 2xl:right-3 transition-[top] duration-300 ${
          esBarraLateral ? 'top-5' : 'top-[86px]'
        }`}
      >
        <div className="relative">
          <button
            type="button"
            onClick={handleClickPinata}
            aria-label="Golpear piñata artesanal"
            title={
              pinataRota
                ? 'La piñata volverá a aparecer en unos segundos'
                : '¡Dale click a la piñata!'
            }
            className={`yuli-interactive-toy block ${
              pinataRespawnAnim ? 'yuli-pop-in' : 'yuli-pinata-pendulum'
            }`}
          >
            <div key={pinataHitKey} className={pinataHitKey > 0 && !pinataRota ? 'yuli-pinata-hit' : ''}>
              <PinataArtesanalSVG golpes={golpesPinata} rota={pinataRota} />
            </div>
          </button>

          {/* Lluvia de confeti y dulces al romperse la piñata */}
          {pinataRota && <ExplosionPinataFX />}
        </div>
      </div>

      {/* 3. Ramo de globos interactivos (cada globo explota al click y vuelve a aparecer) */}
      <div className="yuli-balloon absolute top-[41%] right-2 2xl:right-4 opacity-95 w-[74px] h-[112px]">
        {/* Globo trasero turquesa */}
        <div className="absolute right-0 top-0">
          {globoTurquesaExplotado ? (
            <ExplosionGloboFX color="#0097A7" />
          ) : (
            <button
              type="button"
              onClick={() => handleExplotarGlobo('turquesa')}
              aria-label="Explotar globo turquesa"
              title="¡Click para explotar el globo turquesa!"
              className={`yuli-interactive-toy block ${
                globoTurquesaRespawn ? 'yuli-balloon-respawn' : ''
              }`}
            >
              <GloboIndividualSVG variante="turquesa" />
            </button>
          )}
        </div>

        {/* Globo delantero fucsia */}
        <div className="absolute left-0 top-2">
          {globoFucsiaExplotado ? (
            <ExplosionGloboFX color="#E91E8C" />
          ) : (
            <button
              type="button"
              onClick={() => handleExplotarGlobo('fucsia')}
              aria-label="Explotar globo fucsia"
              title="¡Click para explotar el globo fucsia!"
              className={`yuli-interactive-toy block ${
                globoFucsiaRespawn ? 'yuli-balloon-respawn' : ''
              }`}
            >
              <GloboIndividualSVG variante="fucsia" />
            </button>
          )}
        </div>
      </div>

      {/* Estrellita brillante dorada */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="yuli-sparkle absolute top-[54%] right-14 2xl:right-20 w-5 h-5 text-[#FFC107] drop-shadow-sm"
      >
        <path
          fill="currentColor"
          d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
        />
      </svg>

      {/* 4. Rosetón de papel artesanal: al hacer click gira rápido */}
      <button
        type="button"
        onClick={handleGirarRoseton}
        aria-label="Girar rosetón de papel artesanal"
        title="¡Click para hacer girar el rosetón!"
        className={`yuli-interactive-toy absolute top-[57%] right-3 2xl:right-5 opacity-95 drop-shadow-sm ${
          rosetonTurbo ? 'yuli-rosette-turbo' : 'yuli-rosette'
        }`}
      >
        <RosetonPapelSVG />
      </button>

      {/* 5. Caramelo fucsia interactivo + serpentina festiva */}
      <button
        type="button"
        onClick={handleSaltarCaramelo}
        aria-label="Hacer saltar caramelo festivo"
        title="¡Click para hacer saltar el dulce!"
        className={`yuli-interactive-toy absolute top-[66%] right-10 2xl:right-14 opacity-95 ${
          carameloSaltando ? 'yuli-candy-hop' : 'yuli-float-1'
        }`}
      >
        <CarameloSVG color="#E91E8C" accent="#FFC107" className="w-10 h-auto drop-shadow-sm" />
      </button>

      <svg
        aria-hidden="true"
        viewBox="0 0 46 66"
        className="yuli-float-2 pointer-events-none absolute top-[68%] right-1 2xl:right-3 w-9 h-14 opacity-90"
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

      {/* 6. Gorrito de fiesta artesanal interactivo + caramelo turquesa */}
      <button
        type="button"
        onClick={handleSaltarGorro}
        aria-label="Hacer saltar gorrito de fiesta"
        title="¡Click en el gorrito de fiesta!"
        className={`yuli-interactive-toy absolute top-[72%] right-4 2xl:right-7 opacity-95 drop-shadow-sm ${
          gorroSaltando ? 'yuli-candy-hop' : 'yuli-float-3'
        }`}
      >
        <GorroFiestaSVG />
      </button>

      <div
        aria-hidden="true"
        className="yuli-float-2 pointer-events-none absolute top-[77%] right-14 2xl:right-20 opacity-90"
      >
        <CarameloSVG color="#26B6C6" accent="#E91E8C" className="w-8 h-auto drop-shadow-sm" />
      </div>

      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="yuli-sparkle absolute top-[79%] right-4 2xl:right-6 w-4 h-4 text-[#D81B7A]"
        style={{ animationDelay: '1.2s' }}
      >
        <path
          fill="currentColor"
          d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
        />
      </svg>

      {/* 7. Sello decorativo flotante del logotipo oficial */}
      <div
        aria-hidden="true"
        className="yuli-logo-surface yuli-float-1 pointer-events-none absolute bottom-28 right-3 2xl:right-5 w-[72px] h-[48px] rounded-2xl bg-white px-1.5 py-1 border-2 border-primary-fixed-dim/90 shadow-[0_8px_20px_rgba(0,123,138,0.18)] flex items-center justify-center"
      >
        <img src={logoOficial} alt="" className="w-full h-full object-contain rounded-lg" />
      </div>
    </div>
  );
}
