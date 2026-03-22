import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Bell, Mail, Phone, MessageSquare, Megaphone } from 'lucide-react';
import Layout from '../../../components/Layout';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

const CHANNEL_CONFIG = [
  { id: 'push',       icon: Bell,          label: 'notif.push',       color: '#8B7355', bg: 'rgba(139,115,85,0.1)' },
  { id: 'email',      icon: Mail,          label: 'notif.email',      color: '#8B7355', bg: 'rgba(139,115,85,0.1)' },
  { id: 'sms',        icon: Phone,         label: 'notif.sms',        color: '#6B8B5E', bg: 'rgba(107,139,94,0.1)' },
  { id: 'whatsapp',   icon: MessageSquare, label: 'notif.whatsapp',   color: '#6B8B5E', bg: 'rgba(107,139,94,0.1)' },
  { id: 'promotions', icon: Megaphone,     label: 'notif.promotions', color: '#C4A446', bg: 'rgba(196,164,70,0.1)' },
] as const;

function ToggleRow({
  icon: Icon, label, desc, color, bg, active, onToggle,
}: {
  icon: React.ElementType; label: string; desc?: string;
  color: string; bg: string; active: boolean; onToggle: () => void;
}) {
  return (
    <motion.button type="button" onClick={onToggle}
      className="w-full flex items-center gap-4 p-4 rounded-2xl text-left transition-colors"
      style={{
        background: active ? bg : '#F5F1EB',
        border: `1px solid ${active ? color + '30' : 'rgba(28,26,23,0.09)'}`,
      }}
      whileTap={{ scale: 0.98 }}>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: active ? bg : 'rgba(28,26,23,0.05)' }}>
        <Icon className="w-5 h-5 transition-colors"
          style={{ color: active ? color : 'rgba(28,26,23,0.3)' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{label}</p>
        {desc && <p className="text-xs mt-0.5 truncate" style={{ color: 'rgba(28,26,23,0.4)' }}>{desc}</p>}
      </div>
      {/* Toggle track */}
      <div className="flex-shrink-0 w-11 h-6 rounded-full relative transition-all"
        style={{ background: active ? color : 'rgba(28,26,23,0.12)', boxShadow: active ? `0 0 10px ${color}44` : 'none' }}>
        <motion.div className="absolute top-1 w-4 h-4 rounded-full shadow"
          style={{ background: '#F5F1EB' }}
          animate={{ x: active ? 18 : 2 }}
          transition={{ type: 'spring', damping: 20, stiffness: 400 }} />
      </div>
    </motion.button>
  );
}

const NotificationsSettings = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { user, isDemoMode } = useAuth();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({ push: true, email: true, sms: false, whatsapp: true, promotions: true });

  useEffect(() => {
    const fetchSettings = async () => {
      if (isDemoMode || !user) { setLoading(false); return; }
      try {
        const snap = await getDoc(doc(db, 'userSettings', user.uid));
        if (snap.exists() && snap.data().notifications) setSettings(snap.data().notifications);
      } catch (error) { console.error('Error fetching settings:', error); }
      finally { setLoading(false); }
    };
    fetchSettings();
  }, [user, isDemoMode]);

  const toggle = async (key: keyof typeof settings) => {
    const newSettings = { ...settings, [key]: !settings[key] };
    setSettings(newSettings);
    if (isDemoMode || !user) return;
    try {
      await setDoc(doc(db, 'userSettings', user.uid), { notifications: newSettings }, { merge: true });
    } catch (error) { console.error('Error saving settings:', error); }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 rounded-full animate-spin"
            style={{ border: '3px solid rgba(139,115,85,0.2)', borderTopColor: '#8B7355' }} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="pb-8">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.12), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10 flex items-center gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <motion.button onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center warm-card"
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
            </motion.button>
            <div>
              <h1 className="font-display text-2xl font-light"
                style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                {t('notif.title')}
              </h1>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.35)' }}>Manage your notification preferences</p>
            </div>
          </motion.div>
        </div>

        <div className="px-5 space-y-5 mt-2">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <p className="text-[10px] font-bold uppercase tracking-widest mb-3 ml-1"
              style={{ color: 'rgba(28,26,23,0.3)' }}>{t('notif.channels')}</p>
            <div className="space-y-2">
              {CHANNEL_CONFIG.map(({ id, icon, label, color, bg }) => (
                <ToggleRow key={id} icon={icon} label={t(label)} color={color} bg={bg}
                  active={settings[id as keyof typeof settings]}
                  onToggle={() => toggle(id as keyof typeof settings)} />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
};

export default NotificationsSettings;
