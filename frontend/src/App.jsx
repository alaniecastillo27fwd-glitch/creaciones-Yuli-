import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WorkshopProvider } from './context/WorkshopContext';
import { LayoutProvider } from './context/LayoutContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import RightFestiveDecorations from './components/RightFestiveDecorations';
import MollyWalkingDecoration from './components/MollyWalkingDecoration';
import MollyFloatingWidget from './components/MollyFloatingWidget';
import CookiePrivacyBanner from './components/CookiePrivacyBanner';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <AuthProvider>
      <WorkshopProvider>
        <LayoutProvider>
          <AccessibilityProvider>
            <BrowserRouter>
              <RightFestiveDecorations />
              <MollyWalkingDecoration />
              <AppRoutes />
              <MollyFloatingWidget />
              <CookiePrivacyBanner />
            </BrowserRouter>
          </AccessibilityProvider>
        </LayoutProvider>
      </WorkshopProvider>
    </AuthProvider>
  );
}
