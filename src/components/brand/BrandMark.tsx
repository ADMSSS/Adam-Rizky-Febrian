'use client';

import { LOGO_A_PATHS, LOGO_A_VIEWBOX } from '@/lib/three/logo-geometry';

interface BrandMarkProps {
  readonly className?: string;
  readonly title?: string;
}

export function BrandMark({ className = 'h-7 w-7', title }: BrandMarkProps) {
  return (
    <svg
      viewBox={LOGO_A_VIEWBOX}
      fill="currentColor"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <path d={LOGO_A_PATHS.rightLeg} />
      <path d={LOGO_A_PATHS.leftLeg} />
      <path d={LOGO_A_PATHS.diamond} />
    </svg>
  );
}
