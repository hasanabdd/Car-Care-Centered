import React, { useRef, useEffect, useState } from 'react';
import {
  collection, query, where, onSnapshot, Timestamp,
  doc, getDoc, getDocs, updateDoc, arrayUnion, arrayRemove, setDoc, deleteDoc
} from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { CarCenter } from '../../../types';
import { OFFICIAL_CENTERS } from '../../../data/centers';
import Layout from '../../../components/Layout';
import { Star, Heart, MapPin, ArrowRight, Crown, Droplets, Sparkles, Disc, Shield, PaintBucket, Wrench } from 'lucide-react';
import { CenterImage } from '../../../components/ui/CenterImage';
import { BusyBadge } from '../../../components/ui/BusyBadge';
import {
  motion, useScroll, useTransform,
  AnimatePresence, useInView, useMotionTemplate, useMotionValue, animate
} from 'framer-motion';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { Link, useNavigate } from 'react-router-dom';

// ── Fade-in section wrapper ───────────────────────────────
function FadeSection({ children, delay = 0, className = '', style }: {
  children: React.ReactNode; delay?: number; className?: string; style?: React.CSSProperties; key?: React.Key;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.9, ease: [0.25, 0.46, 0.45, 0.94], delay }}
      style={style}
    >
      {children}
    </motion.div>
  );
}

