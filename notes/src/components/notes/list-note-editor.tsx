'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  ArchiveIcon,
  ArrowDownLeftIcon,
  ChevronLeftIcon,
  EllipsisIcon,
  FileTextIcon,
  GripVerticalIcon,
  ICON_STROKE_STRONG,
  ListTodoIcon,
  PenLineIcon,
  PinIcon,
  StarIcon,
  Trash2Icon,
  XIcon,
} from '@/lib/app-icons'
import { Checkbox } from '@/components/common/checkbox'
import { IconButton } from '@/components/common/icon-button'
import { Popover, PopoverItem } from '@/components/common/popover'
import {
  addListItem,
  addListItemSubNote,
  archiveListItem,
  deleteListItem,
  deleteListItemSubNote,
  reorderListItem,
  restoreListItem,
  restoreListItemSnapshot,
  toggleListItemImportant,
  toggleListItemPin,
  updateListItemSubNote,
  updateListItemText,
  updateNote,
} from '@/features/notes/api'
import { promoteListItemToTodo } from '@/features/todos/api'
import { LinkChip } from '@/components/common/link-chip'
import { LinkifiedText } from '@/components/common/linkified-text'
import { LinkedTodosPanel } from '@/components/notes/linked-todos-panel'
import { ArchiveMenu } from '@/components/notes/archive-menu'
import { NoteDayPin } from '@/components/notes/note-day-pin'
import { useTodosLinkedToNote } from '@/hooks/use-data'
import { shiftDay, todayKey } from '@/lib/date/day-key'
import {
  archivedListItems,
  isItemImportant,
  isItemPinned,
  pinnedListItems,
  unpinnedListItems,
} from '@/features/notes/list-note'
import { folderPath } from '@/features/notes/tree'
import { formatDayLabel, formatInstantStamp } from '@/lib/date/format'
import { usePointerListReorder } from '@/hooks/use-pointer-list-reorder'
import { useUi } from '@/store/ui-context'
import { cn } from '@/lib/utils/cn'
import type { DayKey, Folder, Id, ListNoteItem, Note, Todo } from '@/types'

interface ListNoteEditorProps {
  note: Note
  folders: Folder[]
  onBack?: () => void
}

type ListScreen = 'active' | 'archive'

