import React from 'react';
import { ArrowDown } from 'lucide-react';
import SubtleParallax from './SubtleParallax';

export default function CinematicHero({
  imageSrc,
  imageAlt,
  speciesLabel,
  scientificName,
  eyebrow = 'WILDLIFE CONSERVATION',
  title,
  subtitle,
  objectPosition = '70% center',
  actions,
  scrollTargetId,
}) {
  const handleScrollDown = () => {
    if (!scrollTargetId) return;
    const el = document.getElementById(scrollTargetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      aria-label={title}
      className="no-print relative z-10 flex min-h-[66vh] w-full items-center overflow-hidden bg-[#14171C] lg:min-h-[72vh]"
    >
      {/* Full-width cinematic wildlife portrait with slow parallax & gentle zoom */}
      <SubtleParallax
        speed={0.07}
        maxOffset={24}
        className="absolute inset-0 -top-6 -bottom-6 overflow-hidden"
      >
        <img
          src={imageSrc}
          alt={imageAlt}
          loading="eager"
          style={{ objectPosition }}
          className="animate-hero-kenburns h-full w-full object-cover"
        />
      </SubtleParallax>

      {/* Dark charcoal photographic gradient overlays for crisp editorial contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14171C] via-[#14171C]/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14171C]/85 via-transparent to-[#14171C]/50"
      />

      {/* Editorial typography column on the left */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-16 pt-28 sm:px-10 lg:px-12 lg:pb-20 lg:pt-32">
        <div className="animate-hero-text max-w-2xl">
          <div className="flex items-center gap-3">
            <span className="h-[2px] w-8 bg-[#FACC15]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#FACC15]">
              {eyebrow}
            </span>
          </div>

          <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#FFFFFF] sm:text-5xl lg:text-[3.55rem]">
            {title}
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-gray-200/95 sm:text-base">
            {subtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {actions}

            {scrollTargetId && (
              <button
                type="button"
                onClick={handleScrollDown}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#FACC15] hover:bg-white/15"
              >
                <span>Explore Section</span>
                <ArrowDown className="h-3.5 w-3.5 text-[#FACC15]" />
              </button>
            )}

            {speciesLabel && (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#1F2937]/75 px-3.5 py-1.5 text-xs text-gray-200 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FACC15]" />
                <span className="font-semibold text-white">{speciesLabel}</span>
                {scientificName && (
                  <span className="hidden italic text-gray-300 sm:inline">
                    ({scientificName})
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtle warm cream-to-white hairline transition at bottom of hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-[#FACC15] via-[#FEF9C3] to-transparent opacity-90"
      />
    </section>
  );
}
