import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Plus, Trash2, Edit2, Clock, DollarSign } from 'lucide-react';
import Layout from '../../../components/Layout';
import { useAuth } from '../../../contexts/AuthContext';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { CenterService } from '../../../types';
import { sanitizeText, maxLength, required, isPositiveNumber, isIntegerInRange, isAllowedValue } from '../../../lib/validation';
import { checkRateLimit } from '../../../lib/rateLimiter';

const ALLOWED_CATEGORIES = ['Wash', 'Detailing', 'Polishing', 'Ceramic'] as const;

const CAT_CONFIG: Record<string, { color: string; bg: string }> = {
  Wash:      { color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
  Detailing: { color: '#a78bfa', bg: 'rgba(167,139,250,0.12)' },
  Polishing: { color: '#34d399', bg: 'rgba(52,211,153,0.12)' },
  Ceramic:   { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' },
};

const ManageServices = () => {
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const [services, setServices] = useState<CenterService[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newService, setNewService] = useState({ name: '', price: '', duration: '', category: 'Wash' });
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const fetchServices = async () => {
      if (isDemoMode) {
        setServices([
          { id: '1', centerId: 'demo', name: 'Full Interior Clean', price: 35, durationMinutes: 90, category: 'Detailing' } as any,
          { id: '2', centerId: 'demo', name: 'Exterior Polish', price: 50, durationMinutes: 120, category: 'Polishing' } as any,
          { id: '3', centerId: 'demo', name: 'Ceramic Coating', price: 250, durationMinutes: 360, category: 'Ceramic' } as any,
        ]);
        setInitialLoading(false); return;
      }
      if (!user) return;
      try {
        const servicesSnap = await getDocs(collection(db, 'centers', user.uid, 'services'));
        setServices(servicesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CenterService[]);
      } catch (error) { console.error('Error fetching services:', error); }
      finally { setInitialLoading(false); }
    };
    fetchServices();
  }, [user, isDemoMode]);

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDemoMode && profile?.role !== 'business_owner' && profile?.role !== 'admin') { alert('Unauthorized action.'); return; }
    const nameErr = required(newService.name, 'Service name') || maxLength(newService.name, 100, 'Service name');
    const priceErr = isPositiveNumber(newService.price, 'Price', 10000);
    const durationErr = isIntegerInRange(newService.duration, 'Duration', 5, 720);
    const catErr = isAllowedValue(newService.category, ALLOWED_CATEGORIES, 'Category');
    const firstErr = nameErr || priceErr || durationErr || catErr;
    if (firstErr) { alert(firstErr); return; }
    if (!isDemoMode && user) {
      const rlErr = checkRateLimit('serviceAdd', user.uid);
      if (rlErr) { alert(rlErr); return; }
    }
    const safeName = sanitizeText(newService.name).slice(0, 100);
    setAdding(true);
    if (isDemoMode) {
      const id = Math.random().toString(36).substr(2, 9);
      setServices(prev => [...prev, { name: safeName, category: newService.category, id, centerId: 'demo', price: Number(newService.price), durationMinutes: Number(newService.duration) } as any]);
      setShowAddModal(false); setNewService({ name: '', price: '', duration: '', category: 'Wash' }); setAdding(false); return;
    }
    if (!user) return;
    try {
      const serviceData = { centerId: user.uid, name: safeName, price: Number(newService.price), durationMinutes: Number(newService.duration), category: newService.category };
      const docRef = await addDoc(collection(db, 'centers', user.uid, 'services'), serviceData);
      setServices(prev => [...prev, { id: docRef.id, ...serviceData } as CenterService]);
      setShowAddModal(false); setNewService({ name: '', price: '', duration: '', category: 'Wash' });
    } catch (error) { console.error('Error adding service:', error); alert('Failed to add service.'); }
    finally { setAdding(false); }
  };

  const handleDelete = async (id: string) => {
    if (!isDemoMode && profile?.role !== 'business_owner' && profile?.role !== 'admin') { alert('Unauthorized action.'); return; }
    if (!window.confirm('Delete this service?')) return;
    if (isDemoMode) { setServices(services.filter(s => s.id !== id)); return; }
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'centers', user.uid, 'services', id));
      setServices(services.filter(s => s.id !== id));
    } catch (error) { console.error('Error deleting service:', error); alert('Failed to delete service.'); }
  };

  return (
    <Layout>
      <div className="pb-8">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6">
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(135deg, rgba(52,211,153,0.12) 0%, rgba(6,182,212,0.07) 50%, transparent 100%)' }} />
          <motion.div className="relative z-10 flex items-center justify-between" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-3">
              <motion.button onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <ChevronLeft className="w-5 h-5 text-white" />
              </motion.button>
              <div>
                <h1 className="font-display text-2xl font-black text-white">Manage Services</h1>
                <p className="text-white/30 text-xs">{services.length} services</p>
              </div>
            </div>
            <motion.button onClick={() => setShowAddModal(true)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#10b981,#06b6d4)', boxShadow: '0 4px 16px rgba(16,185,129,0.35)' }}
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
              <Plus className="w-5 h-5 text-white" />
            </motion.button>
          </motion.div>
        </div>

        <div className="px-5 space-y-3">
          {initialLoading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="h-20 rounded-3xl animate-pulse"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }} />
            ))
          ) : (
            <AnimatePresence mode="popLayout">
              {services.map((service, index) => {
                const cfg = CAT_CONFIG[service.category] || CAT_CONFIG['Wash'];
                return (
                  <motion.div key={service.id} layout
                    initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-4 p-4 rounded-3xl"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {/* Category indicator */}
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{ background: cfg.bg, border: `1px solid ${cfg.color}30` }}>
                      <DollarSign className="w-5 h-5" style={{ color: cfg.color }} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="font-bold text-white text-sm truncate">{service.name}</h3>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider flex-shrink-0"
                          style={{ background: cfg.bg, color: cfg.color }}>{service.category}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-semibold">
                        <span className="flex items-center gap-1 text-white/35">
                          <Clock className="w-3 h-3" /> {service.durationMinutes || (service as any).duration} min
                        </span>
                        <span className="flex items-center gap-1 font-bold" style={{ color: '#34d399' }}>
                          JD {service.price}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1.5">
                      <motion.button
                        className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.09)' }}
                        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Edit2 className="w-3.5 h-3.5 text-white/40" />
                      </motion.button>
                      <motion.button onClick={() => handleDelete(service.id)}
                        className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}
                        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Trash2 className="w-3.5 h-3.5" style={{ color: '#f87171' }} />
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}

          {!initialLoading && services.length === 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 rounded-[40px]"
              style={{ border: '1px dashed rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
              <span className="text-4xl mb-4">🛠️</span>
              <p className="text-white/30 font-semibold text-sm mb-3">No services yet</p>
              <motion.button onClick={() => setShowAddModal(true)}
                className="px-5 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', color: '#34d399' }}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                Add First Service
              </motion.button>
            </motion.div>
          )}
        </div>
      </div>

      {/* Add Service Modal */}
      <AnimatePresence>
        {showAddModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }} />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[36px] p-6"
              style={{ background: 'rgba(10,10,18,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(24px)' }}>
              <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: 'rgba(255,255,255,0.15)' }} />
              <h2 className="font-display text-xl font-black text-white mb-5">Add New Service</h2>
              <form onSubmit={handleAddService} className="space-y-3">
                {[
                  { label: 'Service Name', key: 'name', type: 'text', ph: 'e.g. Full Exterior Wash' },
                  { label: 'Price (JD)', key: 'price', type: 'number', ph: '0.00' },
                  { label: 'Duration (min)', key: 'duration', type: 'number', ph: '60' },
                ].map(field => (
                  <div key={field.key} className="space-y-1">
                    <label className="text-white/25 text-[10px] font-bold uppercase tracking-widest ml-1">{field.label}</label>
                    <input type={field.type} placeholder={field.ph} value={(newService as any)[field.key]}
                      onChange={e => setNewService({ ...newService, [field.key]: e.target.value })} required
                      className="w-full py-3.5 px-4 rounded-2xl text-white placeholder-white/20 text-sm outline-none"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }} />
                  </div>
                ))}
                <div className="space-y-1">
                  <label className="text-white/25 text-[10px] font-bold uppercase tracking-widest ml-1">Category</label>
                  <select value={newService.category} onChange={e => setNewService({ ...newService, category: e.target.value })}
                    className="w-full py-3.5 px-4 rounded-2xl text-white text-sm outline-none"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    {ALLOWED_CATEGORIES.map(c => <option key={c} value={c} style={{ background: '#0a0a12' }}>{c}</option>)}
                  </select>
                </div>
                <motion.button type="submit" disabled={adding}
                  className="w-full py-4 rounded-2xl font-bold text-white disabled:opacity-50 mt-1"
                  style={{ background: 'linear-gradient(135deg,#10b981,#06b6d4)', boxShadow: '0 4px 20px rgba(16,185,129,0.35)' }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  {adding ? 'Creating...' : 'Create Service'}
                </motion.button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default ManageServices;
