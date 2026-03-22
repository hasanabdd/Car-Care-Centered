import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, addDoc, Timestamp, query, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { CarCenter, CenterService, Booking, Employee, Vehicle } from '../../../types';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Calendar as CalendarIcon, Clock, CheckCircle2, ArrowRight, Star, Car, AlertCircle, Sparkles, Wrench, User, CalendarDays, CarFront, CalendarPlus } from 'lucide-react';
import { format, addDays, isSameDay, startOfToday } from 'date-fns';
import { checkRateLimit } from '../../../lib/rateLimiter';
import { CenterImage } from '../../../components/ui/CenterImage';

function StepBar({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="h-1 flex-1 rounded-full overflow-hidden" style={{ background: 'rgba(28,26,23,0.1)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: '#1C1A17' }}
            initial={{ width: 0 }}
            animate={{ width: i < step ? '100%' : '0%' }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      ))}
    </div>
  );
}

interface SuccessBooking {
  centerName?: string;
  serviceName?: string;
  scheduledAt?: Date;
  vehicleName?: string | null;
}

function SuccessScreen({ booking, onViewBookings }: { booking?: SuccessBooking; onViewBookings: () => void }) {
  const addToCalendar = () => {
    if (!booking?.scheduledAt) return;
    const start = booking.scheduledAt;
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
    const summary = `${booking.serviceName || 'Car Care'} at ${booking.centerName || 'Car Care Center'}`;
    const desc = booking.vehicleName ? `Vehicle: ${booking.vehicleName}` : 'Car Care Appointment';
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Car Care Centered//Booking//EN',
      'BEGIN:VEVENT',
      `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:${summary}`, `DESCRIPTION:${desc}`,
      'LOCATION:Amman, Jordan',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'car-care-booking.ics';
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8"
      style={{ background: 'rgba(240,235,225,0.97)', backdropFilter: 'blur(20px)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <motion.div
        className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6"
        style={{ background: '#6B8B5E', boxShadow: '0 0 60px rgba(107,139,94,0.3)' }}
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      >
        <CheckCircle2 className="w-12 h-12 text-white" />
      </motion.div>
      <motion.h2
        className="font-display text-3xl font-light text-center mb-3"
        style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        Booking Confirmed!
      </motion.h2>
      <motion.p
        className="text-center text-sm max-w-xs"
        style={{ color: 'rgba(28,26,23,0.5)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        Your appointment has been booked. You'll receive a confirmation shortly.
      </motion.p>

      {booking?.scheduledAt && (
        <motion.button
          onClick={addToCalendar}
          className="mt-6 flex items-center gap-2.5 px-5 py-3 rounded-2xl font-semibold text-sm"
          style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 4px 20px rgba(28,26,23,0.15)' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
        >
          <CalendarPlus className="w-4 h-4" />
          Add to Calendar
        </motion.button>
      )}

      <motion.button
        onClick={onViewBookings}
        className="mt-4 flex items-center gap-2.5 px-5 py-3 rounded-2xl font-semibold text-sm"
        style={{ background: 'rgba(28,26,23,0.08)', color: 'rgba(28,26,23,0.6)', border: '1px solid rgba(28,26,23,0.12)' }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
      >
        View My Bookings <ArrowRight className="w-4 h-4" />
      </motion.button>
    </motion.div>
  );
}

const BookingPage = () => {
  const { centerId } = useParams();
  const [searchParams] = useSearchParams();
  const initialServiceId = searchParams.get('serviceId');
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const { t } = useLanguage();

  const [center, setCenter] = useState<CarCenter | null>(null);
  const [services, setServices] = useState<CenterService[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleError, setVehicleError] = useState(false);

  const [selectedService, setSelectedService] = useState<string | null>(initialServiceId);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(startOfToday());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const TOTAL_STEPS = 5;

  const getAvailableTimeSlots = () => {
    const now = new Date();
    const isToday = isSameDay(selectedDate, now);
    const currentHour = now.getHours();
    const generateSlots = (open: number, close: number) => {
      const slots: string[] = [];
      for (let i = open; i < close; i++) {
        if (isToday && i <= currentHour) continue;
        const ampm = i >= 12 ? 'PM' : 'AM';
        const dh = i > 12 ? i - 12 : i === 0 ? 12 : i;
        slots.push(`${dh.toString().padStart(2,'0')}:00 ${ampm}`);
      }
      return slots;
    };
    if (!center?.openingHours) return generateSlots(9, 21);
    const dayOfWeek = format(selectedDate, 'EEEE').toLowerCase();
    const hours = center.openingHours[dayOfWeek];
    if (!hours || hours.closed || !hours.open || !hours.close) return isDemoMode ? generateSlots(10, 18) : [];
    const [openHour] = hours.open.split(':').map(Number);
    const [closeHour] = hours.close.split(':').map(Number);
    return generateSlots(openHour, closeHour);
  };

  const timeSlots = getAvailableTimeSlots();

  useEffect(() => {
    const fetchData = async () => {
      if (!centerId) return;
      if (isDemoMode) {
        setCenter({
          id: centerId, name: centerId === 'mock-1' ? "AutoGloss Detailing" : centerId === 'mock-2' ? "Royal Car Wash" : "Elite Shine",
          description: "Premium car care.", city: "Amman", area: "Abdoun", rating: 4.9, reviewCount: 100, startingPrice: 20,
          images: [`https://picsum.photos/seed/${centerId}/1200/800`], isActive: true, createdAt: Timestamp.now(), category: 'Detailing',
          openingHours: { monday:{open:'09:00',close:'21:00'}, tuesday:{open:'09:00',close:'21:00'}, wednesday:{open:'09:00',close:'21:00'}, thursday:{open:'09:00',close:'21:00'}, friday:{open:'14:00',close:'21:00'}, saturday:{open:'09:00',close:'21:00'}, sunday:{open:'09:00',close:'21:00'} }
        } as CarCenter);
        setServices([
          { id:'s1', centerId, name:"Full Interior Clean", price:35, durationMinutes:90, description:"Deep cleaning of seats, carpets, and dashboard." },
          { id:'s2', centerId, name:"Exterior Polish", price:50, durationMinutes:120, description:"High-gloss machine polish with wax protection." },
          { id:'s3', centerId, name:"Ceramic Coating", price:250, durationMinutes:360, description:"9H hardness ceramic protection." }
        ]);
        setEmployees([
          { id:'e1', centerId, name:"Ahmad K.", role:"Master Detailer", image:"https://i.pravatar.cc/150?u=ahmad", rating:4.9 },
          { id:'e2', centerId, name:"Samer J.", role:"Paint Specialist", image:"https://i.pravatar.cc/150?u=samer", rating:4.8 },
          { id:'e3', centerId, name:"Omar R.", role:"Interior Expert", image:"https://i.pravatar.cc/150?u=omar", rating:5.0 }
        ]);
        setVehicles([
          { id:'v1', userId:'demo', make:'Mercedes-Benz', model:'G63', year:'2023', color:'Black', plate:'A-12345', isDefault:true, createdAt:{} as any },
          { id:'v2', userId:'demo', make:'BMW', model:'M4', year:'2022', color:'White', plate:'B-98765', isDefault:false, createdAt:{} as any },
        ]);
        setLoading(false); return;
      }
      const DEFAULT_SERVICES: CenterService[] = [
        { id: 'svc-1', centerId: centerId || '', name: 'Full Exterior Wash', price: 10, durationMinutes: 30, description: 'Complete exterior wash with hand drying and wheel clean.' },
        { id: 'svc-2', centerId: centerId || '', name: 'Interior Deep Clean', price: 25, durationMinutes: 60, description: 'Full interior vacuuming, wipe-down, and odor removal.' },
        { id: 'svc-3', centerId: centerId || '', name: 'Full Interior + Exterior Detail', price: 45, durationMinutes: 120, description: 'Complete interior and exterior detailing package.' },
        { id: 'svc-4', centerId: centerId || '', name: 'Paint Correction', price: 60, durationMinutes: 180, description: 'Machine polish to remove swirl marks and light scratches.' },
        { id: 'svc-5', centerId: centerId || '', name: 'Ceramic Coating', price: 150, durationMinutes: 360, description: '9H hardness ceramic protection with 2-year warranty.' },
        { id: 'svc-6', centerId: centerId || '', name: 'Window Tinting', price: 50, durationMinutes: 120, description: 'Professional window film for UV protection and privacy.' },
        { id: 'svc-7', centerId: centerId || '', name: 'Scratch & Dent Repair', price: 30, durationMinutes: 90, description: 'Minor scratch and dent touch-up and repair.' },
      ];
      try {
        const centerDoc = await getDoc(doc(db, 'centers', centerId));
        if (centerDoc.exists()) {
          const centerData = { id: centerDoc.id, ...centerDoc.data() } as CarCenter;
          setCenter(centerData);
          let servSnap = await getDocs(collection(db, 'centers', centerId, 'services'));
          if (servSnap.empty && centerData.id !== centerId) servSnap = await getDocs(collection(db, 'centers', centerData.id, 'services'));
          const fetchedServices = servSnap.docs.map(d => ({ id: d.id, ...d.data() })) as CenterService[];
          setServices(fetchedServices.length > 0 ? fetchedServices : DEFAULT_SERVICES);
          let staffSnap = await getDocs(collection(db, 'centers', centerId, 'staff'));
          if (staffSnap.empty && centerData.id !== centerId) staffSnap = await getDocs(collection(db, 'centers', centerData.id, 'staff'));
          setEmployees(staffSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Employee[]);
        }
        if (user) {
          try {
            const vSnap = await getDocs(query(collection(db, 'vehicles'), where('userId', '==', user.uid)));
            const vs = vSnap.docs.map(d => ({ id: d.id, ...d.data() } as Vehicle));
            setVehicles(vs);
            const def = vs.find(v => v.isDefault) || vs[0];
            if (def) setSelectedVehicle(def.id);
          } catch (e: any) { if (e.code === 'permission-denied') setVehicleError(true); }
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [centerId, isDemoMode, user]);

  const handleBooking = async () => {
    if (!user || !centerId || !selectedService || !selectedTime || !selectedVehicle) return;
    setBookingLoading(true); setBookingError(null);
    const service = services.find(s => s.id === selectedService);
    const employee = employees.find(e => e.id === selectedEmployee);
    const vehicle = vehicles.find(v => v.id === selectedVehicle);
    const [time, period] = selectedTime.split(' ');
    const [hours, minutes] = time.split(':');
    let hour = parseInt(hours);
    if (period === 'PM' && hour !== 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    const scheduledDate = new Date(selectedDate);
    scheduledDate.setHours(hour, parseInt(minutes), 0, 0);
    if (scheduledDate < new Date()) { setBookingError('Cannot book a past time.'); setBookingLoading(false); return; }
    if (!isDemoMode) {
      const rlErr = checkRateLimit('bookingCreate', user.uid);
      if (rlErr) { setBookingError(rlErr); setBookingLoading(false); return; }
    }
    if (isDemoMode) {
      const demoBooking: Booking = {
        id: 'demo-booking-' + Date.now(), userId: user.uid, centerId: center?.id || centerId,
        serviceId: selectedService, vehicleId: selectedVehicle, employeeId: selectedEmployee || null,
        scheduledAt: Timestamp.fromDate(scheduledDate), status: 'pending', createdAt: Timestamp.now(),
        centerName: center?.name, serviceName: service?.name, employeeName: employee?.name || null,
        vehicleName: vehicle?.nickname || (vehicle ? `${vehicle.make} ${vehicle.model}` : null),
        userName: profile?.name || user?.displayName || "Customer", price: service?.price
      };
      localStorage.setItem('demoBookings', JSON.stringify([...JSON.parse(localStorage.getItem('demoBookings') || '[]'), demoBooking]));
      setTimeout(() => { setSuccess(true); setBookingLoading(false); }, 1500);
      return;
    }
    try {
      const bookingData: Omit<Booking, 'id'> = {
        userId: user.uid, centerId: center?.id || centerId, serviceId: selectedService,
        vehicleId: selectedVehicle, employeeId: selectedEmployee || null,
        scheduledAt: Timestamp.fromDate(scheduledDate), status: 'pending', createdAt: Timestamp.now(),
        centerName: center?.name, serviceName: service?.name, employeeName: employee?.name || null,
        vehicleName: vehicle?.nickname || (vehicle ? `${vehicle.make} ${vehicle.model}` : null),
        userName: profile?.name || user?.displayName || "Customer", price: service?.price
      };
      await addDoc(collection(db, 'bookings'), bookingData);
      setSuccess(true);
    } catch (e: any) {
      setBookingError(e.message || 'Booking failed. Please try again.');
      setBookingLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return !!selectedService;
    if (step === 2) return true;
    if (step === 3) return !!selectedDate && !!selectedTime;
    if (step === 4) return !!selectedVehicle;
    return true;
  };

  const activeService = services.find(s => s.id === selectedService);
  const activeEmployee = employees.find(e => e.id === selectedEmployee);
  const activeVehicle = vehicles.find(v => v.id === selectedVehicle);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#F0EBE1' }}>
      <div className="w-12 h-12 rounded-full animate-spin"
        style={{ border: '3px solid rgba(139,115,85,0.2)', borderTopColor: '#8B7355' }} />
    </div>
  );

  const stepLabels = ['Service', 'Specialist', 'Date & Time', 'Vehicle', 'Summary'];
  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(startOfToday(), i));

  return (
    <div className="min-h-screen pb-32" style={{ background: '#F0EBE1' }}>
      {success && (
        <SuccessScreen onViewBookings={() => navigate('/bookings')} booking={{
          centerName: center?.name,
          serviceName: activeService?.name,
          scheduledAt: (() => {
            if (!selectedTime) return undefined;
            const [time, period] = selectedTime.split(' ');
            const [h, m] = time.split(':');
            let hour = parseInt(h);
            if (period === 'PM' && hour !== 12) hour += 12;
            if (period === 'AM' && hour === 12) hour = 0;
            const d = new Date(selectedDate);
            d.setHours(hour, parseInt(m), 0, 0);
            return d;
          })(),
          vehicleName: activeVehicle ? `${activeVehicle.make} ${activeVehicle.model}` : null,
        }} />
      )}

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 px-4 pt-10 pb-4"
        style={{ background: 'rgba(240,235,225,0.95)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(28,26,23,0.06)' }}>
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => step > 1 ? setStep(s => s - 1) : navigate(`/center/${centerId}`)}
            className="w-10 h-10 rounded-2xl flex items-center justify-center"
            style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.1)' }}>
            <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
          </button>
          <div className="flex-1">
            <p className="text-xs" style={{ color: 'rgba(28,26,23,0.4)' }}>{center?.name}</p>
            <h1 className="font-display text-lg font-light" style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              Step {step}: {stepLabels[step - 1]}
            </h1>
          </div>
          <span className="text-sm font-semibold" style={{ color: 'rgba(28,26,23,0.35)' }}>{step}/{TOTAL_STEPS}</span>
        </div>
        <StepBar step={step} total={TOTAL_STEPS} />
      </div>

      <div className="px-4 pt-5">
        <AnimatePresence mode="wait">

          {/* ── Step 1: Service ─────────────────────────────── */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 className="font-semibold text-base mb-4" style={{ color: '#1C1A17' }}>Choose a Service</h2>
              <div className="space-y-3">
                {services.map((s, i) => (
                  <motion.button key={s.id} onClick={() => setSelectedService(s.id)}
                    className="w-full p-4 rounded-2xl text-left flex items-center justify-between gap-3 transition-all"
                    style={selectedService === s.id ? {
                      background: 'rgba(28,26,23,0.06)',
                      border: '1px solid rgba(28,26,23,0.3)',
                      boxShadow: '0 0 20px rgba(28,26,23,0.06)',
                    } : {
                      background: '#F5F1EB',
                      border: '1px solid rgba(28,26,23,0.09)',
                    }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    whileTap={{ scale: 0.98 }}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{s.name}</h3>
                        {selectedService === s.id && (
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                            <CheckCircle2 className="w-4 h-4" style={{ color: '#8B7355' }} />
                          </motion.div>
                        )}
                      </div>
                      <p className="text-xs mb-2 line-clamp-1" style={{ color: 'rgba(28,26,23,0.45)' }}>{s.description}</p>
                      <div className="flex items-center gap-3 text-xs" style={{ color: 'rgba(28,26,23,0.35)' }}>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {s.durationMinutes} min</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-lg" style={{ color: '#8B7355' }}>JD {s.price}</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Step 2: Specialist ──────────────────────────── */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 className="font-semibold text-base mb-1" style={{ color: '#1C1A17' }}>Choose a Specialist</h2>
              <p className="text-xs mb-4" style={{ color: 'rgba(28,26,23,0.4)' }}>Optional — skip to auto-assign</p>
              <div className="grid grid-cols-2 gap-3">
                {[{ id: null, name: 'Auto Assign', role: 'Best available', image: null, rating: null }, ...employees].map((emp, i) => (
                  <motion.button key={emp.id || 'auto'} onClick={() => setSelectedEmployee(emp.id as any)}
                    className="p-4 rounded-2xl text-center transition-all"
                    style={selectedEmployee === emp.id ? {
                      background: 'rgba(28,26,23,0.06)', border: '1px solid rgba(28,26,23,0.3)',
                    } : { background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' }}
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.07 }}
                    whileTap={{ scale: 0.95 }}>
                    <div className="relative inline-block mb-2">
                      {emp.image ? (
                        <img src={emp.image} alt={emp.name} className="w-14 h-14 rounded-xl object-cover" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl"
                          style={{ background: 'rgba(139,115,85,0.1)' }}>🎯</div>
                      )}
                      {selectedEmployee === emp.id && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
                          style={{ background: '#1C1A17' }}>
                          <CheckCircle2 className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                    <p className="font-semibold text-xs" style={{ color: '#1C1A17' }}>{emp.name}</p>
                    <p className="text-[10px]" style={{ color: 'rgba(28,26,23,0.45)' }}>{emp.role}</p>
                    {emp.rating && (
                      <div className="flex items-center justify-center gap-0.5 mt-1">
                        <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                        <span className="text-xs font-semibold" style={{ color: '#1C1A17' }}>{emp.rating}</span>
                      </div>
                    )}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Step 3: Date & Time ─────────────────────────── */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 className="font-semibold text-base mb-4" style={{ color: '#1C1A17' }}>Pick a Date & Time</h2>

              {/* Date row */}
              <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
                {nextDays.map((day, i) => {
                  const isSelected = isSameDay(day, selectedDate);
                  return (
                    <motion.button key={i} onClick={() => { setSelectedDate(day); setSelectedTime(null); }}
                      className="flex-shrink-0 w-16 py-3 rounded-2xl flex flex-col items-center gap-1 transition-all"
                      style={isSelected ? {
                        background: '#1C1A17',
                        boxShadow: '0 4px 15px rgba(28,26,23,0.2)',
                      } : { background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' }}
                      whileTap={{ scale: 0.93 }}>
                      <span className="text-[10px] font-bold uppercase tracking-wide"
                        style={{ color: isSelected ? 'rgba(245,241,235,0.7)' : 'rgba(28,26,23,0.35)' }}>
                        {format(day, 'EEE')}
                      </span>
                      <span className="font-bold text-lg"
                        style={{ color: isSelected ? '#F5F1EB' : 'rgba(28,26,23,0.75)' }}>
                        {format(day, 'd')}
                      </span>
                      <span className="text-[9px]"
                        style={{ color: isSelected ? 'rgba(245,241,235,0.6)' : 'rgba(28,26,23,0.3)' }}>
                        {format(day, 'MMM')}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Time slots */}
              <h3 className="text-xs font-semibold uppercase tracking-widest mb-3"
                style={{ color: 'rgba(28,26,23,0.4)' }}>
                Available Times — {format(selectedDate, 'EEE d MMM')}
              </h3>
              {timeSlots.length === 0 ? (
                <div className="text-center py-8 rounded-2xl" style={{ background: '#F5F1EB', border: '1px dashed rgba(28,26,23,0.12)' }}>
                  <p className="text-sm" style={{ color: 'rgba(28,26,23,0.35)' }}>Closed on this day</p>
                  <p className="text-xs mt-1" style={{ color: 'rgba(28,26,23,0.25)' }}>Select another date</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((slot, i) => (
                    <motion.button key={slot} onClick={() => setSelectedTime(slot)}
                      className="py-3 rounded-xl text-sm font-semibold transition-all"
                      style={selectedTime === slot ? {
                        background: '#1C1A17',
                        color: '#F5F1EB',
                        boxShadow: '0 4px 12px rgba(28,26,23,0.2)',
                      } : { background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)', color: 'rgba(28,26,23,0.6)' }}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.02 }}
                      whileTap={{ scale: 0.93 }}>
                      {slot}
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── Step 4: Vehicle ─────────────────────────────── */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 className="font-semibold text-base mb-4" style={{ color: '#1C1A17' }}>Select Your Vehicle</h2>
              {vehicleError ? (
                <div className="p-4 rounded-2xl mb-4 flex items-start gap-3"
                  style={{ background: 'rgba(196,92,58,0.08)', border: '1px solid rgba(196,92,58,0.2)' }}>
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#C45C3A' }} />
                  <div>
                    <p className="font-semibold text-sm" style={{ color: '#C45C3A' }}>Permission Error</p>
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(196,92,58,0.7)' }}>Unable to load vehicles. You can still book without selecting one.</p>
                  </div>
                </div>
              ) : vehicles.length === 0 ? (
                <div className="text-center py-10 rounded-2xl mb-4"
                  style={{ background: '#F5F1EB', border: '1px dashed rgba(28,26,23,0.12)' }}>
                  <Car className="w-10 h-10 mx-auto mb-3" style={{ color: 'rgba(28,26,23,0.2)' }} />
                  <p className="text-sm mb-3" style={{ color: 'rgba(28,26,23,0.4)' }}>No vehicles added yet</p>
                  <button onClick={() => navigate('/profile/vehicles/add')}
                    className="px-4 py-2 rounded-xl text-xs font-semibold"
                    style={{ background: '#1C1A17', color: '#F5F1EB' }}>
                    Add a Vehicle
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {vehicles.map((v, i) => (
                    <motion.button key={v.id} onClick={() => setSelectedVehicle(v.id)}
                      className="w-full p-4 rounded-2xl flex items-center gap-4 transition-all"
                      style={selectedVehicle === v.id ? {
                        background: 'rgba(28,26,23,0.06)', border: '1px solid rgba(28,26,23,0.3)',
                      } : { background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' }}
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                      whileTap={{ scale: 0.98 }}>
                      <div className="w-14 h-10 rounded-xl flex items-center justify-center"
                        style={{ background: selectedVehicle === v.id ? 'rgba(139,115,85,0.15)' : 'rgba(28,26,23,0.05)' }}>
                        <Car className="w-7 h-7" style={{ color: selectedVehicle === v.id ? '#8B7355' : 'rgba(28,26,23,0.3)' }} />
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{v.make} {v.model}</p>
                        <p className="text-xs" style={{ color: 'rgba(28,26,23,0.45)' }}>{v.color} · {v.year} · {v.plate}</p>
                        {v.isDefault && (
                          <span className="text-[9px] font-bold mt-0.5 block" style={{ color: '#6B8B5E' }}>★ Default</span>
                        )}
                      </div>
                      {selectedVehicle === v.id && (
                        <CheckCircle2 className="w-5 h-5 flex-shrink-0" style={{ color: '#8B7355' }} />
                      )}
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── Step 5: Summary ─────────────────────────────── */}
          {step === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 className="font-semibold text-base mb-4" style={{ color: '#1C1A17' }}>Booking Summary</h2>

              <div className="p-5 rounded-3xl space-y-4 mb-5"
                style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' }}>

                {center && (
                  <div className="flex gap-3 items-center">
                    <CenterImage
                      src={center.images?.[0]}
                      alt={center.name}
                      centerId={center.id}
                      centerName={center.name}
                      className="relative w-12 h-12 rounded-xl overflow-hidden flex-shrink-0"
                    />
                    <div>
                      <p className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{center.name}</p>
                      <p className="text-xs" style={{ color: 'rgba(28,26,23,0.45)' }}>{center.area}, {center.city}</p>
                    </div>
                  </div>
                )}

                <div className="h-px" style={{ background: 'rgba(28,26,23,0.08)' }} />

                {[
                  { icon: <Wrench className="w-5 h-5 mx-auto" />, label: 'Service', value: activeService ? `${activeService.name} — JD ${activeService.price}` : '-' },
                  { icon: <User className="w-5 h-5 mx-auto" />, label: 'Specialist', value: activeEmployee?.name || 'Auto Assign' },
                  { icon: <CalendarDays className="w-5 h-5 mx-auto" />, label: 'Date', value: format(selectedDate, 'EEE, d MMM yyyy') },
                  { icon: <Clock className="w-5 h-5 mx-auto" />, label: 'Time', value: selectedTime || '-' },
                  { icon: <CarFront className="w-5 h-5 mx-auto" />, label: 'Vehicle', value: activeVehicle ? `${activeVehicle.make} ${activeVehicle.model}` : '-' },
                ].map((row, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="text-[#8B7355]">{row.icon}</div>
                      <span className="text-sm" style={{ color: 'rgba(28,26,23,0.45)' }}>{row.label}</span>
                    </div>
                    <span className="font-semibold text-sm text-right max-w-[60%] truncate" style={{ color: '#1C1A17' }}>{row.value}</span>
                  </div>
                ))}

                <div className="h-px" style={{ background: 'rgba(28,26,23,0.08)' }} />

                <div className="flex items-center justify-between">
                  <span className="font-semibold" style={{ color: 'rgba(28,26,23,0.6)' }}>Total</span>
                  <span className="font-bold text-xl" style={{ color: '#8B7355' }}>JD {activeService?.price || 0}</span>
                </div>
              </div>

              {bookingError && (
                <div className="p-4 rounded-2xl mb-4 flex items-center gap-3"
                  style={{ background: 'rgba(196,92,58,0.08)', border: '1px solid rgba(196,92,58,0.2)' }}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#C45C3A' }} />
                  <p className="text-sm" style={{ color: '#C45C3A' }}>{bookingError}</p>
                </div>
              )}


            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* ── Bottom CTA ──────────────────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-8 pt-4 z-30"
        style={{ background: 'linear-gradient(to top, #F0EBE1 70%, transparent)' }}>
        <motion.button
          onClick={() => {
            if (step < TOTAL_STEPS) setStep(s => s + 1);
            else handleBooking();
          }}
          disabled={!canProceed() || bookingLoading}
          className="w-full py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
          style={{
            background: canProceed() ? '#1C1A17' : 'rgba(28,26,23,0.1)',
            color: canProceed() ? '#F5F1EB' : 'rgba(28,26,23,0.4)',
            boxShadow: canProceed() ? '0 8px 25px rgba(28,26,23,0.2)' : 'none'
          }}
          whileHover={canProceed() ? { scale: 1.02 } : {}}
          whileTap={canProceed() ? { scale: 0.98 } : {}}
        >
          {bookingLoading ? (
            <span className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin"
                style={{ borderColor: 'rgba(245,241,235,0.4)', borderTopColor: '#F5F1EB' }} />
              Confirming Booking...
            </span>
          ) : step < TOTAL_STEPS ? (
            <>Continue <ArrowRight className="w-5 h-5" /></>
          ) : (
            <>Confirm Booking <CheckCircle2 className="w-5 h-5" /></>
          )}
        </motion.button>
      </div>
    </div>
  );
};

export default BookingPage;
