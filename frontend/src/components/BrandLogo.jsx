import logoOficial from '../assets/logo-creaciones-yuli.png';

/**
 * BrandLogo - Logotipo Oficial de Creaciones Yuli (versión fondo blanco limpio)
 */
export default function BrandLogo({ size = 'recommended', className = '' }) {
  const dimensiones =
    size === 'header'
      ? { width: 'clamp(84px, 8.5vw, 102px)', height: 'clamp(52px, 5.2vw, 62px)', padding: '4px 6px' }
      : size === 'min'
        ? { width: 'clamp(140px, 16vw, 175px)', height: 'clamp(88px, 10vw, 110px)', padding: '6px 8px' }
        : { width: 'clamp(180px, 20vw, 220px)', height: 'clamp(112px, 12.5vw, 138px)', padding: '8px 10px' };

  return (
    <div
      className={`yuli-logo-surface inline-flex items-center justify-center rounded-xl bg-white border border-outline-variant/80 shadow-sm ${className}`}
      style={{
        width: dimensiones.width,
        height: dimensiones.height,
        padding: dimensiones.padding,
        flexShrink: 0
      }}
    >
      <img
        src={logoOficial}
        alt="Logotipo Oficial Creaciones Yuli - Hecho con amor"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          transform: 'none',
          filter: 'none'
        }}
      />
    </div>
  );
}