export function ListNoteEditor({ note, folders, onBack }: ListNoteEditorProps) {
  const { notify, showDay } = useUi()
  const [title, setTitle] = useState(note.title)
  const [screen, setScreen] = useState<ListScreen>('active')
  const [editingId, setEditingId] = useState<Id | null>(null)
  const lastWrittenTitle = useRef(note.title)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const path = folderPath(folders, note.folderId)

  async function handlePromoteItem(item: ListNoteItem, plannedDate: DayKey) {
    await promoteListItemToTodo(note.id, item.id, item.text, plannedDate)
    notify(`Added to ${formatDayLabel(plannedDate)}`, {
      label: 'View plan',
      onClick: () => showDay('plan'),
    })
  }

  async function handleDeleteItem(item: ListNoteItem) {
    if (editingId === item.id) setEditingId(null)
    const removed = await deleteListItem(note.id, item.id)
    if (!removed) return
    notify('Item deleted', {
      label: 'Undo',
      onClick: () => void restoreListItemSnapshot(note.id, removed),
    })
  }

  const pinned = pinnedListItems(note)
  const unpinned = unpinnedListItems(note)
  const hasActive = pinned.length > 0 || unpinned.length > 0
  const linkedTodos = useTodosLinkedToNote(note.id)
  const linkedTaskByItemId = useMemo(() => {
    const map = new Map<Id, Todo>()
    for (const todo of linkedTodos ?? []) {
      if (todo.linkedListItemId) map.set(todo.linkedListItemId, todo)
    }
    return map
  }, [linkedTodos])

  const commitReorder = useCallback(
    async (draggedId: Id, insertBeforeId: Id | null) => {
      if (draggedId === insertBeforeId) return
      await reorderListItem(note.id, draggedId, insertBeforeId)
    },
    [note.id],
  )

  const {
    draggingId: unpinnedDraggingId,
    dragDeltaY: unpinnedDragDeltaY,
    layoutShiftById: unpinnedLayoutShiftById,
    setRowRef: setUnpinnedRowRef,
    startDrag: startUnpinnedDrag,
  } = usePointerListReorder(unpinned.map((item) => item.id), (draggedId, beforeId) =>
    void commitReorder(draggedId, beforeId),
  )

  const {
    draggingId: pinnedDraggingId,
    dragDeltaY: pinnedDragDeltaY,
    layoutShiftById: pinnedLayoutShiftById,
    setRowRef: setPinnedRowRef,
    startDrag: startPinnedDrag,
  } = usePointerListReorder(pinned.map((item) => item.id), (draggedId, beforeId) =>
    void commitReorder(draggedId, beforeId),
  )
  const archived = archivedListItems(note)
  const visibleScreen: ListScreen =
    screen === 'archive' && archived.length === 0 ? 'active' : screen

  useEffect(() => {
    if (title === lastWrittenTitle.current) return
    const id = window.setTimeout(() => {
      lastWrittenTitle.current = title
      void updateNote(note.id, { title })
    }, 400)
    return () => window.clearTimeout(id)
  }, [title, note.id])

  // Adopt title renames from elsewhere (folder tree) without writing stale text back.
  useEffect(() => {
    if (note.title === lastWrittenTitle.current) return
    lastWrittenTitle.current = note.title
    setTitle(note.title)
  }, [note.title])

  useEffect(() => {
    if (visibleScreen !== 'active') return
    composerRef.current?.focus()
  }, [note.id, visibleScreen])

  if (visibleScreen === 'archive') {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="mb-4 flex items-center gap-2">
          <IconButton label="Back to list" size="sm" onClick={() => setScreen('active')}>
            <ChevronLeftIcon size="md" />
          </IconButton>
          <div className="min-w-0 flex-1">
            <h2 className="text-[18px] font-semibold tracking-tight text-fg">Archived</h2>
            <p className="text-[12px] text-fg-subtle">
              {archived.length} item{archived.length === 1 ? '' : 's'} in {title || 'this list'} — tap to restore.
            </p>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          <ListItemsPanel label="Archived items">
            {archived.map((item) => (
              <ListItemRow
                key={item.id}
                item={item}
                done
                editing={editingId === item.id}
                actionLabel={`Restore “${previewLabel(item.text)}”`}
                onToggle={() => void restoreListItem(note.id, item.id)}
                onStartEdit={() => setEditingId(item.id)}
                onEndEdit={() => setEditingId(null)}
                onSaveText={(text) => void updateListItemText(note.id, item.id, text)}
                onDelete={() => void handleDeleteItem(item)}
              />
            ))}
          </ListItemsPanel>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="mb-4 flex items-start gap-2">
        {onBack && (
          <IconButton label="Back to folders" size="sm" className="mt-0.5 shrink-0" onClick={onBack}>
            <ChevronLeftIcon size="md" />
          </IconButton>
        )}
        <div className="min-w-0 flex-1">
          {path.length > 0 && (
            <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">
              {path.map((folder, index) => (
                <span key={folder.id}>
                  {index > 0 && ' / '}
                  {folder.name}
                </span>
              ))}
            </p>
          )}
          <div className="flex items-center gap-2">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-label="List title"
              placeholder="Discuss"
              className="min-w-0 flex-1 bg-transparent text-[22px] font-semibold tracking-tight text-fg outline-none placeholder:text-fg-faint"
            />
            <button
              type="button"
              onClick={() => setScreen('archive')}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-card-line bg-bg-sunk px-3 py-1.5',
                'text-[12px] font-medium text-fg-subtle transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-fg',
              )}
            >
              <ArchiveIcon size="sm" />
              Archive
              {archived.length > 0 && (
                <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-surface px-1.5 text-[10px] font-semibold text-fg">
                  {archived.length}
                </span>
              )}
            </button>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="text-[12px] text-fg-subtle">
              Use ⋯ to edit, add nested notes, pin, or add to plan. Drag within each section to reorder.
            </p>
            <NoteDayPin note={note} />
          </div>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        <LinkedTodosPanel noteId={note.id} />
        {!hasActive && archived.length > 0 && (
          <p className="mb-3 px-1 text-center text-[13px] text-fg-subtle">
            No active items. Use Archive on the right to see or restore earlier notes.
          </p>
        )}

        {pinned.length > 0 && (
          <ListSection title="Pinned" label="Pinned items" variant="pinned">
            {pinned.map((item) => (
              <ListItemRow
                key={item.id}
                item={item}
                rowRef={(node) => setPinnedRowRef(item.id, node)}
                editing={editingId === item.id}
                showPinnedBadge={false}
                sortable={editingId !== item.id}
                dragging={pinnedDraggingId === item.id}
                dragDeltaY={pinnedDraggingId === item.id ? pinnedDragDeltaY : 0}
                layoutShiftY={pinnedLayoutShiftById.get(item.id) ?? 0}
                reordering={pinnedDraggingId != null}
                actionLabel={`Mark done: ${previewLabel(item.text)}`}
                noteId={note.id}
                onArchive={(completionNote) => void archiveListItem(note.id, item.id, completionNote)}
                onTogglePin={() => void toggleListItemPin(note.id, item.id)}
                onToggleImportant={() => void toggleListItemImportant(note.id, item.id)}
                onAddToToday={() => void handlePromoteItem(item, todayKey())}
                onAddToTomorrow={() => void handlePromoteItem(item, shiftDay(todayKey(), 1))}
                linkedTask={linkedTaskByItemId.get(item.id)}
                onStartEdit={() => setEditingId(item.id)}
                onEndEdit={() => setEditingId(null)}
                onSaveText={(text) => void updateListItemText(note.id, item.id, text)}
                onDelete={() => void handleDeleteItem(item)}
                onGripPointerDown={(event) => {
                  event.preventDefault()
                  event.currentTarget.setPointerCapture(event.pointerId)
                  startPinnedDrag(item.id, event.clientY)
                }}
              />
            ))}
          </ListSection>
        )}

        <ListSection
          title={pinned.length > 0 ? 'Items' : undefined}
          label={pinned.length > 0 ? 'List items' : 'Active items'}
        >
          {unpinned.map((item) => (
            <ListItemRow
              key={item.id}
              item={item}
              rowRef={(node) => setUnpinnedRowRef(item.id, node)}
              editing={editingId === item.id}
              sortable={editingId !== item.id}
              dragging={unpinnedDraggingId === item.id}
              dragDeltaY={unpinnedDraggingId === item.id ? unpinnedDragDeltaY : 0}
              layoutShiftY={unpinnedLayoutShiftById.get(item.id) ?? 0}
              reordering={unpinnedDraggingId != null}
              actionLabel={`Mark done: ${previewLabel(item.text)}`}
              noteId={note.id}
              onArchive={(completionNote) => void archiveListItem(note.id, item.id, completionNote)}
              onTogglePin={() => void toggleListItemPin(note.id, item.id)}
              onToggleImportant={() => void toggleListItemImportant(note.id, item.id)}
              onAddToToday={() => void handlePromoteItem(item, todayKey())}
              onAddToTomorrow={() => void handlePromoteItem(item, shiftDay(todayKey(), 1))}
              linkedTask={linkedTaskByItemId.get(item.id)}
              onStartEdit={() => setEditingId(item.id)}
              onEndEdit={() => setEditingId(null)}
              onSaveText={(text) => void updateListItemText(note.id, item.id, text)}
              onDelete={() => void handleDeleteItem(item)}
              onGripPointerDown={(event) => {
                event.preventDefault()
                event.currentTarget.setPointerCapture(event.pointerId)
                startUnpinnedDrag(item.id, event.clientY)
              }}
            />
          ))}
          <ListItemComposer
            noteId={note.id}
            inputRef={composerRef}
            embedded={hasActive}
          />
        </ListSection>
      </div>
    </div>
  )
}

