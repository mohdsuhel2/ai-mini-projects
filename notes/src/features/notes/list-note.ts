import type { Id, Instant, ListNoteItem, ListNoteSubItem, Note } from '@/types'

export const UNTITLED_LIST = 'Untitled list'

export function isListNote(note: Note): boolean {
  return note.kind === 'list'
}

export function isItemPinned(item: ListNoteItem): boolean {
  return item.pinnedAt != null
}

export function isItemImportant(item: ListNoteItem): boolean {
  return item.importantAt != null
}

function itemSortKey(item: ListNoteItem): number {
  return item.order ?? item.createdAt ?? 0
}

export function activeListItems(note: Note): ListNoteItem[] {
  return sortedActiveListItems(note)
}

export function sortedActiveListItems(note: Note): ListNoteItem[] {
  const active = (note.items ?? []).filter((item) => item.archivedAt == null)
  const pinned = active
    .filter(isItemPinned)
    .sort((a, b) => itemSortKey(a) - itemSortKey(b))
  const unpinned = active
    .filter((item) => !isItemPinned(item))
    .sort((a, b) => itemSortKey(a) - itemSortKey(b))
  return [...pinned, ...unpinned]
}

export function pinnedListItems(note: Note): ListNoteItem[] {
  return sortedActiveListItems(note).filter(isItemPinned)
}

export function unpinnedListItems(note: Note): ListNoteItem[] {
  return sortedActiveListItems(note).filter((item) => !isItemPinned(item))
}

function activeItemsFrom(items: ListNoteItem[]): ListNoteItem[] {
  const active = items.filter((item) => item.archivedAt == null)
  const pinned = active
    .filter(isItemPinned)
    .sort((a, b) => itemSortKey(a) - itemSortKey(b))
  const unpinned = active
    .filter((item) => !isItemPinned(item))
    .sort((a, b) => itemSortKey(a) - itemSortKey(b))
  return [...pinned, ...unpinned]
}

function maxOrderIn(items: ListNoteItem[]): number {
  return items.reduce((highest, item) => Math.max(highest, itemSortKey(item)), 0)
}

export function archivedListItems(note: Note): ListNoteItem[] {
  return (note.items ?? [])
    .filter((item) => item.archivedAt != null)
    .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0))
}

export function nextListItemOrder(items: ListNoteItem[]): number {
  const active = items.filter((item) => item.archivedAt == null)
  const max = active.reduce((highest, item) => Math.max(highest, itemSortKey(item)), 0)
  return max + 10
}

/** Active ids in the order they would appear after a drop. */
export function buildPreviewIds(
  ids: Id[],
  draggedId: Id,
  insertBeforeId: Id | null,
  lockedIds: ReadonlySet<Id> = new Set(),
): Id[] {
  if (lockedIds.has(draggedId)) return ids

  const movable = ids.filter((id) => !lockedIds.has(id))
  const movableWithoutDragged = movable.filter((id) => id !== draggedId)
  let insertAt =
    insertBeforeId === null
      ? movableWithoutDragged.length
      : movableWithoutDragged.findIndex((id) => id === insertBeforeId)
  if (insertAt < 0) insertAt = movableWithoutDragged.length

  const reorderedMovable = [...movableWithoutDragged]
  reorderedMovable.splice(insertAt, 0, draggedId)

  const next = [...ids]
  let movableIndex = 0
  for (let index = 0; index < ids.length; index++) {
    if (!lockedIds.has(ids[index])) {
      next[index] = reorderedMovable[movableIndex++]
    }
  }
  return next
}

/** Vertical shift (px) for each row while a drag preview is active. */
export function layoutShifts(
  ids: Id[],
  previewIds: Id[],
  heights: Map<Id, number>,
  draggedId: Id,
): Map<Id, number> {
  const tops = (order: Id[]) => {
    const map = new Map<Id, number>()
    let y = 0
    for (const id of order) {
      map.set(id, y)
      y += heights.get(id) ?? 0
    }
    return map
  }

  const originalTops = tops(ids)
  const previewTops = tops(previewIds)
  const shifts = new Map<Id, number>()

  for (const id of ids) {
    if (id === draggedId) continue
    shifts.set(id, (previewTops.get(id) ?? 0) - (originalTops.get(id) ?? 0))
  }

  return shifts
}

export function reorderActiveListItems(
  items: ListNoteItem[],
  draggedId: Id,
  insertBeforeId: Id | null,
): ListNoteItem[] {
  const active = activeItemsFrom(items)
  const dragged = active.find((item) => item.id === draggedId)
  if (!dragged) return items

  const pinned = active.filter(isItemPinned)
  const unpinned = active.filter((item) => !isItemPinned(item))

  const previewIds = isItemPinned(dragged)
    ? [
        ...buildPreviewIds(pinned.map((item) => item.id), draggedId, insertBeforeId),
        ...unpinned.map((item) => item.id),
      ]
    : [
        ...pinned.map((item) => item.id),
        ...buildPreviewIds(unpinned.map((item) => item.id), draggedId, insertBeforeId),
      ]

  const orderById = new Map(previewIds.map((id, index) => [id, (index + 1) * 10]))
  return items.map((item) => (orderById.has(item.id) ? { ...item, order: orderById.get(item.id) } : item))
}

