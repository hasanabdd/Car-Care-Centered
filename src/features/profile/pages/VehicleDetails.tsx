import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Car, Calendar, Hash, Palette, History, CheckCircle2, Edit2 } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import Layout from '../../../components/Layout';
import { doc, getDoc, collection, query, where, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Vehicle, VehicleHistory } from '../../../types';
import { format } from 'date-fns';

const VehicleDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isDemoMode } = useAuth();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [history, setHistory] = useState<VehicleHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (isDemoMode) {
        setVehicle({ id: '1', userId: 'demo', make: 'Mercedes-Benz', model: 'G63', color: 'Black', year: '2023', plate: 'A-12345', nickname: 'The Beast', isDefault: true, createdAt: {} as any });
        setHistory([
          { id: 'h1', vehicleId: '1', bookingId: 'b1', serviceName: 'Full Ceramic Wash', centerName: 'AutoGloss Detailing', centerId: 'c1', date: Timestamp.now(), price: 25 },
          { id: 'h2', vehicleId: '1', bookingId: 'b2', serviceName: 'Interior Detailing', centerName: 'Royal Car Wash', centerId: 'c2', date: Timestamp.fromDate(new Date(Date.now() - 86400000 * 30)), price: 45 },
        ]);
        setLoading(false);
        return;
      }
      if (!user || !id) return;
      try {
        const vehicleDoc = await getDoc(doc(db, 'vehicles', id));
        if (vehicleDoc.exists()) {
          setVehicle({ id: vehicleDoc.id, ...vehicleDoc.data() } as Vehicle);
          const historySnap = await getDocs(query(collection(db, 'vehicle_history'), where('vehicleId', '==', id), orderBy('date', 'desc')));
          setHistory(historySnap.docs.map(d => ({ id: d.id, ...d.data() } as VehicleHistory)));
        }
      } catch (error) { console.error('Error fetching vehicle details:', error); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [id, user, isDemoMode]);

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

  if (!vehicle) {
    return (
      <Layout>
        <div className="px-5 pt-12 text-center">
          <p className="font-semibold mb-4" style={{ color: 'rgba(28,26,23,0.4)' }}>Vehicle not found.</p>
          <motion.button onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-2xl font-semibold text-sm"
            style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.25)', color: '#8B7355' }}
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            Go Back
          </motion.button>
        </div>
      </Layout>
    );
  }

  const totalSpent = history.reduce((sum, h) => sum + (h.price || 0), 0);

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
              <div>
                <h1 className="font-display text-2xl font-light"
                  style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                  Vehicle Details
                </h1>
                <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.45)' }}>
                  {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
                </p>
              </div>
            </div>
            <motion.button onClick={() => navigate(`/profile/vehicles/add?edit=${vehicle.id}`)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center warm-card"
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Edit2 className="w-4 h-4" style={{ color: 'rgba(28,26,23,0.5)' }} />
            </motion.button>
          </motion.div>
        </div>

        <div className="px-5 space-y-5 mt-2">
          {/* Vehicle hero card */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="relative overflow-hidden rounded-[32px] p-6"
            style={{ background: 'rgba(139,115,85,0.07)', border: '1px solid rgba(139,115,85,0.18)' }}>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.08), transparent)', filter: 'blur(20px)' }} />

            <div className="relative z-10">
              {/* Car icon + name */}
              <div className="flex items-center gap-4 mb-5">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                  style={{ background: 'rgba(139,115,85,0.12)', border: '1px solid rgba(139,115,85,0.2)' }}>
                  <Car className="w-8 h-8" style={{ color: '#8B7355' }} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-light leading-tight"
                    style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                    {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
                  </h2>
                  <p className="text-sm" style={{ color: 'rgba(28,26,23,0.5)' }}>
                    {vehicle.make} {vehicle.model} · {vehicle.year}
                  </p>
                </div>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { Icon: Palette, label: 'Color', value: vehicle.color },
                  { Icon: Hash, label: 'Plate', value: vehicle.plate || 'N/A' },
                  { Icon: Calendar, label: 'Year', value: vehicle.year },
                ].map(({ Icon, label, value }) => (
                  <div key={label} className="rounded-2xl p-3"
                    style={{ background: 'rgba(28,26,23,0.04)', border: '1px solid rgba(28,26,23,0.08)' }}>
                    <Icon className="w-4 h-4 mb-1.5" style={{ color: 'rgba(28,26,23,0.35)' }} />
                    <p className="text-[9px] uppercase tracking-widest mb-0.5" style={{ color: 'rgba(28,26,23,0.3)' }}>{label}</p>
                    <p className="text-xs font-semibold truncate" style={{ color: '#1C1A17' }}>{value}</p>
                  </div>
                ))}
              </div>

              {/* Total spent */}
              <div className="mt-3 pt-3 flex items-center justify-between"
                style={{ borderTop: '1px solid rgba(28,26,23,0.08)' }}>
                <span className="text-xs font-semibold" style={{ color: 'rgba(28,26,23,0.4)' }}>Total Spent</span>
                <span className="font-bold text-sm" style={{ color: '#1C1A17' }}>JD {totalSpent}</span>
              </div>
            </div>
          </motion.div>

          {/* Service history */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4" style={{ color: '#8B7355' }} />
                <h2 className="font-semibold text-base" style={{ color: '#1C1A17' }}>Service History</h2>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest"
                style={{ background: 'rgba(139,115,85,0.1)', color: '#8B7355', border: '1px solid rgba(139,115,85,0.2)' }}>
                {history.length} Entries
              </span>
            </div>

            {history.length > 0 ? (
              <div className="space-y-3 relative">
                {/* Timeline line */}
                <div className="absolute left-[19px] top-5 bottom-5 w-px"
                  style={{ background: 'rgba(28,26,23,0.08)' }} />

                {history.map((item, index) => (
                  <motion.div key={item.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.08 }}
                    className="relative pl-12">
                    {/* Timeline dot */}
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center z-10"
                      style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' }}>
                      <CheckCircle2 className="w-5 h-5" style={{ color: '#6B8B5E' }} />
                    </div>

                    <div className="p-4 rounded-2xl"
                      style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' }}>
                      <div className="flex items-start justify-between mb-1">
                        <h3 className="font-semibold text-sm leading-tight flex-1 pr-2" style={{ color: '#1C1A17' }}>
                          {item.serviceName}
                        </h3>
                        <span className="font-bold text-sm flex-shrink-0" style={{ color: '#6B8B5E' }}>JD {item.price}</span>
                      </div>
                      <p className="text-xs mb-1.5" style={{ color: 'rgba(28,26,23,0.45)' }}>
                        at <span className="font-semibold" style={{ color: 'rgba(28,26,23,0.65)' }}>{item.centerName}</span>
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'rgba(28,26,23,0.25)' }}>
                        {format(item.date.toDate(), 'MMMM dd, yyyy')}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center py-16 rounded-[40px]"
                style={{ border: '1px dashed rgba(28,26,23,0.12)', background: 'rgba(28,26,23,0.02)' }}>
                <History className="w-10 h-10 mb-3" style={{ color: 'rgba(28,26,23,0.15)' }} />
                <p className="font-semibold text-sm" style={{ color: 'rgba(28,26,23,0.3)' }}>No service history yet</p>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default VehicleDetails;