function previewLabel(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > 48 ? `${flat.slice(0, 47)}…` : flat
}

function ListSection({
  title,
  label,
  variant = 'default',
  children,
}: {
  title?: string
  label: string
  variant?: 'default' | 'pinned'
  children: ReactNode
}) {
  return (
    <section className={cn(title ? 'mb-3' : '')} data-tone={variant === 'pinned' ? 'blue' : undefined}>
      {title && (
        <h3 className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-faint">
          {variant === 'pinned' && (
            <PinIcon size="xs" className="text-[var(--tone-fg)]" strokeWidth={ICON_STROKE_STRONG} />
          )}
          {title}
        </h3>
      )}
      <ul
        aria-label={label}
        className={cn(
          'rounded-2xl border border-card-line bg-surface shadow-[0_1px_0_rgba(15,23,42,0.04)]',
          variant === 'pinned' && 'border-[var(--tone-line)] bg-[var(--tone-wash)]',
        )}
      >
        {children}
      </ul>
    </section>
  )
}

function ListItemsPanel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ListSection label={label}>
      {children}
    </ListSection>
  )
}

function ListItemDraftForm({
  fieldId,
  draft,
  onDraftChange,
  inputRef,
  placeholder,
  submitLabel,
  submitAriaLabel,
  hint,
  active,
  autoFocus,
  onSubmit,
  onFocus,
  onBlur,
  onKeyDown,
}: {
  fieldId: string
  draft: string
  onDraftChange: (value: string) => void
  inputRef: RefObject<HTMLTextAreaElement | null>
  placeholder: string
  submitLabel: string
  submitAriaLabel: string
  hint: string
  active: boolean
  autoFocus?: boolean
  onSubmit: () => void
  onFocus?: () => void
  onBlur?: () => void
  onKeyDown?: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
}) {
  const resize = useCallback(() => {
    const node = inputRef.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, 132)}px`
  }, [inputRef])

  useEffect(() => {
    resize()
  }, [draft, resize])

  useEffect(() => {
    if (!autoFocus) return
    const node = inputRef.current
    if (!node) return
    node.focus()
    node.setSelectionRange(node.value.length, node.value.length)
    resize()
  }, [autoFocus, inputRef, resize])

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className={cn(
        'transition-[background-color] duration-200',
        active && 'bg-surface-hover/60',
      )}
    >
      <div className="flex items-start gap-3 px-3.5 py-3">
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border border-dashed border-control-line',
            active ? 'border-accent/40 bg-accent-soft/50' : 'bg-transparent',
          )}
        />
        <div className="min-w-0 flex-1">
          <label htmlFor={fieldId} className="sr-only">{submitAriaLabel}</label>
          <textarea
            ref={inputRef}
            id={fieldId}
            value={draft}
            rows={1}
            enterKeyHint="done"
            placeholder={placeholder}
            onFocus={onFocus}
            onBlur={onBlur}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={onKeyDown}
            className="block w-full resize-none overflow-y-auto bg-transparent text-[14px] font-[450] leading-[1.45] text-fg outline-none placeholder:text-fg-faint"
          />
          {active && (
            <p className="mt-1.5 text-[11px] text-fg-faint">{hint}</p>
          )}
        </div>
        {draft.trim().length > 0 && (
          <button
            type="submit"
            aria-label={submitAriaLabel}
            className="mt-0.5 inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-accent px-3 text-[12px] font-medium text-accent-fg transition-colors hover:bg-accent-hover animate-fade-in"
          >
            {submitLabel}
            <ArrowDownLeftIcon size="xs" strokeWidth={ICON_STROKE_STRONG} />
          </button>
        )}
      </div>
    </form>
  )
}

function ListItemComposer({
  noteId,
  inputRef,
  embedded,
}: {
  noteId: string
  inputRef: RefObject<HTMLTextAreaElement | null>
  embedded: boolean
}) {
  const [draft, setDraft] = useState('')
  const [focused, setFocused] = useState(false)
  const saving = useRef(false)
  const expanded = focused || draft.length > 0

  async function commit() {
    const text = draft.trim()
    if (!text || saving.current) return
    saving.current = true
    try {
      await addListItem(noteId, text)
      setDraft('')
      inputRef.current?.focus()
    } finally {
      saving.current = false
    }
  }

  return (
    <li className={cn(embedded && 'border-t border-line')}>
      <ListItemDraftForm
        fieldId={`list-add-${noteId}`}
        draft={draft}
        onDraftChange={setDraft}
        inputRef={inputRef}
        placeholder={embedded ? 'Add another item…' : 'Type a note, idea, or paragraph…'}
        submitLabel="Add"
        submitAriaLabel="Add list item"
        hint="Enter to add · Shift+Enter for a new line"
        active={expanded}
        onSubmit={() => void commit()}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            void commit()
          }
        }}
      />
    </li>
  )
}

function ListItemEditRow({
  item,
  onSaveText,
  onEndEdit,
}: {
  item: ListNoteItem
  onSaveText: (text: string) => void
  onEndEdit: () => void
}) {
  const [draft, setDraft] = useState(item.text)
  const editRef = useRef<HTMLTextAreaElement>(null)
  const savingEdit = useRef(false)
  const dismissEdit = useRef(false)

  function commitEdit() {
    if (savingEdit.current || dismissEdit.current) {
      dismissEdit.current = false
      return
    }
    const next = draft.trim()
    if (!next) {
      onEndEdit()
      return
    }
    savingEdit.current = true
    if (next !== item.text) onSaveText(next)
    onEndEdit()
    savingEdit.current = false
  }

  function cancelEdit() {
    dismissEdit.current = true
    onEndEdit()
  }

  return (
    <ListItemDraftForm
      fieldId={`edit-${item.id}`}
      draft={draft}
      onDraftChange={setDraft}
      inputRef={editRef}
      placeholder="Type a note, idea, or paragraph…"
      submitLabel="Save"
      submitAriaLabel="Edit list item"
      hint="Enter to save · Shift+Enter for a new line · Esc to cancel"
      active
      autoFocus
      onSubmit={commitEdit}
      onBlur={commitEdit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          cancelEdit()
        }
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault()
          commitEdit()
        }
      }}
    />
  )
}

function SubNoteField({
  fieldId,
  draft,
  onDraftChange,
  inputRef,
  placeholder,
  autoFocus,
  onSubmit,
  onBlur,
  onKeyDown,
}: {
  fieldId: string
  draft: string
  onDraftChange: (value: string) => void
  inputRef: RefObject<HTMLTextAreaElement | null>
  placeholder: string
  autoFocus?: boolean
  onSubmit: () => void
  onBlur?: () => void
  onKeyDown?: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
}) {
  const resize = useCallback(() => {
    const node = inputRef.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, 72)}px`
  }, [inputRef])

  useEffect(() => {
    resize()
  }, [draft, resize])

  useEffect(() => {
    if (!autoFocus) return
    const node = inputRef.current
    if (!node) return
    node.focus()
    node.setSelectionRange(node.value.length, node.value.length)
    resize()
  }, [autoFocus, inputRef, resize])

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className="py-1"
    >
      <label htmlFor={fieldId} className="sr-only">
        Nested note
      </label>
      <textarea
        ref={inputRef}
        id={fieldId}
        value={draft}
        rows={1}
        enterKeyHint="done"
        placeholder={placeholder}
        onBlur={onBlur}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={onKeyDown}
        className="block w-full resize-none overflow-y-auto bg-transparent py-0.5 text-[12px] leading-[1.35] text-fg outline-none placeholder:text-fg-faint"
      />
    </form>
  )
}

