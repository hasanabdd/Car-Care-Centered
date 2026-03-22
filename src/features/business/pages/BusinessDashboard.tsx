import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Settings, Calendar, TrendingUp, DollarSign, Clock,
  CheckCircle2, XCircle, Plus, ArrowLeft, MessageSquare, Database,
  Zap, X, Check,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import { useAuth } from '../../../contexts/AuthContext';
import {
  collection, query, where, getDocs, doc, updateDoc,
  getDoc, addDoc, setDoc, Timestamp,
} from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Booking, Employee, VehicleHistory, CenterService, BookingSource } from '../../../types';
import { format } from 'date-fns';
import { calcEndTime } from '../../../utils/availability';

// ── Palette ────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string }> = {
  confirmed:   { color: '#5C8A5C', bg: 'rgba(92,138,92,0.1)',     border: 'rgba(92,138,92,0.2)'      },
  pending:     { color: '#B8956A', bg: 'rgba(184,149,106,0.1)',   border: 'rgba(184,149,106,0.22)'   },
  in_progress: { color: '#6B8FBF', bg: 'rgba(107,143,191,0.1)',  border: 'rgba(107,143,191,0.2)'    },
  completed:   { color: '#8B7355', bg: 'rgba(139,115,85,0.1)',    border: 'rgba(139,115,85,0.22)'    },
  rejected:    { color: '#C45C3A', bg: 'rgba(196,92,58,0.1)',     border: 'rgba(196,92,58,0.2)'      },
  cancelled:   { color: 'rgba(28,26,23,0.4)', bg: 'rgba(28,26,23,0.05)', border: 'rgba(28,26,23,0.1)' },
  no_show:     { color: '#C45C3A', bg: 'rgba(196,92,58,0.07)',    border: 'rgba(196,92,58,0.15)'     },
};

const SOURCE_LABEL: Record<BookingSource, string> = {
  online:   'Online',
  walk_in:  'Walk-in',
  phone:    'Phone',
};

const TABS = [
  { key: 'overview',  label: 'Overview',  gradient: 'linear-gradient(135deg,#8B7355,#6E5A42)' },
  { key: 'pending',   label: 'Pending',   gradient: 'linear-gradient(135deg,#B8956A,#9A7A52)' },
  { key: 'confirmed', label: 'Active',    gradient: 'linear-gradient(135deg,#5C8A5C,#3D6B3D)' },
  { key: 'completed', label: 'Done',      gradient: 'linear-gradient(135deg,#8B7355,#A08060)' },
] as const;

