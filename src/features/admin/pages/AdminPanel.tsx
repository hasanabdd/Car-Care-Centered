import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { BusinessApplication, CarCenter } from '../../../types';
import Layout from '../../../components/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, XCircle, Clock, Building2, Phone, MapPin, User, Mail,
  ShieldCheck, ChevronRight, Search, AlertCircle, Crown, RefreshCw,
  Trash2, Shield, Star
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { CenterImage } from '../../../components/ui/CenterImage';

const TABS = [
  { key: 'applications', label: 'Applications', gradient: 'linear-gradient(135deg,#8b5cf6,#6d28d9)' },
  { key: 'centers',      label: 'Centers',      gradient: 'linear-gradient(135deg,#3b82f6,#06b6d4)' },
] as const;

const AdminPanel = () => {
  const { profile, loading: authLoading, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const [applications, setApplications] = useState<BusinessApplication[]>([]);
  const [centers, setCenters] = useState<CarCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [centersLoading, setCentersLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'applications' | 'centers'>('applications');
  const [searchQuery, setSearchQuery] = useState('');
  const [permissionError, setPermissionError] = useState(false);
  const [isDeduplicating, setIsDeduplicating] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    if (!authLoading && profile?.role !== 'admin') {
      navigate('/');
      return;
    }

    const fetchApplications = async () => {
      if (isDemoMode) {
        setApplications([
          {
            id: 'app-1',
            ownerId: 'user-1',
            ownerName: 'Ahmad K.',
            email: 'ahmad@example.com',
            centerName: 'Speedy Wash',
            phone: '+962 79 111 2222',
            address: 'Abdoun, Amman',
            city: 'Amman',
            services: 'Wash, Polishing',
            description: 'Full exterior and interior wash.',
            openingHours: {
              monday: { open: '09:00', close: '21:00' }, tuesday: { open: '09:00', close: '21:00' },
              wednesday: { open: '09:00', close: '21:00' }, thursday: { open: '09:00', close: '21:00' },
              friday: { open: '09:00', close: '21:00' }, saturday: { open: '09:00', close: '21:00' },
              sunday: { open: '09:00', close: '21:00' },
            },
            status: 'pending',
            createdAt: Timestamp.now(),
          }
        ]);
        setLoading(false);
        return;
      }
      try {
        const appsSnap = await getDocs(query(collection(db, 'business_applications'), where('status', '==', 'pending')));
        setApplications(appsSnap.docs.map(d => ({ id: d.id, ...d.data() } as BusinessApplication)));
        setPermissionError(false);
      } catch (error: any) {
        console.error('Error fetching applications:', error);
        if (error.code === 'permission-denied') setPermissionError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [authLoading, profile, navigate, isDemoMode]);

  useEffect(() => {
    if (activeTab === 'centers' && centers.length === 0 && !isDemoMode && !authLoading && profile?.role === 'admin') {
      const fetchCenters = async () => {
        setCentersLoading(true);
        try {
          const snap = await getDocs(collection(db, 'centers'));
          setCenters(snap.docs.map(d => ({ id: d.id, ...d.data() } as CarCenter)));
        } catch (error) { console.error('Error fetching centers:', error); }
        finally { setCentersLoading(false); }
      };
      fetchCenters();
    } else if (activeTab === 'centers' && isDemoMode && centers.length === 0) {
      setCenters([{
        id: 'center-1', name: 'AutoGloss Detailing', city: 'Amman', area: 'Abdoun',
        rating: 4.9, reviewCount: 120, startingPrice: 20,
        images: ['https://picsum.photos/seed/carcare/800/600'],
        isActive: true, createdAt: Timestamp.now(), category: 'Detailing',
      } as CarCenter]);
    }
  }, [activeTab, centers.length, isDemoMode, authLoading, profile]);

  const handleApprove = async (app: BusinessApplication) => {
    if (isDemoMode) { setApplications(prev => prev.filter(a => a.id !== app.id)); alert('Demo: Application approved!'); return; }
    try {
      await updateDoc(doc(db, 'business_applications', app.id), { status: 'approved' });
      await updateDoc(doc(db, 'users', app.ownerId), { role: 'business_owner' });
      const centerRef = doc(db, 'centers', app.ownerId);
      const centerData: CarCenter = {
        id: app.ownerId, ownerId: app.ownerId, name: app.centerName, description: app.description,
        city: app.city, area: app.address, address: app.address, phone: app.phone, whatsapp: app.phone,
        rating: 5.0, reviewCount: 0, startingPrice: 0,
        images: ['https://picsum.photos/seed/carcare/800/600'],
        isActive: true, createdAt: Timestamp.now(),
        category: app.services.split(',')[0]?.trim() || 'Wash',
        openingHours: app.openingHours,
      };
      await setDoc(centerRef, centerData);
      setApplications(prev => prev.filter(a => a.id !== app.id));
      setCenters(prev => [...prev, centerData]);
      alert('Application approved and center created!');
    } catch (error) { console.error('Approval failed:', error); alert('Failed to approve application.'); }
  };

  const handleReject = async (appId: string) => {
    if (isDemoMode) { setApplications(prev => prev.filter(a => a.id !== appId)); alert('Demo: Application rejected!'); return; }
    try {
      await updateDoc(doc(db, 'business_applications', appId), { status: 'rejected' });
      setApplications(prev => prev.filter(a => a.id !== appId));
      alert('Application rejected.');
    } catch (error) { console.error('Rejection failed:', error); alert('Failed to reject application.'); }
  };

  const handleToggleVerify = async (centerId: string, currentStatus: boolean) => {
    if (isDemoMode) { setCenters(prev => prev.map(c => c.id === centerId ? { ...c, isActive: !currentStatus } : c)); return; }
    try {
      await updateDoc(doc(db, 'centers', centerId), { isActive: !currentStatus });
      setCenters(prev => prev.map(c => c.id === centerId ? { ...c, isActive: !currentStatus } : c));
    } catch (error) { console.error('Toggle verify failed:', error); }
  };

  const handleToggleFeatured = async (centerId: string, currentFeatured: boolean) => {
    if (isDemoMode) { setCenters(prev => prev.map(c => c.id === centerId ? { ...c, isFeatured: !currentFeatured } : c)); return; }
    try {
      await updateDoc(doc(db, 'centers', centerId), { isFeatured: !currentFeatured });
      setCenters(prev => prev.map(c => c.id === centerId ? { ...c, isFeatured: !currentFeatured } : c));
    } catch (error) { console.error('Toggle featured failed:', error); }
  };

  const handleRefresh = async () => {
    setCentersLoading(true);
    try {
      const snap = await getDocs(collection(db, 'centers'));
      setCenters(snap.docs.map(d => ({ id: d.id, ...d.data() } as CarCenter)));
    } catch (error) { console.error('Refresh failed:', error); }
    finally { setCentersLoading(false); }
  };

  const handleDeduplicate = async () => {
    if (isDemoMode) { alert('Deduplication is not available in Demo Mode.'); return; }
    setIsDeduplicating(true);
    try {
      const { writeBatch, doc: fbDoc, collection: fbCol, getDocs: fbGetDocs } = await import('firebase/firestore');
      const centersSnap = await fbGetDocs(fbCol(db, 'centers'));
      const allCenters = centersSnap.docs.map(d => ({ id: d.id, ...d.data() } as CarCenter));
      if (allCenters.length === 0) { alert('No centers found in database to scan.'); setIsDeduplicating(false); return; }
      const seen = new Map<string, CarCenter>();
      const toDelete: string[] = [];
      allCenters.forEach(center => {
        const name = (center.name || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();
        const city = (center.city || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();
        const key = `${name}|${city}`;
        if (seen.has(key)) {
          const existing = seen.get(key)!;
          const curScore = (center.rating ? 100 : 0) + (center.images?.length || 0) + (center.isActive ? 50 : 0);
          const exScore = (existing.rating ? 100 : 0) + (existing.images?.length || 0) + (existing.isActive ? 50 : 0);
          if (curScore > exScore) { toDelete.push(existing.id); seen.set(key, center); }
          else { toDelete.push(center.id); }
        } else { seen.set(key, center); }
      });
      if (toDelete.length === 0) { alert(`Scanned ${allCenters.length} centers. No duplicates found.`); setIsDeduplicating(false); return; }
      if (!window.confirm(`Found ${toDelete.length} duplicates out of ${allCenters.length} total. Permanently delete them?`)) { setIsDeduplicating(false); return; }
      let deletedCount = 0;
      for (let i = 0; i < toDelete.length; i += 500) {
        const batch = writeBatch(db);
        toDelete.slice(i, i + 500).forEach(id => batch.delete(fbDoc(db, 'centers', id)));
        await batch.commit();
        deletedCount += Math.min(500, toDelete.length - i);
      }
      const finalSnap = await fbGetDocs(fbCol(db, 'centers'));
      const finalData = finalSnap.docs.map(d => ({ id: d.id, ...d.data() } as CarCenter));
      setCenters(finalData);
      alert(`Success! Removed ${deletedCount} duplicates. Remaining: ${finalData.length}`);
    } catch (error: any) {
      console.error('Deduplication failed:', error);
      alert(`Error: ${error.message || 'Failed to clean database'}`);
    } finally { setIsDeduplicating(false); }
  };

  const filteredCenters = React.useMemo(
    () => centers.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.city.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [centers, searchQuery]
  );

  if (loading || authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 rounded-full animate-spin"
            style={{ border: '3px solid rgba(139,92,246,0.2)', borderTopColor: '#8b5cf6' }} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="pb-10">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6">
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.14) 0%, rgba(59,130,246,0.08) 50%, transparent 100%)' }} />
          <div className="absolute top-0 right-0 w-48 h-48 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.18), transparent)', filter: 'blur(50px)' }} />
          <motion.div className="relative z-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-start justify-between mb-1">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg,rgba(139,92,246,0.3),rgba(59,130,246,0.25))', border: '1px solid rgba(139,92,246,0.4)' }}>
                    <Shield className="w-4 h-4" style={{ color: '#a78bfa' }} />
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest"
                    style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.25)' }}>
                    Admin
                  </span>
                </div>
                <h1 className="font-display text-2xl font-black text-white">Admin Panel</h1>
                <p className="text-white/30 text-xs mt-0.5">Manage applications & platform</p>
              </div>

              {!isDemoMode && (
                <div className="flex items-center gap-2 mt-1">
                  <motion.button onClick={handleRefresh} disabled={centersLoading}
                    className="w-9 h-9 rounded-xl flex items-center justify-center disabled:opacity-50"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.09)' }}
                    whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
                    <RefreshCw className={`w-4 h-4 text-white/50 ${centersLoading ? 'animate-spin' : ''}`} />
                  </motion.button>
                  <motion.button onClick={handleDeduplicate} disabled={isDeduplicating}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold disabled:opacity-50"
                    style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                    {isDeduplicating
                      ? <><div className="w-3 h-3 rounded-full animate-spin" style={{ border: '2px solid rgba(248,113,113,0.3)', borderTopColor: '#f87171' }} />Cleaning…</>
                      : <><Trash2 className="w-3 h-3" />Remove Dupes</>
                    }
                  </motion.button>
                </div>
              )}
            </div>

            {/* Tab switcher */}
            <div className="flex gap-2 mt-5 p-1 rounded-2xl"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
              {TABS.map(tab => (
                <motion.button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-colors relative overflow-hidden"
                  style={{ color: activeTab === tab.key ? '#fff' : 'rgba(255,255,255,0.3)' }}>
                  {activeTab === tab.key && (
                    <motion.div layoutId="adminTabBg" className="absolute inset-0 rounded-xl"
                      style={{ background: tab.gradient }}
                      transition={{ type: 'spring', damping: 26, stiffness: 320 }} />
                  )}
                  <span className="relative z-10">
                    {tab.label}
                    {tab.key === 'applications' && applications.length > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px]"
                        style={{ background: 'rgba(255,255,255,0.2)' }}>
                        {applications.length}
                      </span>
                    )}
                    {tab.key === 'centers' && centers.length > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px]"
                        style={{ background: 'rgba(255,255,255,0.2)' }}>
                        {centers.length}
                      </span>
                    )}
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="px-5">
          {/* Permission error */}
          {permissionError ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl p-6 text-center"
              style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: 'rgba(239,68,68,0.12)' }}>
                <AlertCircle className="w-7 h-7" style={{ color: '#f87171' }} />
              </div>
              <h2 className="font-bold text-white text-base mb-2">Database Permissions Required</h2>
              <p className="text-white/40 text-xs leading-relaxed mb-4 max-w-sm mx-auto">
                Your account has the 'admin' role, but Firestore rules are blocking access. Update your rules to allow admin access.
              </p>
              <div className="p-4 rounded-2xl text-left font-mono text-[10px] overflow-x-auto text-left"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }}>
                <pre>{`match /business_applications/{doc} {\n  allow read, write: if request.auth != null &&\n    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';\n}`}</pre>
              </div>
            </motion.div>
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === 'applications' ? (
                <motion.div key="apps" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}>
                  {applications.length === 0 ? (
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center justify-center py-20 rounded-[40px]"
                      style={{ border: '1px dashed rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
                      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                        style={{ background: 'rgba(139,92,246,0.1)' }}>
                        <CheckCircle2 className="w-8 h-8" style={{ color: 'rgba(167,139,250,0.5)' }} />
                      </div>
                      <p className="text-white/35 font-semibold text-sm">No pending applications</p>
                    </motion.div>
                  ) : (
                    <div className="space-y-4">
                      {applications.map((app, idx) => (
                        <motion.div key={app.id} layout
                          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: idx * 0.06 }}
                          className="rounded-3xl p-5"
                          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>

                          {/* App header */}
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                              style={{ background: 'linear-gradient(135deg,rgba(139,92,246,0.2),rgba(59,130,246,0.15))', border: '1px solid rgba(139,92,246,0.3)' }}>
                              <Building2 className="w-6 h-6" style={{ color: '#a78bfa' }} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-white text-base truncate">{app.centerName}</h3>
                              <p className="text-white/30 text-[11px]">
                                Applied {app.createdAt.toDate().toLocaleDateString()}
                              </p>
                            </div>
                            <span className="px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest flex-shrink-0"
                              style={{ background: 'rgba(251,191,36,0.12)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.25)' }}>
                              Pending
                            </span>
                          </div>

                          {/* Info grid */}
                          <div className="grid grid-cols-2 gap-2 mb-3">
                            {[
                              { Icon: User, text: app.ownerName },
                              { Icon: Phone, text: app.phone },
                              { Icon: Mail, text: app.email },
                              { Icon: MapPin, text: `${app.city}, ${app.address}` },
                            ].map(({ Icon, text }, i) => (
                              <div key={i} className="flex items-center gap-2 py-2 px-3 rounded-xl"
                                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                <Icon className="w-3.5 h-3.5 flex-shrink-0 text-white/30" />
                                <span className="text-[11px] text-white/50 truncate">{text}</span>
                              </div>
                            ))}
                          </div>

                          {/* Services & description */}
                          <div className="p-3 rounded-2xl mb-4"
                            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-white/25 mb-1.5">Services & Description</p>
                            <p className="text-xs font-bold text-white/70 mb-1">{app.services}</p>
                            <p className="text-[11px] text-white/40 leading-relaxed">{app.description}</p>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            <motion.button onClick={() => handleApprove(app)}
                              className="flex-1 py-3 rounded-2xl font-bold text-white text-sm flex items-center justify-center gap-2"
                              style={{ background: 'linear-gradient(135deg,#10b981,#059669)', boxShadow: '0 4px 16px rgba(16,185,129,0.3)' }}
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                              <CheckCircle2 className="w-4 h-4" /> Approve
                            </motion.button>
                            <motion.button onClick={() => handleReject(app.id)}
                              className="flex-1 py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2"
                              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                              <XCircle className="w-4 h-4" /> Reject
                            </motion.button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div key="centers" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                  {/* Search */}
                  <div className="relative mb-4">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                    <input type="text" placeholder="Search centers by name or city…"
                      value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                      onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)}
                      className="w-full py-3.5 pl-11 pr-4 rounded-2xl text-white placeholder-white/20 text-sm outline-none transition-all"
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        border: searchFocused ? '1px solid rgba(59,130,246,0.5)' : '1px solid rgba(255,255,255,0.1)',
                        boxShadow: searchFocused ? '0 0 0 3px rgba(59,130,246,0.1)' : 'none',
                      }} />
                  </div>

                  {centersLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-28 rounded-3xl animate-pulse"
                          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }} />
                      ))}
                    </div>
                  ) : filteredCenters.length > 0 ? (
                    <div className="space-y-3">
                      {filteredCenters.map((center, idx) => (
                        <motion.div key={center.id}
                          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.04 }}
                          className="rounded-3xl p-4"
                          style={{
                            background: center.isFeatured ? 'rgba(251,191,36,0.05)' : 'rgba(255,255,255,0.04)',
                            border: center.isFeatured ? '1px solid rgba(251,191,36,0.25)' : '1px solid rgba(255,255,255,0.08)',
                          }}>
                          <div className="flex items-center gap-3 mb-3">
                              <CenterImage
                                src={center.images?.[0]}
                                alt={center.name}
                                centerId={center.id}
                                centerName={center.name}
                                className="relative w-12 h-12 rounded-2xl overflow-hidden flex-shrink-0"
                              />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h3 className="font-bold text-white text-sm truncate">{center.name}</h3>
                                {center.isFeatured && (
                                  <Crown className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#fbbf24' }} />
                                )}
                              </div>
                              <p className="text-white/35 text-[11px]">{center.city}, {center.area}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                                <span className="text-yellow-400 text-[11px] font-bold">{center.rating?.toFixed(1)}</span>
                                <span className="text-white/25 text-[10px]">({center.reviewCount})</span>
                              </div>
                            </div>
                            <span className="px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest flex-shrink-0"
                              style={center.isActive
                                ? { background: 'rgba(16,185,129,0.12)', color: '#34d399', border: '1px solid rgba(16,185,129,0.25)' }
                                : { background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                              <ShieldCheck className="w-2.5 h-2.5 inline mr-0.5" />
                              {center.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>

                          <div className="flex gap-2">
                            <motion.button onClick={() => handleToggleVerify(center.id, center.isActive)}
                              className="flex-1 py-2.5 rounded-xl text-xs font-bold transition-colors"
                              style={center.isActive
                                ? { background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', color: '#f87171' }
                                : { background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', color: '#34d399' }}
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                              {center.isActive ? 'Deactivate' : 'Verify Center'}
                            </motion.button>
                            <motion.button onClick={() => handleToggleFeatured(center.id, !!center.isFeatured)}
                              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                              style={center.isFeatured
                                ? { background: 'rgba(251,191,36,0.2)', border: '1px solid rgba(251,191,36,0.35)' }
                                : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
                              title={center.isFeatured ? 'Remove Featured' : 'Mark as Featured'}
                              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
                              <Crown className="w-4 h-4" style={{ color: center.isFeatured ? '#fbbf24' : 'rgba(255,255,255,0.25)' }} />
                            </motion.button>
                            <motion.button onClick={() => navigate(`/center/${center.id}`)}
                              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                              style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }}
                              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
                              <ChevronRight className="w-4 h-4" style={{ color: '#60a5fa' }} />
                            </motion.button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center justify-center py-16 rounded-[40px]"
                      style={{ border: '1px dashed rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
                      <Search className="w-10 h-10 mb-3 text-white/15" />
                      <p className="text-white/30 font-semibold text-sm">No centers match your search</p>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default AdminPanel;
