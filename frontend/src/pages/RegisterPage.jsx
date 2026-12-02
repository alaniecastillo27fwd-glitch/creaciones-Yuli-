import LoginPage from './LoginPage';

// Tanto /login como /registro muestran el acceso unificado con las 2 opciones:
// 1. Entrar como Usuario (ingresando sus datos como en la página)
// 2. Entrar como Administrador (acceso exclusivo de la dueña con contraseña privada)
export default function RegisterPage() {
  return <LoginPage />;
}
