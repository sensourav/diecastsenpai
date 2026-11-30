import React, { useState } from 'react';
import type { BodyStyle } from '../types/diecast';
import { inferBodyStyle, isSafeImageSrc } from '../lib/utils';

interface DiecastThumbnailProps {
  src?: string;
  alt: string;
  brand: string;
  scale?: string;
  bodyStyle?: BodyStyle;
  make?: string;
  model?: string;
  colorHex?: string;
  compact?: boolean;
  className?: string;
}

const SilhouettePath: React.FC<{ styleType: BodyStyle }> = ({ styleType }) => {
  switch (styleType) {
    case 'GT3 / Race Wing':
      return (
        <>
          {/* Rear wing */}
          <path
            d="M14 23H26M22 23L25 31"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Low race coupe body + splitter */}
          <path
            d="M12 43L18 32L32 28L44 19H68L86 28L105 34L112 42V46H115M24 49H13C11 49 10 47 11 44L12 43Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="42" y1="49" x2="79" y2="49" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="99" y1="49" x2="112" y2="49" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="33" cy="48" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
          <circle cx="89" cy="48" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
        </>
      );
    case 'Muscle / Classic':
      return (
        <>
          {/* Long hood & fastback deck */}
          <path
            d="M12 43L15 31L29 29L43 18H67L82 28L108 32L111 43V47C111 49 109 50 106 50H99M23 50H14C11 50 10 48 11 45L12 43Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="41" y1="50" x2="79" y2="50" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="49" r="8.5" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
          <circle cx="89" cy="49" r="8.5" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
        </>
      );
    case 'JDM Hatch / Wagon':
      return (
        <>
          {/* Upright hatchback / touring roofline */}
          <path
            d="M15 44L19 21L24 17H66L84 28L105 33C109 34 111 38 111 43V47C111 49 109 50 106 50H99M24 50H15C13 50 12 48 13 45L15 44Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="42" y1="50" x2="79" y2="50" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="33" cy="49" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
          <circle cx="89" cy="49" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
        </>
      );
    case '4x4 / Off-Road':
      return (
        <>
          {/* Boxy SUV / Defender profile + spare tire & lifted clearance */}
          <path
            d="M15 39V20C15 17 17 15 21 15H69L79 27H103C107 28 110 31 110 36V44C110 46 108 47 105 47H100M22 47H14C12 47 11 45 12 42L15 39Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="11" y1="26" x2="11" y2="38" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="44" y1="47" x2="77" y2="47" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="33" cy="47" r="9.5" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
          <circle cx="89" cy="47" r="9.5" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
        </>
      );
    case 'Supercar / Prototype':
      return (
        <>
          {/* Mid-engine wedge + low canopy */}
          <path
            d="M11 44L17 31L36 27L52 17H72L89 27L110 36C112 38 113 42 112 46C111 48 109 49 106 49H99M23 49H13C11 49 10 47 11 44Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="42" y1="49" x2="78" y2="49" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="48" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
          <circle cx="88" cy="48" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
        </>
      );
    case 'Sports / Coupe':
    default:
      return (
        <>
          <path
            d="M14 42L24 25C28 19 35 16 43 16H73C81 16 88 20 93 26L106 33C110 35 112 39 112 43V47C112 49 110 51 107 51H100M25 51H14C11 51 9 49 10 46L14 42Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="42" y1="51" x2="78" y2="51" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="33" cy="50" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
          <circle cx="88" cy="50" r="8" style={{ stroke: 'var(--accent)' }} strokeWidth="3" />
        </>
      );
  }
};

export const DiecastThumbnail: React.FC<DiecastThumbnailProps> = ({
  src,
  alt,
  brand,
  scale = '1:64',
  bodyStyle,
  make = '',
  model = '',
  colorHex,
  compact = false,
  className = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || !isSafeImageSrc(src) || failed) {
    const resolvedStyle = bodyStyle || inferBodyStyle(make, model);
    return (
      <div
        className={`${className} relative flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-[#171B22] dark:to-[#0E1116] ${
          compact ? 'p-1' : 'p-4'
        } select-none overflow-hidden`}
      >
        {!compact && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-35"
            style={{
              background:
                'radial-gradient(ellipse at 50% 0%, var(--accent-soft), transparent 70%)',
            }}
          />
        )}
        <svg
          className={compact ? 'w-7 h-4 text-slate-400 dark:text-slate-500' : 'w-20 h-11 text-slate-500 dark:text-slate-400'}
          viewBox="0 0 124 64"
          fill="none"
          aria-hidden="true"
        >
          <SilhouettePath styleType={resolvedStyle} />
        </svg>
        {!compact && (
          <>
            <div className="mt-2 flex items-center gap-1.5 max-w-full">
              {colorHex && (
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                  style={{ backgroundColor: colorHex }}
                />
              )}
              <span className="text-[11px] font-medium text-slate-600 dark:text-[#9CA3AF] truncate">
                {brand} · {scale}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 w-24 h-px bg-slate-300 dark:bg-slate-700/80 relative flex justify-between"
            >
              <span className="h-1 w-px bg-slate-400 dark:bg-slate-600 -top-0.5 relative" />
              <span className="h-1.5 w-px bg-slate-400 dark:bg-slate-600 -top-0.5 relative" />
              <span className="h-1 w-px bg-slate-400 dark:bg-slate-600 -top-0.5 relative" />
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
      loading="lazy"
    />
  );
};
