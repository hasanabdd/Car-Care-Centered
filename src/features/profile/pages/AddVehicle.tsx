import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Car, Hash, Calendar, Palette, CheckCircle2, Save, Tag } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import Layout from '../../../components/Layout';
import { collection, addDoc, Timestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { sanitizeText, maxLength, required, isValidYear, isValidPlate } from '../../../lib/validation';
import { checkRateLimit } from '../../../lib/rateLimiter';

function WarmInput({ label, icon: Icon, type = 'text', value, onChange, placeholder, req }: {
  label: string; icon: React.ElementType; type?: string;
  value: string; onChange: (v: string) => void; placeholder: string; req?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold uppercase tracking-widest ml-1"
        style={{ color: 'rgba(28,26,23,0.35)' }}>{label}</label>
      <div className="relative">
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 z-10 transition-colors"
          style={{ color: focused ? '#8B7355' : 'rgba(28,26,23,0.3)' }} />
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} required={req}
          className="w-full py-4 pl-11 pr-4 rounded-2xl text-sm outline-none transition-all"
          style={{
            background: 'rgba(28,26,23,0.04)',
            border: focused ? '1px solid rgba(139,115,85,0.5)' : '1px solid rgba(28,26,23,0.1)',
            boxShadow: focused ? '0 0 0 3px rgba(139,115,85,0.08)' : 'none',
            color: '#1C1A17',
          }} />
      </div>
    </div>
  );
}

const AddVehicle = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const { user, isDemoMode } = useAuth();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(!!editId);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({ make: '', model: '', year: '', color: '', plate: '', nickname: '' });

  useEffect(() => {
    if (editId && user) {
      const fetchVehicle = async () => {
        try {
          const vehicleDoc = await getDoc(doc(db, 'vehicles', editId));
          if (vehicleDoc.exists()) {
            const data = vehicleDoc.data();
            setFormData({ make: data.make || '', model: data.model || '', year: data.year || '', color: data.color || '', plate: data.plate || '', nickname: data.nickname || '' });
          }
        } catch (error) { console.error('Error fetching vehicle:', error); }
        finally { setFetching(false); }
      };
      fetchVehicle();
    }
  }, [editId, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user && !isDemoMode) return;
    const makeErr = required(formData.make, 'Make') || maxLength(formData.make, 50, 'Make');
    const modelErr = required(formData.model, 'Model') || maxLength(formData.model, 50, 'Model');
    const yearErr = isValidYear(formData.year);
    const colorErr = required(formData.color, 'Color') || maxLength(formData.color, 50, 'Color');
    const plateErr = formData.plate ? isValidPlate(formData.plate) : null;
    const nickErr = maxLength(formData.nickname, 100, 'Nickname');
    const firstErr = makeErr || modelErr || yearErr || colorErr || plateErr || nickErr;
    if (firstErr) { alert(firstErr); return; }
    if (!editId && !isDemoMode) {
      const rlErr = checkRateLimit('vehicleAdd', user!.uid);
      if (rlErr) { alert(rlErr); return; }
    }
    const safeData = {
      make: sanitizeText(formData.make).slice(0, 50),
      model: sanitizeText(formData.model).slice(0, 50),
      year: formData.year,
      color: sanitizeText(formData.color).slice(0, 50),
      plate: sanitizeText(formData.plate).slice(0, 10),
      nickname: sanitizeText(formData.nickname).slice(0, 100),
    };
    setLoading(true);
    if (isDemoMode) {
      await new Promise(r => setTimeout(r, 1000));
      setLoading(false); setSuccess(true);
      setTimeout(() => navigate('/profile/vehicles'), 1500); return;
    }
    try {
      if (editId) {
        await updateDoc(doc(db, 'vehicles', editId), { ...safeData, updatedAt: Timestamp.now() });
      } else {
        await addDoc(collection(db, 'vehicles'), { userId: user!.uid, ...safeData, isDefault: false, createdAt: Timestamp.now() });
      }
      setSuccess(true);
      setTimeout(() => navigate('/profile/vehicles'), 1500);
    } catch (error) { console.error('Error saving vehicle:', error); alert(t('vehicle.saveFailed')); }
    finally { setLoading(false); }
  };

  if (fetching) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-10 h-10 rounded-full animate-spin"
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
                {editId ? 'Edit Vehicle' : 'Add Vehicle'}
              </h1>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.45)' }}>
                {editId ? 'Update vehicle details' : 'Add a new car to your garage'}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Car icon display */}
        <motion.div className="flex justify-center py-6" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
          <div className="w-20 h-20 rounded-[28px] flex items-center justify-center"
            style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)' }}>
            <Car className="w-10 h-10" style={{ color: '#8B7355' }} />
          </div>
        </motion.div>

        {/* Form */}
        <div className="px-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <WarmInput label={t('vehicle.nickname')} icon={Tag} value={formData.nickname}
              onChange={v => setFormData({ ...formData, nickname: v })} placeholder="e.g. My Daily Driver" />

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest ml-1"
                style={{ color: 'rgba(28,26,23,0.35)' }}>{t('vehicle.makeModel')}</label>
              <div className="grid grid-cols-2 gap-3">
                <WarmInput label="" icon={Car} value={formData.make}
                  onChange={v => setFormData({ ...formData, make: v })} placeholder="Make" req />
                <WarmInput label="" icon={Car} value={formData.model}
                  onChange={v => setFormData({ ...formData, model: v })} placeholder="Model" req />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <WarmInput label={t('vehicle.year')} icon={Calendar} type="number" value={formData.year}
                onChange={v => setFormData({ ...formData, year: v })} placeholder="2023" req />
              <WarmInput label={t('vehicle.color')} icon={Palette} value={formData.color}
                onChange={v => setFormData({ ...formData, color: v })} placeholder="Black" req />
            </div>

            <WarmInput label={t('vehicle.plate')} icon={Hash} value={formData.plate}
              onChange={v => setFormData({ ...formData, plate: v })} placeholder="A-12345" />

            <motion.button type="submit" disabled={loading}
              className="w-full py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
              style={success ? {
                background: '#6B8B5E',
                color: 'white',
                boxShadow: '0 4px 20px rgba(107,139,94,0.25)',
              } : {
                background: '#1C1A17',
                color: '#F5F1EB',
                boxShadow: '0 4px 20px rgba(28,26,23,0.15)',
              }}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              {loading ? (
                <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"
                  style={{ borderColor: 'rgba(245,241,235,0.4)', borderTopColor: '#F5F1EB' }} />
              ) : success ? (
                <><CheckCircle2 className="w-5 h-5" /> {editId ? 'Vehicle Updated' : 'Vehicle Added'}</>
              ) : (
                <><Save className="w-5 h-5" /> {editId ? t('vehicle.update') : t('vehicle.save')}</>
              )}
            </motion.button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default AddVehicle;
