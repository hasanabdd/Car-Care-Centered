import { createRoot } from 'react-dom/client';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import AppRouter from './AppRouter';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// StrictMode is intentionally omitted: it double-invokes effects in development,
// which causes Firebase onSnapshot listeners to receive data for already-removed
// watch targets, triggering an INTERNAL ASSERTION FAILED crash in the Firestore SDK.
createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <LanguageProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </LanguageProvider>
  </ErrorBoundary>,
);
