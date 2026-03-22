import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Heart, MapPin, Star, ArrowRight } from 'lucide-react';
import Layout from '../../../components/Layout';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { doc, getDoc, collection, getDocs, documentId, query, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { CarCenter } from '../../../types';
import { CenterImage } from '../../../components/ui/CenterImage';

const FavoritesPage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const [centers, setCenters] = useState<CarCenter[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        let favIds: string[] = [];
        if (isDemoMode || !user) {
          favIds = JSON.parse(localStorage.getItem('favorites') || '[]');
        } else {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          favIds = userDoc.data()?.favorites || [];
        }
        if (favIds.length === 0) { setLoading(false); return; }
        const chunks: string[][] = [];
        for (let i = 0; i < favIds.length; i += 10) chunks.push(favIds.slice(i, i + 10));
        const results: CarCenter[] = [];
        for (const chunk of chunks) {
          const snap = await getDocs(query(collection(db, 'centers'), where(documentId(), 'in', chunk)));
          snap.docs.forEach(d => results.push({ id: d.id, ...d.data() } as CarCenter));
        }
        setCenters(results);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchFavorites();
  }, [user, isDemoMode]);

  return (
    <Layout>
      <div className="pb-8">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(196,92,58,0.1), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10 flex items-center gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <motion.button onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center warm-card"
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
            </motion.button>
            <div>
              <h1 className="font-display text-2xl font-light"
                style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                {t('favorites.title')}
              </h1>
              {centers.length > 0 && (
                <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.45)' }}>{centers.length} saved</p>
              )}
            </div>
          </motion.div>
        </div>

        <div className="px-5 mt-2">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 rounded-3xl shimmer" />
              ))}
            </div>
          ) : centers.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                style={{ background: 'rgba(196,92,58,0.07)' }}>
                <Heart className="w-10 h-10" style={{ color: 'rgba(28,26,23,0.15)' }} />
              </div>
              <p className="font-semibold text-sm mb-1" style={{ color: 'rgba(28,26,23,0.35)' }}>{t('favorites.empty')}</p>
              <p className="text-xs mb-6" style={{ color: 'rgba(28,26,23,0.25)' }}>{t('favorites.emptyDesc')}</p>
              <Link to="/search"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold text-sm"
                style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 4px 20px rgba(28,26,23,0.15)' }}>
                {t('favorites.explore')} <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {centers.map((center, index) => (
                <motion.div key={center.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}>
                  <Link to={`/center/${center.id}`}
                    className="flex gap-4 p-4 rounded-3xl block transition-all warm-card-hover"
                    style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.09)' }}>
                    <CenterImage
                      src={center.images?.[0]}
                      alt={center.name}
                      centerId={center.id}
                      centerName={center.name}
                      className="relative w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate" style={{ color: '#1C1A17' }}>{center.name}</h3>
                      <div className="flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" style={{ color: 'rgba(28,26,23,0.3)' }} />
                        <span className="text-xs" style={{ color: 'rgba(28,26,23,0.4)' }}>{center.area}, {center.city}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5" style={{ fill: '#C4A446', color: '#C4A446' }} />
                          <span className="text-sm font-bold" style={{ color: '#C4A446' }}>{center.rating?.toFixed(1)}</span>
                          <span className="text-xs" style={{ color: 'rgba(28,26,23,0.25)' }}>({center.reviewCount})</span>
                        </div>
                        <span className="text-xs font-semibold" style={{ color: '#8B7355' }}>
                          {t('center.from')} JD {center.startingPrice}
                        </span>
                      </div>
                    </div>
                    <Heart className="w-5 h-5 flex-shrink-0 mt-1" style={{ fill: '#C45C3A', color: '#C45C3A' }} />
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default FavoritesPage;
