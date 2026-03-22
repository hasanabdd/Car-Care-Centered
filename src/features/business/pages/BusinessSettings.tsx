import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Phone, MessageCircle, Save, CheckCircle2, Camera, Clock, MapPin, Building2 } from 'lucide-react';
import Layout from '../../../components/Layout';
import { useAuth } from '../../../contexts/AuthContext';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: Record<string, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
  friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};

type DaySchedule = { open: string; close: string; closed: boolean };
type WeekSchedule = Record<string, DaySchedule>;

const defaultSchedule = (): WeekSchedule =>
  Object.fromEntries(DAYS.map(d => [d, { open: '09:00', close: '21:00', closed: d === 'sunday' }]));

function GlassField({ label, icon: Icon, children }: { label: string; icon?: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-white/25 text-[10px] font-bold uppercase tracking-widest ml-1 flex items-center gap-1.5">
        {Icon && <Icon className="w-3 h-3" />}{label}
      </label>
      {children}
    </div>
  );
}

const BusinessSettings = () => {
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', area: '', city: '', phone: '', whatsapp: '' });
  const [weekSchedule, setWeekSchedule] = useState<WeekSchedule>(defaultSchedule());
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      if (isDemoMode) {
        setFormData({ name: 'AutoGloss Detailing', description: 'Premium ceramic coating and interior detailing in the heart of Amman.', area: 'Abdoun', city: 'Amman', phone: '+962 79 000 0000', whatsapp: '+962 79 000 0000' });
        setInitialLoading(false); return;
      }
      if (!user) return;
      try {
        const centerDoc = await getDoc(doc(db, 'centers', user.uid));
        if (centerDoc.exists()) {
          const data = centerDoc.data();
          setFormData({ name: data.name || '', description: data.description || '', area: data.area || '', city: data.city || '', phone: data.phone || '', whatsapp: data.whatsapp || '' });
          if (data.openingHours) {
            const loaded = defaultSchedule();
            DAYS.forEach(d => {
              if (data.openingHours[d]) {
                loaded[d] = { open: data.openingHours[d].open || '09:00', close: data.openingHours[d].close || '21:00', closed: !!data.openingHours[d].closed };
              }
            });
            setWeekSchedule(loaded);
          }
        }
      } catch (error) { console.error('Error fetching settings:', error); }
      finally { setInitialLoading(false); }
    };
    fetchSettings();
  }, [user, isDemoMode]);

  const updateDay = (day: string, field: keyof DaySchedule, value: string | boolean) => {
    setWeekSchedule(prev => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDemoMode && profile?.role !== 'business_owner' && profile?.role !== 'admin') { alert('Unauthorized action.'); return; }
    setLoading(true);
    if (isDemoMode) {
      await new Promise(r => setTimeout(r, 800));
      setLoading(false); setSuccess(true); setTimeout(() => setSuccess(false), 3000); return;
    }
    if (!user) return;
    try {
      const openingHours: Record<string, { open: string; close: string; closed?: boolean }> = {};
      DAYS.forEach(d => {
        openingHours[d] = weekSchedule[d].closed
          ? { open: '', close: '', closed: true }
          : { open: weekSchedule[d].open, close: weekSchedule[d].close };
      });
      await setDoc(doc(db, 'centers', user.uid), { ...formData, openingHours }, { merge: true });
      setSuccess(true); setTimeout(() => setSuccess(false), 3000);
    } catch (error) { console.error('Error updating settings:', error); alert('Failed to update settings.'); }
    finally { setLoading(false); }
  };

  const inputStyle = (field: string) => ({
    background: 'rgba(255,255,255,0.06)',
    border: focusedField === field ? '1px solid rgba(16,185,129,0.5)' : '1px solid rgba(255,255,255,0.1)',
    boxShadow: focusedField === field ? '0 0 0 3px rgba(16,185,129,0.1)' : 'none',
  });

  if (initialLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 rounded-full animate-spin"
            style={{ border: '3px solid rgba(16,185,129,0.2)', borderTopColor: '#10b981' }} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="pb-10">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6">
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(6,182,212,0.07) 50%, transparent 100%)' }} />
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.15), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10 flex items-center gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <motion.button onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-5 h-5 text-white" />
            </motion.button>
            <div>
              <h1 className="font-display text-2xl font-black text-white">Center Settings</h1>
              <p className="text-white/30 text-xs">Update your center info & hours</p>
            </div>
          </motion.div>
        </div>

        {/* Hero image */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="flex justify-center px-5 mb-6">
          <div className="relative">
            <div className="w-48 h-28 rounded-3xl overflow-hidden"
              style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
              <img src="https://picsum.photos/seed/gloss/800/400" alt="Center" className="w-full h-full object-cover" />
              <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.5))' }} />
            </div>
            <motion.button
              className="absolute -bottom-3 -right-3 w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#10b981,#06b6d4)', boxShadow: '0 4px 12px rgba(16,185,129,0.4)' }}
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              <Camera className="w-4 h-4 text-white" />
            </motion.button>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} className="px-5 space-y-4">
          {/* Basic info section */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="rounded-3xl p-5 space-y-4"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-4 h-4" style={{ color: '#34d399' }} />
              <h2 className="font-bold text-white text-sm">Business Info</h2>
            </div>

            <GlassField label="Center Name">
              <input type="text" value={formData.name} required
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                onFocus={() => setFocusedField('name')} onBlur={() => setFocusedField(null)}
                className="w-full py-3.5 px-4 rounded-2xl text-white placeholder-white/20 text-sm outline-none transition-all"
                style={inputStyle('name')} />
            </GlassField>

            <GlassField label="Description">
              <textarea value={formData.description} required rows={3}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                onFocus={() => setFocusedField('desc')} onBlur={() => setFocusedField(null)}
                className="w-full py-3.5 px-4 rounded-2xl text-white placeholder-white/20 text-sm outline-none resize-none transition-all"
                style={inputStyle('desc')} />
            </GlassField>

            <div className="grid grid-cols-2 gap-3">
              <GlassField label="Area" icon={MapPin}>
                <input type="text" value={formData.area} required
                  onChange={e => setFormData({ ...formData, area: e.target.value })}
                  onFocus={() => setFocusedField('area')} onBlur={() => setFocusedField(null)}
                  className="w-full py-3.5 px-4 rounded-2xl text-white placeholder-white/20 text-sm outline-none transition-all"
                  style={inputStyle('area')} />
              </GlassField>
              <GlassField label="City">
                <input type="text" value={formData.city} required
                  onChange={e => setFormData({ ...formData, city: e.target.value })}
                  onFocus={() => setFocusedField('city')} onBlur={() => setFocusedField(null)}
                  className="w-full py-3.5 px-4 rounded-2xl text-white placeholder-white/20 text-sm outline-none transition-all"
                  style={inputStyle('city')} />
              </GlassField>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <GlassField label="Phone" icon={Phone}>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
                    style={{ color: focusedField === 'phone' ? '#34d399' : 'rgba(255,255,255,0.25)' }} />
                  <input type="tel" value={formData.phone} required
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    onFocus={() => setFocusedField('phone')} onBlur={() => setFocusedField(null)}
                    className="w-full py-3.5 pl-9 pr-3 rounded-2xl text-white placeholder-white/20 text-sm outline-none transition-all"
                    style={inputStyle('phone')} />
                </div>
              </GlassField>
              <GlassField label="WhatsApp" icon={MessageCircle}>
                <div className="relative">
                  <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
                    style={{ color: focusedField === 'wa' ? '#34d399' : 'rgba(255,255,255,0.25)' }} />
                  <input type="tel" value={formData.whatsapp} required
                    onChange={e => setFormData({ ...formData, whatsapp: e.target.value })}
                    onFocus={() => setFocusedField('wa')} onBlur={() => setFocusedField(null)}
                    className="w-full py-3.5 pl-9 pr-3 rounded-2xl text-white placeholder-white/20 text-sm outline-none transition-all"
                    style={inputStyle('wa')} />
                </div>
              </GlassField>
            </div>
          </motion.div>

          {/* Opening hours section */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="rounded-3xl p-5 space-y-3"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4" style={{ color: '#60a5fa' }} />
              <h2 className="font-bold text-white text-sm">Opening Hours</h2>
            </div>

            {DAYS.map((day, i) => (
              <div key={day} className={`flex items-center gap-3 py-2.5 ${i < DAYS.length - 1 ? 'border-b' : ''}`}
                style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                <span className="w-8 text-[11px] font-bold text-white/50 uppercase tracking-wider flex-shrink-0">
                  {DAY_LABELS[day]}
                </span>

                {/* Toggle */}
                <button type="button" onClick={() => updateDay(day, 'closed', !weekSchedule[day].closed)}
                  className="relative w-9 h-5 rounded-full transition-all flex-shrink-0"
                  style={{ background: weekSchedule[day].closed ? 'rgba(255,255,255,0.1)' : 'rgba(16,185,129,0.6)' }}>
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform`}
                    style={{ transform: `translateX(${weekSchedule[day].closed ? '2px' : '16px'})` }} />
                </button>

                {weekSchedule[day].closed ? (
                  <span className="text-[11px] text-white/25 font-semibold flex-1">Closed</span>
                ) : (
                  <div className="flex items-center gap-2 flex-1">
                    <input type="time" value={weekSchedule[day].open}
                      onChange={e => updateDay(day, 'open', e.target.value)}
                      className="flex-1 py-1.5 px-2 rounded-xl text-white text-xs outline-none"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', colorScheme: 'dark' }} />
                    <span className="text-white/20 text-xs">–</span>
                    <input type="time" value={weekSchedule[day].close}
                      onChange={e => updateDay(day, 'close', e.target.value)}
                      className="flex-1 py-1.5 px-2 rounded-xl text-white text-xs outline-none"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', colorScheme: 'dark' }} />
                  </div>
                )}
              </div>
            ))}
          </motion.div>

          <motion.button type="submit" disabled={loading}
            className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
            style={success
              ? { background: 'linear-gradient(135deg,#10b981,#059669)', boxShadow: '0 4px 20px rgba(16,185,129,0.4)' }
              : { background: 'linear-gradient(135deg,#10b981,#06b6d4)', boxShadow: '0 4px 20px rgba(16,185,129,0.3)' }}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : success ? (
              <><CheckCircle2 className="w-5 h-5" /> Settings Saved</>
            ) : (
              <><Save className="w-5 h-5" /> Save Settings</>
            )}
          </motion.button>
        </form>
      </div>
    </Layout>
  );
};

export default BusinessSettings;
