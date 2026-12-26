import type { TravelSpendCategory } from '@/types'

export interface TravelCategoryDef {
  id: TravelSpendCategory
  label: string
  /** Short hint for first-time users. */
  hint?: string
}

/** Fixed chips — easy to scan on a phone without opening a dropdown. */
export const TRAVEL_SPEND_CATEGORIES: TravelCategoryDef[] = [
  { id: 'food', label: 'Food', hint: 'Meals, snacks, drinks' },
  { id: 'travel', label: 'Travel', hint: 'Taxi, fuel, tickets' },
  { id: 'stay', label: 'Stay', hint: 'Hotel, hostel, rent' },
  { id: 'shopping', label: 'Shopping', hint: 'Souvenirs, clothes' },
  { id: 'activities', label: 'Fun', hint: 'Tours, tickets, entry' },
  { id: 'other', label: 'Other' },
]

export function travelCategoryLabel(id: TravelSpendCategory): string {
  return TRAVEL_SPEND_CATEGORIES.find((c) => c.id === id)?.label ?? 'Other'
}