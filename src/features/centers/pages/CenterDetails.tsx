import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, updateDoc, setDoc, query, where, Timestamp, addDoc, serverTimestamp } from 'firebase/firestore';
import { CenterImage } from '../../../components/ui/CenterImage';
import { db } from '../../../lib/firebase';
import { CarCenter, CenterService } from '../../../types';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Star, MapPin, Clock, ArrowRight, Share2, Heart, Phone, MessageSquare, CheckCircle, X, CarFront, Banknote, PenLine, Info } from 'lucide-react';
import { InteractiveHoverLinks } from '../../../components/ui/interactive-hover-links';
import { BusyBadge } from '../../../components/ui/BusyBadge';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { Employee, Review, Booking } from '../../../types';

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(lat1*(Math.PI/180))*Math.cos(lat2*(Math.PI/180))*Math.sin(dLon/2)*Math.sin(dLon/2);
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))).toFixed(1);
};

const getTodayHours = (openingHours?: CarCenter['openingHours'], hoursStr?: Record<string, string>): string => {
  const dayKeys = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  const today = dayKeys[new Date().getDay()];
  if (openingHours) {
    const h = openingHours[today];
    if (!h || h.closed) return 'Closed Today';
    return `${h.open} – ${h.close}`;
  }
  if (hoursStr?.[today]) return hoursStr[today];
  // Default hours fallback
  return today === 'friday' ? '10AM – 6PM' : '8AM – 8PM';
};

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button"
          onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}>
          <Star className={`w-7 h-7 transition-colors ${(hover || value) >= n ? 'fill-yellow-500 text-yellow-500' : ''}`}
            style={{ color: (hover || value) >= n ? undefined : 'rgba(28,26,23,0.2)' }} />
        </button>
      ))}
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#F0EBE1' }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full animate-spin"
          style={{ border: '3px solid rgba(139,115,85,0.2)', borderTopColor: '#8B7355' }} />
        <p className="text-sm" style={{ color: 'rgba(28,26,23,0.4)' }}>Loading center...</p>
      </div>
    </div>
  );
}

const CenterDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDemoMode, profile, user } = useAuth();
  const { t } = useLanguage();
  const [center, setCenter] = useState<CarCenter | null>(null);
  const [services, setServices] = useState<CenterService[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [eligibleBooking, setEligibleBooking] = useState<Booking | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [distance, setDistance] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'services' | 'staff' | 'reviews'>('services');

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => setUserLocation({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    if (userLocation && center?.location) {
      const d = calculateDistance(userLocation.lat, userLocation.lng, center.location.lat, center.location.lng);
      setDistance(d + ' km');
    }
  }, [userLocation, center]);

  useEffect(() => {
    const loadFavs = async () => {
      if (!id) return;
      try {
        const { auth } = await import('../../../lib/firebase');
        const u = auth.currentUser;
        if (u) {
          const snap = await getDoc(doc(db, 'users', u.uid));
          setIsFavorite((snap.data()?.favorites || []).includes(id));
        } else {
          setIsFavorite(JSON.parse(localStorage.getItem('favorites') || '[]').includes(id));
        }
      } catch {
        setIsFavorite(JSON.parse(localStorage.getItem('favorites') || '[]').includes(id ?? ''));
      }
    };
    loadFavs();

    const fetchDetails = async () => {
      if (!id) return;
      if (isDemoMode) {
        const mockCenter: CarCenter = {
          id, name: id === 'mock-1' ? "AutoGloss Detailing" : id === 'mock-2' ? "Royal Car Wash" : "Elite Shine",
          description: "Premium ceramic coating and interior detailing in the heart of Amman. We use only the finest products.",
          city: "Amman", area: id === 'mock-1' ? "Abdoun" : id === 'mock-2' ? "Khalda" : "Sweifieh",
          rating: id === 'mock-1' ? 4.9 : 4.7, reviewCount: id === 'mock-1' ? 128 : 350,
          startingPrice: id === 'mock-1' ? 25 : 10,
          images: [`https://picsum.photos/seed/${id}/1200/800`, `https://picsum.photos/seed/${id}2/1200/800`],
          isActive: true, createdAt: Timestamp.now(), category: id === 'mock-1' ? 'Detailing' : 'Wash',
          phone: "+962790000000", whatsapp: "+962790000000", location: { lat: 31.9722, lng: 35.8694 },
          openingHours: {
            monday:{open:'09:00',close:'21:00'}, tuesday:{open:'09:00',close:'21:00'},
            wednesday:{open:'09:00',close:'21:00'}, thursday:{open:'09:00',close:'21:00'},
            friday:{open:'14:00',close:'21:00'}, saturday:{open:'09:00',close:'21:00'}, sunday:{open:'09:00',close:'21:00'}
          }
        };
        setCenter(mockCenter);
        setServices([
          { id:'s1', centerId:id, name:"Full Interior Clean", price:35, durationMinutes:90, description:"Deep cleaning of seats, carpets, and dashboard." },
          { id:'s2', centerId:id, name:"Exterior Polish", price:50, durationMinutes:120, description:"High-gloss machine polish with wax protection." },
          { id:'s3', centerId:id, name:"Ceramic Coating", price:250, durationMinutes:360, description:"9H hardness ceramic protection with 2-year warranty." }
        ]);
        setEmployees([
          { id:'e1', centerId:id, name:"Ahmad K.", role:"Master Detailer", image:"https://i.pravatar.cc/150?u=ahmad", rating:4.9 },
          { id:'e2', centerId:id, name:"Samer J.", role:"Paint Specialist", image:"https://i.pravatar.cc/150?u=samer", rating:4.8 }
        ]);
        setReviews([
          { id:'r1', centerId:id, userId:'u1', userName:"Zaid M.", rating:5, comment:"Amazing service! My car looks brand new.", createdAt:Timestamp.now() },
          { id:'r2', centerId:id, userId:'u2', userName:"Laila S.", rating:4, comment:"Great wash, highly recommend!", createdAt:Timestamp.now() }
        ]);
        setLoading(false);
        return;
      }
      try {
        const centerDoc = await getDoc(doc(db, 'centers', id));
        if (centerDoc.exists()) {
          const centerData = { id: centerDoc.id, ...centerDoc.data() } as CarCenter;
          setCenter(centerData);
          const [servSnap, empSnap, revSnap] = await Promise.all([
            getDocs(collection(db, 'centers', id, 'services')),
            getDocs(collection(db, 'centers', id, 'staff')),
            getDocs(collection(db, 'centers', id, 'reviews')),
          ]);
          setServices(servSnap.docs.map(d => ({ id: d.id, ...d.data() })) as CenterService[]);
          setEmployees(empSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Employee[]);
          const reviewsData = revSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Review[];
          reviewsData.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
          setReviews(reviewsData);
          if (profile) {
            const bookSnap = await getDocs(query(collection(db, 'bookings'), where('userId', '==', profile.id), where('centerId', '==', centerData.id), where('status', '==', 'completed')));
            const completed = bookSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Booking[];
            setEligibleBooking(completed.find(b => !reviewsData.some(r => r.bookingId === b.id)) || null);
          }
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchDetails();
  }, [id]);

  const toggleFavorite = async () => {
    if (!id) return;
    const next = !isFavorite;
    setIsFavorite(next);
    try {
      const { auth } = await import('../../../lib/firebase');
      const { updateDoc, arrayUnion, arrayRemove, doc: _doc } = await import('firebase/firestore');
      const u = auth.currentUser;
      if (u) await updateDoc(_doc(db, 'users', u.uid), { favorites: next ? arrayUnion(id) : arrayRemove(id) });
      else {
        const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
        localStorage.setItem('favorites', JSON.stringify(next ? [...favs, id] : favs.filter((f: string) => f !== id)));
      }
    } catch { setIsFavorite(!next); }
  };

  const handleOpenChat = async () => {
    if (isDemoMode || !user || !center) { navigate('/chat'); return; }
    try {
      const snap = await getDocs(query(collection(db, 'chats'), where('participants', 'array-contains', user.uid)));
      const existing = snap.docs.find(d => d.data().centerId === center.id);
      if (existing) { navigate(`/chat/${existing.id}`); return; }
      const ref = await addDoc(collection(db, 'chats'), {
        participants: [user.uid, center.id], centerId: center.id, centerName: center.name,
        customerId: user.uid, customerName: profile?.name || 'Customer',
        lastMessage: '', lastMessageTime: null, unreadCount: 0, createdAt: serverTimestamp(),
      });
      navigate(`/chat/${ref.id}`);
    } catch { navigate('/chat'); }
  };

  const handleShare = () => {
    if (navigator.share) navigator.share({ title: center?.name, text: center?.description, url: window.location.href }).catch(console.error);
    else { navigator.clipboard.writeText(window.location.href); }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !id || !center) return;
    const { sanitizeText, maxLength: maxLen, required: req } = await import('../../../lib/validation');
    const commentErr = req(newReview.comment, 'Comment') || maxLen(newReview.comment, 1000, 'Comment');
    if (commentErr) { alert(commentErr); return; }
    const safeComment = sanitizeText(newReview.comment).slice(0, 1000);
    if (isDemoMode) {
      setReviews([{ id: Math.random().toString(36).substr(2,9), centerId:id, userId:profile.id, userName:profile.name, rating:newReview.rating, comment:safeComment, createdAt:Timestamp.now() }, ...reviews]);
      setShowReviewModal(false); setNewReview({ rating:5, comment:'' }); return;
    }
    if (reviews.some(r => r.userId === profile.id)) { setReviewError('You have already reviewed this center.'); return; }
    setReviewError(null);
    try {
      const reviewRef = doc(collection(db, 'centers', id, 'reviews'));
      const review: Review = { id:reviewRef.id, centerId:id, userId:profile.id, userName:profile.name, bookingId: eligibleBooking?.id || null, rating:newReview.rating, comment:safeComment, createdAt:Timestamp.now() };
      await setDoc(reviewRef, review);
      const newCount = center.reviewCount + 1;
      const newRating = Number((((center.rating * center.reviewCount) + newReview.rating) / newCount).toFixed(1));
      await updateDoc(doc(db, 'centers', id), { rating: newRating, reviewCount: newCount });
      setReviews([review, ...reviews]);
      setCenter({ ...center, rating: newRating, reviewCount: newCount });
      setEligibleBooking(null); setShowReviewModal(false); setNewReview({ rating:5, comment:'' });
    } catch (e: any) {
      console.error('Review save error:', e);
      setReviewError(e?.message || 'Failed to save review. Please try again.');
    }
  };

  if (loading) return <LoadingScreen />;
  if (!center) return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6" style={{ background: '#F0EBE1' }}>
      <h2 className="text-2xl font-light mb-4" style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>Center not found</h2>
      <Link to="/" className="font-semibold text-sm" style={{ color: '#8B7355' }}>Back to Home</Link>
    </div>
  );

  const images = center.images?.length ? center.images : [];
  const todayHours = getTodayHours(center.openingHours, (center as any).hours);

  return (
    <div className="min-h-screen pb-32" style={{ background: '#F0EBE1' }}>

      {/* ── Image Gallery ──────────────────────────────────────── */}
      <div className="relative h-[50vh] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeImageIndex}
            className="absolute inset-0 w-full h-full"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <CenterImage
              src={images[activeImageIndex]}
              alt={center.name}
              centerId={center.id}
              centerName={center.name}
              className="w-full h-full relative overflow-hidden"
              imgClassName="object-cover"
            />
          </motion.div>
        </AnimatePresence>

        {/* Gradient */}
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(to bottom, rgba(28,26,23,0.3) 0%, transparent 40%, transparent 50%, rgba(240,235,225,0.98) 100%)'
        }} />

        {/* Nav buttons */}
        <button onClick={() => navigate(-1)}
          className="absolute top-12 left-4 w-11 h-11 rounded-2xl flex items-center justify-center z-20"
          style={{ background: 'rgba(245,241,235,0.9)', backdropFilter: 'blur(12px)', border: '1px solid rgba(28,26,23,0.1)' }}>
          <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
        </button>
        <div className="absolute top-12 right-4 flex gap-2 z-20">
          <button onClick={handleShare}
            className="w-11 h-11 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(245,241,235,0.9)', backdropFilter: 'blur(12px)', border: '1px solid rgba(28,26,23,0.1)' }}>
            <Share2 className="w-4 h-4" style={{ color: '#1C1A17' }} />
          </button>
          <motion.button onClick={toggleFavorite}
            className="w-11 h-11 rounded-2xl flex items-center justify-center"
            style={isFavorite
              ? { background: '#C45C3A', border: '1px solid rgba(196,92,58,0.5)' }
              : { background: 'rgba(245,241,235,0.9)', backdropFilter: 'blur(12px)', border: '1px solid rgba(28,26,23,0.1)' }}
            whileTap={{ scale: 0.85 }}>
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-white' : ''}`}
              style={{ color: isFavorite ? 'white' : '#1C1A17' }} />
          </motion.button>
        </div>

        {/* Image dots */}
        {images.length > 1 && (
          <div className="absolute bottom-16 left-0 right-0 flex justify-center gap-1.5 z-10">
            {images.map((_, i) => (
              <button key={i} onClick={() => setActiveImageIndex(i)}
                className="rounded-full transition-all duration-300"
                style={{ width: activeImageIndex === i ? 24 : 6, height: 6,
                  background: activeImageIndex === i ? '#8B7355' : 'rgba(28,26,23,0.3)' }} />
            ))}
          </div>
        )}
      </div>

      {/* ── Content card ──────────────────────────────────────── */}
      <div className="relative -mt-12 rounded-t-[36px] pt-6 px-5 pb-8"
        style={{ background: '#F5F1EB', borderTop: '1px solid rgba(28,26,23,0.08)' }}>

        {/* Header */}
        <div className="mb-5">
          <div className="flex gap-2 mb-3">
            {center.category && (
              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest"
                style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}>
                {center.category}
              </span>
            )}
            <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"
              style={{ background: 'rgba(107,139,94,0.1)', border: '1px solid rgba(107,139,94,0.2)', color: '#6B8B5E' }}>
              <CheckCircle className="w-2.5 h-2.5" /> Verified
            </span>
          </div>

          <h1 className="font-display text-2xl font-light mb-3"
            style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
            {center.name}
          </h1>

          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-1.5">
              <div className="flex">
                {[1,2,3,4,5].map(n => (
                  <Star key={n} className={`w-3.5 h-3.5 ${n <= Math.round(center.rating) ? 'fill-yellow-500 text-yellow-500' : ''}`}
                    style={{ color: n <= Math.round(center.rating) ? undefined : 'rgba(28,26,23,0.15)' }} />
                ))}
              </div>
              <span className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{center.rating}</span>
              <span className="text-xs" style={{ color: 'rgba(28,26,23,0.35)' }}>({center.reviewCount})</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs" style={{ color: 'rgba(28,26,23,0.45)' }}>
              <MapPin className="w-3.5 h-3.5" />{center.area}, {center.city}
            </div>
            {distance && (
              <div className="flex items-center gap-1.5 text-xs" style={{ color: 'rgba(28,26,23,0.45)' }}>
                <CarFront className="w-3.5 h-3.5" /> {distance} away
              </div>
            )}
          </div>
        </div>

        {/* Busy banner */}
        {center.isBusy && (
          <div className="mb-4">
            <BusyBadge message={center.busyMessage} size="md" />
          </div>
        )}

        {/* Quick info row */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {[
            { icon: <Banknote className="w-5 h-5 mx-auto" />, label: 'From', value: `JD ${center.startingPrice}` },
            { icon: <Clock className="w-5 h-5 mx-auto" />, label: 'Today', value: todayHours },
            { icon: <MapPin className="w-5 h-5 mx-auto" />, label: 'Area', value: center.area },
          ].map((item, i) => (
            <div key={i} className="p-3 rounded-2xl text-center warm-card">
              <div className="mb-2 text-[#8B7355]">{item.icon}</div>
              <p className="text-[9px] uppercase tracking-wider" style={{ color: 'rgba(28,26,23,0.35)' }}>{item.label}</p>
              <p className="font-semibold text-xs mt-0.5 truncate" style={{ color: '#1C1A17' }}>{item.value}</p>
            </div>
          ))}
        </div>

        {/* Contact row */}
        <div className="flex gap-2 mb-6">
          <a href={`tel:${center.phone}`}
            className="flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold"
            style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}>
            <Phone className="w-4 h-4" /> Call
          </a>
          {(center.whatsapp || center.phone) && (
            <a href={`https://wa.me/${(center.whatsapp || center.phone || '').replace(/[^0-9]/g,'')}`}
              target="_blank" rel="noopener noreferrer"
              className="flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold"
              style={{ background: 'rgba(107,139,94,0.9)', color: 'white', boxShadow: '0 4px 15px rgba(107,139,94,0.25)' }}>
              <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12 0C5.373 0 0 5.373 0 12c0 2.126.554 4.121 1.522 5.854L.057 23.882l6.198-1.626A11.947 11.947 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.808 9.808 0 01-5.001-1.371l-.358-.214-3.718.975.993-3.63-.233-.374A9.818 9.818 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z"/></svg>
              WhatsApp
            </a>
          )}
          <button onClick={handleOpenChat}
            className="flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold"
            style={{ background: 'rgba(107,115,85,0.1)', border: '1px solid rgba(107,115,85,0.2)', color: '#6B7355' }}>
            <MessageSquare className="w-4 h-4" /> Chat
          </button>
        </div>

        {/* Description */}
        <div className="mb-6 p-4 rounded-2xl warm-card">
          <h2 className="font-semibold text-sm mb-2 flex items-center gap-1.5" style={{ color: '#1C1A17' }}>
            <Info className="w-4 h-4 text-[#8B7355]" /> About
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'rgba(28,26,23,0.55)' }}>{center.description}</p>
        </div>

        {/* ── Section Navigation ─────────────────────────────── */}
        <div className="mb-5">
          <InteractiveHoverLinks
            links={[
              {
                heading: "Services",
                subheading: `${services.length} available · from JD ${services.length > 0 ? Math.min(...services.map(s => s.price)) : center.startingPrice}`,
                imgSrc: images[0],
                isActive: activeTab === 'services',
                onClick: () => setActiveTab('services'),
              },
              {
                heading: "Team",
                subheading: `${employees.length} specialist${employees.length !== 1 ? 's' : ''}`,
                imgSrc: images[1] || images[0],
                isActive: activeTab === 'staff',
                onClick: () => setActiveTab('staff'),
              },
              {
                heading: "Reviews",
                subheading: `${center.rating} ★ · ${reviews.length} review${reviews.length !== 1 ? 's' : ''}`,
                imgSrc: images[images.length - 1] || images[0],
                isActive: activeTab === 'reviews',
                onClick: () => setActiveTab('reviews'),
              },
            ]}
          />
        </div>

        {/* ── Services tab ──────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {activeTab === 'services' && (
            <motion.div key="services" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="space-y-3">
              {services.length === 0 ? (
                <div className="text-center py-10 text-sm" style={{ color: 'rgba(28,26,23,0.35)' }}>No services listed yet</div>
              ) : services.map((s, i) => (
                <motion.div key={s.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                  className="p-4 rounded-2xl flex items-center justify-between gap-3 warm-card">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{s.name}</h3>
                    <p className="text-xs mt-0.5 line-clamp-1" style={{ color: 'rgba(28,26,23,0.45)' }}>{s.description}</p>
                    <div className="flex items-center gap-1.5 mt-1.5 text-[10px]" style={{ color: 'rgba(28,26,23,0.35)' }}>
                      <Clock className="w-3 h-3" /> {s.durationMinutes} min
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-base" style={{ color: '#8B7355' }}>JD {s.price}</p>
                    <Link to={`/book/${id}?serviceId=${s.id}`}
                      className="mt-1.5 px-3 py-1.5 rounded-xl text-[10px] font-semibold flex items-center gap-1"
                      style={{ background: '#1C1A17', color: '#F5F1EB' }}>
                      Book <ArrowRight className="w-2.5 h-2.5" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* ── Staff tab ─────────────────────────────────────── */}
          {activeTab === 'staff' && (
            <motion.div key="staff" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="grid grid-cols-2 gap-3">
              {employees.length === 0 ? (
                <div className="col-span-2 text-center py-10 text-sm" style={{ color: 'rgba(28,26,23,0.35)' }}>No staff listed yet</div>
              ) : employees.map((emp, i) => (
                <motion.div key={emp.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.08 }}
                  className="p-4 rounded-2xl text-center warm-card">
                  <div className="relative inline-block mb-3">
                    <img src={emp.image} alt={emp.name} className="w-16 h-16 rounded-2xl object-cover" />
                    <div className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-lg flex items-center gap-0.5"
                      style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.1)' }}>
                      <Star className="w-2.5 h-2.5 text-yellow-500 fill-yellow-500" />
                      <span className="text-[9px] font-bold" style={{ color: '#1C1A17' }}>{emp.rating}</span>
                    </div>
                  </div>
                  <h3 className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{emp.name}</h3>
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.45)' }}>{emp.role}</p>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* ── Reviews tab ───────────────────────────────────── */}
          {activeTab === 'reviews' && (
            <motion.div key="reviews" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {(profile || isDemoMode) && (
                <motion.button onClick={() => setShowReviewModal(true)}
                  className="w-full py-3 rounded-2xl font-semibold text-sm mb-4 flex items-center justify-center gap-2"
                  style={{ background: 'rgba(139,115,85,0.08)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <PenLine className="w-4 h-4" /> Write a Review
                </motion.button>
              )}
              <div className="space-y-3">
                {reviews.length === 0 ? (
                  <div className="text-center py-10 text-sm" style={{ color: 'rgba(28,26,23,0.35)' }}>No reviews yet — be the first!</div>
                ) : reviews.map((r, i) => (
                  <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className="p-4 rounded-2xl warm-card">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold"
                          style={{ background: '#1C1A17', color: '#F5F1EB' }}>
                          {r.userName[0]}
                        </div>
                        <span className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{r.userName}</span>
                      </div>
                      <div className="flex">
                        {[1,2,3,4,5].map(n => (
                          <Star key={n} className={`w-3 h-3 ${n <= r.rating ? 'fill-yellow-500 text-yellow-500' : ''}`}
                            style={{ color: n <= r.rating ? undefined : 'rgba(28,26,23,0.15)' }} />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: 'rgba(28,26,23,0.6)' }}>{r.comment}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Sticky Book Button ────────────────────────────────── */}
      <div className="fixed bottom-20 left-0 right-0 px-5 z-30">
        <motion.div
          className="max-w-sm mx-auto"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}>
          <Link to={`/book/${id}`}
            className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl font-semibold text-base"
            style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 8px 30px rgba(28,26,23,0.25)' }}>
            Book This Center <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </div>

      {/* ── Review Modal ──────────────────────────────────────── */}
      <AnimatePresence>
        {showReviewModal && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0" style={{ background: 'rgba(28,26,23,0.5)', backdropFilter: 'blur(8px)' }}
              onClick={() => setShowReviewModal(false)} />
            <motion.div className="relative z-10 w-full max-w-sm p-5 rounded-t-3xl"
              style={{ background: '#F5F1EB', borderTop: '1px solid rgba(28,26,23,0.1)' }}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
              <div className="w-10 h-1 rounded-full mx-auto mb-4" style={{ background: 'rgba(28,26,23,0.15)' }} />
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-light" style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                  Write a Review
                </h3>
                <button onClick={() => setShowReviewModal(false)}>
                  <X className="w-5 h-5" style={{ color: 'rgba(28,26,23,0.4)' }} />
                </button>
              </div>
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                {reviewError && (
                  <div className="px-4 py-3 rounded-2xl text-sm font-medium"
                    style={{ background: 'rgba(196,92,58,0.08)', border: '1px solid rgba(196,92,58,0.2)', color: '#C45C3A' }}>
                    {reviewError}
                  </div>
                )}
                <StarPicker value={newReview.rating} onChange={r => setNewReview(p => ({ ...p, rating: r }))} />
                <textarea
                  value={newReview.comment}
                  onChange={e => setNewReview(p => ({ ...p, comment: e.target.value }))}
                  placeholder="Share your experience..."
                  rows={3}
                  className="w-full px-4 py-3 rounded-2xl text-sm resize-none outline-none"
                  style={{ background: 'rgba(28,26,23,0.04)', border: '1px solid rgba(28,26,23,0.1)', color: '#1C1A17' }}
                  required
                />
                <motion.button type="submit"
                  className="w-full py-3.5 rounded-2xl font-semibold"
                  style={{ background: '#1C1A17', color: '#F5F1EB' }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  Submit Review
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CenterDetails;
