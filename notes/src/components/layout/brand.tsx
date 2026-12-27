import { cn } from '@/lib/utils/cn'

/** Rounded clinical mark — deep sage gradient, Hormn-like trust signal. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn('size-5', className)}>
      <defs>
        <linearGradient id="sn-brand-grad" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="oklch(0.52 0.11 175)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="7" fill="url(#sn-brand-grad)" />
      <path
        d="M7 8.5h10M7 12h7M7 15.5h4"
        stroke="var(--accent-fg)"
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="m13.6 15.9 2 2 4-4.6"
        stroke="var(--accent-fg)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}