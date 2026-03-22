import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CenterImage } from '../../../components/ui/CenterImage';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, MapPin, Star, Search, Navigation, ArrowRight, X, List } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { CarCenter } from '../../../types';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Warm-toned custom markers with center name label
const createCenterIcon = (name: string, isSelected: boolean) => new L.DivIcon({
  className: '',
  html: `<div style="display:flex;flex-direction:column;align-items:center;gap:5px">
    <div style="width:${isSelected ? '32' : '26'}px;height:${isSelected ? '32' : '26'}px;border-radius:50%;background:${isSelected ? '#C45C3A' : '#8B7355'};border:2px solid rgba(240,235,225,0.7);box-shadow:0 0 0 ${isSelected ? '6' : '4'}px rgba(${isSelected ? '196,92,58' : '139,115,85'},0.2),0 4px ${isSelected ? '16' : '12'}px rgba(${isSelected ? '196,92,58' : '139,115,85'},${isSelected ? '0.4' : '0.35'});display:flex;align-items:center;justify-content:center"><div style="width:${isSelected ? '8' : '6'}px;height:${isSelected ? '8' : '6'}px;border-radius:50%;background:#F5F1EB"></div></div>
    <div style="background:rgba(28,26,23,0.88);backdrop-filter:blur(8px);border-radius:6px;padding:2px 7px;font-size:9px;font-weight:700;color:#F5F1EB;white-space:nowrap;max-width:90px;overflow:hidden;text-overflow:ellipsis;font-family:Syne,sans-serif;letter-spacing:0.02em;box-shadow:0 2px 8px rgba(28,26,23,0.2)">${name}</div>
  </div>`,
  iconSize: [100, 54],
  iconAnchor: [50, 32],
  popupAnchor: [0, -54],
});

