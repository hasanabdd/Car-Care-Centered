import React, { useState } from 'react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { motion, AnimatePresence } from 'framer-motion';
import { auth } from '../../../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, sendEmailVerification } from 'firebase/auth';
import { Mail, Lock, ArrowRight, Eye, EyeOff, CarFront, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { checkRateLimit } from '../../../lib/rateLimiter';

function WarmInput({
  type, placeholder, value, onChange, icon: Icon, showToggle = false,
}: {
  type: string; placeholder: string; value: string;
  onChange: (v: string) => void; icon: React.ElementType; showToggle?: boolean;
}) {
  const [show, setShow] = useState(false);
  const inputType = showToggle ? (show ? 'text' : 'password') : type;
  return (
    <div className="relative group">
      <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors z-10"
        style={{ color: 'rgba(28,26,23,0.3)' }} />
      <input
        type={inputType}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full py-4 pl-11 pr-11 rounded-2xl text-sm outline-none transition-all"
        style={{
          background: 'rgba(28,26,23,0.04)',
          border: '1px solid rgba(28,26,23,0.12)',
          color: '#1C1A17',
        }}
        placeholder-style={{ color: 'rgba(28,26,23,0.3)' }}
        onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(139,115,85,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(139,115,85,0.1)'; }}
        onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(28,26,23,0.12)'; e.currentTarget.style.boxShadow = 'none'; }}
        required
      />
      {showToggle && (
        <button type="button" onClick={() => setShow(s => !s)}
          className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors z-10"
          style={{ color: 'rgba(28,26,23,0.3)' }}>
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}

const AuthScreen = () => {
  const { t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { enterDemoMode } = useAuth();

  const handleDemoMode = () => { enterDemoMode(); navigate('/'); };

  const validate = (): string | null => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email.trim())) return 'Please enter a valid email address.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    if (!isLogin && !/[A-Z]/.test(password)) return 'Password needs at least one uppercase letter.';
    if (!isLogin && !/[0-9]/.test(password)) return 'Password needs at least one number.';
    return null;
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    const rlErr = checkRateLimit('auth', email.trim().toLowerCase());
    if (rlErr) { setError(rlErr); return; }
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
      }
      navigate('/');
    } catch (err: any) {
      const code = err.code;
      if (code === 'auth/network-request-failed') setError('Network error. Check your connection.');
      else if (['auth/invalid-credential','auth/wrong-password','auth/user-not-found'].includes(code)) setError('Invalid email or password.');
      else if (code === 'auth/email-already-in-use') setError('An account with this email already exists.');
      else setError(err.message || 'Authentication failed.');
    } finally { setLoading(false); }
  };

  const handleGoogleSignIn = async () => {
    try { await signInWithPopup(auth, new GoogleAuthProvider()); navigate('/'); }
    catch (err: any) { setError(err.message || 'Google sign in failed'); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden p-5"
      style={{ background: '#F0EBE1' }}>

      {/* Warm background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div className="absolute -top-32 -left-32 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.12) 0%, transparent 70%)', filter: 'blur(60px)' }}
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(107,115,85,0.1) 0%, transparent 70%)', filter: 'blur(60px)' }}
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
      </div>

      <motion.div
        className="relative z-10 w-full max-w-sm"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.43, 0.13, 0.23, 0.96] }}
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            className="w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-5"
            style={{ background: '#1C1A17', boxShadow: '0 8px 32px rgba(28,26,23,0.25)' }}
            animate={{ boxShadow: ['0 8px 24px rgba(28,26,23,0.2)', '0 12px 40px rgba(28,26,23,0.35)', '0 8px 24px rgba(28,26,23,0.2)'] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <CarFront className="w-8 h-8 text-[#F5F1EB]" />
          </motion.div>
          <h1 className="font-display text-3xl font-light" style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
            {isLogin ? 'Welcome back' : 'Create account'}
          </h1>
          <p className="text-sm mt-2" style={{ color: 'rgba(28,26,23,0.45)' }}>
            {isLogin ? 'Sign in to book your next car service' : 'Join thousands of happy customers'}
          </p>
        </div>

        {/* Card */}
        <div className="rounded-3xl p-6 space-y-4"
          style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)', boxShadow: '0 4px 32px rgba(28,26,23,0.08)' }}>

          {/* Tab switcher */}
          <div className="flex rounded-2xl p-1 mb-2"
            style={{ background: 'rgba(28,26,23,0.06)' }}>
            {['Sign In', 'Sign Up'].map((label, i) => (
              <button key={label} onClick={() => { setIsLogin(i === 0); setError(''); }}
                className="flex-1 py-2 text-sm font-semibold rounded-xl transition-all duration-200"
                style={isLogin === (i === 0) ? {
                  background: '#1C1A17',
                  color: '#F5F1EB',
                  boxShadow: '0 4px 12px rgba(28,26,23,0.2)',
                } : { color: 'rgba(28,26,23,0.4)' }}>
                {label}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleAuth} className="space-y-3">
            <WarmInput type="email" placeholder={t('auth.emailPlaceholder')} value={email} onChange={setEmail} icon={Mail} />
            <WarmInput type="password" placeholder={t('auth.passwordPlaceholder')} value={password} onChange={setPassword} icon={Lock} showToggle />

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm"
                  style={{ background: 'rgba(196,92,58,0.08)', border: '1px solid rgba(196,92,58,0.2)', color: '#C45C3A' }}>
                  <AlertCircle className="w-4 h-4" /> {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 4px 16px rgba(28,26,23,0.2)' }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Processing...
                </span>
              ) : (
                <>
                  {isLogin ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px" style={{ background: 'rgba(28,26,23,0.1)' }} />
            <span className="text-xs" style={{ color: 'rgba(28,26,23,0.3)' }}>or continue with</span>
            <div className="flex-1 h-px" style={{ background: 'rgba(28,26,23,0.1)' }} />
          </div>

          {/* Google */}
          <motion.button
            onClick={handleGoogleSignIn}
            className="w-full py-3.5 rounded-2xl font-semibold flex items-center justify-center gap-3 text-sm"
            style={{ background: 'rgba(28,26,23,0.04)', border: '1px solid rgba(28,26,23,0.1)', color: '#1C1A17' }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
            Continue with Google
          </motion.button>

          {/* Demo mode */}
          <motion.button
            onClick={handleDemoMode}
            className="w-full py-3 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2"
            style={{ background: 'rgba(139,115,85,0.08)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            🎮 Try Demo Mode (No Firebase Required)
          </motion.button>
        </div>

        {/* Social proof */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <div className="flex -space-x-2">
            {['men/32','women/44','men/54','women/68'].map((p, i) => (
              <img key={i} src={`https://randomuser.me/api/portraits/${p}.jpg`}
                className="w-7 h-7 rounded-full border-2 object-cover" style={{ borderColor: '#F0EBE1' }} alt="" />
            ))}
          </div>
          <p className="text-xs" style={{ color: 'rgba(28,26,23,0.4)' }}>
            <span className="font-semibold" style={{ color: 'rgba(28,26,23,0.7)' }}>5,000+</span> users trust us
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthScreen;
