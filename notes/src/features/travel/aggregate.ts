import { compareDayKeys } from '@/lib/date/day-key'
import type { DayKey, Id, TripExpense, TripMember } from '@/types'

export interface DayExpenseGroup {
  day: DayKey
  expenses: TripExpense[]
  total: number
}

export interface PersonSpendSummary {
  memberId: Id
  name: string
  /** What they paid at the counter. */
  paid: number
  /** Their fair share across shared expenses. */
  share: number
  /** Paid minus share — positive means others owe them. */
  balance: number
}

function splitMembers(expense: TripExpense, members: TripMember[]): Id[] {
  const active = members.map((m) => m.id)
  if (active.length === 0) return []
  const picked = (expense.splitMemberIds ?? []).filter((id) => active.includes(id))
  return picked.length > 0 ? picked : active
}

export function groupExpensesByDay(expenses: TripExpense[]): DayExpenseGroup[] {
  const map = new Map<DayKey, TripExpense[]>()
  for (const expense of expenses) {
    const list = map.get(expense.date) ?? []
    list.push(expense)
    map.set(expense.date, list)
  }
  const groups: DayExpenseGroup[] = []
  for (const [day, rows] of map) {
    const total = rows.reduce((sum, e) => sum + e.amount, 0)
    groups.push({
      day,
      expenses: rows.sort((a, b) => b.createdAt - a.createdAt),
      total,
    })
  }
  return groups.sort((a, b) => compareDayKeys(b.day, a.day))
}

export function tripExpenseTotal(expenses: TripExpense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0)
}

export function summarisePeople(
  members: TripMember[],
  expenses: TripExpense[],
): PersonSpendSummary[] {
  const paid = new Map<Id, number>()
  const share = new Map<Id, number>()
  for (const member of members) {
    paid.set(member.id, 0)
    share.set(member.id, 0)
  }

  for (const expense of expenses) {
    const amount = expense.amount
    if (!Number.isFinite(amount) || amount <= 0) continue

    if (expense.paidByMemberId && paid.has(expense.paidByMemberId)) {
      paid.set(expense.paidByMemberId, (paid.get(expense.paidByMemberId) ?? 0) + amount)
    }

    const splits = splitMembers(expense, members)
    if (splits.length === 0) continue
    const each = amount / splits.length
    for (const id of splits) {
      if (share.has(id)) share.set(id, (share.get(id) ?? 0) + each)
    }
  }

  return members.map((member) => {
    const p = paid.get(member.id) ?? 0
    const s = share.get(member.id) ?? 0
    return {
      memberId: member.id,
      name: member.name,
      paid: roundMoney(p),
      share: roundMoney(s),
      balance: roundMoney(p - s),
    }
  })
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}