import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, onSnapshot, doc, updateDoc, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { Booking, Vehicle } from '../../../types';
import Layout from '../../../components/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, XCircle, RotateCcw, Star, AlertCircle, Car, CalendarPlus, ChevronRight } from 'lucide-react';
import { format, isAfter, addDays, startOfToday, isSameDay } from 'date-fns';

function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="relative group/tip">
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap pointer-events-none opacity-0 group-hover/tip:opacity-100 transition-opacity duration-200"
        style={{ background: '#2a2520', color: '#fff', zIndex: 60 }}>
        {label}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent"
          style={{ borderTopColor: '#2a2520' }} />
      </div>
    </div>
  );
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; dot: string }> = {
  confirmed:  { label: 'Confirmed',  color: '#6B8B5E', bg: 'rgba(107,139,94,0.1)',  border: 'rgba(107,139,94,0.25)',  dot: '#6B8B5E' },
  pending:    { label: 'Pending',    color: '#C4A446', bg: 'rgba(196,164,70,0.1)',  border: 'rgba(196,164,70,0.25)',  dot: '#C4A446' },
  completed:  { label: 'Completed',  color: '#8B7355', bg: 'rgba(139,115,85,0.1)',  border: 'rgba(139,115,85,0.25)',  dot: '#8B7355' },
  rejected:   { label: 'Rejected',   color: '#C45C3A', bg: 'rgba(196,92,58,0.1)',   border: 'rgba(196,92,58,0.25)',   dot: '#C45C3A' },
  cancelled:  { label: 'Cancelled',  color: 'rgba(28,26,23,0.35)', bg: 'rgba(28,26,23,0.05)', border: 'rgba(28,26,23,0.12)', dot: 'rgba(28,26,23,0.35)' },
};

const TABS = [
  { key: 'upcoming',  label: 'Upcoming',  color: '#8B7355' },
  { key: 'past',      label: 'Past',      color: '#6B8B5E' },
  { key: 'cancelled', label: 'Cancelled', color: '#C45C3A' },
] as const;