// ── Walk-in service selector modal ────────────────────────
function WalkInModal({
  services,
  onClose,
  onConfirm,
}: {
  services: CenterService[];
  onClose: () => void;
  onConfirm: (service: CenterService) => void;
}) {
  const [selected, setSelected] = useState<CenterService | null>(null);
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = async () => {
    if (!selected) return;
    setConfirming(true);
    await onConfirm(selected);
    setConfirming(false);
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(28,26,23,0.55)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}
      />
      <motion.div
        className="relative z-10 w-full max-w-lg rounded-t-3xl overflow-hidden"
        style={{ background: '#F5F1EB', maxHeight: '80vh' }}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
      >
        {/* Handle */}
        <div className="w-10 h-1 rounded-full mx-auto mt-3 mb-1"
          style={{ background: 'rgba(28,26,23,0.15)' }} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(28,26,23,0.08)' }}>
          <div>
            <h3 style={{ fontFamily: 'Cormorant Garamond, Georgia, serif', fontSize: '1.25rem', fontWeight: 400, color: '#1C1A17' }}>
              Log Walk-in
            </h3>
            <p className="text-xs mt-0.5" style={{ color: '#7A7168' }}>
              Select a service — booking logs at current time
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl"
            style={{ background: 'rgba(28,26,23,0.06)' }}>
            <X className="w-4 h-4" style={{ color: '#1C1A17' }} />
          </button>
        </div>

        {/* Service grid */}
        <div className="overflow-y-auto px-5 py-4" style={{ maxHeight: 'calc(80vh - 140px)' }}>
          {services.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm" style={{ color: 'rgba(28,26,23,0.4)' }}>No services yet.</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(28,26,23,0.3)' }}>Add services in Manage Services.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {services.slice(0, 8).map(service => {
                const isSelected = selected?.id === service.id;
                return (
                  <motion.button
                    key={service.id}
                    onClick={() => setSelected(isSelected ? null : service)}
                    className="p-4 rounded-2xl text-left relative overflow-hidden"
                    style={{
                      background: isSelected ? 'rgba(139,115,85,0.08)' : '#F5F1EB',
                      border: isSelected ? '1.5px solid rgba(139,115,85,0.4)' : '1px solid rgba(28,26,23,0.09)',
                    }}
                    whileTap={{ scale: 0.97 }}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ background: '#8B7355' }}>
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <p className="font-semibold text-sm pr-6" style={{ color: '#1C1A17', fontFamily: 'Syne, sans-serif' }}>
                      {service.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-xs font-semibold" style={{ color: '#8B7355' }}>
                        JD {service.price}
                      </span>
                      <span className="text-[10px]" style={{ color: 'rgba(28,26,23,0.35)' }}>
                        · {service.durationMinutes} min
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>

        {/* Confirm button */}
        {selected && (
          <motion.div
            className="px-5 pb-8 pt-3"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          >
            <motion.button
              onClick={handleConfirm}
              disabled={confirming}
              className="w-full py-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2"
              style={{
                background: '#1C1A17', color: '#F5F1EB',
                boxShadow: '0 8px 24px rgba(28,26,23,0.2)',
                opacity: confirming ? 0.7 : 1,
              }}
              whileTap={{ scale: 0.98 }}
            >
              <Zap className="w-4 h-4" />
              {confirming ? 'Logging...' : `Log Walk-in — ${selected.name}`}
            </motion.button>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Busy toggle ───────────────────────────────────────────
function BusyToggle({
  isBusy,
  busyMessage,
  onToggle,
}: {
  isBusy: boolean;
  busyMessage: string;
  onToggle: (busy: boolean, msg: string) => void;
}) {
  const [showMsgInput, setShowMsgInput] = useState(false);
  const [msg, setMsg] = useState(busyMessage);

  const handleToggle = () => {
    if (!isBusy) {
      setShowMsgInput(true);
    } else {
      onToggle(false, '');
      setShowMsgInput(false);
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{
        background: isBusy ? 'rgba(184,149,106,0.08)' : 'rgba(92,138,92,0.06)',
        border: isBusy ? '1px solid rgba(184,149,106,0.25)' : '1px solid rgba(92,138,92,0.15)',
      }}>
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest"
            style={{ color: isBusy ? '#B8956A' : '#5C8A5C', fontFamily: 'Syne, sans-serif' }}>
            {isBusy ? '● Busy Right Now' : '● Available'}
          </p>
          {isBusy && busyMessage && (
            <p className="text-[11px] mt-0.5" style={{ color: 'rgba(28,26,23,0.5)' }}>{busyMessage}</p>
          )}
        </div>
        {/* Toggle switch */}
        <motion.button
          onClick={handleToggle}
          className="relative w-14 h-7 rounded-full flex-shrink-0"
          style={{ background: isBusy ? '#B8956A' : 'rgba(28,26,23,0.12)' }}
          whileTap={{ scale: 0.95 }}
        >
          <motion.div
            className="absolute top-1 w-5 h-5 rounded-full"
            style={{ background: '#F5F1EB', boxShadow: '0 1px 4px rgba(28,26,23,0.2)' }}
            animate={{ left: isBusy ? '1.75rem' : '0.25rem' }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        </motion.button>
      </div>

      {/* Message input (appears when toggling ON) */}
      <AnimatePresence>
        {showMsgInput && (
          <motion.div
            className="px-4 pb-3"
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <input
              type="text"
              value={msg}
              onChange={e => setMsg(e.target.value)}
              placeholder='Optional: "Back in 30 min"'
              className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: 'rgba(28,26,23,0.05)',
                border: '1px solid rgba(28,26,23,0.1)',
                color: '#1C1A17',
              }}
              autoFocus
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => { onToggle(true, msg); setShowMsgInput(false); }}
                className="flex-1 py-2 rounded-xl text-xs font-bold"
                style={{ background: '#B8956A', color: '#F5F1EB' }}>
                Set Busy
              </button>
              <button
                onClick={() => setShowMsgInput(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold"
                style={{ background: 'rgba(28,26,23,0.06)', color: 'rgba(28,26,23,0.5)' }}>
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main dashboard ────────────────────────────────────────
const BusinessDashboard = () => {
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'pending' | 'confirmed' | 'completed'>('overview');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [staff, setStaff] = useState<Employee[]>([]);
  const [services, setServices] = useState<CenterService[]>([]);
  const [centerRating, setCenterRating] = useState(0);
  const [_loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInSuccess, setWalkInSuccess] = useState('');

  const centerId = user?.uid ?? 'demo';

  useEffect(() => {
    const fetchData = async () => {
      if (isDemoMode) {
        setBookings([
          { id: '1', userName: 'Zaid M.', serviceName: 'Full Detailing', scheduledAt: { toDate: () => new Date() } as any, status: 'pending', price: 45, employeeId: null, source: 'online' } as any,
          { id: '2', userName: 'Laila S.', serviceName: 'Exterior Wash', scheduledAt: { toDate: () => new Date() } as any, status: 'confirmed', price: 15, employeeId: '1', source: 'phone' } as any,
          { id: '3', userName: 'Walk-in', serviceName: 'Quick Wash', scheduledAt: { toDate: () => new Date() } as any, status: 'in_progress', price: 10, source: 'walk_in' } as any,
        ]);
        setServices([
          { id: '1', centerId: 'demo', name: 'Quick Wash', price: 10, durationMinutes: 20 } as any,
          { id: '2', centerId: 'demo', name: 'Full Detailing', price: 45, durationMinutes: 90 } as any,
          { id: '3', centerId: 'demo', name: 'Exterior Polish', price: 50, durationMinutes: 120 } as any,
          { id: '4', centerId: 'demo', name: 'Ceramic Coating', price: 250, durationMinutes: 360 } as any,
        ]);
        setStaff([
          { id: '1', centerId: 'demo', name: 'Ahmad K.', role: 'Master Detailer', rating: 4.9, image: '' },
          { id: '2', centerId: 'demo', name: 'Samer J.', role: 'Paint Specialist', rating: 4.8, image: '' },
        ]);
        setLoading(false);
        return;
      }
      if (!user) return;
      try {
        const [q, staffSnap, centerDoc, servicesSnap] = await Promise.all([
          getDocs(query(collection(db, 'bookings'), where('centerId', '==', user.uid))),
          getDocs(collection(db, 'centers', user.uid, 'staff')),
          getDoc(doc(db, 'centers', user.uid)),
          getDocs(collection(db, 'centers', user.uid, 'services')),
        ]);
        const bookingsData = q.docs.map(d => ({ id: d.id, ...d.data() })) as Booking[];
        bookingsData.sort((a, b) => (b.scheduledAt?.toMillis?.() ?? 0) - (a.scheduledAt?.toMillis?.() ?? 0));
        setBookings(bookingsData);
        setStaff(staffSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Employee[]);
        setServices(servicesSnap.docs.map(d => ({ id: d.id, ...d.data() })) as CenterService[]);
        if (centerDoc.exists()) {
          const data = centerDoc.data();
          setCenterRating(data.rating || 0);
          setIsBusy(data.isBusy || false);
          setBusyMessage(data.busyMessage || '');
        }
      } catch (error) { console.error('Error fetching data:', error); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [user, isDemoMode]);

  const handleBusyToggle = useCallback(async (busy: boolean, msg: string) => {
    setIsBusy(busy);
    setBusyMessage(msg);
    if (isDemoMode) return;
    try {
      await updateDoc(doc(db, 'centers', centerId), {
        isBusy: busy,
        busyMessage: msg,
        busySetAt: busy ? Timestamp.now() : null,
      });
    } catch (e) {
      console.error('Failed to update busy status:', e);
      setIsBusy(!busy); // revert
    }
  }, [centerId, isDemoMode]);

  const handleWalkInLog = useCallback(async (service: CenterService) => {
    const now = new Date();
    const startTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const endTime = calcEndTime(startTime, service.durationMinutes);
    const dateStr = now.toISOString().slice(0, 10);

    const bookingData: Omit<Booking, 'id'> = {
      userId: 'walk_in',
      centerId,
      serviceId: service.id,
      vehicleId: '',
      source: 'walk_in',
      status: 'in_progress',
      date: dateStr,
      startTime,
      endTime,
      estimatedMinutes: service.durationMinutes,
      serviceName: service.name,
      price: service.price,
      userName: 'Walk-in',
      scheduledAt: Timestamp.now(),
      createdAt: Timestamp.now(),
    };

    if (isDemoMode) {
      const newBooking = { ...bookingData, id: `walkin-${Date.now()}` } as Booking;
      setBookings(prev => [newBooking, ...prev]);
      setShowWalkIn(false);
      setWalkInSuccess(`Walk-in logged — ${service.name}`);
      setTimeout(() => setWalkInSuccess(''), 3000);
      return;
    }

    try {
      const ref = await addDoc(collection(db, 'bookings'), bookingData);
      setBookings(prev => [{ ...bookingData, id: ref.id }, ...prev]);
      setShowWalkIn(false);
      setWalkInSuccess(`Walk-in logged — ${service.name}`);
      setTimeout(() => setWalkInSuccess(''), 3000);
    } catch (e) {
      console.error('Failed to log walk-in:', e);
      alert('Failed to log walk-in. Please try again.');
    }
  }, [centerId, isDemoMode]);

  const handleAssignSpecialist = async (bookingId: string, employeeId: string) => {
    const employee = staff.find(s => s.id === employeeId);
    if (!employee) return;
    if (isDemoMode) {
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, employeeId, employeeName: employee.name } : b));
      return;
    }
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { employeeId, employeeName: employee.name });
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, employeeId, employeeName: employee.name } : b));
    } catch (error) { console.error('Error assigning specialist:', error); }
  };

  const handleBookingAction = async (id: string, action: 'accept' | 'reject') => {
    const booking = bookings.find(b => b.id === id);
    const newStatus = action === 'accept' ? 'confirmed' : 'rejected';
    if (isDemoMode) {
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
      return;
    }
    try {
      await updateDoc(doc(db, 'bookings', id), { status: newStatus, updatedAt: Timestamp.now() });
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
      if (booking?.userId && booking.userId !== 'walk_in') {
        await addDoc(collection(db, 'notifications'), {
          userId: booking.userId,
          title: action === 'accept' ? 'Booking Confirmed ✅' : 'Booking Rejected',
          desc: action === 'accept'
            ? `Your booking for ${booking.serviceName} has been confirmed.`
            : `Your booking for ${booking.serviceName} was not accepted.`,
          type: 'booking', unread: true, createdAt: Timestamp.now(),
        });
      }
    } catch (error) { console.error('Error updating booking:', error); }
  };

  const handleCompleteBooking = async (booking: Booking) => {
    if (isDemoMode) {
      setBookings(prev => prev.map(b => b.id === booking.id ? { ...b, status: 'completed' } : b));
      return;
    }
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        status: 'completed', completedAt: Timestamp.now(), updatedAt: Timestamp.now(),
      });
      if (booking.vehicleId) {
        await addDoc(collection(db, 'vehicle_history'), {
          vehicleId: booking.vehicleId, bookingId: booking.id,
          serviceName: booking.serviceName || 'Service',
          centerName: booking.centerName || 'Center',
          centerId: booking.centerId, date: Timestamp.now(), price: booking.price || 0,
        } as Omit<VehicleHistory, 'id'>);
      }
      if (booking.userId && booking.userId !== 'walk_in') {
        await addDoc(collection(db, 'notifications'), {
          userId: booking.userId, title: 'Service Completed 🎉',
          desc: `Your ${booking.serviceName} is complete. Hope to see you again!`,
          type: 'booking', unread: true, createdAt: Timestamp.now(),
        });
      }
      setBookings(prev => prev.map(b => b.id === booking.id ? { ...b, status: 'completed' } : b));
    } catch (error) { console.error('Error completing booking:', error); }
  };

  const seedBusinessData = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await setDoc(doc(db, 'centers', user.uid), {
        name: profile?.name ? `${profile.name}'s Center` : 'My Car Care Center',
        description: 'Premium car care services in Amman.',
        city: 'Amman', area: 'Abdoun', rating: 4.8, reviewCount: 42,
        startingPrice: 25, isActive: true, category: 'Detailing',
        numberOfBays: 3, onlineCapacityPercent: 60, isBusy: false,
        createdAt: Timestamp.now(),
      });
      const sampleServices = [
        { name: 'Quick Wash', price: 10, durationMinutes: 20, centerId: user.uid, category: 'Wash' },
        { name: 'Full Detailing', price: 45, durationMinutes: 90, centerId: user.uid, category: 'Detailing' },
        { name: 'Exterior Polish', price: 50, durationMinutes: 120, centerId: user.uid, category: 'Polishing' },
        { name: 'Ceramic Coating', price: 250, durationMinutes: 360, centerId: user.uid, category: 'Ceramic' },
      ];
      for (const s of sampleServices) {
        await addDoc(collection(db, 'centers', user.uid, 'services'), s);
      }
      alert('Business data seeded! Refreshing...');
      window.location.reload();
    } catch (error: any) {
      console.error(error);
      alert(`Failed to seed data: ${error?.message || error}`);
    } finally { setSeeding(false); }
  };

  const activeBookingsCount = bookings.filter(b => b.status === 'pending' || b.status === 'confirmed' || b.status === 'in_progress').length;
  const totalRevenue = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed').reduce((sum, b) => sum + (b.price || 0), 0);
  const uniqueCustomers = new Set(bookings.filter(b => b.userId !== 'walk_in').map(b => b.userId)).size;

  const stats = [
    { label: 'Revenue',   value: `JD ${totalRevenue}`,         icon: DollarSign, color: '#5C8A5C', bg: 'rgba(92,138,92,0.1)',   trend: '+12%',  trendUp: true  },
    { label: 'Active',    value: activeBookingsCount.toString(), icon: Calendar,   color: '#8B7355', bg: 'rgba(139,115,85,0.1)',  trend: '+5%',   trendUp: true  },
    { label: 'Customers', value: uniqueCustomers.toString(),    icon: Users,      color: '#8B7355', bg: 'rgba(139,115,85,0.1)',  trend: '+8%',   trendUp: true  },
    { label: 'Rating',    value: centerRating.toFixed(1),       icon: TrendingUp, color: '#B8956A', bg: 'rgba(184,149,106,0.1)', trend: 'Stable',trendUp: null  },
  ];

  const filteredBookings = bookings.filter(b =>
    b.status === activeTab ||
    (activeTab === 'overview' && ['pending', 'confirmed', 'in_progress'].includes(b.status))
  );

  return (
    <Layout>
      <div className="pb-28 relative">

        {/* ── Header ──────────────────────────────────────── */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6">
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(135deg, rgba(139,115,85,0.12) 0%, rgba(184,149,106,0.07) 50%, transparent 100%)' }} />
          <div className="absolute top-0 right-0 w-48 h-48 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.15), transparent)', filter: 'blur(50px)' }} />
          <motion.div className="relative z-10 flex items-center justify-between"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div>
              <h1 style={{ fontFamily: 'Cormorant Garamond, Georgia, serif', fontSize: '1.75rem', fontWeight: 400, color: '#1C1A17' }}>
                Business Dashboard
              </h1>
              <p className="text-[11px] mt-0.5" style={{ color: '#7A7168' }}>Manage your car care center</p>
            </div>
            <div className="flex gap-2">
              {bookings.length === 0 && !isDemoMode && (
                <motion.button onClick={seedBusinessData} disabled={seeding}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold"
                  style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}
                  whileTap={{ scale: 0.95 }}>
                  <Database className="w-3.5 h-3.5" />{seeding ? 'Seeding...' : 'Seed Data'}
                </motion.button>
              )}
              <motion.button onClick={() => navigate('/profile')}
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(28,26,23,0.06)', border: '1px solid rgba(28,26,23,0.1)' }}
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <ArrowLeft className="w-4 h-4" style={{ color: '#1C1A17' }} />
              </motion.button>
            </div>
          </motion.div>
        </div>

        <div className="px-5 space-y-5">
          {/* ── Busy toggle ──────────────────────────────── */}
          <BusyToggle isBusy={isBusy} busyMessage={busyMessage} onToggle={handleBusyToggle} />

          {/* ── Stats grid ───────────────────────────────── */}
          <div className="grid grid-cols-2 gap-3">
            {stats.map((stat, statIdx) => (
              <motion.div key={stat.label}
                className="p-4 rounded-3xl"
                style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.07)' }}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: statIdx * 0.05 }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: stat.bg }}>
                    <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={stat.trendUp === true
                      ? { background: 'rgba(92,138,92,0.1)', color: '#5C8A5C' }
                      : stat.trendUp === false
                        ? { background: 'rgba(196,92,58,0.1)', color: '#C45C3A' }
                        : { background: 'rgba(28,26,23,0.06)', color: 'rgba(28,26,23,0.4)' }}>
                    {stat.trend}
                  </span>
                </div>
                <p className="font-black text-lg leading-none" style={{ color: '#1C1A17' }}>{stat.value}</p>
                <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: '#7A7168' }}>{stat.label}</p>
              </motion.div>
            ))}
          </div>

          {/* ── Quick Actions ─────────────────────────────── */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {[
              { label: 'Add Service', icon: Plus,          color: '#5C8A5C', bg: 'rgba(92,138,92,0.1)',   border: 'rgba(92,138,92,0.2)',   onClick: () => navigate('/business/services') },
              { label: 'Messages',   icon: MessageSquare,  color: '#8B7355', bg: 'rgba(139,115,85,0.1)',  border: 'rgba(139,115,85,0.2)',  onClick: () => navigate('/chat') },
              { label: 'Staff',      icon: Users,          color: '#8B7355', bg: 'rgba(139,115,85,0.1)',  border: 'rgba(139,115,85,0.2)',  onClick: () => navigate('/business/staff') },
              { label: 'Settings',   icon: Settings,       color: '#B8956A', bg: 'rgba(184,149,106,0.1)', border: 'rgba(184,149,106,0.2)', onClick: () => navigate('/business/settings') },
            ].map(btn => (
              <motion.button key={btn.label} onClick={btn.onClick}
                className="flex-shrink-0 flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold whitespace-nowrap"
                style={{ background: btn.bg, border: `1px solid ${btn.border}`, color: btn.color }}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                <btn.icon className="w-4 h-4" /> {btn.label}
              </motion.button>
            ))}
          </div>

          {/* ── Booking tabs ──────────────────────────────── */}
          <div>
            <div className="flex gap-2 p-1 rounded-2xl mb-4"
              style={{ background: 'rgba(28,26,23,0.05)', border: '1px solid rgba(28,26,23,0.08)' }}>
              {TABS.map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className="flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all"
                  style={activeTab === tab.key
                    ? { background: tab.gradient, color: '#F5F1EB' }
                    : { color: 'rgba(28,26,23,0.35)' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filteredBookings.map((booking, index) => {
                  const sc = STATUS_CONFIG[booking.status] || STATUS_CONFIG['cancelled'];
                  return (
                    <motion.div key={booking.id} layout
                      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: index * 0.04 }}
                      className="rounded-3xl overflow-hidden"
                      style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.08)' }}>
                      <div className="p-4">
                        {/* Source indicator */}
                        {booking.source && booking.source !== 'online' && (
                          <div className="flex items-center gap-1 mb-2">
                            <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
                              style={{
                                background: booking.source === 'walk_in' ? 'rgba(107,143,191,0.1)' : 'rgba(92,138,92,0.1)',
                                color: booking.source === 'walk_in' ? '#6B8FBF' : '#5C8A5C',
                              }}>
                              {SOURCE_LABEL[booking.source]}
                            </span>
                          </div>
                        )}

                        {/* Customer row */}
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex gap-3">
                            <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 font-black text-base"
                              style={{ background: 'linear-gradient(135deg,#8B7355,#6E5A42)', color: '#F5F1EB' }}>
                              {(booking.userName || '?').charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 mb-0.5">
                                <h3 className="font-bold text-sm" style={{ color: '#1C1A17' }}>{booking.userName || 'Walk-in'}</h3>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider"
                                  style={{ background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}>
                                  {booking.status.replace('_', ' ')}
                                </span>
                              </div>
                              <p className="text-xs" style={{ color: '#7A7168' }}>{booking.serviceName}</p>
                              <p className="text-[11px] mt-0.5" style={{ color: 'rgba(28,26,23,0.35)' }}>
                                {booking.vehicleName ? `${booking.vehicleName} · ` : ''}
                                {booking.startTime
                                  ? `${booking.date} at ${booking.startTime}`
                                  : booking.scheduledAt
                                    ? format(booking.scheduledAt.toDate(), 'MMM dd, h:mm a')
                                    : 'N/A'}
                              </p>
                            </div>
                          </div>
                          <span className="font-black text-base" style={{ color: '#5C8A5C' }}>
                            {booking.price ? `JD ${booking.price}` : '—'}
                          </span>
                        </div>

                        {/* Pending actions */}
                        {booking.status === 'pending' && (
                          <div className="pt-3 space-y-3" style={{ borderTop: '1px solid rgba(28,26,23,0.07)' }}>
                            {!booking.employeeId && staff.length > 0 && (
                              <select onChange={e => handleAssignSpecialist(booking.id, e.target.value)} defaultValue=""
                                className="w-full py-2.5 px-3 rounded-xl text-xs outline-none"
                                style={{ background: 'rgba(28,26,23,0.05)', border: '1px solid rgba(28,26,23,0.1)', color: '#1C1A17' }}>
                                <option value="" disabled>Assign Specialist (Optional)</option>
                                {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                              </select>
                            )}
                            {booking.employeeId && (
                              <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: '#5C8A5C' }}>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Assigned: {booking.employeeName || staff.find(s => s.id === booking.employeeId)?.name}
                              </div>
                            )}
                            <div className="flex gap-2">
                              <motion.button onClick={() => handleBookingAction(booking.id, 'accept')}
                                className="flex-1 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5"
                                style={{ background: 'linear-gradient(135deg,#5C8A5C,#3D6B3D)', color: '#F5F1EB', boxShadow: '0 4px 12px rgba(92,138,92,0.25)' }}
                                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                              </motion.button>
                              <motion.button onClick={() => handleBookingAction(booking.id, 'reject')}
                                className="flex-1 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5"
                                style={{ background: 'rgba(196,92,58,0.1)', border: '1px solid rgba(196,92,58,0.2)', color: '#C45C3A' }}
                                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </motion.button>
                            </div>
                          </div>
                        )}

                        {/* Confirmed / in_progress action */}
                        {(booking.status === 'confirmed' || booking.status === 'in_progress') && (
                          <div className="pt-3" style={{ borderTop: '1px solid rgba(28,26,23,0.07)' }}>
                            <motion.button onClick={() => handleCompleteBooking(booking)}
                              className="w-full py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5"
                              style={{ background: 'linear-gradient(135deg,#8B7355,#6E5A42)', color: '#F5F1EB', boxShadow: '0 4px 12px rgba(139,115,85,0.25)' }}
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Mark as Completed
                            </motion.button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {filteredBookings.length === 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-16 rounded-3xl"
                  style={{ border: '1px dashed rgba(28,26,23,0.12)', background: 'rgba(28,26,23,0.02)' }}>
                  <Clock className="w-10 h-10 mb-3" style={{ color: 'rgba(28,26,23,0.15)' }} />
                  <p className="font-bold text-xs uppercase tracking-widest" style={{ color: 'rgba(28,26,23,0.3)' }}>
                    No {activeTab} bookings
                  </p>
                </motion.div>
              )}
            </div>
          </div>

          {/* ── Revenue chart ─────────────────────────────── */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: '#7A7168' }}>Revenue Overview</p>
            {(() => {
              const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
              const dailyRevenue = last7.map(day =>
                bookings.filter(b => ['completed', 'confirmed'].includes(b.status) && b.scheduledAt?.toDate?.().toDateString() === day.toDateString())
                  .reduce((sum, b) => sum + (b.price || 0), 0)
              );
              const maxRev = Math.max(...dailyRevenue, 1);
              const dayLabels = last7.map(d => d.toLocaleDateString('en', { weekday: 'short' }));
              return (
                <div className="p-5 rounded-3xl" style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.07)' }}>
                  <div className="flex items-end gap-2 h-24 mb-3">
                    {dailyRevenue.map((rev, i) => {
                      const pct = Math.round((rev / maxRev) * 100);
                      return (
                        <div key={i} className="flex-1 relative rounded-t-lg h-full flex items-end"
                          style={{ background: 'rgba(28,26,23,0.05)' }}>
                          <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(pct, 6)}%` }}
                            transition={{ delay: i * 0.05 }}
                            className="w-full rounded-t-lg"
                            style={{ background: rev > 0 ? 'linear-gradient(180deg,#8B7355,#6E5A42)' : 'rgba(28,26,23,0.05)' }} />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between">
                    {dayLabels.map(l => <span key={l} className="text-[9px] font-bold uppercase" style={{ color: 'rgba(28,26,23,0.3)' }}>{l}</span>)}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* ── Walk-in FAB ───────────────────────────────── */}
        <motion.button
          onClick={() => setShowWalkIn(true)}
          className="fixed bottom-24 right-5 z-40 w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg,#1C1A17,#3D3730)',
            boxShadow: '0 8px 32px rgba(28,26,23,0.35)',
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, type: 'spring', stiffness: 400, damping: 25 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          title="Log walk-in"
        >
          <Zap className="w-6 h-6" style={{ color: '#F5F1EB' }} />
        </motion.button>

        {/* ── Success toast ─────────────────────────────── */}
        <AnimatePresence>
          {walkInSuccess && (
            <motion.div
              className="fixed bottom-44 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl flex items-center gap-2"
              style={{
                background: '#1C1A17', color: '#F5F1EB',
                boxShadow: '0 8px 24px rgba(28,26,23,0.3)',
                whiteSpace: 'nowrap',
              }}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6 }}
            >
              <CheckCircle2 className="w-4 h-4 text-[#8B7355]" />
              <span className="text-sm font-semibold">{walkInSuccess}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Walk-in modal ──────────────────────────────── */}
      <AnimatePresence>
        {showWalkIn && (
          <WalkInModal
            services={services}
            onClose={() => setShowWalkIn(false)}
            onConfirm={handleWalkInLog}
          />
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default BusinessDashboard;
