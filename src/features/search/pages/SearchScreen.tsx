import React, { useState, useEffect } from 'react';
import Layout from '../../../components/Layout';
import { Search as SearchIcon, MapPin, Star, X, Crown, ArrowRight, SlidersHorizontal, Banknote, Flame, Navigation } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { CarCenter } from '../../../types';
import { OFFICIAL_CENTERS } from '../../../data/centers';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CarCareFilters } from '../components/CarCareFilters';
import { CenterImage } from '../../../components/ui/CenterImage';
import { Filter, FilterType, FilterOperator, Rating, Price, Distance } from '../../../components/ui/filters';

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(lat1*(Math.PI/180))*Math.cos(lat2*(Math.PI/180))*Math.sin(dLon/2)*Math.sin(dLon/2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
};

const mockCenters: CarCenter[] = [
  { id:'mock-1', name:"AutoGloss Detailing", description:"Premium ceramic coating.", city:"Amman", area:"Abdoun", location:{lat:31.9500,lng:35.8900}, rating:4.9, reviewCount:128, startingPrice:25, images:["https://picsum.photos/seed/gloss/800/600"], isActive:true, createdAt:Timestamp.now(), category:'Detailing' },
  { id:'mock-2', name:"Royal Car Wash", description:"Fast touchless wash.", city:"Amman", area:"Khalda", location:{lat:31.9800,lng:35.8500}, rating:4.7, reviewCount:350, startingPrice:10, images:["https://picsum.photos/seed/wash/800/600"], isActive:true, createdAt:Timestamp.now(), category:'Wash' },
  { id:'mock-3', name:"Elite Shine", description:"Luxury car care.", city:"Amman", area:"Sweifieh", location:{lat:31.9550,lng:35.8600}, rating:4.8, reviewCount:95, startingPrice:30, images:["https://picsum.photos/seed/elite/800/600"], isActive:true, createdAt:Timestamp.now(), category:'Polishing' }
];

