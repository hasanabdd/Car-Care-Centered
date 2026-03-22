import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Bell, Calendar, Star, Zap, Trash2, CheckCircle2 } from 'lucide-react';
import Layout from '../../../components/Layout';
import { useAuth } from '../../../contexts/AuthContext';
import { collection, query, where, deleteDoc, doc, updateDoc, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { formatDistanceToNow } from 'date-fns';

const NOTIF_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string; border: string }> = {
  booking: { icon: Calendar, color: '#8B7355', bg: 'rgba(139,115,85,0.1)', border: 'rgba(139,115,85,0.2)' },
  promo:   { icon: Zap,      color: '#C4A446', bg: 'rgba(196,164,70,0.1)', border: 'rgba(196,164,70,0.2)' },
  points:  { icon: Star,     color: '#6B8B5E', bg: 'rgba(107,139,94,0.1)', border: 'rgba(107,139,94,0.2)' },
};

const Notifications = () => {
  const navigate = useNavigate();
  const { user, isDemoMode } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (isDemoMode) {
        setNotifications([
          { id: '1', title: 'Booking Confirmed', desc: 'Your appointment at Royal Car Wash is confirmed for tomorrow at 10:00 AM.', time: '2 hours ago', type: 'booking', unread: true },
          { id: '2', title: 'Special Offer!', desc: 'Get 20% off on your next interior detailing. Valid for 48 hours.', time: '5 hours ago', type: 'promo', unread: true },
          { id: '3', title: 'Points Earned', desc: 'You earned 150 points from your last visit to AutoGloss.', time: '1 day ago', type: 'points', unread: false },
        ]);
        setLoading(false);
        return;
      }
      if (!user) return;
      const q = query(collection(db, 'notifications'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetched = snapshot.docs.map(d => {
          const data = d.data();
          return { id: d.id, ...data, time: data.createdAt ? formatDistanceToNow(data.createdAt.toDate(), { addSuffix: true }) : 'Just now' };
        });
        setNotifications(fetched);
        setLoading(false);
      }, (error) => { console.error('Error fetching notifications:', error); setLoading(false); });
      return unsubscribe;
    };
    let unsubFn: (() => void) | undefined;
    fetchNotifications().then(fn => { unsubFn = fn; });
    return () => { unsubFn?.(); };
  }, [user, isDemoMode]);

  const markAllRead = async () => {
    if (isDemoMode) { setNotifications(notifications.map(n => ({ ...n, unread: false }))); return; }
    if (!user) return;
    try {
      const unreadNotifs = notifications.filter(n => n.unread);
      await Promise.all(unreadNotifs.map(n => updateDoc(doc(db, 'notifications', n.id), { unread: false })));
      setNotifications(notifications.map(n => ({ ...n, unread: false })));
    } catch (error) { console.error('Error marking as read:', error); }
  };

  const deleteNotification = async (id: string) => {
    if (isDemoMode) { setNotifications(notifications.filter(n => n.id !== id)); return; }
    try {
      await deleteDoc(doc(db, 'notifications', id));
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (error) { console.error('Error deleting notification:', error); }
  };

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <Layout>
      <div className="pb-8">

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(196,164,70,0.1), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-3">
                <motion.button onClick={() => navigate(-1)}
                  className="w-10 h-10 rounded-2xl flex items-center justify-center warm-card"
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
                </motion.button>
                <div>
                  <h1 className="font-display text-2xl font-light"
                    style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
                    Notifications
                  </h1>
                  {unreadCount > 0 && (
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(28,26,23,0.45)' }}>{unreadCount} unread</p>
                  )}
                </div>
              </div>
              {unreadCount > 0 && (
                <motion.button onClick={markAllRead}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                  style={{ background: 'rgba(139,115,85,0.1)', border: '1px solid rgba(139,115,85,0.2)', color: '#8B7355' }}
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  <CheckCircle2 className="w-3 h-3" /> Mark all read
                </motion.button>
              )}
            </div>
          </motion.div>
        </div>

        {/* ── Notification list ──────────────────────────────── */}
        <div className="px-5 space-y-3 mt-2">
          {loading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="h-20 rounded-3xl shimmer" />
            ))
          ) : notifications.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {notifications.map((notif, index) => {
                const cfg = NOTIF_CONFIG[notif.type] || NOTIF_CONFIG['booking'];
                const Icon = cfg.icon;
                return (
                  <motion.div
                    key={notif.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -30, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                    className="relative group rounded-3xl overflow-hidden"
                    style={{
                      background: notif.unread ? 'rgba(139,115,85,0.06)' : '#F5F1EB',
                      border: notif.unread ? '1px solid rgba(139,115,85,0.18)' : '1px solid rgba(28,26,23,0.09)',
                    }}
                  >
                    {/* Unread indicator stripe */}
                    {notif.unread && (
                      <div className="absolute left-0 top-0 bottom-0 w-0.5 rounded-full"
                        style={{ background: '#8B7355' }} />
                    )}

                    <div className="flex gap-4 p-4">
                      {/* Icon */}
                      <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                        style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                        <Icon className="w-5 h-5" style={{ color: cfg.color }} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 pr-8">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-semibold text-sm leading-tight" style={{ color: '#1C1A17' }}>{notif.title}</h3>
                          <span className="text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap flex-shrink-0"
                            style={{ color: 'rgba(28,26,23,0.3)' }}>{notif.time}</span>
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: 'rgba(28,26,23,0.5)' }}>{notif.desc}</p>
                      </div>
                    </div>

                    {/* Delete button */}
                    <motion.button
                      onClick={() => deleteNotification(notif.id)}
                      className="absolute top-3.5 right-3.5 w-7 h-7 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                      style={{ background: 'rgba(196,92,58,0.1)', border: '1px solid rgba(196,92,58,0.2)' }}
                      whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                      <Trash2 className="w-3 h-3" style={{ color: '#C45C3A' }} />
                    </motion.button>

                    {/* Unread dot */}
                    {notif.unread && (
                      <div className="absolute top-3.5 right-3.5 w-2.5 h-2.5 rounded-full group-hover:hidden"
                        style={{ background: '#8B7355', boxShadow: '0 0 6px rgba(139,115,85,0.4)' }} />
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 rounded-[40px]"
              style={{ border: '1px dashed rgba(28,26,23,0.12)', background: 'rgba(28,26,23,0.02)' }}>
              <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                style={{ background: 'rgba(139,115,85,0.08)' }}>
                <Bell className="w-10 h-10" style={{ color: 'rgba(28,26,23,0.15)' }} />
              </div>
              <p className="font-semibold text-sm" style={{ color: 'rgba(28,26,23,0.3)' }}>No notifications yet</p>
            </motion.div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Notifications;
