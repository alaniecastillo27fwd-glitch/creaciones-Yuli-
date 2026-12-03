import logoOficial from '../assets/logo-creaciones-yuli.png';

/**
 * BrandLogo - Logotipo Oficial de Creaciones Yuli (versión fondo blanco limpio)
 */
export default function BrandLogo({ size = 'recommended', className = '' }) {
  const dimensiones =
    size === 'header'
      ? { width: 'clamp(96px, 9.5vw, 114px)', height: 'clamp(50px, 5vw, 58px)', padding: '3px 6px' }
      : size === 'min'
        ? { width: 'clamp(155px, 17vw, 190px)', height: 'clamp(80px, 8.8vw, 98px)', padding: '5px 8px' }
        : { width: 'clamp(200px, 22vw, 240px)', height: 'clamp(104px, 11.4vw, 124px)', padding: '6px 10px' };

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
