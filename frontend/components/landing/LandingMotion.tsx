'use client';

import { useEffect } from 'react';

// Artwork coordinates use the original guide.webp dimensions.
export function LandingMotion() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('pw-entered');
        observer.unobserve(entry.target);
      }
    });
    document.querySelectorAll('.pw-home :is(.pw-steps, #cutoff-explorer, .pw-journeys, .pw-reader, .pw-title, .pw-footer)')
      .forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <div aria-hidden="true" className="pw-hero-art">
      <div className="pw-breath" />
      <svg viewBox="0 0 1160 809" preserveAspectRatio="none" focusable="false">
        <defs>
          <radialGradient id="pw-sun">
            <stop stopColor="#fff6b2" stopOpacity=".75" />
            <stop offset="1" stopColor="#ffc52d" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pw-lid" x2="0" y2="1">
            <stop stopColor="#ed7429" />
            <stop offset="1" stopColor="#c75417" />
          </linearGradient>
        </defs>
        <g className="pw-blink">
          {['translate(556 307) rotate(-17)', 'translate(647 279) rotate(-17) scale(.84 .94)'].map(position => (
            <g key={position} transform={position}>
              <ellipse rx="20" ry="24" fill="url(#pw-lid)" />
              <path d="M-15 1 Q0 12 15 1" fill="none" stroke="#462411" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
        </g>
        <path className="pw-trail" pathLength="100" fill="none" stroke="#fffbd2"
          strokeWidth="9" strokeLinecap="round"
          d="M763 597 C830 546 1033 535 1033 477 S895 436 898 390
             C900 346 1063 338 1063 287 C1062 257 963 257 963 235 C963 208 1059 218 1027 185" />
        <circle className="pw-cap" cx="1018" cy="143" r="104" fill="url(#pw-sun)" />
      </svg>
    </div>
  );
}
