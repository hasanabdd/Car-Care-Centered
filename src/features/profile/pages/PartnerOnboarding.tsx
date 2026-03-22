import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import Layout from '../../../components/Layout';
import { motion } from 'framer-motion';
import { Building2, Phone, MapPin, Mail, User, Clock, CheckCircle2, ArrowRight, ChevronLeft } from 'lucide-react';
import { OpeningHours } from '../../../types';

function WarmInput({ label, icon: Icon, ...props }: {
  label: string; icon?: React.ElementType;
  type?: string; placeholder?: string; value: string;
  onChange: (v: string) => void; required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold uppercase tracking-widest ml-1"
        style={{ color: 'rgba(28,26,23,0.35)' }}>{label}</label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 z-10 transition-colors"
            style={{ color: focused ? '#8B7355' : 'rgba(28,26,23,0.3)' }} />
        )}
        <input
          type={props.type || 'text'} placeholder={props.placeholder} value={props.value}
          onChange={e => props.onChange(e.target.value)} required={props.required}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          className="w-full py-4 rounded-2xl text-sm outline-none transition-all"
          style={{
            paddingLeft: Icon ? '44px' : '16px', paddingRight: '16px',
            background: 'rgba(28,26,23,0.04)',
            border: focused ? '1px solid rgba(139,115,85,0.5)' : '1px solid rgba(28,26,23,0.1)',
            boxShadow: focused ? '0 0 0 3px rgba(139,115,85,0.08)' : 'none',
            color: '#1C1A17',
          }} />
      </div>
    </div>
  );
}

