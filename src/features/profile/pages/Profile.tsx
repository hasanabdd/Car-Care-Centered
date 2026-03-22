import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import Layout from '../../../components/Layout';
import { motion } from 'framer-motion';
import { Heart, User, Bell, Shield, LogOut, ChevronRight, Car, HelpCircle, Star, LayoutDashboard, Plus, CalendarDays, CarFront } from 'lucide-react';
import { collection, addDoc, Timestamp, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Vehicle } from '../../../types';

const Profile = () => {
  const navigate = useNavigate();
  const { user, profile, signOut, isDemoMode, enterAdminDemoMode } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const [defaultVehicle, setDefaultVehicle] = useState<Vehicle | null>(null);
  const [hasPendingApplication, setHasPendingApplication] = useState(false);
  const [bookingCount, setBookingCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      if (isDemoMode) {
        setDefaultVehicle({ id: '1', userId: 'demo', make: 'Mercedes-Benz', model: 'G63', color: 'Black', year: '2023', plate: 'A-12345', isDefault: true, createdAt: {} as any });
        setBookingCount(12); return;
      }
      if (!user) return;
      try {
        const [vehiclesSnap, appSnap, bookingsSnap] = await Promise.all([
          getDocs(query(collection(db, 'vehicles'), where('userId', '==', user.uid))),
          getDocs(query(collection(db, 'business_applications'), where('ownerId', '==', user.uid), where('status', '==', 'pending'))),
          getDocs(query(collection(db, 'bookings'), where('userId', '==', user.uid))),
        ]);
        const vehicles = vehiclesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Vehicle));
        setDefaultVehicle(vehicles.find(v => v.isDefault) || vehicles[0] || null);
        setHasPendingApplication(!appSnap.empty);
        setBookingCount(bookingsSnap.size);

      } catch (e) { console.error(e); }
    };
    fetchData();
  }, [user, isDemoMode]);

  const stats = [
    { label: 'Bookings', value: bookingCount.toString(), icon: <CalendarDays className="w-6 h-6 mx-auto" style={{ color: '#1C1A17' }} /> },
    { label: 'Vehicles', value: defaultVehicle ? '1+' : '0', icon: <CarFront className="w-6 h-6 mx-auto" style={{ color: '#1C1A17' }} /> },
  ];

  const menuSections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: t('profile.editProfile'), color: '#8B7355', bg: 'rgba(139,115,85,0.1)', action: () => navigate('/profile/edit') },
        { icon: Heart, label: t('favorites.title'), color: '#C45C3A', bg: 'rgba(196,92,58,0.1)', action: () => navigate('/profile/favorites') },
        { icon: Bell, label: t('profile.notifications'), color: '#C4A446', bg: 'rgba(196,164,70,0.1)', action: () => navigate('/profile/notifications') },
        { icon: HelpCircle, label: t('profile.support'), color: '#8B7355', bg: 'rgba(139,115,85,0.1)', action: () => navigate('/profile/support') },
      ],
    },
    {
      title: 'Business',
      items: [
        ...(profile?.role === 'admin' ? [{ icon: Shield, label: 'Admin Panel', color: '#C45C3A', bg: 'rgba(196,92,58,0.1)', action: () => navigate('/admin') }] : []),
        ...(isDemoMode && profile?.role !== 'admin' ? [{ icon: Shield, label: 'Demo: Switch to Admin', color: '#8B7355', bg: 'rgba(139,115,85,0.1)', action: () => enterAdminDemoMode() }] : []),
        ...(profile?.role === 'business_owner' || isDemoMode ? [{ icon: LayoutDashboard, label: 'Business Dashboard', color: '#8B7355', bg: 'rgba(139,115,85,0.1)', action: () => navigate('/business') }] : []),
      ],
    },
  ].filter(s => s.items.length > 0);

  const avatarUrl = `https://i.pravatar.cc/150?u=${profile?.id || 'guest'}`;

  return (
    <Layout>
      <div className="pb-8">

        {/* ── Hero profile section ──────────────────────────────── */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-48 h-48 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.12), transparent)', filter: 'blur(40px)' }} />

          <motion.div
            className="relative z-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="font-display text-2xl font-light mb-6"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              {t('profile.title')}
            </h1>

            {/* Avatar + info */}
            <div className="flex items-center gap-4 mb-6">
              <div className="relative">
                <motion.div
                  className="w-20 h-20 rounded-2xl overflow-hidden"
                  style={{ border: '2px solid rgba(139,115,85,0.3)', boxShadow: '0 4px 16px rgba(28,26,23,0.1)' }}
                  whileHover={{ scale: 1.05 }}
                >
                  <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                </motion.div>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ background: '#6B8B5E', border: '2px solid #F0EBE1' }}>
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
              </div>
              <div className="flex-1">
                <h2 className="font-display text-xl font-light" style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                  {profile?.name || 'Demo Guest'}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.45)' }}>{profile?.email || 'guest@example.com'}</p>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.25)', color: '#8B7355' }}>
                  <Car className="w-2.5 h-2.5" />
                  {isDemoMode ? 'Premium Member' : (profile?.role === 'business_owner' ? 'Business Owner' : profile?.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Customer')}
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3">
              {stats.map((s, i) => (
                <motion.div key={s.label}
                  className="p-3 rounded-2xl text-center warm-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i }}
                >
                  <div className="mb-2">{s.icon}</div>
                  <p className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{s.value}</p>
                  <p className="text-[9px] uppercase tracking-wider" style={{ color: 'rgba(28,26,23,0.4)' }}>{s.label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Vehicle card ──────────────────────────────────────── */}
        <div className="px-5 mb-6 mt-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-base" style={{ color: '#1C1A17' }}>My Vehicles</h2>
            <button onClick={() => navigate('/profile/vehicles/add')}
              className="text-xs font-semibold flex items-center gap-1"
              style={{ color: '#8B7355' }}>
              <Plus className="w-3.5 h-3.5" /> Add New
            </button>
          </div>

          {defaultVehicle ? (
            <motion.div onClick={() => navigate('/profile/vehicles')}
              className="flex items-center gap-4 p-4 rounded-2xl cursor-pointer warm-card-hover"
              whileTap={{ scale: 0.99 }}>
              <div className="w-14 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(139,115,85,0.1)' }}>
                <Car className="w-7 h-7" style={{ color: '#8B7355' }} />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{defaultVehicle.make} {defaultVehicle.model}</p>
                <p className="text-xs" style={{ color: 'rgba(28,26,23,0.45)' }}>{defaultVehicle.color} · {defaultVehicle.year} · {defaultVehicle.plate}</p>
              </div>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(107,139,94,0.1)' }}>
                <Star className="w-4 h-4" style={{ color: '#6B8B5E' }} />
              </div>
            </motion.div>
          ) : (
            <motion.div onClick={() => navigate('/profile/vehicles/add')}
              className="flex items-center justify-center gap-3 p-5 rounded-2xl cursor-pointer"
              style={{ background: 'rgba(28,26,23,0.02)', border: '1px dashed rgba(28,26,23,0.15)' }}
              whileTap={{ scale: 0.98 }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(28,26,23,0.05)' }}>
                <Plus className="w-5 h-5" style={{ color: 'rgba(28,26,23,0.3)' }} />
              </div>
              <p className="font-semibold text-sm" style={{ color: 'rgba(28,26,23,0.4)' }}>{t('profile.addFirstVehicle')}</p>
            </motion.div>
          )}
        </div>

        {/* ── Menu sections ─────────────────────────────────────── */}
        <div className="px-5 space-y-5">
          {menuSections.map((section, si) => (
            <div key={section.title}>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-2 px-1"
                style={{ color: 'rgba(28,26,23,0.3)' }}>{section.title}</p>
              <div className="rounded-2xl overflow-hidden warm-card">
                {section.items.map((item, ii) => (
                  <motion.button
                    key={item.label}
                    onClick={item.action}
                    className="w-full flex items-center gap-4 p-4 text-left group transition-all"
                    style={{
                      background: ii % 2 === 0 ? '#F5F1EB' : 'rgba(234,228,216,0.5)',
                      borderBottom: ii < section.items.length - 1 ? '1px solid rgba(28,26,23,0.06)' : 'none',
                    }}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: (si * 0.1) + (ii * 0.05) }}
                    whileHover={{ background: 'rgba(139,115,85,0.06)' }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: item.bg }}>
                      <item.icon className="w-5 h-5" style={{ color: item.color }} />
                    </div>
                    <span className="flex-1 font-semibold text-sm" style={{ color: '#1C1A17' }}>{item.label}</span>
                    <ChevronRight className="w-4 h-4 transition-colors" style={{ color: 'rgba(28,26,23,0.2)' }} />
                  </motion.button>
                ))}
              </div>
            </div>
          ))}

          {/* Language toggle */}
          <motion.button onClick={toggleLanguage}
            className="w-full p-4 rounded-2xl flex items-center justify-center gap-3 warm-card"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}>
            <span className="text-xl">{language === 'en' ? '🇯🇴' : '🇬🇧'}</span>
            <span className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{language === 'en' ? 'العربية' : 'English'}</span>
          </motion.button>

          {/* Sign out */}
          <motion.button onClick={() => signOut()}
            className="w-full p-4 rounded-2xl flex items-center justify-center gap-3 font-semibold text-sm"
            style={{ background: 'rgba(196,92,58,0.08)', border: '1px solid rgba(196,92,58,0.2)', color: '#C45C3A' }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}>
            <LogOut className="w-5 h-5" />
            Sign Out
          </motion.button>

        </div>
      </div>
    </Layout>
  );
};

export default Profile;