const applyFiltersAndSort = (centers: CarCenter[], searchQuery: string, filters: Filter[], sortBy: 'rating'|'price'|'popular'|'nearest', userLocation: {lat:number;lng:number}|null): CarCenter[] => {
  let filtered = [...centers];
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(c => c.name.toLowerCase().includes(q) || c.area.toLowerCase().includes(q) || c.category?.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q));
  }
  filters.forEach(filter => {
    if (filter.type === FilterType.SERVICE_TYPE) filtered = filtered.filter(c => { const m = filter.value.includes(c.category); return filter.operator === FilterOperator.IS_NOT ? !m : m; });
    if (filter.type === FilterType.RATING) { const ratingVal = filter.value[0]; let t = 0; if (ratingVal === Rating.FIVE_STARS) t=5; else if (ratingVal === Rating.FOUR_PLUS) t=4; else if (ratingVal === Rating.THREE_PLUS) t=3; filtered = filtered.filter(c => { if(filter.operator===FilterOperator.IS) return c.rating>=t; if(filter.operator===FilterOperator.LESS_THAN) return c.rating<t; if(filter.operator===FilterOperator.GREATER_THAN) return c.rating>t; return true; }); }
    if (filter.type === FilterType.PRICE) filtered = filtered.filter(c => { const m = filter.value.some(val => { if(val===Price.UNDER_10) return c.startingPrice<10; if(val===Price.JD_10_TO_30) return c.startingPrice>=10&&c.startingPrice<=30; if(val===Price.JD_30_TO_50) return c.startingPrice>30&&c.startingPrice<=50; if(val===Price.OVER_50) return c.startingPrice>50; return false; }); return filter.operator===FilterOperator.IS_NOT?!m:m; });
    if (filter.type === FilterType.DISTANCE && userLocation) { let maxD = 0; if(filter.value[0]===Distance.UNDER_5_KM) maxD=5; else if(filter.value[0]===Distance.UNDER_10_KM) maxD=10; else if(filter.value[0]===Distance.UNDER_20_KM) maxD=20; filtered = filtered.filter(c => { if(!c.location) return false; const d=calculateDistance(userLocation.lat,userLocation.lng,c.location.lat,c.location.lng); if(filter.operator===FilterOperator.IS) return d<=maxD; if(filter.operator===FilterOperator.LESS_THAN) return d<maxD; if(filter.operator===FilterOperator.GREATER_THAN) return d>maxD; return true; }); }
  });
  if (sortBy === 'rating') {
    filtered.sort((a, b) => {
      // Primary: Rating (Descending)
      if (b.rating !== a.rating) return b.rating - a.rating;
      // Secondary: Featured status
      if (b.isFeatured !== a.isFeatured) return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      // Tertiary: Review Count
      return b.reviewCount - a.reviewCount;
    });
  } else if (sortBy === 'price') {
    filtered.sort((a, b) => {
      // Primary: Price (Ascending)
      if (a.startingPrice !== b.startingPrice) return a.startingPrice - b.startingPrice;
      // Secondary: Featured status
      if (b.isFeatured !== a.isFeatured) return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      // Tertiary: Rating
      return b.rating - a.rating;
    });
  } else if (sortBy === 'popular') {
    filtered.sort((a, b) => {
      // Primary: Review Count (Descending)
      if (b.reviewCount !== a.reviewCount) return b.reviewCount - a.reviewCount;
      // Secondary: Featured status
      if (b.isFeatured !== a.isFeatured) return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      // Tertiary: Rating
      return b.rating - a.rating;
    });
  } else if (sortBy === 'nearest' && userLocation) {
    filtered.sort((a, b) => {
      const locA = a.location || (a.coordinates ? {lat: a.coordinates.latitude, lng: a.coordinates.longitude} : null);
      const locB = b.location || (b.coordinates ? {lat: b.coordinates.latitude, lng: b.coordinates.longitude} : null);
      if (!locA && !locB) return 0;
      if (!locA) return 1;
      if (!locB) return -1;
      return calculateDistance(userLocation.lat, userLocation.lng, locA.lat, locA.lng)
           - calculateDistance(userLocation.lat, userLocation.lng, locB.lat, locB.lng);
    });
  }
  return filtered;
};

