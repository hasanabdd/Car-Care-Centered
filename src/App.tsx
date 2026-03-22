import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AppRouter from './AppRouter';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { IntroScreen } from './components/IntroScreen';

const App = () => {
  const [showIntro, setShowIntro] = useState(true);

  const handleEnter = () => {
    setShowIntro(false);
  };

  return (
    <LanguageProvider>
      <AuthProvider>
        <AnimatePresence>
          {showIntro && <IntroScreen onEnter={handleEnter} />}
        </AnimatePresence>
        <AppRouter />
      </AuthProvider>
    </LanguageProvider>
  );
};

export default App;
