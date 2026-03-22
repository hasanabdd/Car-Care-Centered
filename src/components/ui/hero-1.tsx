"use client";

import { motion } from "framer-motion";
import { Button } from "./button";
import { Link } from "react-router-dom";
import { ArrowRight, Star, ShieldCheck, Clock, CheckCircle2, Search, MapPin } from "lucide-react";
import { LogoCloud3 } from "./logo-cloud-3";
import { useLanguage } from "../../contexts/LanguageContext";

export function Hero1() {
  const { t } = useLanguage();
  return (
    <section className="relative pt-32 pb-20 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[100px]" />
      </div>

      <div className="container mx-auto px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-full mb-8 border border-accent/20"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest">
              {t("hero.serving")}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold text-primary mb-6 tracking-tight"
          >
            {t("hero.h1line1")} <br />
            <span className="text-accent">{t("hero.h1line2")}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-primary/60 mb-10 max-w-2xl mx-auto leading-relaxed"
          >
            {t("hero.h1desc")}
          </motion.p>

          {/* Search Bar Integration */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="max-w-2xl mx-auto mb-12"
          >
            <div className="bg-white p-2 rounded-[32px] shadow-2xl shadow-primary/10 border border-primary/5 flex flex-col md:flex-row gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/20 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder={t("hero.searchPlaceholder")} 
                  className="w-full h-14 pl-12 pr-4 bg-transparent border-none focus:ring-0 text-primary font-medium placeholder:text-primary/20"
                />
              </div>
              <div className="h-10 w-px bg-primary/5 hidden md:block self-center" />
              <div className="flex items-center gap-2 px-4 py-2 md:py-0">
                <MapPin className="text-accent w-5 h-5" />
                <span className="text-sm font-bold text-primary whitespace-nowrap">{t("hero.location")}</span>
              </div>
              <Link to="/search">
                <Button className="w-full md:w-auto bg-primary text-white font-bold px-8 h-14 rounded-2xl shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all">
                  Search
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
          >
            <Link to="/search">
              <Button variant="ghost" className="font-bold px-8 py-7 rounded-2xl text-lg hover:bg-primary/5 transition-all group">
                Browse All Services
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform ml-2" />
              </Button>
            </Link>
            <Link to="/business/onboarding">
              <Button variant="outline" className="border-primary/10 font-bold px-8 py-7 rounded-2xl text-lg hover:bg-primary/5 transition-all">
                Join as a Center
              </Button>
            </Link>
          </motion.div>

          {/* Social Proof */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="flex flex-wrap justify-center items-center gap-8 mb-20"
          >
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <img
                    key={i}
                    src={`https://i.pravatar.cc/100?u=${i}`}
                    alt="User"
                    className="w-8 h-8 rounded-full border-2 border-white"
                  />
                ))}
              </div>
              <div className="text-left">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                  ))}
                </div>
                <p className="text-[10px] font-bold text-primary/40 uppercase tracking-wider">
                  Trusted by 2,000+ drivers
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-primary/40">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-widest">{t("hero.verifiedProviders")}</span>
            </div>
            <div className="flex items-center gap-3 text-primary/40">
              <Clock className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-widest">{t("hero.instantBooking")}</span>
            </div>
          </motion.div>
        </div>
      </div>

      <LogoCloud3 />
    </section>
  );
}
