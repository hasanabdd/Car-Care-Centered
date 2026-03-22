"use client";

import React from "react";
import { ArrowRight, CheckCircle2, Star, ShieldCheck, MapPin, Calendar, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";
import { Button } from "./button";
import { Marquee } from "./marquee";
import { cn } from "../../lib/utils";

const happyDrivers = [
  {
    initials: "HN",
    src: "https://i.pravatar.cc/100?u=1",
  },
  {
    initials: "AS",
    src: "https://i.pravatar.cc/100?u=2",
  },
  {
    initials: "MK",
    src: "https://i.pravatar.cc/100?u=3",
  },
  {
    initials: "RA",
    src: "https://i.pravatar.cc/100?u=4",
  },
  {
    initials: "ZM",
    src: "https://i.pravatar.cc/100?u=5",
  },
];

const trustSignals = [
  { icon: <CheckCircle2 className="w-5 h-5 text-accent" />, label: "VERIFIED CENTERS", value: "50+" },
  { icon: <Star className="w-5 h-5 text-accent" />, label: "REAL REVIEWS", value: "2,000+" },
  { icon: <Calendar className="w-5 h-5 text-accent" />, label: "EASY BOOKING", value: "INSTANT" },
  { icon: <ClipboardList className="w-5 h-5 text-accent" />, label: "SERVICE HISTORY", value: "TRACKED" },
  { icon: <MapPin className="w-5 h-5 text-accent" />, label: "AMMAN-BASED", value: "LOCAL" },
];

function AvatarStack() {
  return (
    <div className="flex -space-x-3 mb-6">
      {happyDrivers.map((member, i) => (
        <Avatar
          className="size-12 border-2 border-white bg-neutral-100 shadow-sm"
          key={member.initials}
          style={{ zIndex: happyDrivers.length - i }}
        >
          <AvatarImage alt={`Happy Driver ${i + 1}`} src={member.src} />
          <AvatarFallback className="bg-neutral-200 text-primary text-xs font-bold">
            {member.initials}
          </AvatarFallback>
        </Avatar>
      ))}
      <div className="flex items-center justify-center size-12 rounded-full bg-accent text-white border-2 border-white text-[10px] font-bold z-0 -ml-3 shadow-sm">
        +2k
      </div>
    </div>
  );
}

function TrustMarquee() {
  return (
    <Marquee
      className="border-white/10 border-y bg-black/20 py-3 backdrop-blur-md"
      style={{ "--duration": "40s", "--gap": "3rem" } as React.CSSProperties}
      pauseOnHover
      repeat={4}
    >
      {trustSignals.map((signal) => (
        <div
          className="flex items-center gap-3 whitespace-nowrap"
          key={signal.label}
        >
          <span className="font-bold font-display text-accent text-sm tracking-wide">
            {signal.value}
          </span>
          <span className="font-bold font-sans text-[10px] text-white/70 uppercase tracking-[0.2em]">
            {signal.label}
          </span>
          <div className="text-accent">{signal.icon}</div>
        </div>
      ))}
    </Marquee>
  );
}

export default function Hero() {
  return (
    <section className="relative flex min-h-screen w-full flex-col items-start justify-end overflow-hidden">
      {/* Background Image with Overlay */}
      <div
        className="absolute inset-0 bg-center bg-cover"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?q=80&w=2000&auto=format&fit=crop)",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/60 to-transparent" />
      </div>

      {/* Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 pb-12 sm:pb-20">
        <div className="max-w-4xl">
          <AvatarStack />
          
          <div className="space-y-6 mb-12">
            <h1 className="font-display font-bold text-5xl text-white leading-[1.1] tracking-tight sm:text-6xl md:text-7xl lg:text-8xl">
              Find trusted <br />
              <span className="text-accent">car care</span> in Amman
            </h1>
            
            <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
              <div className="flex-1">
                <p className="text-lg md:text-xl text-white/80 leading-relaxed max-w-xl">
                  Book detailing, polishing, oil changes, washes, and trusted garage services with confidence. The simplest way to care for your vehicle.
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                <Link to="/search">
                  <Button className="w-full sm:w-auto bg-accent text-white font-bold px-10 py-8 rounded-2xl text-lg shadow-2xl shadow-accent/20 hover:scale-105 transition-all group">
                    Book a Service
                    <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link to="/business/onboarding">
                  <Button variant="outline" className="w-full sm:w-auto border-white/20 text-white bg-white/5 backdrop-blur-md font-bold px-10 py-8 rounded-2xl text-lg hover:bg-white/10 transition-all">
                    Join as a Center
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Marquee at the bottom */}
      <div className="relative z-10 w-full">
        <TrustMarquee />
      </div>
    </section>
  );
}
