import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, User, Mail, Phone, Camera, Save, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import Layout from '../../../components/Layout';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../../lib/firebase';

function WarmField({ label, icon: Icon, type = 'text', value, onChange, placeholder, required: req }: {
  label: string; icon: React.ElementType; type?: string;
  value: string; onChange: (v: string) => void; placeholder: string; required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold uppercase tracking-widest ml-1"
        style={{ color: 'rgba(28,26,23,0.35)' }}>{label}</label>
      <div className="relative group">
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 z-10 transition-colors"
          style={{ color: focused ? '#8B7355' : 'rgba(28,26,23,0.3)' }} />
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          required={req}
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

const EditProfile = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: profile?.name || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    photoURL: profile?.photoURL || `https://i.pravatar.cc/150?u=${profile?.id || 'guest'}`,
  });

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (isDemoMode) { alert('Cannot upload images in demo mode.'); return; }
    setUploadingImage(true);
    try {
      const storageRef = ref(storage, `profiles/${user.uid}/${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      setFormData(prev => ({ ...prev, photoURL: downloadURL }));
      await updateDoc(doc(db, 'users', user.uid), { photoURL: downloadURL });
    } catch (error) { console.error('Error uploading image:', error); alert('Failed to upload image.'); }
    finally { setUploadingImage(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { sanitizeText, isValidPhone, maxLength, required } = await import('../../../lib/validation');
    const nameErr = required(formData.name, 'Name') || maxLength(formData.name, 100, 'Name');
    const phoneErr = formData.phone && !isValidPhone(formData.phone) ? 'Invalid phone number format.' : null;
    if (nameErr || phoneErr) { alert(nameErr || phoneErr); return; }
    const safeName = sanitizeText(formData.name);
    const safePhone = sanitizeText(formData.phone || '');
    setLoading(true);
    if (isDemoMode) {
      await new Promise(r => setTimeout(r, 1000));
      setLoading(false); setSuccess(true);
      setTimeout(() => setSuccess(false), 3000); return;
    }
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), { name: safeName, phone: safePhone });
      setSuccess(true); setTimeout(() => setSuccess(false), 3000);
    } catch (error) { console.error('Error updating profile:', error); alert('Failed to update profile.'); }
    finally { setLoading(false); }
  };

  return (
    <Layout>
      <div className="pb-8">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.1), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10 flex items-center gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <motion.button onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center warm-card"
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
            </motion.button>
            <h1 className="font-display text-2xl font-light"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              {t('profile.editProfile')}
            </h1>
          </motion.div>
        </div>

        <div className="px-5 space-y-6 mt-4">
          {/* Avatar */}
          <motion.div className="flex flex-col items-center py-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div className="relative">
              <div className="w-28 h-28 rounded-[32px] overflow-hidden"
                style={{ border: '2px solid rgba(139,115,85,0.3)', boxShadow: '0 4px 20px rgba(28,26,23,0.1)' }}>
                {uploadingImage ? (
                  <div className="w-full h-full flex items-center justify-center" style={{ background: '#EAE4D8' }}>
                    <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
                      style={{ borderColor: 'rgba(139,115,85,0.3)', borderTopColor: '#8B7355' }} />
                  </div>
                ) : (
                  <img src={formData.photoURL} alt="Profile" className="w-full h-full object-cover" />
                )}
              </div>
              <motion.button onClick={() => fileInputRef.current?.click()} disabled={uploadingImage}
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-2xl flex items-center justify-center"
                style={{ background: '#1C1A17', border: '2px solid #F0EBE1', boxShadow: '0 4px 12px rgba(28,26,23,0.2)' }}
                whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
                <Camera className="w-4 h-4" style={{ color: '#F5F1EB' }} />
              </motion.button>
              <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
            </div>
            <p className="text-xs mt-3" style={{ color: 'rgba(28,26,23,0.35)' }}>Tap to change photo</p>
          </motion.div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <WarmField label={t('profile.fullName')} icon={User} value={formData.name}
              onChange={v => setFormData({ ...formData, name: v })} placeholder={t('profile.namePlaceholder')} required />
            <WarmField label={t('profile.emailLabel')} icon={Mail} type="email" value={formData.email}
              onChange={v => setFormData({ ...formData, email: v })} placeholder={t('profile.emailPlaceholder')} required />
            <WarmField label={t('profile.phoneLabel')} icon={Phone} type="tel" value={formData.phone}
              onChange={v => setFormData({ ...formData, phone: v })} placeholder={t('partner.placeholderPhone')} />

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
                <><CheckCircle2 className="w-5 h-5" /> Profile Updated</>
              ) : (
                <><Save className="w-5 h-5" /> {t('profile.saveChanges')}</>
              )}
            </motion.button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default EditProfile;
