import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import Layout from '../../../components/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, Search } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

interface ChatSession {
  id: string;
  participants: string[];
  lastMessage: string;
  lastMessageTime: any;
  centerId: string;
  centerName: string;
  customerId: string;
  customerName: string;
  unreadCount: number;
}

const ChatList = () => {
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!user || isDemoMode) { setLoading(false); return; }

    const q = query(collection(db, 'chats'), where('participants', 'array-contains', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatData: ChatSession[] = [];
      snapshot.forEach((doc) => { chatData.push({ id: doc.id, ...doc.data() } as ChatSession); });
      chatData.sort((a, b) => (b.lastMessageTime?.toMillis() || 0) - (a.lastMessageTime?.toMillis() || 0));
      setChats(chatData);
      setLoading(false);
    }, (error) => { console.error('Error loading chats:', error); setLoading(false); });
    return () => unsubscribe();
  }, [user, profile, isDemoMode]);

  const isBusiness = profile?.role === 'business_owner' || profile?.role === 'admin';
  const filtered = chats.filter(chat => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const name = (isBusiness ? chat.customerName : chat.centerName) || '';
    return name.toLowerCase().includes(q) || (chat.lastMessage || '').toLowerCase().includes(q);
  });

  return (
    <Layout>
      <div className="pb-8">

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.12), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-display text-2xl font-light mb-5"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              Messages
            </h1>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 z-10 transition-colors"
                style={{ color: focused ? '#8B7355' : 'rgba(28,26,23,0.3)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages..."
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className="w-full py-3.5 pl-11 pr-4 rounded-2xl text-sm outline-none transition-all"
                style={{
                  background: '#F5F1EB',
                  border: focused ? '1px solid rgba(139,115,85,0.5)' : '1px solid rgba(28,26,23,0.1)',
                  boxShadow: focused ? '0 0 0 3px rgba(139,115,85,0.08)' : 'none',
                  color: '#1C1A17',
                }}
              />
            </div>
          </motion.div>
        </div>

        {/* ── Chat list ──────────────────────────────────────── */}
        <div className="px-5 space-y-3 mt-2">
          {loading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="h-[72px] rounded-3xl shimmer" />
            ))
          ) : filtered.length > 0 ? (
            <AnimatePresence mode="popLayout">
              {filtered.map((chat, index) => {
                const displayName = isBusiness ? chat.customerName : chat.centerName;
                const initial = (displayName || '?').charAt(0).toUpperCase();
                const timeStr = chat.lastMessageTime
                  ? chat.lastMessageTime.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '';
                return (
                  <motion.button
                    key={chat.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => navigate(`/chat/${chat.id}`)}
                    className="w-full flex items-center gap-4 p-4 rounded-3xl text-left transition-all"
                    style={{
                      background: chat.unreadCount > 0 ? 'rgba(139,115,85,0.07)' : '#F5F1EB',
                      border: chat.unreadCount > 0 ? '1px solid rgba(139,115,85,0.2)' : '1px solid rgba(28,26,23,0.09)',
                    }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {/* Avatar */}
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 font-bold text-lg"
                      style={{ background: 'linear-gradient(135deg, #8B7355, #6B7355)', color: '#F5F1EB' }}>
                      {initial}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <h3 className="font-semibold text-sm truncate" style={{ color: '#1C1A17' }}>{displayName}</h3>
                        <span className="text-[10px] whitespace-nowrap flex-shrink-0 font-semibold uppercase tracking-wider"
                          style={{ color: 'rgba(28,26,23,0.3)' }}>{timeStr}</span>
                      </div>
                      <p className="text-xs truncate" style={{ color: 'rgba(28,26,23,0.45)' }}>
                        {chat.lastMessage || 'No messages yet'}
                      </p>
                    </div>

                    {/* Unread badge */}
                    {chat.unreadCount > 0 && (
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0"
                        style={{ background: '#8B7355', color: '#F5F1EB', boxShadow: '0 2px 8px rgba(139,115,85,0.3)' }}>
                        {chat.unreadCount}
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 rounded-[40px]"
              style={{ border: '1px dashed rgba(28,26,23,0.12)', background: 'rgba(28,26,23,0.02)' }}>
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                style={{ background: 'rgba(139,115,85,0.08)' }}>
                <MessageCircle className="w-8 h-8" style={{ color: 'rgba(28,26,23,0.15)' }} />
              </div>
              <h3 className="font-semibold text-sm mb-1" style={{ color: 'rgba(28,26,23,0.35)' }}>No messages yet</h3>
              <p className="text-xs text-center px-8" style={{ color: 'rgba(28,26,23,0.25)' }}>
                When you contact a center, your messages will appear here.
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default ChatList;
