import React from 'react';
import { Instagram, Phone, MessageCircle, Mail } from 'lucide-react';
import { useLocation } from 'react-router-dom';

export default function Footer() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <footer className={`w-full bg-[#1C1A17] text-[#F5F1EB] mt-auto ${isHome ? 'pb-12' : 'pb-20'}`}>
      <div className="max-w-7xl mx-auto px-6 pt-10 pb-8 flex flex-col md:flex-row justify-between gap-8 border-b border-[rgba(245,241,235,0.06)]">

        {/* Brand */}
        <div>
          <h2 className="text-2xl mb-2" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#F5F1EB', letterSpacing: '-0.01em' }}>
            Car Care Centered
          </h2>
          <p className="text-sm font-light leading-relaxed" style={{ color: 'rgba(245,241,235,0.5)', maxWidth: '280px' }}>
            The definitive premium car care booking platform in Amman. Elevating every wash, polish, and detail to an art form.
          </p>
        </div>

        {/* Connect */}
        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-widest mb-4" style={{ color: '#8B7355', fontFamily: 'Syne, sans-serif' }}>Connect</h3>
          <ul className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm font-medium" style={{ color: 'rgba(245,241,235,0.8)' }}>
            <li>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#c9a96e] transition-colors">
                <Instagram className="w-4 h-4" /> Instagram
              </a>
            </li>
            <li>
              <a href="https://wa.me/962791603083" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#c9a96e] transition-colors">
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </li>
            <li>
              <a href="tel:+962791603083" className="flex items-center gap-2 hover:text-[#c9a96e] transition-colors">
                <Phone className="w-4 h-4" /> Phone
              </a>
            </li>
            <li>
              <a href="mailto:hasannazeeh321@gmail.com" className="flex items-center gap-2 hover:text-[#c9a96e] transition-colors">
                <Mail className="w-4 h-4" /> Email
              </a>
            </li>
          </ul>
        </div>

      </div>

      <div className="py-5 text-center text-xs font-light" style={{ color: 'rgba(245,241,235,0.3)' }}>
        © {new Date().getFullYear()} Car Care Centered. All rights reserved.
      </div>
    </footer>
  );
}