const MyBookings = () => {
  const { user, isDemoMode } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Record<string, Vehicle>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [calendarBooking, setCalendarBooking] = useState<Booking | null>(null);
  const [cancelBooking, setCancelBooking] = useState<Booking | null>(null);
  const [rescheduleBooking, setRescheduleBooking] = useState<Booking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date>(startOfToday());
  const [rescheduleTime, setRescheduleTime] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState(false);

  useEffect(() => {
    if (!user) return;

    const fetchVehicles = async () => {
      if (isDemoMode) {
        setVehicles({
          'v1': { id: 'v1', userId: 'demo', make: 'Mercedes-Benz', model: 'G63', year: '2023', color: 'Black', plate: 'A-12345', isDefault: true, createdAt: {} as any },
          'v2': { id: 'v2', userId: 'demo', make: 'BMW', model: 'M4', year: '2022', color: 'White', plate: 'B-98765', isDefault: false, createdAt: {} as any },
        });
        return;
      }
      const vSnap = await getDocs(query(collection(db, 'vehicles'), where('userId', '==', user.uid)));
      const vData: Record<string, Vehicle> = {};
      vSnap.docs.forEach(doc => { vData[doc.id] = { id: doc.id, ...doc.data() } as Vehicle; });
      setVehicles(vData);
    };

    fetchVehicles();

    if (isDemoMode) {
      const demoBookings = JSON.parse(localStorage.getItem('demoBookings') || '[]');
      const formattedBookings = demoBookings.map((b: any) => ({
        ...b,
        scheduledAt: { toDate: () => new Date(b.scheduledAt.seconds * 1000) }
      }));
      setBookings(formattedBookings);
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'bookings'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedBookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Booking[];
      fetchedBookings.sort((a, b) => b.scheduledAt.toMillis() - a.scheduledAt.toMillis());
      setBookings(fetchedBookings);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  const confirmCancel = async () => {
    if (!cancelBooking) return;
    const id = cancelBooking.id;
    setCancelBooking(null);
    if (isDemoMode) {
      const demoBookings = JSON.parse(localStorage.getItem('demoBookings') || '[]');
      const updated = demoBookings.map((b: any) => b.id === id ? { ...b, status: 'cancelled' } : b);
      localStorage.setItem('demoBookings', JSON.stringify(updated));
      setBookings(updated.map((b: any) => ({ ...b, scheduledAt: { toDate: () => new Date(b.scheduledAt.seconds * 1000) } })));
      return;
    }
    try { await updateDoc(doc(db, 'bookings', id), { status: 'cancelled' }); }
    catch (error) { console.error('Cancel error:', error); }
  };

  const confirmReschedule = async () => {
    if (!rescheduleBooking || !rescheduleTime) return;
    setRescheduling(true);
    try {
      const [timePart, ampm] = rescheduleTime.split(' ');
      const [hourStr] = timePart.split(':');
      let hour = parseInt(hourStr);
      if (ampm === 'PM' && hour !== 12) hour += 12;
      if (ampm === 'AM' && hour === 12) hour = 0;
      const newDate = new Date(rescheduleDate);
      newDate.setHours(hour, 0, 0, 0);
      if (isDemoMode) {
        setBookings(prev => prev.map(b => b.id === rescheduleBooking.id
          ? { ...b, scheduledAt: { toDate: () => newDate } as any } : b));
      } else {
        await updateDoc(doc(db, 'bookings', rescheduleBooking.id), {
          scheduledAt: Timestamp.fromDate(newDate), status: 'pending'
        });
      }
      setRescheduleBooking(null);
      setRescheduleTime(null);
    } catch (error) { console.error('Reschedule error:', error); }
    finally { setRescheduling(false); }
  };

  const getTimeSlots = () => {
    const slots = [];
    const now = new Date();
    const isToday = isSameDay(rescheduleDate, now);
    for (let i = 8; i < 21; i++) {
      if (isToday && i <= now.getHours()) continue;
      const ampm = i >= 12 ? 'PM' : 'AM';
      const h = i > 12 ? i - 12 : (i === 0 ? 12 : i);
      slots.push(`${String(h).padStart(2, '0')}:00 ${ampm}`);
    }
    return slots;
  };

  const addToGoogleCalendar = (booking: Booking) => {
    const start = booking.scheduledAt.toDate();
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(booking.serviceName + ' @ ' + booking.centerName)}&dates=${fmt(start)}/${fmt(end)}&details=${encodeURIComponent('Booked via Car Care Centered')}&location=${encodeURIComponent(booking.centerName + ', Amman')}`;
    window.open(url, '_blank');
  };

  const addToAppleCalendar = (booking: Booking) => {
    const start = booking.scheduledAt.toDate();
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
      `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:${booking.serviceName} @ ${booking.centerName}`,
      `DESCRIPTION:Booked via Car Care Centered`,
      `LOCATION:${booking.centerName}, Amman`,
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `booking-${booking.id}.ics`; a.click();
    URL.revokeObjectURL(url);
  };

  const handleRebook = (centerId: string, serviceId: string) => navigate(`/book/${centerId}?serviceId=${serviceId}`);
  const handleReview = (booking: Booking) => navigate(`/center/${booking.centerId}`);

  const filteredBookings = bookings.filter(b => {
    if (activeTab === 'upcoming') return b.status === 'confirmed' || b.status === 'pending';
    if (activeTab === 'past') return b.status === 'completed' || b.status === 'rejected';
    return b.status === 'cancelled';
  });

  const activeTabConfig = TABS.find(t => t.key === activeTab)!;

  return (
    <Layout>
      <div className="pb-8">

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.12), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-display text-2xl font-light mb-5"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              {t('bookings.title')}
            </h1>

            {/* Tab switcher */}
            <div className="flex gap-2 p-1 rounded-2xl"
              style={{ background: 'rgba(28,26,23,0.06)', border: '1px solid rgba(28,26,23,0.08)' }}>
              {TABS.map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className="flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-xl transition-all duration-300"
                  style={activeTab === tab.key ? {
                    background: '#1C1A17', color: '#F5F1EB',
                    boxShadow: '0 4px 12px rgba(28,26,23,0.15)',
                  } : { color: 'rgba(28,26,23,0.4)' }}>
                  {tab.label}
                </button>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Booking list ───────────────────────────────────── */}
        <div className="px-5 space-y-4 mt-5">
          {loading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="h-36 rounded-3xl shimmer" />
            ))
          ) : filteredBookings.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {filteredBookings.map((booking, index) => {
                const sc = STATUS_CONFIG[booking.status] || STATUS_CONFIG['cancelled'];
                const isSoon = activeTab === 'upcoming' && isAfter(addDays(new Date(), 1), booking.scheduledAt.toDate());
                return (
                  <motion.div
                    key={booking.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: index * 0.06 }}
                    className="rounded-3xl warm-card"
                  >
                    {/* Accent stripe for upcoming */}
                    {activeTab === 'upcoming' && (
                      <div className="h-0.5 w-full rounded-t-3xl" style={{ background: '#8B7355' }} />
                    )}

                    <div className="p-4">
                      {/* Top row */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0 pr-3">
                          <h3 className="font-semibold text-base leading-tight truncate" style={{ color: '#1C1A17' }}>{booking.centerName}</h3>
                          <p className="text-xs mt-0.5 font-medium" style={{ color: 'rgba(28,26,23,0.5)' }}>{booking.serviceName}</p>
                          <div className="flex items-center gap-3 mt-2">
                            {booking.vehicleName && (
                              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                                style={{ background: 'rgba(139,115,85,0.1)', color: '#8B7355', border: '1px solid rgba(139,115,85,0.2)' }}>
                                <Car className="w-2.5 h-2.5" /> {booking.vehicleName}
                              </div>
                            )}
                            {booking.employeeName && (
                              <span className="text-[10px] font-semibold uppercase tracking-wider"
                                style={{ color: 'rgba(28,26,23,0.35)' }}>
                                {booking.employeeName}
                              </span>
                            )}
                          </div>
                        </div>
                        {/* Status badge */}
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider flex-shrink-0"
                          style={{ background: sc.bg, border: `1px solid ${sc.border}`, color: sc.color }}>
                          <div className="w-1.5 h-1.5 rounded-full" style={{ background: sc.dot }} />
                          {sc.label}
                        </div>
                      </div>

                      {/* Date/time row */}
                      <div className="flex items-center justify-between pt-3"
                        style={{ borderTop: '1px solid rgba(28,26,23,0.07)' }}>
                        <div className="flex gap-4">
                          <div className="flex items-center gap-1.5" style={{ color: 'rgba(28,26,23,0.45)' }}>
                            <Calendar className="w-3.5 h-3.5" />
                            <span className="text-xs font-semibold">{format(booking.scheduledAt.toDate(), 'MMM d, yyyy')}</span>
                          </div>
                          <div className="flex items-center gap-1.5" style={{ color: 'rgba(28,26,23,0.45)' }}>
                            <Clock className="w-3.5 h-3.5" />
                            <span className="text-xs font-semibold">{format(booking.scheduledAt.toDate(), 'hh:mm a')}</span>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-1.5">
                          {activeTab === 'upcoming' && (
                            <>
                              <Tooltip label="Add to Calendar">
                                <motion.button onClick={() => setCalendarBooking(booking)}
                                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                                  style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)' }}
                                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                                  <CalendarPlus className="w-3.5 h-3.5" style={{ color: '#8B7355' }} />
                                </motion.button>
                              </Tooltip>
                              <Tooltip label="Reschedule">
                                <motion.button onClick={() => { setRescheduleBooking(booking); setRescheduleDate(startOfToday()); setRescheduleTime(null); }}
                                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                                  style={{ background: 'rgba(107,115,85,0.1)', border: '1px solid rgba(107,115,85,0.2)' }}
                                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                                  <RotateCcw className="w-3.5 h-3.5" style={{ color: '#6B7355' }} />
                                </motion.button>
                              </Tooltip>
                              <Tooltip label="Cancel Booking">
                                <motion.button onClick={() => setCancelBooking(booking)}
                                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                                  style={{ background: 'rgba(196,92,58,0.1)', border: '1px solid rgba(196,92,58,0.2)' }}
                                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                                  <XCircle className="w-3.5 h-3.5" style={{ color: '#C45C3A' }} />
                                </motion.button>
                              </Tooltip>
                            </>
                          )}
                          {activeTab === 'past' && (
                            <>
                              <Tooltip label="Write a Review">
                                <motion.button onClick={() => handleReview(booking)}
                                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                                  style={{ background: 'rgba(196,164,70,0.1)', border: '1px solid rgba(196,164,70,0.2)' }}
                                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                                  <Star className="w-3.5 h-3.5" style={{ color: '#C4A446' }} />
                                </motion.button>
                              </Tooltip>
                              <Tooltip label="Rebook">
                                <motion.button onClick={() => handleRebook(booking.centerId, booking.serviceId)}
                                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                                  style={{ background: 'rgba(107,139,94,0.1)', border: '1px solid rgba(107,139,94,0.2)' }}
                                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                                  <RotateCcw className="w-3.5 h-3.5" style={{ color: '#6B8B5E' }} />
                                </motion.button>
                              </Tooltip>
                            </>
                          )}
                          {activeTab === 'cancelled' && (
                            <motion.button onClick={() => handleRebook(booking.centerId, booking.serviceId)}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
                              style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                              <RotateCcw className="w-3 h-3" /> Rebook
                            </motion.button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Soon alert */}
                    {isSoon && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                        className="mx-4 mb-4 px-3 py-2 rounded-2xl flex items-center gap-2"
                        style={{ background: 'rgba(196,164,70,0.08)', border: '1px solid rgba(196,164,70,0.2)' }}>
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#C4A446' }} />
                        <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#C4A446' }}>
                          {t('bookings.soon')}
                        </p>
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 rounded-[40px]"
              style={{ border: '1px dashed rgba(28,26,23,0.12)', background: 'rgba(28,26,23,0.02)' }}>
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                style={{ background: 'rgba(139,115,85,0.08)' }}>
                <Calendar className="w-8 h-8" style={{ color: 'rgba(28,26,23,0.2)' }} />
              </div>
              <p className="font-semibold text-sm" style={{ color: 'rgba(28,26,23,0.35)' }}>No {activeTab} bookings</p>
              {activeTab === 'upcoming' && (
                <motion.button onClick={() => navigate('/')}
                  className="mt-4 px-5 py-2.5 rounded-xl text-sm font-semibold"
                  style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  {t('bookings.bookFirst')}
                </motion.button>
              )}
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Add to Calendar Modal ───────────────────────────── */}
      <AnimatePresence>
        {calendarBooking && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setCalendarBooking(null)}
              className="fixed inset-0 z-40" style={{ background: 'rgba(28,26,23,0.5)', backdropFilter: 'blur(8px)' }} />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[36px] p-6"
              style={{ background: '#F5F1EB', borderTop: '1px solid rgba(28,26,23,0.08)' }}>
              <div className="w-10 h-1 rounded-full mx-auto mb-6" style={{ background: 'rgba(28,26,23,0.15)' }} />
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: 'rgba(139,115,85,0.1)' }}>
                <CalendarPlus className="w-6 h-6" style={{ color: '#8B7355' }} />
              </div>
              <h2 className="font-display text-xl font-light text-center mb-1"
                style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                Add to Calendar
              </h2>
              <p className="text-center text-sm mb-6" style={{ color: 'rgba(28,26,23,0.45)' }}>
                {calendarBooking.serviceName} · {format(calendarBooking.scheduledAt.toDate(), 'MMM d, h:mm a')}
              </p>
              <div className="space-y-3">
                {[
                  { emoji: '🗓️', label: 'Google Calendar', sub: 'Opens in browser', fn: () => { addToGoogleCalendar(calendarBooking); setCalendarBooking(null); } },
                  { emoji: '🍎', label: 'Apple Calendar / Outlook', sub: 'Downloads .ics file', fn: () => { addToAppleCalendar(calendarBooking); setCalendarBooking(null); } },
                ].map(opt => (
                  <motion.button key={opt.label} onClick={opt.fn}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl text-left warm-card"
                    whileHover={{ background: 'rgba(28,26,23,0.04)' }} whileTap={{ scale: 0.98 }}>
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl"
                      style={{ background: 'rgba(28,26,23,0.05)' }}>{opt.emoji}</div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{opt.label}</p>
                      <p className="text-xs" style={{ color: 'rgba(28,26,23,0.4)' }}>{opt.sub}</p>
                    </div>
                    <ChevronRight className="w-4 h-4" style={{ color: 'rgba(28,26,23,0.25)' }} />
                  </motion.button>
                ))}
              </div>
              <button onClick={() => setCalendarBooking(null)}
                className="w-full mt-4 py-3.5 font-semibold text-sm" style={{ color: 'rgba(28,26,23,0.35)' }}>
                Dismiss
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Cancel Confirmation Modal ───────────────────────── */}
      <AnimatePresence>
        {cancelBooking && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setCancelBooking(null)}
              className="fixed inset-0 z-40" style={{ background: 'rgba(28,26,23,0.5)', backdropFilter: 'blur(8px)' }} />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[36px] p-6"
              style={{ background: '#F5F1EB', borderTop: '1px solid rgba(28,26,23,0.08)' }}>
              <div className="w-10 h-1 rounded-full mx-auto mb-6" style={{ background: 'rgba(28,26,23,0.15)' }} />
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: 'rgba(196,92,58,0.1)', border: '1px solid rgba(196,92,58,0.2)' }}>
                <XCircle className="w-6 h-6" style={{ color: '#C45C3A' }} />
              </div>
              <h2 className="font-display text-xl font-light text-center mb-1"
                style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                Cancel Booking?
              </h2>
              <p className="text-center text-sm mb-1" style={{ color: 'rgba(28,26,23,0.55)' }}>{cancelBooking.serviceName}</p>
              <p className="text-center text-sm mb-6" style={{ color: 'rgba(28,26,23,0.4)' }}>
                {cancelBooking.centerName} · {format(cancelBooking.scheduledAt.toDate(), 'MMM d, h:mm a')}
              </p>
              <div className="flex gap-3">
                <motion.button onClick={() => setCancelBooking(null)}
                  className="flex-1 py-4 rounded-2xl font-semibold text-sm warm-card"
                  whileTap={{ scale: 0.97 }}>
                  <span style={{ color: 'rgba(28,26,23,0.6)' }}>Keep Booking</span>
                </motion.button>
                <motion.button onClick={confirmCancel}
                  className="flex-1 py-4 rounded-2xl font-semibold text-sm"
                  style={{ background: '#C45C3A', color: 'white', boxShadow: '0 4px 20px rgba(196,92,58,0.25)' }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  Yes, Cancel
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Reschedule Modal ────────────────────────────────── */}
      <AnimatePresence>
        {rescheduleBooking && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setRescheduleBooking(null)}
              className="fixed inset-0 z-40" style={{ background: 'rgba(28,26,23,0.5)', backdropFilter: 'blur(8px)' }} />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[36px] p-6 max-h-[88vh] overflow-y-auto"
              style={{ background: '#F5F1EB', borderTop: '1px solid rgba(28,26,23,0.08)' }}>
              <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: 'rgba(28,26,23,0.15)' }} />
              <h2 className="font-display text-xl font-light mb-1"
                style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                Reschedule
              </h2>
              <p className="text-sm mb-6" style={{ color: 'rgba(28,26,23,0.45)' }}>
                {rescheduleBooking.serviceName} · {rescheduleBooking.centerName}
              </p>

              {/* Date picker */}
              <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: 'rgba(28,26,23,0.3)' }}>
                Select Date
              </p>
              <div className="flex gap-2 overflow-x-auto pb-2 mb-6" style={{ scrollbarWidth: 'none' }}>
                {Array.from({ length: 14 }).map((_, i) => {
                  const date = addDays(startOfToday(), i);
                  const isSelected = isSameDay(date, rescheduleDate);
                  return (
                    <motion.button key={i}
                      onClick={() => { setRescheduleDate(date); setRescheduleTime(null); }}
                      className="flex-shrink-0 flex flex-col items-center px-3.5 py-3 rounded-2xl min-w-[52px] transition-all"
                      style={isSelected ? {
                        background: '#1C1A17',
                        boxShadow: '0 4px 12px rgba(28,26,23,0.2)',
                      } : { background: 'rgba(28,26,23,0.04)', border: '1px solid rgba(28,26,23,0.09)' }}
                      whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <span className="text-[9px] font-bold uppercase tracking-wider"
                        style={{ color: isSelected ? 'rgba(245,241,235,0.7)' : 'rgba(28,26,23,0.35)' }}>
                        {format(date, 'EEE')}
                      </span>
                      <span className="text-base font-bold"
                        style={{ color: isSelected ? '#F5F1EB' : 'rgba(28,26,23,0.75)' }}>
                        {format(date, 'd')}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Time picker */}
              <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: 'rgba(28,26,23,0.3)' }}>
                Select Time
              </p>
              <div className="grid grid-cols-4 gap-2 mb-6">
                {getTimeSlots().map(slot => (
                  <motion.button key={slot} onClick={() => setRescheduleTime(slot)}
                    className="py-3 rounded-2xl text-xs font-semibold transition-all"
                    style={rescheduleTime === slot ? {
                      background: '#1C1A17',
                      color: '#F5F1EB',
                      boxShadow: '0 4px 12px rgba(28,26,23,0.2)',
                    } : { background: 'rgba(28,26,23,0.04)', border: '1px solid rgba(28,26,23,0.09)', color: 'rgba(28,26,23,0.55)' }}
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    {slot}
                  </motion.button>
                ))}
              </div>

              <div className="flex gap-3">
                <motion.button onClick={() => setRescheduleBooking(null)}
                  className="flex-1 py-4 rounded-2xl font-semibold text-sm warm-card"
                  whileTap={{ scale: 0.97 }}>
                  <span style={{ color: 'rgba(28,26,23,0.5)' }}>Cancel</span>
                </motion.button>
                <motion.button onClick={confirmReschedule} disabled={!rescheduleTime || rescheduling}
                  className="flex-1 py-4 rounded-2xl font-semibold text-sm disabled:opacity-40"
                  style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 4px 20px rgba(28,26,23,0.2)' }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  {rescheduling ? 'Saving...' : 'Confirm'}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default MyBookings;
