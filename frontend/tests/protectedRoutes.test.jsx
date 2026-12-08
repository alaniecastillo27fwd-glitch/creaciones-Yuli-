import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AdminRoute, ClientRoute } from '../src/routes/protected';

const mockUseAuth = vi.fn();

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => mockUseAuth()
}));

vi.mock('../src/components/Navbar', () => ({
  default: () => <nav>Navbar</nav>
}));

vi.mock('../src/components/Footer', () => ({
  default: () => <footer>Footer</footer>
}));

describe('Carpeta routes/protected: Protección de rutas por sesión y rol', () => {
  test('Redirige a /login cuando el usuario no ha iniciado sesión', () => {
    mockUseAuth.mockReturnValue({
      estaAutenticado: false,
      rol: null,
      cargando: false
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<h1>Pantalla de Login</h1>} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <h1>Panel Administrador</h1>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Pantalla de Login')).toBeInTheDocument();
  });

  test('Bloquea el acceso a /admin cuando el rol activo es Cliente', () => {
    mockUseAuth.mockReturnValue({
      estaAutenticado: true,
      rol: 'Cliente',
      cargando: false
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <h1>Panel Administrador</h1>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Panel Administrador')).not.toBeInTheDocument();
    expect(screen.getByText(/Espacio reservado del taller/i)).toBeInTheDocument();
  });

  test('Permite el acceso a /admin cuando el rol activo es Administrador', () => {
    mockUseAuth.mockReturnValue({
      estaAutenticado: true,
      rol: 'Administrador',
      cargando: false
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <h1>Panel Administrador</h1>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Panel Administrador')).toBeInTheDocument();
  });

  test('ClientRoute permite el acceso a /cliente únicamente al rol Cliente', () => {
    mockUseAuth.mockReturnValue({
      estaAutenticado: true,
      rol: 'Cliente',
      cargando: false
    });

    render(
      <MemoryRouter initialEntries={['/cliente']}>
        <Routes>
          <Route
            path="/cliente"
            element={
              <ClientRoute>
                <h1>Panel de Cliente</h1>
              </ClientRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Panel de Cliente')).toBeInTheDocument();
  });
});