const PartnerOnboarding = () => {
  const { t } = useLanguage();
  const { user, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    centerName: '', ownerName: '', phone: '', email: user?.email || '',
    address: '', city: 'Amman', services: '', description: '',
  });
  const [openingHours] = useState<OpeningHours>({
    monday: { open: '09:00', close: '21:00' }, tuesday: { open: '09:00', close: '21:00' },
    wednesday: { open: '09:00', close: '21:00' }, thursday: { open: '09:00', close: '21:00' },
    friday: { open: '09:00', close: '21:00' }, saturday: { open: '09:00', close: '21:00' },
    sunday: { open: '09:00', close: '21:00' },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const { sanitizeText, isValidPhone, isValidEmail } = await import('../../../lib/validation');
    if (!formData.centerName.trim() || formData.centerName.length > 100) { alert('Center name must be 1–100 characters.'); return; }
    if (!isValidPhone(formData.phone)) { alert('Please enter a valid phone number.'); return; }
    if (formData.email && !isValidEmail(formData.email)) { alert('Please enter a valid email address.'); return; }
    if (formData.description.length > 1000) { alert('Description must be 1000 characters or fewer.'); return; }
    const safe = {
      centerName: sanitizeText(formData.centerName), ownerName: sanitizeText(formData.ownerName),
      phone: sanitizeText(formData.phone), email: sanitizeText(formData.email),
      address: sanitizeText(formData.address), city: sanitizeText(formData.city),
      services: sanitizeText(formData.services), description: sanitizeText(formData.description).slice(0, 1000),
    };
    setLoading(true);
    if (isDemoMode) {
      setTimeout(() => { setSuccess(true); setLoading(false); }, 1500); return;
    }
    try {
      await addDoc(collection(db, 'business_applications'), { ...safe, ownerId: user.uid, openingHours, status: 'pending', createdAt: Timestamp.now() });
      setSuccess(true);
    } catch (error) { console.error('Onboarding failed:', error); alert('Failed to submit application. Please try again.'); }
    finally { setLoading(false); }
  };

  if (success) {
    return (
      <Layout>
        <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 text-center">
          <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 12 }}
            className="w-24 h-24 rounded-full flex items-center justify-center mb-6"
            style={{ background: '#6B8B5E', boxShadow: '0 0 60px rgba(107,139,94,0.3)' }}>
            <CheckCircle2 className="w-12 h-12" style={{ color: '#F5F1EB' }} />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h1 className="font-display text-3xl font-light mb-3"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              Application Submitted!
            </h1>
            <p className="text-sm leading-relaxed mb-8 max-w-sm mx-auto" style={{ color: 'rgba(28,26,23,0.45)' }}>
              Thank you for your interest in joining Car Care Centered. Our team will review your application and get back to you within 24-48 hours.
            </p>
            <motion.button onClick={() => navigate('/profile')}
              className="px-8 py-4 rounded-2xl font-semibold"
              style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 4px 20px rgba(28,26,23,0.15)' }}
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              Back to Profile
            </motion.button>
          </motion.div>
        </div>
      </Layout>
    );
  }

  const SECTION_CLASS = 'rounded-3xl p-5 space-y-4';
  const SECTION_STYLE = { background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' };
  const SectionHead = ({ icon: Icon, label, color }: { icon: React.ElementType; label: string; color: string }) => (
    <div className="flex items-center gap-2 mb-1">
      <Icon className="w-4 h-4" style={{ color }} />
      <h2 className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{label}</h2>
    </div>
  );

  return (
    <Layout>
      <div className="pb-10 max-w-2xl mx-auto">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(107,139,94,0.12), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <motion.button onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center mb-5 warm-card"
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
            </motion.button>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(107,139,94,0.12)', border: '1px solid rgba(107,139,94,0.25)' }}>
                <Building2 className="w-6 h-6" style={{ color: '#6B8B5E' }} />
              </div>
              <div>
                <h1 className="font-display text-2xl font-light"
                  style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                  {t('partner.title')}
                </h1>
                <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.45)' }}>{t('partner.subtitle')}</p>
              </div>
            </div>
          </motion.div>
        </div>

        <form onSubmit={handleSubmit} className="px-5 space-y-4 mt-4">
          {/* Business info */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className={SECTION_CLASS} style={SECTION_STYLE}>
            <SectionHead icon={Building2} label={t('partner.bizInfo')} color="#6B8B5E" />
            <WarmInput label="Center Name" icon={Building2} value={formData.centerName}
              onChange={v => setFormData({ ...formData, centerName: v })} placeholder={t('partner.placeholderName')} required />
            <div className="grid grid-cols-2 gap-3">
              <WarmInput label="Owner Name" icon={User} value={formData.ownerName}
                onChange={v => setFormData({ ...formData, ownerName: v })} placeholder={t('partner.placeholderOwner')} required />
              <WarmInput label="Phone" icon={Phone} type="tel" value={formData.phone}
                onChange={v => setFormData({ ...formData, phone: v })} placeholder={t('partner.placeholderPhone')} required />
            </div>
            <WarmInput label="Email" icon={Mail} type="email" value={formData.email}
              onChange={v => setFormData({ ...formData, email: v })} placeholder={t('partner.placeholderEmail')} required />
          </motion.div>

          {/* Location */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className={SECTION_CLASS} style={SECTION_STYLE}>
            <SectionHead icon={MapPin} label={t('partner.location')} color="#8B7355" />
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest ml-1"
                style={{ color: 'rgba(28,26,23,0.35)' }}>City</label>
              <select value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })}
                className="w-full py-4 px-4 rounded-2xl text-sm outline-none"
                style={{ background: 'rgba(28,26,23,0.04)', border: '1px solid rgba(28,26,23,0.1)', color: '#1C1A17' }}>
                <option value="Amman">Amman</option>
                <option value="Zarqa">Zarqa</option>
                <option value="Irbid">Irbid</option>
              </select>
            </div>
            <WarmInput label="Address / Area" icon={MapPin} value={formData.address}
              onChange={v => setFormData({ ...formData, address: v })} placeholder={t('partner.placeholderAddress')} required />
          </motion.div>

          {/* Services */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className={SECTION_CLASS} style={SECTION_STYLE}>
            <SectionHead icon={Clock} label={t('partner.servicesDetails')} color="#C4A446" />
            <WarmInput label={t('partner.mainServices')} value={formData.services}
              onChange={v => setFormData({ ...formData, services: v })} placeholder={t('partner.placeholderServices')} required />
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest ml-1"
                style={{ color: 'rgba(28,26,23,0.35)' }}>{t('partner.shortDesc')}</label>
              <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })}
                rows={4} placeholder={t('partner.placeholderDesc')} required
                className="w-full py-4 px-4 rounded-2xl text-sm outline-none resize-none transition-all"
                style={{
                  background: 'rgba(28,26,23,0.04)',
                  border: '1px solid rgba(28,26,23,0.1)',
                  color: '#1C1A17',
                }} />
            </div>
          </motion.div>

          <motion.button type="submit" disabled={loading}
            className="w-full py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 4px 20px rgba(28,26,23,0.15)' }}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            {loading ? (
              <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"
                style={{ borderColor: 'rgba(245,241,235,0.4)', borderTopColor: '#F5F1EB' }} />
            ) : (
              <>{t('partner.submit')} <ArrowRight className="w-5 h-5" /></>
            )}
          </motion.button>
        </form>
      </div>
    </Layout>
  );
};

export default PartnerOnboarding;