const SORT_OPTIONS: { key: 'rating' | 'price' | 'popular' | 'nearest', label: React.ReactNode, requiresLocation?: boolean }[] = [
  { key: 'rating', label: <span className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5 fill-current" /> Top Rated</span> },
  { key: 'nearest', label: <span className="flex items-center gap-1.5"><Navigation className="w-3.5 h-3.5" /> Nearest</span>, requiresLocation: true },
  { key: 'price', label: <span className="flex items-center gap-1.5"><Banknote className="w-3.5 h-3.5" /> Cheapest</span> },
  { key: 'popular', label: <span className="flex items-center gap-1.5"><Flame className="w-3.5 h-3.5" /> Popular</span> },
];

const SearchScreen = () => {
  const { isDemoMode } = useAuth();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';
  const [searchQuery, setSearchQuery] = useState(initialCategory);
  const [allCenters, setAllCenters] = useState<CarCenter[]>([]);
  const [results, setResults] = useState<CarCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [sortBy, setSortBy] = useState<'rating'|'price'|'popular'|'nearest'>('rating');
  const [userLocation, setUserLocation] = useState<{lat:number;lng:number}|null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [locating, setLocating] = useState(false);

  const requestLocation = () => new Promise<{lat:number;lng:number}|null>((resolve) => {
    if (!navigator.geolocation) { resolve(null); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { const loc = {lat:p.coords.latitude,lng:p.coords.longitude}; setUserLocation(loc); setLocating(false); resolve(loc); },
      () => { setLocating(false); resolve(null); }
    );
  });

  const handleSortChange = async (key: 'rating'|'price'|'popular'|'nearest') => {
    if (key === 'nearest' && !userLocation) {
      const loc = await requestLocation();
      if (!loc) return; // location denied, don't switch
    }
    setSortBy(key);
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => setUserLocation({lat:p.coords.latitude,lng:p.coords.longitude}),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    const fetchCenters = async () => {
      setLoading(true);
      if (isDemoMode) {
        setAllCenters(mockCenters);
        setResults(applyFiltersAndSort(mockCenters, initialCategory, [], 'rating', null));
        setLoading(false);
        return;
      }
      try {
        const snap = await getDocs(query(collection(db,'centers'), where('isActive','==',true)));
        const centers = snap.docs.map(d => {
          const c = {id:d.id,...d.data()} as CarCenter;
          if (!c.images?.length || !c.images[0]) {
            const s = OFFICIAL_CENTERS.find(o => o.id === c.id);
            if (s?.images?.length) c.images = s.images as string[];
          }
          return c;
        });
        setAllCenters(centers);
        setResults(applyFiltersAndSort(centers, initialCategory, [], 'rating', null));
      } catch(e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchCenters();
  }, [isDemoMode]);

  useEffect(() => {
    if (allCenters.length === 0) return;
    const timer = setTimeout(() => {
      setResults(applyFiltersAndSort(allCenters, searchQuery, filters, sortBy, userLocation));
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, filters, sortBy, allCenters, userLocation]);

  return (
    <Layout>
      <div className="pb-28">

        {/* ── Header ──────────────────────────────────────────── */}
        <div className="pt-6 px-4 pb-4 sticky top-0 z-20"
          style={{ background: 'rgba(240,235,225,0.95)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(28,26,23,0.08)' }}>
          <div className="flex items-center justify-between mb-4">
            <h1 className="font-display text-2xl font-light"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              Find a Center
            </h1>
            <div className="flex items-center gap-2">
              {/* Filters */}
              <motion.button
                onClick={() => setShowFilters(s => !s)}
                className="w-10 h-10 rounded-xl flex items-center justify-center relative"
                style={{
                  background: filters.length > 0 ? '#1C1A17' : 'rgba(28,26,23,0.06)',
                  border: '1px solid rgba(28,26,23,0.1)',
                }}
                whileTap={{ scale: 0.9 }}>
                <SlidersHorizontal className="w-4 h-4" style={{ color: filters.length > 0 ? '#F5F1EB' : '#1C1A17' }} />
                {filters.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center"
                    style={{ background: '#C45C3A', color: '#F5F1EB' }}>{filters.length}</span>
                )}
              </motion.button>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 z-10"
              style={{ color: 'rgba(28,26,23,0.3)' }} />
            <input
              type="text"
              placeholder="Search by name, area, or service..."
              className="w-full py-3.5 pl-11 pr-10 rounded-2xl text-sm outline-none transition-all"
              style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.1)', color: '#1C1A17' }}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onFocus={e => { e.currentTarget.style.borderColor='rgba(139,115,85,0.4)'; e.currentTarget.style.boxShadow='0 0 0 3px rgba(139,115,85,0.08)'; }}
              onBlur={e => { e.currentTarget.style.borderColor='rgba(28,26,23,0.1)'; e.currentTarget.style.boxShadow='none'; }}
              autoFocus
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(28,26,23,0.1)' }}>
                <X className="w-3 h-3" style={{ color: '#1C1A17' }} />
              </button>
            )}
          </div>

          {/* Sort chips */}
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
            {SORT_OPTIONS.map(opt => (
              <motion.button key={opt.key} onClick={() => handleSortChange(opt.key)}
                className="flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={sortBy === opt.key ? {
                  background: '#1C1A17',
                  color: '#F5F1EB',
                  boxShadow: '0 4px 12px rgba(28,26,23,0.2)',
                } : {
                  background: 'rgba(28,26,23,0.05)',
                  border: '1px solid rgba(28,26,23,0.1)',
                  color: 'rgba(28,26,23,0.5)',
                }}
                whileTap={{ scale: 0.93 }}>
                {opt.key === 'nearest' && locating
                  ? <span className="flex items-center gap-1.5"><span className="w-3 h-3 border border-t-transparent rounded-full animate-spin inline-block" /> Locating...</span>
                  : opt.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* ── Collapsible Filters ─────────────────────────────── */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden px-4 pt-3"
              style={{ borderBottom: '1px solid rgba(28,26,23,0.06)' }}>
              <CarCareFilters filters={filters} setFilters={setFilters} />
              <div className="pb-3" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Results ─────────────────────────────────────────── */}
        <div className="px-4 pt-4">
          {!loading && (
            <p className="text-xs mb-4" style={{ color: 'rgba(28,26,23,0.4)' }}>
              <span className="font-semibold" style={{ color: 'rgba(28,26,23,0.65)' }}>{results.length}</span> {results.length === 1 ? 'center' : 'centers'} found
              {searchQuery && <span style={{ color: '#8B7355' }}> for "{searchQuery}"</span>}
            </p>
          )}

          <div className="space-y-3">
            {loading ? (
              [1,2,3].map(i => <div key={i} className="h-28 rounded-2xl shimmer" />)
            ) : results.length > 0 ? (
              results.map((center, idx) => (
                <motion.div key={center.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}>
                  <Link to={`/center/${center.id}`}
                    className="flex gap-4 p-3.5 rounded-2xl group warm-card-hover"
                    style={{
                      border: center.isFeatured ? '1px solid rgba(196,164,70,0.3)' : '1px solid rgba(28,26,23,0.09)',
                    }}>
                    {/* Image */}
                    <CenterImage
                      src={center.images?.[0]}
                      alt={center.name}
                      centerId={center.id}
                      centerName={center.name}
                      className="relative w-24 h-24 rounded-xl overflow-hidden flex-shrink-0"
                      imgClassName="group-hover:scale-110 transition-transform duration-500"
                    >
                      {center.isFeatured && (
                        <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded flex items-center gap-0.5 text-[8px] font-bold"
                          style={{ background: 'rgba(196,164,70,0.9)', color: 'white' }}>
                          <Crown className="w-2 h-2" /> Top
                        </div>
                      )}
                    </CenterImage>

                    {/* Info */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-sm truncate" style={{ color: '#1C1A17' }}>{center.name}</h3>
                        <span className="font-bold text-sm flex-shrink-0" style={{ color: '#8B7355' }}>JD {center.startingPrice}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs mb-1.5" style={{ color: 'rgba(28,26,23,0.4)' }}>
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span>{center.area}, {center.city}</span>
                      </div>

                      {center.category && (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold mb-1.5"
                          style={{ background: 'rgba(139,115,85,0.1)', color: '#8B7355' }}>
                          {center.category}
                        </span>
                      )}

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                          <span className="text-xs font-semibold" style={{ color: '#1C1A17' }}>{center.rating}</span>
                          <span className="text-xs" style={{ color: 'rgba(28,26,23,0.3)' }}>({center.reviewCount})</span>
                        </div>
                        <ArrowRight className="w-3 h-3 ml-auto" style={{ color: 'rgba(28,26,23,0.2)' }} />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))
            ) : (
              <motion.div className="text-center py-16"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'rgba(28,26,23,0.05)' }}>
                  <SearchIcon className="w-7 h-7" style={{ color: 'rgba(28,26,23,0.2)' }} />
                </div>
                <p className="font-medium text-sm" style={{ color: 'rgba(28,26,23,0.4)' }}>
                  {searchQuery ? `No results for "${searchQuery}"` : 'No centers available'}
                </p>
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')}
                    className="mt-4 px-4 py-2 rounded-xl text-sm font-semibold"
                    style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}>
                    Clear Search
                  </button>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default SearchScreen;
