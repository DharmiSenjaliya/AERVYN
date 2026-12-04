import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AudioProvider } from './context/AudioContext';
import { BrandingProvider } from './context/BrandingContext';
import { I18nProvider } from './context/I18nContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import GlobalErrorToast from './components/common/GlobalErrorToast';
import AppRoutes from './routes/AppRoutes';
import './styles/theme.css';
import './index.css';

/**
 * AERVYN: Echoes of Time - Root Application Component
 */
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <I18nProvider>
            <AudioProvider>
              <BrandingProvider>
                <AppRoutes />
                <GlobalErrorToast />
              </BrandingProvider>
            </AudioProvider>
          </I18nProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