function ListItemSubNoteRow({
  noteId,
  itemId,
  entry,
  onDelete,
}: {
  noteId: Id
  itemId: Id
  entry: { id: Id; text: string }
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(entry.text)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  async function save() {
    const next = draft.trim()
    if (!next) {
      await deleteListItemSubNote(noteId, itemId, entry.id)
      onDelete()
      return
    }
    if (next !== entry.text) {
      await updateListItemSubNote(noteId, itemId, entry.id, next)
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <li className="py-0.5">
        <SubNoteField
          fieldId={`subnote-${entry.id}`}
          draft={draft}
          onDraftChange={setDraft}
          inputRef={inputRef}
          placeholder="Note…"
          autoFocus
          onSubmit={() => void save()}
          onBlur={() => void save()}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              setDraft(entry.text)
              setEditing(false)
            }
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              void save()
            }
          }}
        />
      </li>
    )
  }

  return (
    <li className="group/sub flex items-start gap-1.5 py-0.5">
      <span aria-hidden="true" className="mt-[0.45rem] w-2 shrink-0 text-center text-[10px] leading-none text-fg-faint">
        ·
      </span>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="min-w-0 flex-1 rounded px-0.5 py-0.5 text-left transition-colors hover:bg-bg-sunk/60"
        aria-label={`Edit note: ${previewLabel(entry.text)}`}
      >
        <LinkifiedText
          text={entry.text}
          className="block text-[12px] leading-[1.35] text-fg-muted"
        />
      </button>
      <button
        type="button"
        aria-label={`Delete note “${previewLabel(entry.text)}”`}
        onClick={() => void deleteListItemSubNote(noteId, itemId, entry.id).then(onDelete)}
        className={cn(
          'mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded text-fg-faint',
          'opacity-0 transition-opacity hover:bg-bg-sunk hover:text-danger group-hover/sub:opacity-100',
        )}
      >
        <XIcon size="xs" />
      </button>
    </li>
  )
}

