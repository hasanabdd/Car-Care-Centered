import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Calendar, User, Search, LayoutDashboard, Map } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import Footer from './Footer';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { isDemoMode, profile, user, emailVerified } = useAuth();
  const { t } = useLanguage();
  const [unreadCount, setUnreadCount] = useState(0);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setScrolledPastHero(false);
    if (location.pathname !== '/' && location.pathname !== '/app') {
      setScrolledPastHero(true);
      return;
    }
    const handleScroll = () => {
      setScrolledPastHero(window.scrollY > window.innerHeight * 2.5);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  useEffect(() => {
    if (user && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [user]);

  useEffect(() => {
    if (!user || isDemoMode) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      where('unread', '==', true)
    );
    let initialLoad = true;
    const unsub = onSnapshot(q, snap => {
      setUnreadCount(snap.size);
      if (!initialLoad && snap.docChanges().length > 0 && Notification.permission === 'granted') {
        snap.docChanges().forEach(change => {
          if (change.type === 'added') {
            const data = change.doc.data();
            new Notification(data.title || 'Car Care', { body: data.desc || '', icon: '/icon.png' });
          }
        });
      }
      initialLoad = false;
    }, (error) => { console.warn('Notification listener error:', error.message); });
    return unsub;
  }, [user, isDemoMode]);

  const navItems = [
    { icon: Home,           label: t('nav.home'),     path: '/app' },
    { icon: Search,         label: t('nav.search'),   path: '/search' },
    ...(isDemoMode || profile?.role === 'business_owner'
      ? [{ icon: LayoutDashboard, label: 'Business', path: '/business' }]
      : [{ icon: Map, label: 'Map', path: '/map' }]),
    { icon: Calendar,       label: t('nav.bookings'), path: '/bookings' },
    { icon: User, label: t('nav.profile'), path: '/profile' },
  ];

  const isHome = location.pathname === '/' || location.pathname === '/app';

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F0EBE1' }}>
      {/* Demo banner */}
      {isDemoMode && (
        <div className="sticky top-0 z-50 text-center py-2 text-[10px] font-bold uppercase tracking-widest"
          style={{ background: 'rgba(139,115,85,0.9)', color: '#F5F1EB', backdropFilter: 'blur(10px)' }}>
          Demo Mode — No Firebase Connected
        </div>
      )}
      {!isDemoMode && user && !emailVerified && (
        <div className="sticky top-0 z-50 text-center py-2 text-[11px] font-semibold px-4"
          style={{ background: 'rgba(196,92,58,0.1)', borderBottom: '1px solid rgba(196,92,58,0.2)', color: '#C45C3A' }}>
          Please verify your email — check your inbox.
        </div>
      )}

      {/* Page content */}
      <main className="flex-1 w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
            className={cn(
              "w-full mx-auto",
              isHome ? "max-w-none" : "max-w-7xl"
            )}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />

      {/* ── Bottom Navigation ── */}
      <AnimatePresence>
        {location.pathname !== '/' && location.pathname !== '/map' &&
         (location.pathname !== '/app' || scrolledPastHero) && (
          <motion.nav 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 z-40"
          >
            {/* Warm frosted backdrop */}
        <div className="absolute inset-0"
          style={{
            background: 'rgba(240,235,225,0.92)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            borderTop: '1px solid rgba(28,26,23,0.1)',
          }} />

        <div className="relative px-6 py-3 flex items-center justify-around max-w-md mx-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className="relative flex flex-col items-center gap-1 group"
              >
                {/* Active indicator pill */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      layoutId="nav-active"
                      className="absolute -inset-2 rounded-2xl -z-10"
                      style={{ background: 'rgba(139,115,85,0.1)' }}
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </AnimatePresence>

                {/* Icon container */}
                <motion.div
                  className="relative w-12 h-10 flex items-center justify-center rounded-xl transition-colors"
                  whileTap={{ scale: 0.88 }}
                  animate={{ scale: isActive ? 1.05 : 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                  <Icon className={cn(
                    'w-5 h-5 transition-all duration-200',
                    isActive
                      ? 'text-[#8B7355]'
                      : 'text-[#1C1A17]/30 group-hover:text-[#1C1A17]/60'
                  )} />

                  {/* Notification badge */}
                  {item.path === '/profile' && unreadCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 w-4 h-4 text-[9px] font-bold rounded-full flex items-center justify-center"
                      style={{ background: '#C45C3A', color: '#F5F1EB' }}
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </motion.span>
                  )}
                </motion.div>

                {/* Label */}
                <span className={cn(
                  'text-[9px] font-semibold uppercase tracking-wider transition-all duration-200',
                  isActive ? 'text-[#8B7355]' : 'text-[#1C1A17]/25 group-hover:text-[#1C1A17]/50'
                )}>
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Layout;
