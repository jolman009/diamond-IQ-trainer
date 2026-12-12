import React from 'react';

/**
 * DiamondIQLogo
 *
 * Renders the brand artwork from /public/brand.
 * - variant "mark": the square diamond + IQ icon, no wordmark (sidebar, small spots)
 * - variant "horizontal": icon + "DIAMOND IQ" wordmark side by side (headers, auth)
 * - variant "stacked": white one-colour icon above the wordmark (footer, light-on-dark)
 * - variant "brain": the brain-in-diamond illustration (onboarding, marketing)
 *
 * The old props (size, showText) still work: showText={false} gives the mark,
 * showText={true} (the default) gives the horizontal logo.
 */

type LogoVariant = 'mark' | 'horizontal' | 'stacked' | 'brain';
type LogoSize = 'small' | 'medium' | 'large';

interface DiamondIQLogoProps {
  size?: LogoSize;
  showText?: boolean;
  variant?: LogoVariant;
  /** Override the rendered height in pixels. */
  height?: number;
  className?: string;
}

// Height in px for each variant at each size.
const HEIGHTS: Record<LogoVariant, Record<LogoSize, number>> = {
  mark: { small: 32, medium: 56, large: 96 },
  horizontal: { small: 36, medium: 56, large: 80 },
  stacked: { small: 72, medium: 120, large: 180 },
  brain: { small: 96, medium: 160, large: 240 },
};

// Intrinsic aspect ratio (width / height) of each file, so the browser can
// reserve space before the image loads and nothing jumps.
const ASPECT: Record<LogoVariant, number> = {
  mark: 1,
  horizontal: 960 / 371,
  stacked: 640 / 681,
  brain: 1,
};

const sources = (variant: LogoVariant, h: number): { src: string; srcSet?: string } => {
  switch (variant) {
    case 'mark': {
      const base = h <= 48 ? 128 : h <= 120 ? 256 : 512;
      return {
        src: `/brand/mark-${base}.webp`,
        srcSet: '/brand/mark-128.webp 128w, /brand/mark-256.webp 256w, /brand/mark-512.webp 512w',
      };
    }
    case 'horizontal':
      return {
        src: '/brand/logo-horizontal-480.webp',
        srcSet: '/brand/logo-horizontal-480.webp 480w, /brand/logo-horizontal.webp 960w',
      };
    case 'stacked':
      return { src: '/brand/logo-stacked-white.webp' };
    case 'brain':
      return { src: '/brand/logo-brain.webp' };
  }
};

export const DiamondIQLogo: React.FC<DiamondIQLogoProps> = ({
  size = 'medium',
  showText = true,
  variant,
  height,
  className,
}) => {
  const v: LogoVariant = variant ?? (showText ? 'horizontal' : 'mark');
  const h = height ?? HEIGHTS[v][size];
  const w = Math.round(h * ASPECT[v]);
  const { src, srcSet } = sources(v, h);

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={`${w}px`}
      width={w}
      height={h}
      alt="Diamond IQ"
      className={className}
      style={{ display: 'block', objectFit: 'contain' }}
      decoding="async"
      draggable={false}
    />
  );
};

export default DiamondIQLogo;
