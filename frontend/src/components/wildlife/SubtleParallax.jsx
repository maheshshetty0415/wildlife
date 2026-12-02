import React, { useEffect, useState } from 'react';

export default function SubtleParallax({
  children,
  speed = 0.04,
  maxOffset = 12,
  className = '',
  pointerEventsNone = true,
}) {
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return undefined;

    let frameId = null;
    const handleScroll = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        const clamped = Math.min(maxOffset, Math.max(-maxOffset, window.scrollY * speed));
        setOffsetY(clamped);
        frameId = null;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, [speed, maxOffset]);

  return (
    <div
      className={`${pointerEventsNone ? 'pointer-events-none select-none' : ''} transition-transform duration-300 ease-out ${className}`}
      style={{ transform: `translate3d(0, ${offsetY}px, 0)` }}
    >
      {children}
    </div>
  );
}
