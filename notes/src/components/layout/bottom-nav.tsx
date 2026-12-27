'use client'

import { ICON_STROKE_STRONG, PlusIcon, surfaceNavIcons } from '@/lib/app-icons'
import { AddMenu } from '@/components/quick-add/add-menu'
import { useUi } from '@/store/ui-context'
import { cn } from '@/lib/utils/cn'

/**
 * Thumb-level navigation on phones. The centre action is quick-add rather than
 * a third destination, because adding is what people open this app to do.
 */
export function BottomNav({ openCount }: { openCount: number }) {
  const { mode, setMode, pane, showDay } = useUi()

  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden"
    >
      <div className="sn-glass mx-auto flex h-[4.5rem] max-w-lg items-center justify-between gap-0.5 rounded-[1.35rem] border border-card-line px-1.5 shadow-pop">
        <NavButton
          active={mode === 'day'}
          onClick={() => showDay(pane)}
          icon={<surfaceNavIcons.day size="nav" />}
          label="Tasks"
          badge={openCount}
          compact
        />

        <NavButton
          active={mode === 'travel'}
          onClick={() => setMode('travel')}
          icon={<surfaceNavIcons.travel size="nav" />}
          label="Travel"
          compact
        />

        <AddMenu align="start" side="top">
          {({ onClick, expanded }) => (
            <button
              type="button"
              onClick={onClick}
              aria-label="Add"
              aria-haspopup="menu"
              aria-expanded={expanded}
              className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-fg shadow-card transition-transform duration-150 active:scale-95"
            >
              <PlusIcon
                size="xl"
                strokeWidth={ICON_STROKE_STRONG}
                className={cn('transition-transform duration-200', expanded && 'rotate-45')}
              />
            </button>
          )}
        </AddMenu>

        <NavButton
          active={mode === 'insights'}
          onClick={() => setMode('insights')}
          icon={<surfaceNavIcons.insights size="nav" />}
          label="Insights"
          compact
        />

        <NavButton
          active={mode === 'notes'}
          onClick={() => setMode('notes')}
          icon={<surfaceNavIcons.notes size="nav" />}
          label="Notes"
          compact
        />
      </div>
    </nav>
  )
}

function NavButton({
  active,
  onClick,
  icon,
  label,
  badge,
  compact,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  badge?: number
  compact?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex flex-col items-center gap-0.5 rounded-2xl py-2 transition-[background-color,color] duration-150',
        compact ? 'min-w-0 flex-1 px-0.5' : 'w-[4.25rem] gap-1',
        active ? 'bg-accent-soft text-accent' : 'text-fg-subtle',
      )}
    >
      {icon}
      <span className="text-[10.5px] font-medium">{label}</span>
      {badge != null && badge > 0 && (
        <span className="tnum absolute right-2 top-0.5 min-w-[15px] rounded-full bg-line px-1 text-[9.5px] font-semibold leading-[15px] text-fg-muted">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  )
}
