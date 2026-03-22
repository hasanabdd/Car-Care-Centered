import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Plus, Car, Trash2, CheckCircle2, Edit2, ChevronRight } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import Layout from '../../../components/Layout';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Vehicle } from '../../../types';

const MyVehicles = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { user, isDemoMode } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVehicles = async () => {
      if (isDemoMode) {
        setVehicles([
          { id: '1', userId: 'demo', make: 'Mercedes-Benz', model: 'G63', color: 'Black', year: '2023', plate: 'A-12345', isDefault: true, createdAt: {} as any },
          { id: '2', userId: 'demo', make: 'BMW', model: 'M4', color: 'White', year: '2022', plate: 'B-98765', isDefault: false, createdAt: {} as any },
        ]);
        setLoading(false); return;
      }
      if (!user) return;
      try {
        const q = query(collection(db, 'vehicles'), where('userId', '==', user.uid));
        const snapshot = await getDocs(q);
        setVehicles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vehicle)));
      } catch (error) { console.error('Error fetching vehicles:', error); }
      finally { setLoading(false); }
    };
    fetchVehicles();
  }, [user, isDemoMode]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this vehicle?')) return;
    if (isDemoMode) { setVehicles(vehicles.filter(v => v.id !== id)); return; }
    try {
      await deleteDoc(doc(db, 'vehicles', id));
      setVehicles(vehicles.filter(v => v.id !== id));
    } catch (error) { console.error('Error deleting vehicle:', error); alert('Failed to delete vehicle.'); }
  };

  return (
    <Layout>
      <div className="pb-8">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.12), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10 flex items-center justify-between" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-3">
              <motion.button onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-2xl flex items-center justify-center warm-card"
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
              </motion.button>
              <h1 className="font-display text-2xl font-light"
                style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                {t('vehicles.title')}
              </h1>
            </div>
            <motion.button onClick={() => navigate('/profile/vehicles/add')}
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: '#1C1A17', boxShadow: '0 4px 16px rgba(28,26,23,0.2)' }}
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
              <Plus className="w-5 h-5" style={{ color: '#F5F1EB' }} />
            </motion.button>
          </motion.div>
        </div>

        <div className="px-5 space-y-3 mt-2">
          {loading ? (
            [1, 2].map(i => (
              <div key={i} className="h-[76px] rounded-3xl shimmer" />
            ))
          ) : (
            <>
              <AnimatePresence mode="popLayout">
                {vehicles.map((vehicle, index) => (
                  <motion.div key={vehicle.id} layout
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: index * 0.07 }}
                    className="relative rounded-3xl overflow-hidden cursor-pointer"
                    style={{
                      background: vehicle.isDefault ? 'rgba(139,115,85,0.07)' : '#F5F1EB',
                      border: vehicle.isDefault ? '1px solid rgba(139,115,85,0.2)' : '1px solid rgba(28,26,23,0.09)',
                    }}
                    onClick={() => navigate(`/profile/vehicles/${vehicle.id}`)}
                    whileTap={{ scale: 0.98 }}>

                    {vehicle.isDefault && (
                      <div className="absolute top-0 left-0 right-0 h-0.5"
                        style={{ background: 'linear-gradient(90deg, #8B7355, #6B7355)' }} />
                    )}

                    <div className="flex items-center gap-4 p-4">
                      {/* Car icon */}
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                        style={{ background: vehicle.isDefault ? 'rgba(139,115,85,0.12)' : 'rgba(28,26,23,0.05)' }}>
                        <Car className="w-6 h-6" style={{ color: vehicle.isDefault ? '#8B7355' : 'rgba(28,26,23,0.3)' }} />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <h3 className="font-semibold text-sm truncate" style={{ color: '#1C1A17' }}>
                            {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
                          </h3>
                          {vehicle.isDefault && (
                            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider flex-shrink-0"
                              style={{ background: 'rgba(107,139,94,0.12)', border: '1px solid rgba(107,139,94,0.25)', color: '#6B8B5E' }}>
                              <CheckCircle2 className="w-2 h-2" /> Default
                            </div>
                          )}
                        </div>
                        <p className="text-xs" style={{ color: 'rgba(28,26,23,0.45)' }}>
                          {vehicle.nickname ? `${vehicle.make} ${vehicle.model} · ` : ''}{vehicle.color} · {vehicle.year}{vehicle.plate ? ` · ${vehicle.plate}` : ''}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1.5">
                        <motion.button onClick={e => { e.stopPropagation(); navigate(`/profile/vehicles/add?edit=${vehicle.id}`); }}
                          className="w-8 h-8 rounded-xl flex items-center justify-center"
                          style={{ background: 'rgba(28,26,23,0.05)', border: '1px solid rgba(28,26,23,0.09)' }}
                          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                          <Edit2 className="w-3.5 h-3.5" style={{ color: 'rgba(28,26,23,0.45)' }} />
                        </motion.button>
                        <motion.button onClick={e => { e.stopPropagation(); handleDelete(vehicle.id); }}
                          className="w-8 h-8 rounded-xl flex items-center justify-center"
                          style={{ background: 'rgba(196,92,58,0.08)', border: '1px solid rgba(196,92,58,0.18)' }}
                          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                          <Trash2 className="w-3.5 h-3.5" style={{ color: '#C45C3A' }} />
                        </motion.button>
                        <ChevronRight className="w-4 h-4 ml-1" style={{ color: 'rgba(28,26,23,0.2)' }} />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {vehicles.length === 0 && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center justify-center py-20 rounded-[40px]"
                  style={{ border: '1px dashed rgba(28,26,23,0.12)', background: 'rgba(28,26,23,0.02)' }}>
                  <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                    style={{ background: 'rgba(139,115,85,0.08)' }}>
                    <Car className="w-10 h-10" style={{ color: 'rgba(28,26,23,0.15)' }} />
                  </div>
                  <p className="font-semibold text-sm mb-3" style={{ color: 'rgba(28,26,23,0.35)' }}>{t('vehicles.empty')}</p>
                  <motion.button onClick={() => navigate('/profile/vehicles/add')}
                    className="px-5 py-2.5 rounded-xl text-sm font-semibold"
                    style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.25)', color: '#8B7355' }}
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    Add your first car
                  </motion.button>
                </motion.div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default MyVehicles;
