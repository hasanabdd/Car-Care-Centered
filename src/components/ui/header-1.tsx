"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { MenuToggleIcon } from "./menu-toggle-icon";
import { Button } from "./button";
import { useScroll } from "./use-scroll";
import { cn } from "../../lib/utils";
import { Shield, Car, User, Calendar, Bell, LogOut } from "lucide-react";

export function Header1({ isDark = false }: { isDark?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const { user, profile, logout } = useAuth();
  const scrolled = useScroll(20);

  const navLinks = [
    { name: "Find Services", href: "/search" },
    ...(user ? [
      { name: "My Bookings", href: "/bookings" },
      { name: "Profile", href: "/profile" },
    ] : [
      { name: "For Businesses", href: "/business/onboarding" },
    ]),
  ];

  const isHeaderTransparent = !scrolled && isDark;

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 px-6 py-4",
        scrolled ? "bg-white/80 backdrop-blur-lg border-b border-primary/5 py-3" : "bg-transparent"
      )}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform">
            <Car className="w-6 h-6" />
          </div>
          <span className={cn(
            "text-xl font-bold tracking-tight transition-colors",
            isHeaderTransparent ? "text-white" : "text-primary"
          )}>
            Car Care <span className="text-accent">Centered</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.href}
              className={cn(
                "text-sm font-medium transition-colors",
                isHeaderTransparent ? "text-white/60 hover:text-white" : "text-primary/60 hover:text-primary"
              )}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <Link to="/notifications" className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                isHeaderTransparent ? "bg-white/10 text-white/40 hover:text-white" : "bg-primary/5 text-primary/40 hover:text-primary"
              )}>
                <Bell className="w-5 h-5" />
              </Link>
              <Link to="/profile" className={cn(
                "flex items-center gap-3 pl-2 pr-4 py-1.5 rounded-2xl border transition-all",
                isHeaderTransparent ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-primary/5 border-primary/5 hover:bg-primary/10"
              )}>
                <img 
                  src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'User'}&background=random`} 
                  alt="Profile" 
                  className="w-8 h-8 rounded-xl object-cover"
                />
                <div className="text-left">
                  <p className={cn(
                    "text-xs font-bold leading-tight",
                    isHeaderTransparent ? "text-white" : "text-primary"
                  )}>{profile?.name || 'User'}</p>
                  <p className={cn(
                    "text-[10px] leading-tight",
                    isHeaderTransparent ? "text-white/40" : "text-primary/40"
                  )}>View Profile</p>
                </div>
              </Link>
            </div>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" className={cn(
                  "font-bold",
                  isHeaderTransparent ? "text-white hover:bg-white/10" : "text-primary hover:bg-primary/5"
                )}>Login</Button>
              </Link>
              <Link to="/register">
                <Button className="bg-primary text-white font-bold rounded-xl px-6">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "md:hidden w-10 h-10 flex items-center justify-center transition-colors",
            isHeaderTransparent ? "text-white" : "text-primary"
          )}
        >
          <MenuToggleIcon isOpen={isOpen} />
        </button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-0 right-0 bg-white border-b border-primary/5 p-6 md:hidden shadow-xl"
          >
            <nav className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.href}
                  onClick={() => setIsOpen(false)}
                  className="text-lg font-bold text-primary"
                >
                  {link.name}
                </Link>
              ))}
              <hr className="border-primary/5" />
              <div className="flex flex-col gap-3 pt-2">
                {user ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-4 p-4 bg-primary/5 rounded-2xl">
                      <img 
                        src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'User'}&background=random`} 
                        alt="Profile" 
                        className="w-12 h-12 rounded-xl object-cover"
                      />
                      <div>
                        <p className="font-bold text-primary">{profile?.name || 'User'}</p>
                        <p className="text-sm text-primary/40">{profile?.email}</p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => {
                        logout();
                        setIsOpen(false);
                      }}
                      variant="outline" 
                      className="w-full font-bold py-6 rounded-2xl text-red-500 border-red-500/10 hover:bg-red-500 hover:text-white"
                    >
                      <LogOut className="w-5 h-5 mr-2" />
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setIsOpen(false)}>
                      <Button variant="outline" className="w-full font-bold py-6 rounded-2xl">Login</Button>
                    </Link>
                    <Link to="/register" onClick={() => setIsOpen(false)}>
                      <Button className="w-full bg-primary text-white font-bold py-6 rounded-2xl">Get Started</Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