function ListItemSubNotes({
  noteId,
  itemId,
  notes,
  adding,
  onAdded,
  onCancelAdd,
}: {
  noteId: Id
  itemId: Id
  notes: ListNoteItem['notes']
  adding: boolean
  onAdded: () => void
  onCancelAdd: () => void
}) {
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const entries = notes ?? []

  async function commit() {
    const text = draft.trim()
    if (!text) {
      onCancelAdd()
      return
    }
    await addListItemSubNote(noteId, itemId, text)
    setDraft('')
    onAdded()
  }

  if (entries.length === 0 && !adding) return null

  return (
    <ul
      className={cn(
        'mb-1.5 ml-[2.15rem] border-l border-line/40 pl-2.5 pr-2.5 sm:ml-[2.35rem]',
        entries.length > 0 && adding && 'pb-0.5',
      )}
    >
      {entries.map((entry) => (
        <ListItemSubNoteRow
          key={entry.id}
          noteId={noteId}
          itemId={itemId}
          entry={entry}
          onDelete={() => {}}
        />
      ))}
      {adding && (
        <li className="py-0.5">
          <SubNoteField
            fieldId={`subnote-add-${itemId}`}
            draft={draft}
            onDraftChange={setDraft}
            inputRef={inputRef}
            placeholder="Note…"
            autoFocus
            onSubmit={() => void commit()}
            onBlur={() => {
              if (!draft.trim()) onCancelAdd()
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                setDraft('')
                onCancelAdd()
              }
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void commit()
              }
            }}
          />
        </li>
      )}
    </ul>
  )
}

