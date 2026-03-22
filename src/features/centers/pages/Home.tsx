import React, { useRef, useEffect, useState } from 'react';
import {
  collection, query, where, onSnapshot, Timestamp,
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, setDoc
} from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { CarCenter } from '../../../types';
import { OFFICIAL_CENTERS } from '../../../data/centers';
import Layout from '../../../components/Layout';
import { Star, Heart, MapPin, Bell, ArrowRight, Crown, Trophy, Lock } from 'lucide-react';
import { CenterImage } from '../../../components/ui/CenterImage';
import { BusyBadge } from '../../../components/ui/BusyBadge';
import {
  motion, useScroll, useTransform,
  AnimatePresence, useInView, useMotionTemplate, useMotionValue, animate
} from 'framer-motion';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { Link, useNavigate } from 'react-router-dom';
import { InteractiveAccordion } from '../../../components/ui/interactive-accordion';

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
const Home = () => {
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const { t } = useLanguage();

  const windowContainerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: windowContainerRef,
    offset: ['start start', 'end start'],
  });

  return (
    <Layout>

      {/* ══════════════════════════════════════════════════
          CINEMATIC FULL CAR ZOOM INTRO
          Sticky section — 350vh tall
      ══════════════════════════════════════════════════ */}
      <div ref={windowContainerRef} style={{ height: '350vh', position: 'relative' }}>
        <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', background: '#1a1714' }}>

          {/* z=0: Cinematic Landscape Background */}
          <div className="absolute inset-0 z-0 bg-[#1a1714]">
            <img src="/hero-amman.jpg" alt="Amman cityscape" className="w-full h-full object-cover origin-center" />
            <motion.div className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: '#1a1714', opacity: useTransform(scrollYProgress, [0, 0.4], [1, 0]) }} />
          </div>

          {/* z=10: Full Luxury Car Silhouette */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 overflow-hidden"
            style={{ opacity: useTransform(scrollYProgress, [0.4, 0.7], [1, 0]) }}
          >
            <svg viewBox="0 0 2000 800" className="w-[160vw] md:w-[100vw]"
              style={{ minWidth: '1200px', overflow: 'visible', filter: 'drop-shadow(0 0 40px rgba(180,150,100,0.08))' }}>
              <motion.path
                d="M 580 340 C 660 300, 780 180, 950 180 L 1150 180 C 1300 180, 1400 240, 1500 310 Z"
                fill="rgba(26,23,20,0.75)"
                style={{ y: useTransform(scrollYProgress, [0, 0.4], [0, 220]) }}
              />
              <circle cx="500" cy="600" r="140" fill="#1a1714" />
              <circle cx="1500" cy="600" r="140" fill="#1a1714" />
              <path fill="#2a2520" fillRule="evenodd" d="
                M 200 600 C 150 600, 80 500, 120 400 C 180 360, 350 360, 550 340
                C 700 300, 780 150, 900 150 L 1200 150
                C 1450 150, 1600 300, 1700 340 C 1850 380, 1950 450, 1850 550
                C 1800 600, 1750 600, 1640 600 A 140 140 0 0 1 1360 600
                L 640 600 A 140 140 0 0 1 360 600 Z
                M 580 340 C 660 300, 780 180, 950 180
                L 1150 180 C 1300 180, 1400 240, 1500 310 Z
              "/>
              <circle cx="500" cy="600" r="80" fill="#201c18" />
              <circle cx="1500" cy="600" r="80" fill="#201c18" />
            </svg>
          </motion.div>

          {/* z=30: Text Overlay */}
          <motion.div
            className="absolute inset-x-0 top-[53%] -translate-y-1/2 flex flex-col items-center z-30 pointer-events-none"
            style={{ opacity: useTransform(scrollYProgress, [0.4, 0.7], [1, 0]) }}
          >
            <p className="text-[#c9a96e] text-xs md:text-sm tracking-[0.3em] uppercase mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Premium Car Care</p>
            <h1 className="text-[#f5f0eb] text-center mb-2" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 300, fontSize: 'clamp(2.5rem, 8vw, 5rem)', letterSpacing: '-0.01em', textShadow: '0 4px 20px rgba(0,0,0,0.5)', lineHeight: 1.05 }}>Car Care Centered</h1>
            <p className="text-[#a09080] text-sm md:text-base font-light mt-2" style={{ fontFamily: 'Inter, sans-serif' }}>Amman · Jordan</p>
          </motion.div>

          {/* Scroll hint */}
          <motion.div
            className="absolute bottom-6 left-0 right-0 flex flex-col items-center gap-2 z-30 pointer-events-none"
            style={{ opacity: useTransform(scrollYProgress, [0, 0.1], [1, 0]) }}
          >
            <div className="w-px h-10 overflow-hidden" style={{ background: 'rgba(255,255,255,0.15)' }}>
              <motion.div className="w-full h-1/2 bg-white/70" animate={{ y: ['-100%', '200%'] }} transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }} />
            </div>
            <span className="text-white/40 text-[9px] uppercase tracking-widest font-semibold" style={{ fontFamily: 'Syne, sans-serif' }}>scroll</span>
          </motion.div>

          {/* Notification bell */}
          {user && (
            <motion.div className="absolute top-6 right-5 z-40"
              style={{ opacity: useTransform(scrollYProgress, [0.35, 0.45], [0, 1]) }}>
              <Link to="/notifications"
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(245,241,235,0.85)', backdropFilter: 'blur(12px)', border: '1px solid rgba(28,26,23,0.1)' }}>
                <Bell className="w-4.5 h-4.5 text-[#1C1A17]/60" />
              </Link>
            </motion.div>
          )}

        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          MAIN CONTENT — Appears cleanly divided beneath the parallax window.
      ══════════════════════════════════════════════════ */}
      <div style={{ position: 'relative', zIndex: 10, background: '#FFFFFF' }}>

        {/* ── SECTION 1: Welcome Greeting ──────────────── */}
        {user && (
          <FadeSection className="px-5 pt-12 pb-10 border-b border-[#F5F1EB]">
            <div className="flex items-center justify-between">
              <div>
                <p className="label-syne text-[#7A7168] mb-1 tracking-wider uppercase text-xs">Welcome back</p>
                <h2 style={{ fontFamily: 'Cormorant Garamond, Georgia, serif', fontSize: '1.8rem', fontWeight: 400, color: '#1C1A17' }}>
                  {profile?.name || 'Guest'} 👋
                </h2>
              </div>
            </div>
          </FadeSection>
        )}

        {/* ── SECTION 2: Our Promise Block ──────────────── */}
        <section className="w-full bg-[#FAF7F2] border-b border-[#EBE3D5]">
          <FadeSection className="px-6 py-20 w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center">
              {/* Left: text */}
              <div>
                <p className="text-[#C9A96E] text-xs font-bold tracking-[0.2em] uppercase mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Our Promise</p>
                <h2 style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontWeight: 400,
                  fontSize: 'clamp(2.8rem, 6vw, 4.5rem)',
                  lineHeight: 1.05,
                  color: '#1C1A17',
                  letterSpacing: '-0.02em',
                  marginBottom: '1rem'
                }}>
                  Your car deserves<br />
                  <span style={{ fontStyle: 'italic', fontWeight: 300 }}>the very best.</span>
                </h2>
                <p className="text-[#7A7168] text-[15px] leading-[1.8] font-light">
                  Book premium car care services across Amman — wash, detailing, ceramic coating, and more. Fast, easy, no calls required.
                </p>
              </div>
              {/* Right: stats card */}
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#EBE3D5] shadow-sm py-10 px-4 overflow-hidden">
                <div className="grid grid-cols-3 gap-0">
                  <div className="text-center border-r border-[#F0EBE1] flex flex-col justify-center">
                    <p style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '2.5rem', fontWeight: 400, color: '#1C1A17', lineHeight: 1 }}>
                      <AnimatedCounter from={0} to={500} suffix="+" />
                    </p>
                    <p className="text-[9px] font-bold tracking-[0.2em] text-[#A89C8E] mt-3 uppercase" style={{ fontFamily: 'Syne, sans-serif' }}>Centers</p>
                  </div>
                  <div className="text-center border-r border-[#F0EBE1] flex flex-col justify-center">
                    <p style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '2.5rem', fontWeight: 400, color: '#1C1A17', lineHeight: 1 }}>
                      <AnimatedCounter from={0} to={4.8} suffix="★" />
                    </p>
                    <p className="text-[9px] font-bold tracking-[0.2em] text-[#A89C8E] mt-3 uppercase" style={{ fontFamily: 'Syne, sans-serif' }}>Avg Rating</p>
                  </div>
                  <div className="text-center flex flex-col justify-center">
                    <p style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '2.5rem', fontWeight: 400, color: '#1C1A17', lineHeight: 1 }}>
                      <AnimatedCounter from={0} to={50} suffix="K+" />
                    </p>
                    <p className="text-[9px] font-bold tracking-[0.2em] text-[#A89C8E] mt-3 uppercase" style={{ fontFamily: 'Syne, sans-serif' }}>Bookings</p>
                  </div>
                </div>
              </div>
            </div>
          </FadeSection>
        </section>

        {/* ── SECTION 3: Who We Are Block ────────────────── */}
        <section className="w-full bg-[#FFFFFF]">
          <FadeSection className="px-6 py-24 w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-start">
              {/* Left: headline */}
              <div className="md:sticky md:top-10">
                <p className="text-[#C9A96E] text-xs font-bold tracking-[0.2em] uppercase mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Who We Are</p>
                <h2 style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontWeight: 400,
                  fontSize: 'clamp(2.4rem, 4vw, 3.5rem)',
                  lineHeight: 1.1,
                  color: '#1C1A17',
                  letterSpacing: '-0.02em',
                }}>
                  Built for car owners<br />
                  <span style={{ fontStyle: 'italic', fontWeight: 300 }}>who expect more.</span>
                </h2>
              </div>
              {/* Right: accordion */}
              <div>
                <InteractiveAccordion />
              </div>
            </div>
          </FadeSection>
        </section>

        {/* ── SECTION 4: How It Works ─────────────────────── */}
        <section className="w-full bg-[#FAF7F2] border-t border-[#EBE3D5]">
          <FadeSection className="px-6 py-24 w-full">
            <div className="text-center mb-16">
              <p className="text-[#C9A96E] text-xs font-bold tracking-[0.2em] uppercase mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Simple Process</p>
              <h2 style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontWeight: 400,
                fontSize: 'clamp(2.4rem, 6vw, 3.5rem)',
                lineHeight: 1.1,
                color: '#1C1A17',
                letterSpacing: '-0.02em',
              }}>
                Up and running<br />
                <span style={{ fontStyle: 'italic', fontWeight: 300 }}>in three steps.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 max-w-6xl mx-auto px-8">
              {[
                {
                  number: '01',
                  title: 'Browse',
                  desc: "Explore Amman's top-rated car care centers. Filter by service, area, and price — all in one place.",
                },
                {
                  number: '02',
                  title: 'Book',
                  desc: 'Pick your service and time slot. Confirm your appointment in under a minute. No phone calls, no waiting.',
                },
                {
                  number: '03',
                  title: 'Drive Away Happy',
                  desc: "Show up at your time. We handle the rest — expert care, every visit, guaranteed.",
                },
              ].map((step, i) => (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.6, delay: i * 0.12, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className="flex md:flex-col items-start md:items-center md:text-center gap-6 md:gap-4 group"
                >
                  {/* Left: number + connector */}
                  <div className="flex flex-col md:flex-row items-center md:items-start md:gap-4">
                    <div
                      className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: '#1C1A17' }}
                    >
                      <span style={{
                        fontFamily: 'Syne, sans-serif',
                        fontSize: '0.9rem',
                        fontWeight: 700,
                        color: '#F0EBE1',
                        letterSpacing: '0.05em',
                      }}>
                        {step.number}
                      </span>
                    </div>
                    {i < 2 && (
                      <div className="w-px flex-1 my-2 md:hidden" style={{ background: 'rgba(28,26,23,0.1)', minHeight: 40 }} />
                    )}
                  </div>

                  {/* Right: content */}
                  <div className={i < 2 ? 'pb-10' : ''}>
                    <h3 style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontWeight: 500,
                      fontSize: '2rem',
                      color: '#1C1A17',
                      lineHeight: 1.1,
                      marginBottom: '0.75rem',
                    }}>
                      {step.title}
                    </h3>
                    <p style={{
                      color: '#7A7168',
                      fontSize: '1.05rem',
                      lineHeight: 1.6,
                      fontWeight: 300,
                    }}>
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* ── Exploration Gateway CTA ── */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="flex justify-center mt-[60px] mb-[20px]"
            >
              <button 
                onClick={() => navigate('/app')}
                className="group relative flex items-center justify-center gap-3 bg-[#c9a96e] text-[#ffffff] px-12 py-4 rounded-[12px] shadow-sm transition-all duration-200 hover:bg-[#b8976a] hover:scale-[1.03] hover:shadow-md"
              >
                <span className="text-[17px] font-medium tracking-[0.03em]" style={{ fontFamily: 'Syne, sans-serif' }}>Explore Services</span>
                <ArrowRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </motion.div>
          </FadeSection>
        </section>

      </div>
    </Layout>
  );
};

export default Home;
