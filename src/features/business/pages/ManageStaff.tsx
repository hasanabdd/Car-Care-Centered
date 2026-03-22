import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Plus, Trash2, Edit2, Star, User, ShieldCheck } from 'lucide-react';
import Layout from '../../../components/Layout';
import { useAuth } from '../../../contexts/AuthContext';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Employee } from '../../../types';
import { sanitizeText, maxLength, required } from '../../../lib/validation';
import { checkRateLimit } from '../../../lib/rateLimiter';

const ROLE_COLORS: Record<string, { color: string; bg: string }> = {
  default: { color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
};

const getRoleStyle = (role: string) => {
  const lower = role.toLowerCase();
  if (lower.includes('detail')) return { color: '#a78bfa', bg: 'rgba(167,139,250,0.12)' };
  if (lower.includes('ceramic') || lower.includes('coat')) return { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' };
  if (lower.includes('polish') || lower.includes('paint')) return { color: '#34d399', bg: 'rgba(52,211,153,0.12)' };
  if (lower.includes('interior')) return { color: '#f87171', bg: 'rgba(248,113,113,0.12)' };
  return ROLE_COLORS.default;
};

const ManageStaff = () => {
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const [staff, setStaff] = useState<Employee[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState({ name: '', role: '' });
  const [adding, setAdding] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [roleFocused, setRoleFocused] = useState(false);

  useEffect(() => {
    const fetchStaff = async () => {
      if (isDemoMode) {
        setStaff([
          { id: '1', centerId: 'demo', name: 'Ahmad K.', role: 'Master Detailer', rating: 4.9, image: 'https://i.pravatar.cc/150?u=ahmad' },
          { id: '2', centerId: 'demo', name: 'Samer J.', role: 'Paint Specialist', rating: 4.8, image: 'https://i.pravatar.cc/150?u=samer' },
          { id: '3', centerId: 'demo', name: 'Omar R.', role: 'Interior Expert', rating: 5.0, image: 'https://i.pravatar.cc/150?u=omar' },
        ]);
        setInitialLoading(false);
        return;
      }
      if (!user) return;
      try {
        const staffSnap = await getDocs(collection(db, 'centers', user.uid, 'staff'));
        setStaff(staffSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Employee[]);
      } catch (error) { console.error('Error fetching staff:', error); }
      finally { setInitialLoading(false); }
    };
    fetchStaff();
  }, [user, isDemoMode]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDemoMode && profile?.role !== 'business_owner' && profile?.role !== 'admin') { alert('Unauthorized action.'); return; }
    const nameErr = required(newMember.name, 'Name') || maxLength(newMember.name, 100, 'Name');
    const roleErr = required(newMember.role, 'Role') || maxLength(newMember.role, 100, 'Role');
    if (nameErr || roleErr) { alert(nameErr || roleErr); return; }
    if (!isDemoMode && user) {
      const rlErr = checkRateLimit('staffAdd', user.uid);
      if (rlErr) { alert(rlErr); return; }
    }
    const safeName = sanitizeText(newMember.name).slice(0, 100);
    const safeRole = sanitizeText(newMember.role).slice(0, 100);
    setAdding(true);
    if (isDemoMode) {
      const id = Math.random().toString(36).substr(2, 9);
      setStaff(prev => [...prev, { name: safeName, role: safeRole, id, centerId: 'demo', rating: 5.0, image: `https://i.pravatar.cc/150?u=${id}` }]);
      setShowAddModal(false); setNewMember({ name: '', role: '' }); setAdding(false); return;
    }
    if (!user) return;
    try {
      const staffData = { centerId: user.uid, name: safeName, role: safeRole, rating: 5.0, image: `https://i.pravatar.cc/150?u=${Math.random().toString(36).substr(2, 9)}` };
      const docRef = await addDoc(collection(db, 'centers', user.uid, 'staff'), staffData);
      setStaff(prev => [...prev, { id: docRef.id, ...staffData } as Employee]);
      setShowAddModal(false); setNewMember({ name: '', role: '' });
    } catch (error) { console.error('Error adding staff:', error); alert('Failed to add staff member.'); }
    finally { setAdding(false); }
  };

  const handleDelete = async (id: string) => {
    if (!isDemoMode && profile?.role !== 'business_owner' && profile?.role !== 'admin') { alert('Unauthorized action.'); return; }
    if (!window.confirm('Remove this staff member?')) return;
    if (isDemoMode) { setStaff(staff.filter(s => s.id !== id)); return; }
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'centers', user.uid, 'staff', id));
      setStaff(staff.filter(s => s.id !== id));
    } catch (error) { console.error('Error deleting staff:', error); alert('Failed to delete staff member.'); }
  };

  return (
    <Layout>
      <div className="pb-8">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6">
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(135deg, rgba(96,165,250,0.12) 0%, rgba(139,92,246,0.07) 50%, transparent 100%)' }} />
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(96,165,250,0.15), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10 flex items-center justify-between" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-3">
              <motion.button onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <ChevronLeft className="w-5 h-5 text-white" />
              </motion.button>
              <div>
                <h1 className="font-display text-2xl font-black text-white">Manage Staff</h1>
                <p className="text-white/30 text-xs">{staff.length} members</p>
              </div>
            </div>
            <motion.button onClick={() => setShowAddModal(true)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', boxShadow: '0 4px 16px rgba(59,130,246,0.35)' }}
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
              <Plus className="w-5 h-5 text-white" />
            </motion.button>
          </motion.div>
        </div>

        <div className="px-5 space-y-3">
          {initialLoading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="h-24 rounded-3xl animate-pulse"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }} />
            ))
          ) : (
            <AnimatePresence mode="popLayout">
              {staff.map((member, index) => {
                const rs = getRoleStyle(member.role);
                return (
                  <motion.div key={member.id} layout
                    initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-4 p-4 rounded-3xl"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>

                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden"
                        style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
                        <img src={member.image} alt={member.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="absolute -bottom-1 -right-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg"
                        style={{ background: 'rgba(10,10,18,0.95)', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
                        <span className="text-[9px] font-black text-white">{member.rating}</span>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white text-sm truncate mb-1">{member.name}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider"
                        style={{ background: rs.bg, color: rs.color }}>
                        {member.role}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1.5">
                      <motion.button
                        className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.09)' }}
                        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Edit2 className="w-3.5 h-3.5 text-white/40" />
                      </motion.button>
                      <motion.button onClick={() => handleDelete(member.id)}
                        className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}
                        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                        <Trash2 className="w-3.5 h-3.5" style={{ color: '#f87171' }} />
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}

          {!initialLoading && staff.length === 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 rounded-[40px]"
              style={{ border: '1px dashed rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
              <User className="w-12 h-12 mb-4 text-white/40" />
              <p className="text-white/30 font-semibold text-sm mb-3">No staff members yet</p>
              <motion.button onClick={() => setShowAddModal(true)}
                className="px-5 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.25)', color: '#60a5fa' }}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                Add First Member
              </motion.button>
            </motion.div>
          )}
        </div>
      </div>

      {/* Add Staff Modal */}
      <AnimatePresence>
        {showAddModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }} />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[36px] p-6"
              style={{ background: 'rgba(10,10,18,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(24px)' }}>
              <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: 'rgba(255,255,255,0.15)' }} />
              <h2 className="font-display text-xl font-black text-white mb-5">Add Staff Member</h2>
              <form onSubmit={handleAddStaff} className="space-y-3">
                {[
                  { label: 'Full Name', key: 'name', Icon: User, ph: 'e.g. Ahmad Khalil', focused: nameFocused, setFocused: setNameFocused },
                  { label: 'Role', key: 'role', Icon: ShieldCheck, ph: 'e.g. Master Detailer', focused: roleFocused, setFocused: setRoleFocused },
                ].map(({ label, key, Icon, ph, focused, setFocused }) => (
                  <div key={key} className="space-y-1">
                    <label className="text-white/25 text-[10px] font-bold uppercase tracking-widest ml-1">{label}</label>
                    <div className="relative">
                      <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors"
                        style={{ color: focused ? '#60a5fa' : 'rgba(255,255,255,0.25)' }} />
                      <input type="text" placeholder={ph} value={(newMember as any)[key]}
                        onChange={e => setNewMember({ ...newMember, [key]: e.target.value })}
                        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} required
                        className="w-full py-3.5 pl-11 pr-4 rounded-2xl text-white placeholder-white/20 text-sm outline-none transition-all"
                        style={{
                          background: 'rgba(255,255,255,0.06)',
                          border: focused ? '1px solid rgba(59,130,246,0.5)' : '1px solid rgba(255,255,255,0.1)',
                          boxShadow: focused ? '0 0 0 3px rgba(59,130,246,0.1)' : 'none',
                        }} />
                    </div>
                  </div>
                ))}
                <motion.button type="submit" disabled={adding}
                  className="w-full py-4 rounded-2xl font-bold text-white disabled:opacity-50 mt-1"
                  style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', boxShadow: '0 4px 20px rgba(59,130,246,0.3)' }}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  {adding ? 'Adding…' : 'Add Member'}
                </motion.button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default ManageStaff;