function ListItemRow({
  item,
  noteId,
  rowRef,
  done = false,
  editing = false,
  showPinnedBadge = true,
  sortable = false,
  dragging = false,
  dragDeltaY = 0,
  layoutShiftY = 0,
  reordering = false,
  actionLabel,
  onToggle,
  onArchive,
  onTogglePin,
  onToggleImportant,
  onAddToToday,
  onAddToTomorrow,
  linkedTask,
  onStartEdit,
  onEndEdit,
  onSaveText,
  onDelete,
  onGripPointerDown,
}: {
  item: ListNoteItem
  noteId?: Id
  rowRef?: (node: HTMLLIElement | null) => void
  done?: boolean
  editing?: boolean
  showPinnedBadge?: boolean
  sortable?: boolean
  dragging?: boolean
  dragDeltaY?: number
  layoutShiftY?: number
  reordering?: boolean
  actionLabel: string
  onToggle?: () => void
  onArchive?: (completionNote: string | null) => void
  onTogglePin?: () => void
  onToggleImportant?: () => void
  onAddToToday?: () => void
  onAddToTomorrow?: () => void
  linkedTask?: Todo
  onStartEdit: () => void
  onEndEdit: () => void
  onSaveText: (text: string) => void
  onDelete: () => void
  onGripPointerDown?: (event: React.PointerEvent<HTMLButtonElement>) => void
}) {
  const { showDay } = useUi()
  const [menuOpen, setMenuOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [addingNote, setAddingNote] = useState(false)
  const pinned = isItemPinned(item)
  const important = isItemImportant(item)
  const createdLabel = formatInstantStamp(item.createdAt)
  const label = previewLabel(item.text)
  const subNotes = item.notes ?? []

  if (editing) {
    return (
      <li className="border-b border-line last:border-b-0">
        <ListItemEditRow item={item} onSaveText={onSaveText} onEndEdit={onEndEdit} />
      </li>
    )
  }

  const checkbox =
    done || !onArchive ? (
      <Checkbox
        checked={done}
        onChange={() => onToggle?.()}
        label={actionLabel}
        className="mt-0.5"
      />
    ) : (
      <ArchiveMenu
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        onArchive={onArchive}
        itemLabel={item.text}
        trigger={
          <Checkbox
            checked={false}
            onChange={() => setArchiveOpen(true)}
            label={actionLabel}
            className="mt-0.5"
          />
        }
      />
    )

  return (
    <li
      ref={rowRef}
      data-tone={
        important && !done
          ? 'amber'
          : showPinnedBadge && pinned && !done
            ? 'blue'
            : undefined
      }
      className={cn(
        'group/row relative border-b border-line last:border-b-0',
        dragging
          ? 'z-20 touch-none rounded-xl border-transparent bg-surface shadow-pop ring-1 ring-accent/20'
          : cn(
              'transition-[transform,colors] duration-200 ease-out hover:bg-surface-hover',
              reordering && layoutShiftY !== 0 && 'relative z-10',
            ),
        showPinnedBadge && pinned && !done && !dragging && 'bg-[var(--tone-wash)]',
        important && !done && !dragging && 'bg-[var(--tone-wash)]',
      )}
      style={{
        transform: dragging
          ? `translateY(${dragDeltaY}px) scale(1.01)`
          : layoutShiftY !== 0
            ? `translateY(${layoutShiftY}px)`
            : undefined,
      }}
    >
      <div
        className={cn(
          'relative flex items-start gap-2 py-2.5 sm:py-3',
          important && !done ? 'pl-3 pr-2.5 sm:pl-3.5 sm:pr-3.5' : 'px-2.5 sm:px-3.5',
        )}
      >
        {important && !done && (
          <span
            data-tone="amber"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[var(--tone-solid)]"
          />
        )}

        {checkbox}

        <div className="min-w-0 flex-1">
          <div className="rounded-lg py-0.5 text-left text-fg">
            <LinkifiedText
              text={item.text}
              className={cn(
                'block text-[14px] font-[450] leading-[1.45]',
                done && 'text-fg-subtle',
              )}
            />
          </div>
          {done && item.completionNote && (
            <div className="mt-1.5 w-full min-w-0 rounded-lg bg-bg-sunk/80 px-2.5 py-2 text-[12px] leading-[1.45] text-fg-subtle">
              <LinkifiedText
                text={item.completionNote}
                className="block w-full min-w-0 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
              />
            </div>
          )}
          {(createdLabel || linkedTask || (showPinnedBadge && pinned && !done) || subNotes.length > 0) && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {createdLabel && (
                <time
                  dateTime={new Date(item.createdAt!).toISOString()}
                  className="text-[11px] leading-none text-fg-faint"
                >
                  Added {createdLabel}
                </time>
              )}
              {linkedTask && !done && (
                <LinkChip
                  label={`Open linked task “${linkedTask.title}”`}
                  onClick={() => showDay('plan')}
                >
                  <ListTodoIcon size="xs" aria-hidden="true" />
                  In plan
                </LinkChip>
              )}
              {showPinnedBadge && pinned && !done && (
                <span
                  data-tone="blue"
                  className="inline-flex rounded-full bg-[var(--tone-bg)] px-2 py-0.5 text-[10px] font-semibold leading-none text-[var(--tone-fg)]"
                >
                  Pinned
                </span>
              )}
              {subNotes.length > 0 && !done && (
                <span className="text-[10px] leading-none text-fg-faint">
                  · {subNotes.length} note{subNotes.length === 1 ? '' : 's'}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Popover
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            align="end"
            side="top"
            portal
            trigger={
              <IconButton
                label={`Options for “${label}”`}
                size="sm"
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <EllipsisIcon size="md" />
              </IconButton>
            }
          >
            {!done && (
              <PopoverItem
                onClick={() => {
                  setMenuOpen(false)
                  onStartEdit()
                }}
              >
                <PenLineIcon size="sm" />
                Edit item
              </PopoverItem>
            )}
            {!done && noteId && (
              <PopoverItem
                onClick={() => {
                  setMenuOpen(false)
                  setAddingNote(true)
                }}
              >
                <FileTextIcon size="sm" />
                Add note
              </PopoverItem>
            )}
            {!done && (onTogglePin || onToggleImportant || onAddToToday) && (
              <div className="my-1 h-px bg-line" />
            )}
            {!done && onTogglePin && (
              <PopoverItem
                onClick={() => {
                  setMenuOpen(false)
                  onTogglePin()
                }}
              >
                <PinIcon
                  size="sm"
                  className={cn(pinned && 'text-accent')}
                  strokeWidth={pinned ? ICON_STROKE_STRONG : undefined}
                />
                {pinned ? 'Unpin' : 'Pin to top'}
              </PopoverItem>
            )}
            {!done && onToggleImportant && (
              <PopoverItem
                onClick={() => {
                  setMenuOpen(false)
                  onToggleImportant()
                }}
              >
                <StarIcon
                  size="sm"
                  className={cn(important && 'text-amber-600')}
                  strokeWidth={important ? ICON_STROKE_STRONG : undefined}
                />
                {important ? 'Remove important' : 'Mark important'}
              </PopoverItem>
            )}
            {!done && onAddToToday && (
              <PopoverItem
                onClick={() => {
                  setMenuOpen(false)
                  onAddToToday()
                }}
              >
                <ListTodoIcon size="sm" />
                Add to today
              </PopoverItem>
            )}
            {!done && onAddToTomorrow && (
              <PopoverItem
                onClick={() => {
                  setMenuOpen(false)
                  onAddToTomorrow()
                }}
              >
                <ListTodoIcon size="sm" />
                Add to tomorrow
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
          {sortable && (
            <button
              type="button"
              aria-label={`Drag to reorder “${previewLabel(item.text)}”`}
              onPointerDown={onGripPointerDown}
              className={cn(
                'mt-0.5 inline-flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-fg-faint transition-[color,background-color,box-shadow,transform]',
                'hover:bg-bg-sunk hover:text-fg-subtle active:cursor-grabbing',
                dragging && 'cursor-grabbing bg-bg-sunk text-fg',
              )}
            >
              <GripVerticalIcon size="md" />
            </button>
          )}
        </div>
      </div>

      {!done && noteId && (
        <ListItemSubNotes
          noteId={noteId}
          itemId={item.id}
          notes={item.notes}
          adding={addingNote}
          onAdded={() => setAddingNote(false)}
          onCancelAdd={() => setAddingNote(false)}
        />
      )}
    </li>
  )
}
