import { ArrowRight, Crown, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '@/contexts/LanguageContext'
import { SplineScene } from '@/components/ui/splite'
import { Spotlight } from '@/components/ui/spotlight'

export function SplineHero() {
  const { t } = useLanguage()

  return (
    <div className="relative w-full bg-zinc-950 text-white overflow-hidden font-sans rounded-b-[40px] lg:rounded-b-[80px]">

      {/* Background car image — same as original hero */}
      <div
        className="absolute inset-0 z-0 bg-[url(https://images.unsplash.com/photo-1601362840469-51e4d8d59085?q=80&w=2070&auto=format&fit=crop)] bg-cover bg-center opacity-40"
        style={{
          maskImage: 'linear-gradient(180deg, transparent, black 0%, black 70%, transparent)',
          WebkitMaskImage: 'linear-gradient(180deg, transparent, black 0%, black 70%, transparent)',
        }}
      />

      <Spotlight className="-top-40 left-0 md:left-60 md:-top-20" fill="white" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-24 pb-12 sm:px-6 md:pt-32 md:pb-20 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8 items-center">

          {/* ── Left column — identical copy/structure to original ── */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-8 pt-8">

            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur-md w-fit">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                {t('hero.badge')}
                <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
              </span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-display font-bold tracking-tight leading-[1.05]">
              {t('hero.line1')}<br />
              <span className="bg-gradient-to-br from-white via-white to-[#3B82F6] bg-clip-text text-transparent">
                {t('hero.line2')}
              </span><br />
              <span className="text-white">{t('hero.line3')}</span>
            </h1>

            <p className="max-w-xl text-lg text-zinc-400 leading-relaxed">
              {t('hero.desc')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/search"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-semibold text-zinc-950 transition-all hover:scale-[1.02] hover:bg-zinc-200 active:scale-[0.98]"
              >
                Explore Centers
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/business/onboarding"
                className="group inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-8 py-4 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/10 hover:border-white/20"
              >
                <Crown className="w-4 h-4 text-accent" />
                List Your Business
              </Link>
            </div>
          </div>

          {/* ── Right column — Spline 3D scene ── */}
          <div className="lg:col-span-6 h-[420px] lg:h-[500px] relative rounded-3xl overflow-hidden border border-white/10">
            <SplineScene
              scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
              className="w-full h-full"
            />
          </div>

        </div>
      </div>
    </div>
  )
}
