import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

const ROAD_IMAGE =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1200&q=80';

interface IntroScreenProps {
  onEnter: () => void;
}

export function IntroScreen({ onEnter }: IntroScreenProps) {
  // Scroll-driven progress (0 → 1)
  const rawProgress   = useMotionValue(0);
  const smoothProgress = useSpring(rawProgress, { stiffness: 80, damping: 26 });

  // Glass slides DOWN from 0% → 110% (into the door frame)
  const glassY = useTransform(smoothProgress, [0, 1], ['0%', '110%']);

  // Road becomes brighter as glass opens
  const darkOverlayOpacity = useTransform(smoothProgress, [0, 1], [0.45, 0]);

  // Green progress line grows
  const barScaleY = useTransform(smoothProgress, [0, 1], [0, 1]);

  const progressRef  = useRef(0);
  const entered      = useRef(false);
  const touchStartY  = useRef(0);
  const onEnterRef   = useRef(onEnter);
  onEnterRef.current = onEnter;

  useEffect(() => {
    const trigger = () => {
      if (entered.current) return;
      entered.current = true;
      setTimeout(() => onEnterRef.current(), 550);
    };

    const advance = (delta: number) => {
      if (entered.current) return;
      progressRef.current = Math.min(1, Math.max(0, progressRef.current + delta));
      rawProgress.set(progressRef.current);
      if (progressRef.current >= 0.98) trigger();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      advance(e.deltaY / 550);
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY.current = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const delta = (touchStartY.current - e.touches[0].clientY) / 320;
      touchStartY.current = e.touches[0].clientY;
      advance(delta);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [rawProgress]);

  return (
    <motion.div
      className="fixed inset-0 z-[9999] overflow-hidden select-none"
      style={{ background: '#0D0B09' }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.8, ease: [0.43, 0.13, 0.23, 0.96] }}
    >
      {/* Atmospheric blurred road in the far background */}
      <div className="absolute inset-0 pointer-events-none" style={{ opacity: 0.07 }}>
        <img
          src={ROAD_IMAGE}
          className="w-full h-full object-cover"
          style={{ filter: 'blur(24px) brightness(0.5)', transform: 'scale(1.12)' }}
          alt=""
          referrerPolicy="no-referrer"
        />
      </div>

      {/* Subtle vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.6) 100%)',
        }}
      />

      {/* ── Main layout ── */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center px-5 gap-4">

        {/* TOP TEXT — "Car Care" left · "Centered" right */}
        <motion.div
          className="w-full flex justify-between items-end"
          style={{ maxWidth: 'clamp(240px, 80vw, 448px)' }}
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.95, ease: [0.43, 0.13, 0.23, 0.96] }}
        >
          <p
            style={{
              fontSize: 'clamp(2rem, 9vw, 3.75rem)',
              fontFamily: 'Cormorant Garamond, Georgia, serif',
              fontWeight: 300,
              lineHeight: 0.88,
              color: '#F0EBE1',
              letterSpacing: '-0.01em',
            }}
          >
            Car<br />Care
          </p>
          <p
            style={{
              fontSize: 'clamp(2rem, 9vw, 3.75rem)',
              fontFamily: 'Cormorant Garamond, Georgia, serif',
              fontWeight: 300,
              fontStyle: 'italic',
              lineHeight: 0.88,
              color: '#F0EBE1',
              letterSpacing: '-0.01em',
              alignSelf: 'flex-end',
            }}
          >
            Centered
          </p>
        </motion.div>

        {/* ── CAR WINDOW ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.93 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.05, duration: 1.1, ease: [0.43, 0.13, 0.23, 0.96] }}
          style={{
            width: 'clamp(238px, 80vw, 448px)',
            height: 'clamp(166px, 56vw, 314px)',
            /* Car window: more rounded on top, tight radius on bottom */
            borderRadius: '22px 22px 6px 6px',
            /* Thick border = car door metal + rubber seal */
            border: '15px solid #141210',
            boxShadow: [
              'inset 0 0 0 1.5px rgba(255,255,255,0.065)', // inner chrome
              'inset 0 -6px 12px rgba(0,0,0,0.55)',         // depth at sill
              '0 0 0 1px rgba(255,255,255,0.028)',           // outer edge
              '0 28px 90px rgba(0,0,0,0.96)',                // big ground shadow
              '0 6px 24px rgba(0,0,0,0.75)',
            ].join(', '),
            overflow: 'hidden',
            position: 'relative',
            flexShrink: 0,
          }}
        >
          {/* Road scene */}
          <img
            src={ROAD_IMAGE}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            alt="Road through car window"
            referrerPolicy="no-referrer"
          />

          {/* Overlay that darkens road (fades away as glass opens) */}
          <motion.div
            style={{
              position: 'absolute', inset: 0,
              background: 'rgba(0,0,0,1)',
              opacity: darkOverlayOpacity,
              pointerEvents: 'none',
            }}
          />

          {/* ── Tinted glass panel — slides DOWN on scroll ── */}
          <motion.div
            style={{
              position: 'absolute', inset: 0,
              y: glassY,
              pointerEvents: 'none',
            }}
          >
            {/* Dark green tint — realistic car window film */}
            <div
              style={{
                position: 'absolute', inset: 0,
                background:
                  'linear-gradient(180deg, rgba(3,14,9,0.88) 0%, rgba(4,18,12,0.82) 100%)',
              }}
            />
            {/* Glass surface sheen */}
            <div
              style={{
                position: 'absolute', inset: 0,
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.055) 0%, transparent 40%, rgba(255,255,255,0.02) 100%)',
              }}
            />
            {/* Bottom edge highlight — where glass meets door frame */}
            <div
              style={{
                position: 'absolute', bottom: 0, left: 0, right: 0, height: 2,
                background:
                  'linear-gradient(90deg, transparent 10%, rgba(255,255,255,0.18) 50%, transparent 90%)',
              }}
            />
          </motion.div>
        </motion.div>

        {/* BOTTOM — tagline left · scroll hint right */}
        <motion.div
          className="w-full flex justify-between items-start"
          style={{ maxWidth: 'clamp(238px, 80vw, 448px)' }}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.85 }}
        >
          <div>
            <p
              style={{
                fontSize: '0.55rem',
                fontFamily: 'Syne, Inter, sans-serif',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                color: 'rgba(240,235,225,0.28)',
                marginBottom: 4,
              }}
            >
              Your city
            </p>
            <p style={{ fontSize: '0.78rem', color: 'rgba(240,235,225,0.48)', lineHeight: 1.5 }}>
              Premier car care<br />marketplace
            </p>
          </div>
          <div className="text-right">
            <p
              style={{
                fontSize: '0.55rem',
                fontFamily: 'Syne, Inter, sans-serif',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                color: 'rgba(240,235,225,0.28)',
                marginBottom: 4,
              }}
            >
              Scroll down
            </p>
            <p style={{ fontSize: '0.78rem', color: 'rgba(240,235,225,0.48)' }}>
              to lower<br />the window
            </p>
          </div>
        </motion.div>
      </div>

      {/* ── Scroll progress indicator — vertical line at bottom center ── */}
      <motion.div
        className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1 }}
      >
        <div
          style={{
            width: 1,
            height: 40,
            background: 'rgba(240,235,225,0.07)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <motion.div
            style={{
              position: 'absolute',
              top: 0, left: 0, right: 0,
              height: '100%',
              background: '#16A34A',
              scaleY: barScaleY,
              transformOrigin: 'top',
            }}
          />
        </div>
        <p
          style={{
            fontSize: '0.48rem',
            fontFamily: 'Syne, sans-serif',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.22em',
            color: 'rgba(240,235,225,0.18)',
          }}
        >
          Scroll
        </p>
      </motion.div>
    </motion.div>
  );
}