// ── Center card ───────────────────────────────────────────
function CenterCard({ center, isFavorite, onToggleFav }: {
  center: CarCenter;
  isFavorite: boolean;
  onToggleFav: (e: React.MouseEvent, id: string) => void;
}) {
  return (
    <Link to={`/center/${center.id}`} className="block group">
      <div className="rounded-3xl overflow-hidden warm-card-hover">
        <CenterImage
          src={center.images?.[0]}
          alt={center.name}
          centerId={center.id}
          centerName={center.name}
          showGradient
          imgClassName="transition-transform duration-700 group-hover:scale-105"
        >
          {/* Controls */}
          <div className="absolute top-3 right-3 flex gap-2">
            <motion.button
              onClick={(e) => onToggleFav(e, center.id)}
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(245,241,235,0.85)', backdropFilter: 'blur(10px)' }}
              whileTap={{ scale: 0.85 }}>
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#C45C3A] text-[#C45C3A]' : 'text-[#1C1A17]/50'}`} />
            </motion.button>
            <div className="px-2.5 py-1 rounded-xl flex items-center gap-1"
              style={{ background: 'rgba(245,241,235,0.85)', backdropFilter: 'blur(10px)' }}>
              <Star className="w-3.5 h-3.5 text-[#8B7355] fill-[#8B7355]" />
              <span className="text-[#1C1A17] text-xs font-semibold">{center.rating}</span>
            </div>
          </div>

          {center.isFeatured && (
            <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider"
              style={{ background: 'rgba(139,115,85,0.9)', color: '#F5F1EB' }}>
              <Crown className="w-2.5 h-2.5" /> Featured
            </div>
          )}

          {center.isBusy && !center.isFeatured && (
            <div className="absolute top-3 left-3">
              <BusyBadge message={center.busyMessage} />
            </div>
          )}
        </CenterImage>

        <div className="p-4" style={{ background: '#F5F1EB' }}>
          <div className="flex justify-between items-start mb-1.5">
            <h3 className="font-semibold text-[#1C1A17] text-base leading-tight" style={{ fontFamily: 'Syne, sans-serif' }}>
              {center.name}
            </h3>
            <span className="text-[#8B7355] font-semibold text-sm ml-2 flex-shrink-0">JD {center.startingPrice}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#7A7168] text-xs">
            <MapPin className="w-3 h-3" />
            <span>{center.area}, {center.city}</span>
            <span className="ml-auto text-[10px]">{center.reviewCount} reviews</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

// ── Magic Spotlight Service Pill (21st.dev inspired) ──────────────────────────
function ServicePill({ icon, label, price, category, onClick }: {
  icon: React.ReactNode; label: string; price: string; category: string; onClick: () => void; key?: React.Key;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove({ currentTarget, clientX, clientY }: React.MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <motion.div
      onClick={onClick}
      onMouseMove={handleMouseMove}
      className="group relative flex-shrink-0 flex flex-col items-center justify-center gap-4 py-8 px-6 rounded-3xl min-w-[160px] overflow-hidden cursor-pointer"
      style={{
        background: 'linear-gradient(180deg, #FDFBF7 0%, #FAFAF5 100%)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.02)',
        border: '1px solid rgba(28,26,23,0.04)',
      }}
      initial={{ y: 0 }}
      whileHover={{ y: -6, boxShadow: '0 12px 40px rgba(139, 115, 85, 0.08)' }}
      whileTap={{ scale: 0.98 }}
    >
      {/* Dynamic Background Hover Glow */}
      <motion.div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              160px circle at ${mouseX}px ${mouseY}px,
              rgba(139, 115, 85, 0.06),
              transparent 80%
            )
          `,
        }}
      />
      
      {/* Exquisite Spotlight Border Reveal Layer */}
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              100px circle at ${mouseX}px ${mouseY}px,
              rgba(139, 115, 85, 0.5),
              transparent 80%
            ) border-box
          `,
          border: '1px solid transparent', // The vital frame thickness setting
          WebkitMask: 'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />

      <div className="relative z-10 text-[#8B7355] transition-transform duration-500 group-hover:scale-110 group-hover:-translate-y-1">
        {icon}
      </div>
      <div className="relative z-10 flex flex-col items-center">
        <span className="text-[#1C1A17] text-[15px] font-semibold tracking-tight transition-colors duration-300 group-hover:text-[#8B7355]" style={{ fontFamily: 'Syne, sans-serif' }}>
          {label}
        </span>
        <span className="text-[#8B7355]/80 text-[11px] font-bold mt-1.5 uppercase tracking-widest">
          from JD {price}
        </span>
      </div>
    </motion.div>
  );
}

// ── Animated Counter ──────────────────────────────────────────────────────
function AnimatedCounter({ from, to, suffix = '' }: { from: number; to: number; suffix?: string }) {
  const ref = React.useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  const count = useMotionValue(from);
  const rounded = useTransform(count, (latest) => {
    if (to % 1 !== 0) return latest.toFixed(1); 
    return Math.round(latest);
  });

  React.useEffect(() => {
    if (inView) {
      const controls = animate(count, to, { duration: 2, ease: "easeOut" });
      return controls.stop;
    }
  }, [count, inView, to]);

  return (
    <span ref={ref}>
      <motion.span>{rounded}</motion.span>
      {suffix}
    </span>
  );
}

// ─────────────────────────────────────────────────────────
const AppHome = () => {
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const { t } = useLanguage();
  const [centers, setCenters] = useState<CarCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);

  // ── Window animation values ───────────────────────────
  // ── Window animation values scoped inline ──────────────

  // ── Data fetching ──────────────────────────────────────
  useEffect(() => {
    const loadFavorites = async () => {
      if (user && !isDemoMode) {
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) { setFavorites(snap.data()?.favorites || []); return; }
        } catch {}
      }
      setFavorites(JSON.parse(localStorage.getItem('favorites') || '[]'));
    };
    loadFavorites();
    // ── Auto-seed the genuine records to Firestore once ────────
    const SEED_SERVICES = [
      { id: 'svc-1', name: 'Full Exterior Wash', description: 'Complete exterior wash with hand drying and wheel clean.', price: 10, durationMinutes: 30 },
      { id: 'svc-2', name: 'Interior Deep Clean', description: 'Full interior vacuuming, wipe-down, and odor removal.', price: 25, durationMinutes: 60 },
      { id: 'svc-3', name: 'Full Interior + Exterior Detail', description: 'Complete interior and exterior detailing package.', price: 45, durationMinutes: 120 },
      { id: 'svc-4', name: 'Paint Correction', description: 'Machine polish to remove swirl marks and light scratches.', price: 60, durationMinutes: 180 },
      { id: 'svc-5', name: 'Ceramic Coating', description: '9H hardness ceramic protection with 2-year warranty.', price: 150, durationMinutes: 360 },
      { id: 'svc-6', name: 'Window Tinting', description: 'Professional window film for UV protection and privacy.', price: 50, durationMinutes: 120 },
      { id: 'svc-7', name: 'Scratch & Dent Repair', description: 'Minor scratch and dent touch-up and repair.', price: 30, durationMinutes: 90 },
      { id: 'svc-8', name: 'Engine Bay Cleaning', description: 'Detailed engine bay degrease and clean.', price: 20, durationMinutes: 45 },
      { id: 'svc-9', name: 'Headlight Restoration', description: 'UV damaged headlight lens restoration and clear coat.', price: 15, durationMinutes: 30 },
    ];
    const SEED_STAFF = [
      { id: 'staff-1', name: 'Ahmad', role: 'Senior Detailer', rating: 4.9 },
      { id: 'staff-2', name: 'Omar', role: 'Ceramic Specialist', rating: 4.8 },
      { id: 'staff-3', name: 'Khaled', role: 'Paint Correction Expert', rating: 4.9 },
    ];
    const seedLiveDB = async () => {
      if (localStorage.getItem('seeded-official-7') !== 'true') {
        try {
          console.log("Seeding real centers to Firebase...");
          const officialIds = new Set(OFFICIAL_CENTERS.map(c => c.id));
          // Write official centers + their services and staff subcollections
          for (const c of OFFICIAL_CENTERS) {
            await setDoc(doc(db, 'centers', c.id), { ...c, createdAt: Timestamp.now() });
            for (const svc of SEED_SERVICES) {
              await setDoc(doc(db, 'centers', c.id, 'services', svc.id), { ...svc, centerId: c.id });
            }
            for (const staff of SEED_STAFF) {
              await setDoc(doc(db, 'centers', c.id, 'staff', staff.id), { ...staff, centerId: c.id });
            }
          }
          // Delete any centers that are not in the official list (e.g. old demo/seed data)
          const allSnap = await getDocs(collection(db, 'centers'));
          for (const d of allSnap.docs) {
            if (!officialIds.has(d.id)) {
              await deleteDoc(doc(db, 'centers', d.id));
              console.log("Deleted fake center:", d.id);
            }
          }
          localStorage.setItem('seeded-official-7', 'true');
          console.log("Seeded successfully!");
        } catch (e) {
          console.error("Seed failed (could be rules or network):", e);
        }
      }
    };
    if (!isDemoMode) seedLiveDB();

    if (isDemoMode) {
      setCenters(OFFICIAL_CENTERS as any);
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'centers'), where('isActive', '==', true));
    const unsub = onSnapshot(q, snap => {
      const data = snap.docs.map(d => {
        const c = { id: d.id, ...d.data() } as CarCenter;
        if (!c.images?.length || !c.images[0]) {
          const s = OFFICIAL_CENTERS.find(o => o.id === c.id);
          if (s?.images?.length) c.images = s.images as string[];
        }
        return c;
      });
      data.sort((a, b) => b.rating - a.rating);
      setCenters(data.slice(0, 10));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [user, isDemoMode]);

  const toggleFavorite = async (e: React.MouseEvent, id: string) => {
    e.preventDefault(); e.stopPropagation();
    const adding = !favorites.includes(id);
    const next = adding ? [...favorites, id] : favorites.filter(f => f !== id);
    setFavorites(next);
    if (user && !isDemoMode) {
      try { await updateDoc(doc(db, 'users', user.uid), { favorites: adding ? arrayUnion(id) : arrayRemove(id) }); }
      catch { setFavorites(favorites); }
    } else {
      localStorage.setItem('favorites', JSON.stringify(next));
    }
  };

  const windowContainerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: windowContainerRef,
    offset: ['start start', 'end start'],
  });

  const featuredCenters = centers.filter(c => c.isFeatured);

  const services = [
    { icon: <Droplets className="w-8 h-8" />, label: 'Full Wash',  price: '10',  category: 'Wash' },
    { icon: <Sparkles className="w-8 h-8" />, label: 'Detailing',  price: '45',  category: 'Detailing' },
    { icon: <Disc className="w-8 h-8" />, label: 'Polishing',  price: '30',  category: 'Polishing' },
    { icon: <Shield className="w-8 h-8" />, label: 'Ceramic',   price: '150', category: 'Ceramic' },
    { icon: <PaintBucket className="w-8 h-8" />, label: 'Paint',      price: '80',  category: 'Paint' },
    { icon: <Wrench className="w-8 h-8" />, label: 'Repair',     price: '20',  category: 'Repair' },
  ];

  return (
    <Layout>

      {/* ── Hero — Cinematic Car + Text Overlay ──────────────── */}
      <div ref={windowContainerRef} style={{ height: '350vh', position: 'relative' }}>
        <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', background: '#1a1714' }}>

          {/* z=0: Amman cityscape background */}
          <div className="absolute inset-0 z-0 bg-[#1a1714]">
            <img src="/hero-amman.jpg" alt="Amman cityscape" className="w-full h-full object-cover origin-center" />
            <motion.div className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: '#1a1714', opacity: useTransform(scrollYProgress, [0, 0.4], [1, 0]) }} />
          </div>

          {/* z=10: Car silhouette */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 overflow-hidden"
            style={{ opacity: useTransform(scrollYProgress, [0.4, 0.7], [1, 0]) }}
          >
            <svg viewBox="0 0 2000 800" className="w-[160vw] md:w-[100vw]"
              style={{ minWidth: '1200px', overflow: 'hidden' }}>
              <motion.path
                d="M 580 340 C 660 300, 780 180, 950 180 L 1150 180 C 1300 180, 1400 240, 1500 310 Z"
                fill="#2a2520"
                stroke="none"
                strokeWidth={0}
                style={{ y: useTransform(scrollYProgress, [0, 0.4], [0, 260]) }}
              />
              <path fill="#2a2520" stroke="none" strokeWidth={0} fillRule="evenodd" d="
                M 200 600 C 150 600, 80 500, 120 400 C 180 360, 350 360, 550 340
                C 700 300, 780 150, 900 150 L 1200 150
                C 1450 150, 1600 300, 1700 340 C 1850 380, 1950 450, 1850 550
                C 1800 600, 1750 600, 1640 600 A 140 140 0 0 1 1360 600
                L 640 600 A 140 140 0 0 1 360 600 Z
                M 580 340 C 660 300, 780 180, 950 180
                L 1150 180 C 1300 180, 1400 240, 1500 310 Z
              "/>
              <circle cx="500" cy="600" r="80" fill="#201c18" stroke="none" strokeWidth={0} />
              <circle cx="1500" cy="600" r="80" fill="#201c18" stroke="none" strokeWidth={0} />
            </svg>
          </motion.div>

          {/* z=30: Text overlay — fades out with car */}
          <motion.div
            className="absolute inset-0 z-30 pointer-events-none"
            style={{ opacity: useTransform(scrollYProgress, [0.38, 0.65], [1, 0]) }}
          >
            {/* Top-left content */}
            <div className="absolute top-0 left-0 right-0 px-6 pt-14">
              <motion.p
                className="text-[10px] font-bold uppercase tracking-[0.35em] mb-7"
                style={{ color: '#C9A96E', fontFamily: 'Syne, sans-serif' }}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
              >
                Premium Car Care · Amman, Jordan
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
              >
                <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 300, fontSize: 'clamp(3.2rem, 11vw, 5.5rem)', lineHeight: 0.92, color: '#F5F1EB', letterSpacing: '-0.02em' }}>
                  We are
                </h1>
                <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 300, fontSize: 'clamp(3.2rem, 11vw, 5.5rem)', lineHeight: 0.92, color: '#C9A96E', letterSpacing: '-0.02em', fontStyle: 'italic' }}>
                  Precision.
                </h1>
              </motion.div>

              <motion.p
                className="mt-5 text-sm font-light leading-relaxed max-w-[260px]"
                style={{ color: 'rgba(245,241,235,0.4)', fontFamily: 'Inter, sans-serif' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.3 }}
              >
                Book the finest car care in Amman — wash, ceramic, detailing and more.
              </motion.p>

            </div>

            {/* Center: brand name */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.4 }}
            >
              <p style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 700, fontSize: 'clamp(1.4rem, 5vw, 2.2rem)', color: 'rgba(201,169,110,0.22)', letterSpacing: '0.25em', textTransform: 'uppercase', fontStyle: 'italic' }}>
                Car Care Centered
              </p>
            </motion.div>

            {/* Bottom: stats strip + scroll hint */}
            <motion.div
              className="absolute bottom-6 left-0 right-0 px-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <div className="flex items-center pt-5" style={{ borderTop: '1px solid rgba(245,241,235,0.08)' }}>
                {/* Stats */}
                <div className="flex items-center gap-0 flex-1">
                  {[
                    { value: '7+', label: 'Centers' },
                    { value: '4.7★', label: 'Avg Rating' },
                    { value: '1K+', label: 'Happy Cars' },
                  ].map((stat, i) => (
                    <div key={stat.label} className="flex items-center">
                      <div className="flex flex-col pr-6">
                        <span className="font-bold text-2xl leading-none" style={{ color: '#F5F1EB', fontFamily: 'Syne, sans-serif', letterSpacing: '-0.02em' }}>{stat.value}</span>
                        <span className="text-[9px] uppercase tracking-[0.15em] mt-1.5" style={{ color: 'rgba(245,241,235,0.35)', fontFamily: 'Syne, sans-serif' }}>{stat.label}</span>
                      </div>
                      {i < 2 && <div className="h-8 w-px mr-6 flex-shrink-0" style={{ background: 'rgba(245,241,235,0.1)' }} />}
                    </div>
                  ))}
                </div>
                {/* Scroll hint */}
                <motion.div
                  className="flex flex-col items-center gap-1.5"
                  style={{ opacity: useTransform(scrollYProgress, [0, 0.1], [1, 0]) }}
                >
                  <div className="w-px h-8 overflow-hidden" style={{ background: 'rgba(255,255,255,0.15)' }}>
                    <motion.div className="w-full h-1/2 bg-white/70" animate={{ y: ['-100%', '200%'] }} transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }} />
                  </div>
                  <span className="text-white/30 text-[8px] uppercase tracking-widest font-semibold" style={{ fontFamily: 'Syne, sans-serif' }}>scroll</span>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>

        </div>
      </div>

      {/* ── Services (Using #FAF7F2 to maintain alternating rhythm) ──── */}
        <section className="w-full bg-[#FAF7F2] border-t border-[#EBE3D5]">
          <FadeSection className="px-5 py-16 max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="label-syne text-[#8B7355] mb-2">What We Offer</p>
              <h2 style={{ fontFamily: 'Cormorant Garamond, Georgia, serif', fontSize: '2rem', fontWeight: 300, color: '#1C1A17' }}>
                Services
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 py-4 mt-2">
            {services.map(s => (
              <ServicePill key={s.label} icon={s.icon} label={s.label} price={s.price} category={s.category} onClick={() => navigate(`/search?category=${s.category}`)} />
            ))}
          </div>
        </FadeSection>
      </section>

        {/* ── Featured centers ────────────────────────────── */}
        {featuredCenters.length > 0 && (
          <FadeSection className="max-w-7xl mx-auto pb-12 pt-8">
            <div className="px-5 flex items-end justify-between mb-6">
              <div>
                <p className="label-syne text-[#8B7355] mb-2">Handpicked</p>
                <h2 style={{ fontFamily: 'Cormorant Garamond, Georgia, serif', fontSize: '2rem', fontWeight: 300, color: '#1C1A17' }}>
                  Featured Centers
                </h2>
              </div>
              <button onClick={() => navigate('/search')}
                className="flex items-center gap-1 label-syne text-[#8B7355] hover:text-[#6B7355] transition-colors">
                See all <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2 pl-5 pr-5 scrollbar-hide">
              {featuredCenters.map(c => (
                <Link key={c.id} to={`/center/${c.id}`}
                  className="flex-shrink-0 w-56 rounded-2xl overflow-hidden warm-card-hover">
                    <CenterImage
                      src={c.images?.[0]}
                      alt={c.name}
                      centerId={c.id}
                      centerName={c.name}
                      showGradient
                      gradientStyle="linear-gradient(to top, rgba(28,26,23,0.45) 0%, transparent 55%)"
                      className="relative h-36 w-full overflow-hidden" 
                    >
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider"
                        style={{ background: 'rgba(139,115,85,0.9)', color: '#F5F1EB' }}>
                        <Crown className="w-2.5 h-2.5 inline mr-1" />Featured
                      </div>
                    </CenterImage>
                  <div className="p-3" style={{ background: '#F5F1EB' }}>
                    <h3 className="font-semibold text-sm text-[#1C1A17] truncate" style={{ fontFamily: 'Syne, sans-serif' }}>{c.name}</h3>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-[#7A7168] flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />{c.area}
                      </span>
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-[#8B7355] fill-[#8B7355]" />
                        <span className="text-[11px] font-semibold text-[#1C1A17]">{c.rating}</span>
                      </div>
                    </div>
                    <p className="text-[#8B7355] font-semibold text-xs mt-1.5">From JD {c.startingPrice}</p>
                  </div>
                </Link>
              ))}
            </div>
          </FadeSection>
        )}



        {/* ── All centers ────────────────────────────── */}
        <FadeSection className="max-w-7xl mx-auto pb-14 pt-10">
          <div className="px-5 flex items-end justify-between mb-6">
            <div>
              <p className="label-syne text-[#8B7355] mb-2">Explore</p>
              <h2 style={{ fontFamily: 'Cormorant Garamond, Georgia, serif', fontSize: '2rem', fontWeight: 300, color: '#1C1A17' }}>
                All Centers
              </h2>
            </div>
            <button onClick={() => navigate('/search')}
              className="flex items-center gap-1 label-syne text-[#8B7355] hover:text-[#6B7355] transition-colors">
              {t('home.seeAll')} <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {loading ? (
            <div className="flex gap-4 pl-5 pr-5">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex-shrink-0 w-56 h-52 rounded-2xl shimmer" />
              ))}
            </div>
          ) : centers.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-2 pl-5 pr-5 scrollbar-hide">
              {centers.map(c => (
                <Link key={c.id} to={`/center/${c.id}`}
                  className="flex-shrink-0 w-56 rounded-2xl overflow-hidden warm-card-hover">
                  <CenterImage
                    src={c.images?.[0]}
                    alt={c.name}
                    centerId={c.id}
                    centerName={c.name}
                    showGradient
                    gradientStyle="linear-gradient(to top, rgba(28,26,23,0.45) 0%, transparent 55%)"
                    className="relative h-36 w-full overflow-hidden"
                  >
                    {c.isFeatured && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider"
                        style={{ background: 'rgba(139,115,85,0.9)', color: '#F5F1EB' }}>
                        <Crown className="w-2.5 h-2.5 inline mr-1" />Featured
                      </div>
                    )}
                  </CenterImage>
                  <div className="p-3" style={{ background: '#F5F1EB' }}>
                    <h3 className="font-semibold text-sm text-[#1C1A17] truncate" style={{ fontFamily: 'Syne, sans-serif' }}>{c.name}</h3>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-[#7A7168] flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />{c.area}
                      </span>
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-[#8B7355] fill-[#8B7355]" />
                        <span className="text-[11px] font-semibold text-[#1C1A17]">{c.rating}</span>
                      </div>
                    </div>
                    <p className="text-[#8B7355] font-semibold text-xs mt-1.5">From JD {c.startingPrice}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mx-5 text-center py-16 rounded-3xl"
              style={{ background: '#F5F1EB', border: '1px dashed rgba(28,26,23,0.12)' }}>
              <p className="text-[#A89C8E] text-sm">{t('home.noCenters')}</p>
            </div>
          )}
        </FadeSection>

    </Layout>
  );
};

export default AppHome;
