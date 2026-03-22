import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Send, Phone, Info } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { sanitizeText, maxLength } from '../../../lib/validation';
import { checkRateLimit } from '../../../lib/rateLimiter';

interface Message {
  id: string;
  text: string;
  senderId: string;
  timestamp: any;
}

const ChatRoom = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatInfo, setChatInfo] = useState<any>(null);
  const [focused, setFocused] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id || !user) return;
    const fetchChatInfo = async () => {
      const chatDoc = await getDoc(doc(db, 'chats', id));
      if (chatDoc.exists()) {
        setChatInfo(chatDoc.data());
        await updateDoc(doc(db, 'chats', id), { unreadCount: 0 }).catch(() => {});
      }
    };
    fetchChatInfo();
    const q = query(collection(db, 'chats', id, 'messages'), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => { msgs.push({ id: doc.id, ...doc.data() } as Message); });
      setMessages(msgs);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    });
    return () => unsubscribe();
  }, [id, user]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !id || !user) return;
    const rlErr = checkRateLimit('chatMessage', user.uid);
    if (rlErr) { alert(rlErr); return; }
    const lenErr = maxLength(newMessage, 1000, 'Message');
    if (lenErr) { alert(lenErr); return; }
    const messageText = sanitizeText(newMessage).slice(0, 1000);
    if (!messageText) return;
    setNewMessage('');
    try {
      await addDoc(collection(db, 'chats', id, 'messages'), { text: messageText, senderId: user.uid, timestamp: serverTimestamp() });
      await updateDoc(doc(db, 'chats', id), { lastMessage: messageText, lastMessageTime: serverTimestamp(), unreadCount: 1 });
    } catch (error) { console.error('Error sending message:', error); }
  };

  const isBusiness = profile?.role === 'business_owner' || profile?.role === 'admin';
  const displayName = chatInfo ? (isBusiness ? chatInfo.customerName : chatInfo.centerName) : 'Loading...';
  const initial = (displayName || '?').charAt(0).toUpperCase();

  return (
    <div className="h-screen flex flex-col" style={{ background: '#F0EBE1' }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-4 flex-shrink-0"
        style={{ background: 'rgba(240,235,225,0.97)', borderBottom: '1px solid rgba(28,26,23,0.08)', backdropFilter: 'blur(20px)' }}>
        <motion.button onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 warm-card"
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
        </motion.button>

        {/* Avatar + name */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-base flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #8B7355, #6B7355)', color: '#F5F1EB' }}>
            {initial}
          </div>
          <div className="min-w-0">
            <h1 className="font-semibold text-sm truncate" style={{ color: '#1C1A17' }}>{displayName}</h1>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#6B8B5E' }} />
              <span className="text-[11px]" style={{ color: 'rgba(28,26,23,0.35)' }}>Online</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          {[Phone, Info].map((Icon, i) => (
            <motion.button key={i}
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(28,26,23,0.05)', border: '1px solid rgba(28,26,23,0.09)' }}
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
              <Icon className="w-4 h-4" style={{ color: 'rgba(28,26,23,0.35)' }} />
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── Messages area ──────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
        style={{ scrollbarWidth: 'none' }}>
        {messages.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
              style={{ background: 'rgba(139,115,85,0.08)' }}>
              <span className="text-2xl">💬</span>
            </div>
            <p className="text-sm font-medium" style={{ color: 'rgba(28,26,23,0.3)' }}>Start the conversation</p>
          </motion.div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, index) => {
            const isMe = msg.senderId === user?.uid;
            const showAvatar = !isMe && (index === 0 || messages[index - 1].senderId !== msg.senderId);
            const timeStr = msg.timestamp ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'} items-end gap-2`}
              >
                {/* Sender avatar */}
                {!isMe && (
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs ${showAvatar ? 'opacity-100' : 'opacity-0'}`}
                    style={{ background: 'linear-gradient(135deg, #8B7355, #6B7355)', color: '#F5F1EB' }}>
                    {initial}
                  </div>
                )}

                {/* Bubble */}
                <div className="max-w-[75%]">
                  <div className="px-4 py-3 rounded-2xl"
                    style={isMe ? {
                      background: '#1C1A17',
                      borderBottomRightRadius: '6px',
                      boxShadow: '0 4px 16px rgba(28,26,23,0.15)',
                    } : {
                      background: '#F5F1EB',
                      border: '1px solid rgba(28,26,23,0.09)',
                      borderBottomLeftRadius: '6px',
                    }}>
                    <p className="text-sm leading-relaxed" style={{ color: isMe ? '#F5F1EB' : '#1C1A17' }}>{msg.text}</p>
                    {timeStr && (
                      <p className="text-[10px] mt-1 text-right"
                        style={{ color: isMe ? 'rgba(245,241,235,0.45)' : 'rgba(28,26,23,0.3)' }}>
                        {timeStr}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* ── Input area ─────────────────────────────────────── */}
      <div className="px-4 py-3 flex-shrink-0"
        style={{ background: 'rgba(240,235,225,0.97)', borderTop: '1px solid rgba(28,26,23,0.08)' }}>
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <div className="flex-1 relative">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className="w-full py-3.5 px-4 rounded-2xl text-sm outline-none transition-all"
              style={{
                background: '#F5F1EB',
                border: focused ? '1px solid rgba(139,115,85,0.5)' : '1px solid rgba(28,26,23,0.1)',
                boxShadow: focused ? '0 0 0 3px rgba(139,115,85,0.08)' : 'none',
                color: '#1C1A17',
              }}
            />
          </div>

          <motion.button
            type="submit"
            disabled={!newMessage.trim()}
            className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 disabled:opacity-40 transition-all"
            style={{ background: '#1C1A17', boxShadow: newMessage.trim() ? '0 4px 16px rgba(28,26,23,0.2)' : 'none' }}
            whileHover={{ scale: newMessage.trim() ? 1.06 : 1 }}
            whileTap={{ scale: newMessage.trim() ? 0.94 : 1 }}>
            <Send className="w-5 h-5" style={{ color: '#F5F1EB' }} />
          </motion.button>
        </form>
      </div>
    </div>
  );
};

export default ChatRoom;
