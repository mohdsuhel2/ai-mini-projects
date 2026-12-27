'use client'

import { useState } from 'react'
import {
  ClockIcon,
  EllipsisIcon,
  FileTextIcon,
  ICON_STROKE_STRONG,
  PenLineIcon,
  PlayIcon,
  RepeatIcon,
  Trash2Icon,
} from '@/lib/app-icons'
import { useHasHover } from '@/hooks/use-media-query'
import { useLongPress } from '@/hooks/use-long-press'
import { CategoryBadge } from '@/components/common/category-badge'
import { LinkChip } from '@/components/common/link-chip'
import { shortRecurrence } from '@/features/todos/recurrence'
import { Checkbox } from '@/components/common/checkbox'
import { IconButton } from '@/components/common/icon-button'
import { Popover, PopoverItem } from '@/components/common/popover'
import { CompleteMenu } from './complete-menu'
import { formatClock, formatDayLabel, formatDuration } from '@/lib/date/format'
import { todayKey } from '@/lib/date/day-key'
import { useUi } from '@/store/ui-context'
import { cn } from '@/lib/utils/cn'
import type { Category, Todo } from '@/types'

interface TodoRowProps {
  todo: Todo
  category?: Category
  /** True when the row's own date is already implied by its group heading. */
  hideDate?: boolean
  onComplete: (duration: number | null) => void
  onReopen: () => void
  onEdit: () => void
  onDelete: () => void
  onStartTimer: () => void
}

export function TodoRow({
  todo,
  category,
  hideDate,
  onComplete,
  onReopen,
  onEdit,
  onDelete,
  onStartTimer,
}: TodoRowProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { openNote } = useUi()
  const hasHover = useHasHover()
  // Without a pointer there is no hover to reveal the row's controls, so the
  // whole row becomes the handle: press and hold opens what the ⋯ would.
  const longPress = useLongPress(() => setMenuOpen(true))
  const [completeOpen, setCompleteOpen] = useState(false)
  const done = todo.status === 'COMPLETED'
  const overdue = !done && todo.plannedDate != null && todo.plannedDate < todayKey()

  const dateLabel = !hideDate && todo.plannedDate ? formatDayLabel(todo.plannedDate) : null

  const meta = [
    dateLabel && overdue ? `Due ${dateLabel}` : dateLabel,
    todo.plannedTime != null ? formatClock(todo.plannedTime) : null,
    formatDuration(todo.actualDuration ?? todo.estimatedDuration) || null,
  ].filter(Boolean) as string[]

  return (
    <div
      {...(hasHover ? {} : longPress)}
      className={cn(
        'group relative flex items-center gap-2.5 rounded-2xl px-3.5 py-3 transition-colors hover:bg-surface-hover/80',
        // A held finger must not also drag-select the row's text.
        !hasHover && 'select-none',
      )}
    >
      <div className="shrink-0">
        {done ? (
          <Checkbox checked onChange={onReopen} label={`Reopen ${todo.title}`} />
        ) : (
          <CompleteMenu
            open={completeOpen}
            onOpenChange={setCompleteOpen}
            estimated={todo.estimatedDuration ?? null}
            onComplete={(duration) => {
              setCompleteOpen(false)
              onComplete(duration)
            }}
            trigger={
              <Checkbox
                checked={false}
                onChange={() => onComplete(null)}
                label={`Complete ${todo.title}`}
              />
            }
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={onEdit}
          className="w-full text-left"
          aria-label={`Edit ${todo.title}`}
        >
          <p
            className={cn(
              'text-[14px] font-[450] leading-[1.35] transition-[color,opacity] duration-300',
              done ? 'text-fg-subtle line-through decoration-fg-faint' : 'text-fg',
            )}
          >
            {todo.title}
          </p>
        </button>

        {(category || meta.length > 0 || todo.recurrence || todo.linkedNoteId) && (
          <div className="mt-[3px] flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] font-medium leading-[19px]">
            <CategoryBadge category={category} />
            {meta.length > 0 && (
              <span className={cn(overdue ? 'text-danger' : 'text-fg-subtle')}>
                {meta.join(' · ')}
              </span>
            )}
            {todo.recurrence && (
              <span
                className="inline-flex items-center gap-1 text-fg-faint"
                title={`Repeats ${shortRecurrence(todo.recurrence).toLowerCase()}`}
              >
                <RepeatIcon size="xs" strokeWidth={ICON_STROKE_STRONG} aria-hidden="true" />
                {shortRecurrence(todo.recurrence)}
              </span>
            )}
            {todo.linkedNoteId && (
              <LinkChip
                label="Open linked note"
                onClick={() => openNote(todo.linkedNoteId!)}
              >
                <FileTextIcon size="xs" aria-hidden="true" />
                Note
              </LinkChip>
            )}
          </div>
        )}
      </div>

      <div
        className={cn(
          'flex items-center gap-0.5 transition-opacity duration-150',
          // Revealed by a pointer only. On touch they would be permanent
          // clutter on every row, which is what the hold gesture replaces.
          hasHover
            ? 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            : 'pointer-events-none w-0 overflow-hidden opacity-0',
        )}
      >
        {!done && hasHover && (
          <IconButton label={`Start a timer for ${todo.title}`} size="sm" onClick={onStartTimer}>
            <PlayIcon size="sm" />
          </IconButton>
        )}
        <Popover
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          align="end"
          trigger={
            hasHover ? (
              <IconButton
                label={`Options for ${todo.title}`}
                size="sm"
                onClick={() => setMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <EllipsisIcon size="md" />
              </IconButton>
            ) : null
          }
        >
          {/* The timer had its own button beside the ⋯ on a pointer; on touch
              the hold menu is the only way in, so it has to live here too. */}
          {!done && !hasHover && (
            <PopoverItem
              onClick={() => {
                setMenuOpen(false)
                onStartTimer()
              }}
            >
              <PlayIcon size="sm" className="text-fg-subtle" />
              Start a timer
            </PopoverItem>
          )}
          <PopoverItem
            onClick={() => {
              setMenuOpen(false)
              onEdit()
            }}
          >
            <PenLineIcon size="sm" className="text-fg-subtle" />
            Edit details
          </PopoverItem>
          {todo.linkedNoteId && (
            <PopoverItem
              onClick={() => {
                setMenuOpen(false)
                openNote(todo.linkedNoteId!)
              }}
            >
              <FileTextIcon size="sm" className="text-fg-subtle" />
              Open linked note
            </PopoverItem>
          )}
          {!done && (
            <PopoverItem
              onClick={() => {
                setMenuOpen(false)
                setCompleteOpen(true)
              }}
            >
              <ClockIcon size="sm" className="text-fg-subtle" />
              Complete with duration
            </PopoverItem>
          )}
          <div className="my-1 h-px bg-line" />
          <PopoverItem
            onClick={() => {
              setMenuOpen(false)
              onDelete()
            }}
            className="text-danger hover:bg-danger-soft"
          >
            <Trash2Icon size="sm" />
            Delete
          </PopoverItem>
        </Popover>
      </div>
    </div>
  )
}