const userLocationIcon = new L.DivIcon({
  className: '',
  html: `<div style="width:18px;height:18px;border-radius:50%;background:#8B7355;border:3px solid #F5F1EB;box-shadow:0 0 0 5px rgba(139,115,85,0.2),0 4px 12px rgba(139,115,85,0.3)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const MapController = ({ center }: { center: [number, number] }) => {
  const map = useMap();
  useEffect(() => { map.setView(center, map.getZoom(), { animate: true }); }, [center, map]);
  return null;
};

/** Extract [lat, lng] from any coordinate format Firestore may return */
const getLatLng = (center: CarCenter): [number, number] | null => {
  const c = center.coordinates as any;
  if (c?.latitude != null && c?.longitude != null) return [c.latitude, c.longitude];
  if (c?._lat != null && c?._long != null) return [c._lat, c._long];
  const l = (center as any).location as any;
  if (l?.lat != null && l?.lng != null) return [l.lat, l.lng];
  if (l?.latitude != null && l?.longitude != null) return [l.latitude, l.longitude];
  if (l?._lat != null && l?._long != null) return [l._lat, l._long];
  return null;
};

const calcDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return parseFloat((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))).toFixed(1));
};

const MapScreen = () => {
  const navigate = useNavigate();
  const { isDemoMode } = useAuth();
  const [centers, setCenters] = useState<CarCenter[]>([]);
  const [selectedCenter, setSelectedCenter] = useState<CarCenter | null>(null);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [nearMeMode, setNearMeMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const defaultCenter: [number, number] = [31.9539, 35.9106];
  const [mapCenter, setMapCenter] = useState<[number, number]>(defaultCenter);

  const sortedCenters = nearMeMode && userLocation
    ? [...centers].filter(c => getLatLng(c) !== null).sort((a, b) => {
        const la = getLatLng(a)!; const lb = getLatLng(b)!;
        return calcDistance(userLocation[0], userLocation[1], la[0], la[1])
             - calcDistance(userLocation[0], userLocation[1], lb[0], lb[1]);
      })
    : centers;

  useEffect(() => {
    const fetchCenters = async () => {
      if (isDemoMode) {
        setCenters([
          { id: 'mock-1', name: 'AutoGloss Detailing', description: 'Premium ceramic coating and interior detailing.', city: 'Amman', area: 'Abdoun', rating: 4.9, reviewCount: 128, startingPrice: 25, images: ['https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&q=80&w=800'], isActive: true, createdAt: Timestamp.now(), category: 'Detailing', coordinates: { latitude: 31.9454, longitude: 35.8888 } },
          { id: 'mock-2', name: 'Royal Car Wash', description: 'Fast, efficient, and thorough touchless wash.', city: 'Amman', area: 'Khalda', rating: 4.7, reviewCount: 350, startingPrice: 10, images: ['https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&q=80&w=800'], isActive: true, createdAt: Timestamp.now(), category: 'Wash', coordinates: { latitude: 31.9964, longitude: 35.8458 } },
          { id: 'mock-3', name: 'Elite Shine', description: 'Specialized in luxury car care.', city: 'Amman', area: 'Sweifieh', rating: 4.8, reviewCount: 95, startingPrice: 30, images: ['https://images.unsplash.com/photo-1552930294-6b595f4c2974?auto=format&fit=crop&q=80&w=800'], isActive: true, createdAt: Timestamp.now(), category: 'Polishing', coordinates: { latitude: 31.9544, longitude: 35.8558 } },
        ]);
        setLoading(false);
        return;
      }
      try {
        const q = query(collection(db, 'centers'), where('isActive', '==', true));
        const snapshot = await getDocs(q);
        setCenters(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CarCenter[]);
      } catch (error) { console.error(error); }
      finally { setLoading(false); }
    };
    fetchCenters();
  }, [isDemoMode]);

  const handleMarkerClick = (center: CarCenter) => {
    setSelectedCenter(center);
    const ll = getLatLng(center);
    if (ll) setMapCenter(ll);
  };

  const searchResults = searchQuery.trim().length > 0
    ? centers.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.area && c.area.toLowerCase().includes(searchQuery.toLowerCase()))
      ).slice(0, 5)
    : [];

  const handleSearchSelect = (center: CarCenter) => {
    setSelectedCenter(center);
    const ll = getLatLng(center);
    if (ll) setMapCenter(ll);
    setSearchQuery('');
    setShowDropdown(false);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) { alert('Geolocation is not supported by this browser.'); return; }
    if (nearMeMode) { setNearMeMode(false); setUserLocation(null); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc: [number, number] = [position.coords.latitude, position.coords.longitude];
        setUserLocation(loc); setMapCenter(loc); setNearMeMode(true); setLocating(false);
      },
      (error) => { console.error('Error getting location:', error); alert('Could not get your location. Please enable location services.'); setLocating(false); }
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden relative" style={{ background: '#EAE4D8' }}>

      {/* Warm map tile overrides */}
      <style>{`
        .leaflet-container { background: #EAE4D8 !important; }
        .leaflet-popup-content-wrapper {
          background: rgba(245,241,235,0.97) !important;
          border: 1px solid rgba(28,26,23,0.1) !important;
          border-radius: 16px !important;
          box-shadow: 0 8px 32px rgba(28,26,23,0.12) !important;
          color: #1C1A17 !important;
          padding: 0 !important;
        }
        .leaflet-popup-content { margin: 12px 16px !important; }
        .leaflet-popup-tip { background: rgba(245,241,235,0.97) !important; }
        .leaflet-popup-close-button { color: rgba(28,26,23,0.4) !important; }
        .leaflet-control-zoom { display: none !important; }
      `}</style>

      {/* Map Canvas */}
      <div className="absolute inset-0 z-0">
        <MapContainer center={mapCenter} zoom={13} scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }} zoomControl={false}>
          <TileLayer
            attribution='&copy; <a href="https://carto.com">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          <MapController center={mapCenter} />
          {userLocation && <Marker position={userLocation} icon={userLocationIcon} />}
          {sortedCenters.map(center => {
            const ll = getLatLng(center);
            if (!ll) return null;
            const isSelected = selectedCenter?.id === center.id;
            return (
              <Marker key={center.id}
                position={ll}
                icon={createCenterIcon(center.name, isSelected)}
                eventHandlers={{ click: () => handleMarkerClick(center) }}
              />
            );
          })}
        </MapContainer>
      </div>

      {/* ── Search Header ─────────────────────────────────── */}
      <div className="absolute top-10 left-4 right-4 z-[1000] flex gap-2.5">
        <motion.button onClick={() => navigate(-1)}
          className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(245,241,235,0.95)', border: '1px solid rgba(28,26,23,0.1)', backdropFilter: 'blur(20px)', boxShadow: '0 4px 20px rgba(28,26,23,0.1)' }}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
        </motion.button>

        <motion.div className="flex-1 relative" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Search className="absolute left-4 top-3.5 w-4 h-4 z-10" style={{ color: 'rgba(28,26,23,0.3)' }} />
          <input
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setShowDropdown(true); }}
            onFocus={() => setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
            placeholder="Search centers..."
            className="w-full h-12 rounded-2xl pl-11 pr-4 text-sm font-medium outline-none"
            style={{ background: 'rgba(245,241,235,0.95)', border: '1px solid rgba(28,26,23,0.1)', backdropFilter: 'blur(20px)', color: '#1C1A17', boxShadow: '0 4px 20px rgba(28,26,23,0.1)' }}
          />
          {showDropdown && searchResults.length > 0 && (
            <div className="absolute top-14 left-0 right-0 rounded-2xl overflow-hidden z-50"
              style={{ background: 'rgba(245,241,235,0.97)', border: '1px solid rgba(28,26,23,0.1)', boxShadow: '0 8px 32px rgba(28,26,23,0.12)' }}>
              {searchResults.map(c => (
                <button key={c.id} onMouseDown={() => handleSearchSelect(c)}
                  className="w-full flex items-center gap-3 p-3 text-left transition-colors"
                  style={{ borderBottom: '1px solid rgba(28,26,23,0.06)' }}
                  onMouseOver={e => (e.currentTarget.style.background = 'rgba(139,115,85,0.06)')}
                  onMouseOut={e => (e.currentTarget.style.background = 'transparent')}>
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#8B7355' }} />
                  <div>
                    <p className="text-sm font-semibold" style={{ color: '#1C1A17' }}>{c.name}</p>
                    {c.area && <p className="text-xs" style={{ color: 'rgba(28,26,23,0.4)' }}>{c.area}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* ── Near Me pill ─────────────────────────────────── */}
      <AnimatePresence>
        {nearMeMode && (
          <motion.div initial={{ opacity: 0, scale: 0.8, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8 }}
            className="absolute top-28 left-1/2 -translate-x-1/2 z-[1000] px-4 py-2 rounded-full flex items-center gap-2 text-xs font-bold"
            style={{ background: 'rgba(107,139,94,0.15)', border: '1px solid rgba(107,139,94,0.3)', color: '#6B8B5E', backdropFilter: 'blur(16px)' }}>
            <Navigation className="w-3 h-3" />
            Near Me Active
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── FAB: Locate Me ───────────────────────────────── */}
      <div className="absolute right-4 bottom-44 z-[1000]">
        <motion.button onClick={handleLocateMe}
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={nearMeMode ? {
            background: '#6B8B5E',
            boxShadow: '0 4px 20px rgba(107,139,94,0.35)',
            border: '1px solid rgba(107,139,94,0.3)',
          } : {
            background: 'rgba(245,241,235,0.95)',
            border: '1px solid rgba(28,26,23,0.1)',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 4px 20px rgba(28,26,23,0.1)',
          }}
          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
          {locating
            ? <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
                style={{ borderColor: 'rgba(28,26,23,0.3)', borderTopColor: '#8B7355' }} />
            : <Navigation className="w-5 h-5" style={{ color: nearMeMode ? '#F5F1EB' : '#1C1A17' }} />
          }
        </motion.button>
      </div>

      {/* ── Selected Center Card ──────────────────────────── */}
      <AnimatePresence>
        {selectedCenter && (
          <motion.div
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="absolute bottom-24 left-4 right-4 z-[1000]"
          >
            <div className="rounded-[28px] p-4 flex gap-4 relative overflow-hidden"
              style={{ background: 'rgba(245,241,235,0.98)', border: '1px solid rgba(28,26,23,0.1)', backdropFilter: 'blur(24px)', boxShadow: '0 8px 32px rgba(28,26,23,0.12)' }}>
              {/* Warm accent top border */}
              <div className="absolute top-0 left-0 right-0 h-0.5"
                style={{ background: 'linear-gradient(90deg, #8B7355, #C4A446)' }} />

              {/* Close button */}
              <motion.button onClick={() => setSelectedCenter(null)}
                className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(28,26,23,0.06)', border: '1px solid rgba(28,26,23,0.09)' }}
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                <X className="w-3.5 h-3.5" style={{ color: 'rgba(28,26,23,0.4)' }} />
              </motion.button>

              {/* Image */}
              <CenterImage
                src={selectedCenter.images?.[0]}
                alt={selectedCenter.name}
                centerId={selectedCenter.id}
                centerName={selectedCenter.name}
                className="relative w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0"
              />

              {/* Info */}
              <div className="flex-1 min-w-0 pr-6">
                <h3 className="font-semibold text-sm leading-tight truncate" style={{ color: '#1C1A17' }}>
                  {selectedCenter.name}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3" style={{ fill: '#C4A446', color: '#C4A446' }} />
                    <span className="text-xs font-bold" style={{ color: '#C4A446' }}>{selectedCenter.rating}</span>
                  </div>
                  <div className="flex items-center gap-1" style={{ color: 'rgba(28,26,23,0.35)' }}>
                    <MapPin className="w-3 h-3" />
                    <span className="text-xs">{selectedCenter.area}</span>
                    {userLocation && getLatLng(selectedCenter) && (
                      <span className="ml-1 text-xs font-bold" style={{ color: '#6B8B5E' }}>
                        · {calcDistance(userLocation[0], userLocation[1], getLatLng(selectedCenter)![0], getLatLng(selectedCenter)![1])} km
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm font-semibold" style={{ color: '#8B7355' }}>
                    From JD {selectedCenter.startingPrice}
                  </span>
                  <motion.button onClick={() => navigate(`/center/${selectedCenter.id}`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                    style={{ background: '#1C1A17', color: '#F5F1EB', boxShadow: '0 4px 12px rgba(28,26,23,0.15)' }}
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    View <ArrowRight className="w-3 h-3" />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Bottom CTA ─────────────────────────────────────── */}
      {!selectedCenter && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[1000]">
          <motion.button onClick={() => navigate('/search')}
            className="px-8 py-3.5 rounded-full font-semibold text-sm flex items-center gap-2 whitespace-nowrap"
            style={{ background: 'rgba(245,241,235,0.95)', border: '1px solid rgba(28,26,23,0.1)', backdropFilter: 'blur(20px)', boxShadow: '0 8px 32px rgba(28,26,23,0.1)', color: '#1C1A17' }}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}>
            <List className="w-4 h-4" /> List View
          </motion.button>
        </div>
      )}
    </div>
  );
};

export default MapScreen;