export function listNotePreview(note: Note, maxLen = 60): string {
  const active = activeListItems(note)
  if (active.length === 0) {
    const archived = archivedListItems(note)
    return archived.length > 0 ? `${archived.length} archived` : ''
  }
  const first = active[0].text.replace(/\s+/g, ' ').trim()
  const clipped = first.length > maxLen ? `${first.slice(0, maxLen - 1)}…` : first
  if (active.length === 1) return clipped
  return `${clipped} · ${active.length} items`
}

export function listItemsForSearch(note: Note): string {
  return (note.items ?? [])
    .flatMap((item) => [
      item.text,
      item.completionNote ?? '',
      ...(item.notes ?? []).map((entry) => entry.text),
    ])
    .filter(Boolean)
    .join('\n')
}

export function sortArchivedLast(items: ListNoteItem[]): ListNoteItem[] {
  const active = items.filter((item) => item.archivedAt == null)
  const archived = items
    .filter((item) => item.archivedAt != null)
    .sort((a, b) => (a.archivedAt ?? 0) - (b.archivedAt ?? 0))
  return [...active, ...archived]
}

export function patchListItem(
  items: ListNoteItem[],
  itemId: Id,
  patch: Partial<
    Pick<ListNoteItem, 'text' | 'archivedAt' | 'pinnedAt' | 'importantAt' | 'order' | 'completionNote' | 'notes'>
  >,
): ListNoteItem[] {
  return items.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
}

export function withArchivedAt(
  items: ListNoteItem[],
  itemId: Id,
  archivedAt: Instant | null,
  completionNote?: string | null,
): ListNoteItem[] {
  const patch =
    archivedAt != null
      ? {
          archivedAt,
          pinnedAt: null,
          completionNote: completionNote?.trim() || null,
        }
      : { archivedAt, completionNote: null }
  return sortArchivedLast(patchListItem(items, itemId, patch))
}

export function appendSubNote(
  items: ListNoteItem[],
  itemId: Id,
  subNote: ListNoteSubItem,
): ListNoteItem[] {
  return items.map((item) =>
    item.id === itemId ? { ...item, notes: [...(item.notes ?? []), subNote] } : item,
  )
}

export function updateSubNote(
  items: ListNoteItem[],
  itemId: Id,
  subNoteId: Id,
  text: string,
): ListNoteItem[] {
  return items.map((item) => {
    if (item.id !== itemId) return item
    return {
      ...item,
      notes: (item.notes ?? []).map((entry) =>
        entry.id === subNoteId ? { ...entry, text } : entry,
      ),
    }
  })
}

export function removeSubNote(items: ListNoteItem[], itemId: Id, subNoteId: Id): ListNoteItem[] {
  return items.map((item) =>
    item.id === itemId
      ? { ...item, notes: (item.notes ?? []).filter((entry) => entry.id !== subNoteId) }
      : item,
  )
}

export function toggleItemTimestamp(
  items: ListNoteItem[],
  itemId: Id,
  field: 'pinnedAt' | 'importantAt',
  stamp: Instant,
): ListNoteItem[] {
  return items.map((item) => {
    if (item.id !== itemId) return item
    const active = item[field] != null
    return { ...item, [field]: active ? null : stamp }
  })
}

/** Pin moves the item into the top section; unpin returns it to the bottom of active items. */
export function toggleItemPin(items: ListNoteItem[], itemId: Id, stamp: Instant): ListNoteItem[] {
  const target = items.find((item) => item.id === itemId)
  if (!target || target.archivedAt != null) return items

  const active = activeItemsFrom(items)
  if (isItemPinned(target)) {
    const unpinned = active.filter((item) => !isItemPinned(item) && item.id !== itemId)
    return patchListItem(items, itemId, {
      pinnedAt: null,
      order: maxOrderIn(unpinned) + 10,
    })
  }

  const pinned = active.filter(isItemPinned)
  return patchListItem(items, itemId, {
    pinnedAt: stamp,
    order: maxOrderIn(pinned) + 10,
  })
}

export function removeListItem(items: ListNoteItem[], itemId: Id): ListNoteItem[] {
  return items.filter((item) => item.id !== itemId)
}

export function insertListItem(items: ListNoteItem[], item: ListNoteItem): ListNoteItem[] {
  return sortArchivedLast([...items.filter((entry) => entry.id !== item.id), item])
}
