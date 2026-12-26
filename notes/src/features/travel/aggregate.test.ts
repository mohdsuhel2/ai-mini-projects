import { describe, expect, it } from 'vitest'
import { groupExpensesByDay, summarisePeople, tripExpenseTotal } from './aggregate'
import type { TripExpense, TripMember } from '@/types'

const members: TripMember[] = [
  {
    id: 'a',
    tripId: 't1',
    name: 'Alex',
    order: 10,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'b',
    tripId: 't1',
    name: 'Sam',
    order: 20,
    createdAt: 1,
    updatedAt: 1,
  },
]

function expense(partial: Partial<TripExpense> & Pick<TripExpense, 'id' | 'amount' | 'date'>): TripExpense {
  return {
    tripId: 't1',
    title: 'Test',
    category: 'food',
    paidByMemberId: 'a',
    createdAt: 1,
    updatedAt: 1,
    ...partial,
  }
}

describe('tripExpenseTotal', () => {
  it('sums amounts', () => {
    expect(
      tripExpenseTotal([
        expense({ id: '1', amount: 100, date: '2026-01-01' }),
        expense({ id: '2', amount: 50.5, date: '2026-01-02' }),
      ]),
    ).toBe(150.5)
  })
})

describe('groupExpensesByDay', () => {
  it('groups and totals per day, newest day first', () => {
    const groups = groupExpensesByDay([
      expense({ id: '1', amount: 100, date: '2026-01-01' }),
      expense({ id: '2', amount: 40, date: '2026-01-02' }),
      expense({ id: '3', amount: 10, date: '2026-01-02' }),
    ])
    expect(groups.map((g) => g.day)).toEqual(['2026-01-02', '2026-01-01'])
    expect(groups[0].total).toBe(50)
  })
})

describe('summarisePeople', () => {
  it('splits shared costs evenly', () => {
    const summary = summarisePeople(members, [
      expense({ id: '1', amount: 200, date: '2026-01-01', paidByMemberId: 'a' }),
    ])
    const alex = summary.find((s) => s.memberId === 'a')!
    const sam = summary.find((s) => s.memberId === 'b')!
    expect(alex.paid).toBe(200)
    expect(sam.paid).toBe(0)
    expect(alex.share).toBe(100)
    expect(sam.share).toBe(100)
    expect(alex.balance).toBe(100)
    expect(sam.balance).toBe(-100)
  })
})