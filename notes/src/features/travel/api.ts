import { db } from '@/lib/db/database'
import { liveOnly, newId, now } from '@/lib/db/records'
import { todayKey } from '@/lib/date/day-key'
import type { DayKey, Id, TravelSpendCategory, Trip, TripExpense, TripMember } from '@/types'

export async function listTrips(): Promise<Trip[]> {
  const rows = await db().trips.orderBy('updatedAt').reverse().toArray()
  return liveOnly(rows)
}

export async function getTrip(id: Id): Promise<Trip | undefined> {
  const row = await db().trips.get(id)
  return row && !row.deletedAt ? row : undefined
}

export async function listMembersForTrip(tripId: Id): Promise<TripMember[]> {
  const rows = await db().tripMembers.where('tripId').equals(tripId).toArray()
  return liveOnly(rows).sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
}

export async function listExpensesForTrip(tripId: Id): Promise<TripExpense[]> {
  const rows = await db().tripExpenses.where('tripId').equals(tripId).toArray()
  return liveOnly(rows)
}

export async function createTrip(name: string): Promise<Id> {
  const title = name.trim()
  if (!title) throw new Error('Give the trip a name')

  const stamp = now()
  const id = newId()
  await db().trips.add({
    id,
    name: title,
    currency: 'INR',
    createdAt: stamp,
    updatedAt: stamp,
  })
  return id
}

export async function renameTrip(id: Id, name: string): Promise<void> {
  const title = name.trim()
  if (!title) throw new Error('Give the trip a name')
  const stamp = now()
  await db().trips.update(id, { name: title, updatedAt: stamp })
}

export async function deleteTrip(id: Id): Promise<void> {
  const stamp = now()
  await db().transaction('rw', [db().trips, db().tripMembers, db().tripExpenses], async () => {
    await db().trips.update(id, { deletedAt: stamp, updatedAt: stamp })
    const members = await db().tripMembers.where('tripId').equals(id).toArray()
    const expenses = await db().tripExpenses.where('tripId').equals(id).toArray()
    await Promise.all([
      ...members.map((m) => db().tripMembers.update(m.id, { deletedAt: stamp, updatedAt: stamp })),
      ...expenses.map((e) => db().tripExpenses.update(e.id, { deletedAt: stamp, updatedAt: stamp })),
    ])
  })
}

export async function addTripMember(tripId: Id, name: string): Promise<Id> {
  const title = name.trim()
  if (!title) throw new Error('Add a name')

  const existing = await listMembersForTrip(tripId)
  const stamp = now()
  const id = newId()
  const order = existing.length > 0 ? Math.max(...existing.map((m) => m.order)) + 10 : 10
  await db().tripMembers.add({
    id,
    tripId,
    name: title,
    order,
    createdAt: stamp,
    updatedAt: stamp,
  })
  await db().trips.update(tripId, { updatedAt: stamp })
  return id
}

export async function removeTripMember(memberId: Id): Promise<void> {
  const member = await db().tripMembers.get(memberId)
  if (!member || member.deletedAt) return
  const stamp = now()
  await db().tripMembers.update(memberId, { deletedAt: stamp, updatedAt: stamp })
  await db().trips.update(member.tripId, { updatedAt: stamp })
}

export interface NewTripExpenseInput {
  tripId: Id
  title: string
  amount: number
  category: TravelSpendCategory
  date?: DayKey
  paidByMemberId?: Id | null
  splitMemberIds?: Id[] | null
}

export async function createTripExpense(input: NewTripExpenseInput): Promise<Id> {
  const title = input.title.trim()
  if (!title) throw new Error('What did you spend on?')
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('Enter a positive amount')
  }

  const members = await listMembersForTrip(input.tripId)
  const paidBy =
    input.paidByMemberId && members.some((m) => m.id === input.paidByMemberId)
      ? input.paidByMemberId
      : members[0]?.id ?? null

  const stamp = now()
  const id = newId()
  await db().tripExpenses.add({
    id,
    tripId: input.tripId,
    title,
    amount: Math.round(input.amount * 100) / 100,
    category: input.category,
    date: input.date ?? todayKey(),
    paidByMemberId: paidBy,
    splitMemberIds: input.splitMemberIds?.length ? input.splitMemberIds : null,
    createdAt: stamp,
    updatedAt: stamp,
  })
  await db().trips.update(input.tripId, { updatedAt: stamp })
  return id
}

export async function deleteTripExpense(expenseId: Id): Promise<void> {
  const expense = await db().tripExpenses.get(expenseId)
  if (!expense || expense.deletedAt) return
  const stamp = now()
  await db().tripExpenses.update(expenseId, { deletedAt: stamp, updatedAt: stamp })
  await db().trips.update(expense.tripId, { updatedAt: stamp })
}