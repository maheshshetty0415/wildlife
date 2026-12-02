import React from 'react';

export default function PageBackdropTexture({ imageSrc, objectPosition = '70% center', children }) {
  return (
    <div className="relative min-h-[60vh]">
      {/* Persistent full-page photographic backdrop continuing visibly behind scrolling panels */}
      <div
        aria-hidden="true"
        className="pointer-events-none wildlife-print-hide fixed inset-0 z-0 overflow-hidden bg-[#14171C]/5"
      >
        <img
          src={imageSrc}
          alt=""
          style={{ objectPosition }}
          className="h-full w-full object-cover opacity-[0.40] saturate-[0.95]"
        />
        {/* Soft translucent warm cream mist preserving photographic atmosphere & crisp card contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#FFFBEB]/55 via-white/35 to-[#FFFBEB]/65" />
      </div>

      {/* Translucent frosted white & cream content container allowing photography to show around cards */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </div>
    </div>
  );
}
