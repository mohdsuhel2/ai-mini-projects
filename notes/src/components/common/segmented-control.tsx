'use client'

import { cn } from '@/lib/utils/cn'

interface SegmentedControlProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: Array<{ value: T; label: string; count?: number }>
  className?: string
  'aria-label': string
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
  'aria-label': ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-1 rounded-2xl border border-card-line bg-surface/80 p-1 shadow-card',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold',
              'transition-[background-color,color] duration-150',
              active
                ? 'bg-accent text-accent-fg shadow-card'
                : 'text-fg-muted hover:text-fg',
            )}
          >
            {option.label}
            {option.count != null && option.count > 0 && (
              <span className={cn('tnum text-[11px]', active ? 'text-fg-subtle' : 'text-fg-faint')}>
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
