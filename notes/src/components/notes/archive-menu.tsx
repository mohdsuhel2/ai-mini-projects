'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/common/button'
import { Popover } from '@/components/common/popover'
import { CheckIcon } from '@/lib/app-icons'
import { cn } from '@/lib/utils/cn'

interface ArchiveMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onArchive: (note: string | null) => void
  /** Short preview of the list item being completed. */
  itemLabel: string
  trigger: ReactNode
}

function previewTitle(text: string, max = 56): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

/**
 * Marking a list item done opens this panel so an optional completion note can
 * be recorded. Skip archives without a note.
 */
export function ArchiveMenu({
  open,
  onOpenChange,
  onArchive,
  itemLabel,
  trigger,
}: ArchiveMenuProps) {
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const title = previewTitle(itemLabel)

  const resize = useCallback(() => {
    const node = inputRef.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, 208)}px`
  }, [])

  useEffect(() => {
    resize()
  }, [draft, resize, open])

  useEffect(() => {
    if (!open) return
    const node = inputRef.current
    if (!node) return
    node.focus()
    resize()
  }, [open, resize])

  function close() {
    onOpenChange(false)
    setDraft('')
  }

  function submit(note: string | null) {
    onArchive(note)
    close()
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      submit(draft.trim() || null)
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
  }

  return (
    <Popover
      open={open}
      onClose={close}
      trigger={trigger}
      align="start"
      side="bottom"
      portal
      className="w-[min(22.5rem,calc(100vw-2rem))] overflow-visible border-card-line p-0 shadow-[var(--shadow-pop)]"
    >
      <div className="overflow-hidden rounded-lg">
        <header className="border-b border-line bg-bg-sunk/50 px-3.5 py-3">
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
            >
              <CheckIcon size="sm" strokeWidth={2.25} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-faint">
                Mark done
              </p>
              <p className="mt-0.5 text-[14px] font-[450] leading-snug text-fg">{title}</p>
            </div>
          </div>
        </header>

        <div className="space-y-3 px-3.5 py-3">
          <div>
            <label htmlFor="archive-completion-note" className="mb-1.5 block text-[12px] font-medium text-fg-muted">
              Completion note <span className="font-normal text-fg-faint">(optional)</span>
            </label>
            <textarea
              ref={inputRef}
              id="archive-completion-note"
              value={draft}
              rows={3}
              placeholder="Outcome, decision, link, or follow-up…"
              onChange={(event) => {
                setDraft(event.target.value)
                requestAnimationFrame(resize)
              }}
              onKeyDown={onKeyDown}
              className={cn(
                'box-border max-h-52 min-h-[4.5rem] w-full resize-none overflow-y-auto rounded-[10px]',
                'border border-line bg-surface px-3 py-2.5 text-[13px] leading-[1.5] text-fg outline-none',
                'placeholder:text-fg-faint',
                'transition-[border-color,box-shadow] duration-150',
                'focus:border-accent/50 focus:shadow-[0_0_0_3px_var(--accent-soft)]',
              )}
            />
            <p className="mt-1.5 text-[11px] text-fg-faint">
              Esc to close · Modifier+Enter saves
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="md"
              className="min-w-0 flex-1"
              onClick={() => submit(draft.trim() || null)}
            >
              Mark done
            </Button>
            <Button variant="ghost" size="md" className="shrink-0 px-2.5" onClick={() => submit(null)}>
              Skip note
            </Button>
          </div>
        </div>
      </div>
    </Popover>
  )
}
