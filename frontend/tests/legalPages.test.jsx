import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TermsPage from '../src/pages/TermsPage';
import PrivacyPolicyPage from '../src/pages/PrivacyPolicyPage';

vi.mock('../src/components/Navbar', () => ({
  default: () => <nav>Navbar</nav>
}));

vi.mock('../src/components/Footer', () => ({
  default: () => <footer>Footer</footer>
}));

vi.mock('../src/components/BuntingGarland', () => ({
  default: () => <div>Banderin</div>
}));

describe('Páginas Legales: Términos y Condiciones y Privacidad (Ley N.º 8968)', () => {
  test('TermsPage muestra las condiciones extendidas, adelanto del 50% y uso de datos de usuarios', () => {
    render(
      <MemoryRouter>
        <TermsPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /Términos y Condiciones de Uso/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Cómo se Usarán los Datos de los Usuarios/i)).toBeInTheDocument();
    expect(screen.getByText(/adelanto mínimo del 50%/i)).toBeInTheDocument();
  });

  test('PrivacyPolicyPage muestra el cumplimiento Ley N.º 8968, Derechos ARCO y protección en Molly', () => {
    render(
      <MemoryRouter>
        <PrivacyPolicyPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /Política de Privacidad y Uso de Datos/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Tus Derechos ARCO y Cómo Ejercerlos/i)).toBeInTheDocument();
    expect(screen.getByText(/PRODHAB/i)).toBeInTheDocument();
  });
});
