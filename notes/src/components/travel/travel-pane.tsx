'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { ChevronLeftIcon, PlusIcon, Trash2Icon, XIcon } from '@/lib/app-icons'
import { Button } from '@/components/common/button'
import { Chip } from '@/components/common/chip'
import { EmptyState } from '@/components/common/empty-state'
import { IconButton } from '@/components/common/icon-button'
import { TRAVEL_SPEND_CATEGORIES, travelCategoryLabel } from '@/features/travel/categories'
import {
  addTripMember,
  createTrip,
  createTripExpense,
  deleteTrip,
  deleteTripExpense,
  removeTripMember,
} from '@/features/travel/api'
import {
  groupExpensesByDay,
  summarisePeople,
  tripExpenseTotal,
} from '@/features/travel/aggregate'
import { useTripBundle, useTrips } from '@/hooks/use-data'
import { formatDayFull, formatDayLabel } from '@/lib/date/format'
import { todayKey } from '@/lib/date/day-key'
import { formatMoney } from '@/lib/money/format'
import { useUi } from '@/store/ui-context'
import { cn } from '@/lib/utils/cn'
import type { Id, TravelSpendCategory, Trip } from '@/types'

export function TravelPane() {
  const trips = useTrips()
  const [selectedId, setSelectedId] = useState<Id | null>(null)

  if (selectedId) {
    return <TripDetail tripId={selectedId} onBack={() => setSelectedId(null)} />
  }

  return <TripList trips={trips} onOpen={setSelectedId} />
}

function TripList({
  trips,
  onOpen,
}: {
  trips: Trip[] | undefined
  onOpen: (id: Id) => void
}) {
  const { notify } = useUi()
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)

  async function handleCreate() {
    try {
      const id = await createTrip(name)
      setName('')
      setCreating(false)
      notify('Trip created')
      onOpen(id)
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not create trip')
    }
  }

  if (!trips) {
    return <div className="h-40 animate-pulse rounded-2xl bg-line/40" aria-hidden />
  }

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-5">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-fg">Travel spend</h2>
        <p className="mt-1 text-[13px] text-fg-muted">
          Track a trip together — daily expenses, totals, and who paid what.
        </p>
      </header>

      {!creating ? (
        <Button
          variant="primary"
          className="mb-5 h-11 w-full rounded-xl text-[15px] sm:w-auto"
          onClick={() => setCreating(true)}
        >
          <PlusIcon size="lg" />
          New trip
        </Button>
      ) : (
        <SurfaceCard className="mb-5 space-y-3 p-4">
          <label className="block text-[13px] font-medium text-fg-muted">Trip name</label>
          <input
            autoFocus
            placeholder="e.g. Goa weekend"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleCreate()
              if (e.key === 'Escape') setCreating(false)
            }}
          />
          <div className="flex gap-2">
            <Button variant="primary" className="flex-1 rounded-xl" onClick={() => void handleCreate()}>
              Create
            </Button>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          </div>
        </SurfaceCard>
      )}

      {trips.length === 0 ? (
        <EmptyState
          title="No trips yet"
          hint="Create a trip, add your travel mates, then log each expense as you go."
          glyph="day"
        />
      ) : (
        <ul className="space-y-2">
          {trips.map((trip) => (
            <li key={trip.id}>
              <button
                type="button"
                onClick={() => onOpen(trip.id)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-4 text-left transition-colors hover:border-line-strong hover:bg-surface-hover active:scale-[0.99]"
              >
                <p className="truncate text-[16px] font-semibold text-fg">{trip.name}</p>
                <ChevronLeftIcon size="lg" className="rotate-180 text-fg-faint" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TripDetail({ tripId, onBack }: { tripId: Id; onBack: () => void }) {
  const bundle = useTripBundle(tripId)
  const { notify } = useUi()
  const [tab, setTab] = useState<'expenses' | 'people'>('expenses')
  const [showForm, setShowForm] = useState(false)

  const groups = useMemo(
    () => (bundle ? groupExpensesByDay(bundle.expenses) : []),
    [bundle],
  )
  const total = bundle ? tripExpenseTotal(bundle.expenses) : 0
  const people = bundle ? summarisePeople(bundle.members, bundle.expenses) : []

  if (!bundle?.trip) {
    return <div className="h-48 animate-pulse rounded-2xl bg-line/40" aria-hidden />
  }

  const { trip, members, expenses } = bundle
  const currency = trip.currency

  async function handleDeleteTrip() {
    if (!window.confirm(`Delete “${trip.name}” and all its expenses?`)) return
    await deleteTrip(tripId)
    notify('Trip deleted')
    onBack()
  }

  return (
    <div className="mx-auto max-w-2xl pb-8">
      <div className="mb-4 flex items-center gap-2">
        <IconButton label="Back to trips" onClick={onBack} className="shrink-0">
          <ChevronLeftIcon size="lg" />
        </IconButton>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[20px] font-semibold tracking-[-0.02em] text-fg">{trip.name}</h2>
        </div>
        <IconButton label="Delete trip" onClick={() => void handleDeleteTrip()} className="text-danger">
          <Trash2Icon size="lg" />
        </IconButton>
      </div>

      <SurfaceCard className="mb-5 bg-accent-soft/60 p-4">
        <p className="text-[12px] font-medium uppercase tracking-wide text-fg-subtle">Trip total</p>
        <p className="tnum mt-1 text-[28px] font-semibold tracking-tight text-fg">
          {formatMoney(total, currency)}
        </p>
        <p className="mt-1 text-[12.5px] text-fg-muted">
          {expenses.length} expense{expenses.length === 1 ? '' : 's'} across {groups.length} day
          {groups.length === 1 ? '' : 's'}
        </p>
      </SurfaceCard>

      <div className="mb-4 flex gap-2">
        <TabButton active={tab === 'expenses'} onClick={() => setTab('expenses')}>
          By day
        </TabButton>
        <TabButton active={tab === 'people'} onClick={() => setTab('people')}>
          Per person
        </TabButton>
      </div>

      {tab === 'people' && (
        <section className="mb-6 space-y-3">
          <PeopleManager tripId={tripId} members={members} />
          {people.length > 0 && (
            <ul className="space-y-2">
              {people.map((row) => (
                <li
                  key={row.memberId}
                  className="rounded-2xl border border-line bg-surface px-4 py-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-fg">{row.name}</p>
                    <p
                      className={cn(
                        'tnum text-[14px] font-semibold',
                        row.balance > 0.01
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.balance < -0.01
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-fg-muted',
                      )}
                    >
                      {row.balance > 0.01
                        ? `+${formatMoney(row.balance, currency)}`
                        : row.balance < -0.01
                          ? formatMoney(row.balance, currency)
                          : 'Settled'}
                    </p>
                  </div>
                  <p className="mt-1 text-[12.5px] text-fg-subtle">
                    Paid {formatMoney(row.paid, currency)} · Share {formatMoney(row.share, currency)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'expenses' && (
        <section className="space-y-4">
          {groups.length === 0 ? (
            <EmptyState
              title="No expenses yet"
              hint="Tap add expense — pick today’s date, what you bought, and the amount."
              glyph="day"
            />
          ) : (
            groups.map((group) => (
              <article key={group.day} className="rounded-2xl border border-line bg-surface">
                <header className="flex items-baseline justify-between border-b border-line px-4 py-3">
                  <div>
                    <p className="text-[15px] font-semibold text-fg">
                      {formatDayLabel(group.day)}
                    </p>
                    <p className="text-[12px] text-fg-subtle">{formatDayFull(group.day)}</p>
                  </div>
                  <p className="tnum text-[15px] font-semibold text-fg">
                    {formatMoney(group.total, currency)}
                  </p>
                </header>
                <ul className="divide-y divide-line">
                  {group.expenses.map((expense) => {
                    const payer = members.find((m) => m.id === expense.paidByMemberId)?.name
                    return (
                      <li key={expense.id} className="flex gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-medium text-fg">{expense.title}</p>
                          <p className="mt-0.5 text-[12px] text-fg-subtle">
                            {travelCategoryLabel(expense.category)}
                            {payer ? ` · Paid by ${payer}` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <p className="tnum text-[14px] font-semibold text-fg">
                            {formatMoney(expense.amount, currency)}
                          </p>
                          <IconButton
                            label="Remove expense"
                            className="size-8"
                            onClick={() =>
                              void deleteTripExpense(expense.id).then(() => notify('Removed'))
                            }
                          >
                            <XIcon size="md" />
                          </IconButton>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </article>
            ))
          )}
        </section>
      )}

      {showForm ? (
        <ExpenseForm
          tripId={tripId}
          members={members}
          currency={currency}
          onClose={() => setShowForm(false)}
        />
      ) : (
        <div className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 sm:static sm:mt-6 sm:inset-auto">
          <Button
            variant="primary"
            className="h-12 w-full rounded-2xl text-[15px] shadow-pop sm:max-w-xs"
            onClick={() => setShowForm(true)}
          >
            <PlusIcon size="lg" />
            Add expense
          </Button>
        </div>
      )}
    </div>
  )
}

function PeopleManager({
  tripId,
  members,
}: {
  tripId: Id
  members: { id: Id; name: string }[]
}) {
  const { notify } = useUi()
  const [name, setName] = useState('')

  async function add() {
    try {
      await addTripMember(tripId, name)
      setName('')
      notify('Added')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not add')
    }
  }

  return (
    <SurfaceCard className="space-y-3 p-4">
      <p className="text-[13px] font-medium text-fg">People on this trip</p>
      <LaunchChips members={members} onRemove={(id) => void removeTripMember(id)} />
      <div className="flex gap-2">
        <input
          placeholder="Add a name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={cn(inputClass, 'flex-1')}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void add()
          }}
        />
        <Button variant="secondary" onClick={() => void add()}>
          Add
        </Button>
      </div>
    </SurfaceCard>
  )
}

function LaunchChips({
  members,
  onRemove,
}: {
  members: { id: Id; name: string }[]
  onRemove: (id: Id) => void
}) {
  if (members.length === 0) {
    return <p className="text-[13px] text-fg-subtle">Add everyone splitting costs — you can always add more.</p>
  }
  return (
    <div className="flex flex-wrap gap-2">
      {members.map((m) => (
        <span
          key={m.id}
          className="inline-flex items-center gap-1 rounded-full border border-line bg-bg-sunk px-3 py-1.5 text-[13px] font-medium text-fg"
        >
          {m.name}
          <button
            type="button"
            aria-label={`Remove ${m.name}`}
            className="rounded-full p-0.5 text-fg-faint hover:text-danger"
            onClick={() => onRemove(m.id)}
          >
            <XIcon size="xs" />
          </button>
        </span>
      ))}
    </div>
  )
}

function ExpenseForm({
  tripId,
  members,
  currency,
  onClose,
}: {
  tripId: Id
  members: { id: Id; name: string }[]
  currency: string
  onClose: () => void
}) {
  const { notify } = useUi()
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => todayKey())
  const [category, setCategory] = useState<TravelSpendCategory>('food')
  const [paidBy, setPaidBy] = useState<Id | null>(members[0]?.id ?? null)

  async function save() {
    try {
      await createTripExpense({
        tripId,
        title,
        amount: Number.parseFloat(amount),
        category,
        date,
        paidByMemberId: paidBy,
      })
      notify('Expense saved')
      onClose()
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not save')
    }
  }

  return (
    <SurfaceCard className="fixed inset-x-0 bottom-0 z-40 max-h-[85dvh] overflow-y-auto rounded-t-3xl border border-line bg-surface p-4 shadow-pop sm:static sm:mt-6 sm:max-h-none sm:rounded-2xl">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[16px] font-semibold text-fg">Add expense</p>
        <IconButton label="Close" onClick={onClose}>
          <XIcon size="lg" />
        </IconButton>
      </div>

      <label className="mb-1 block text-[12.5px] font-medium text-fg-muted">What was it?</label>
      <input
        autoFocus
        placeholder="Dinner, taxi, tickets…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className={cn(inputClass, 'mb-4')}
      />

      <label className="mb-1 block text-[12.5px] font-medium text-fg-muted">Amount ({currency})</label>
      <input
        inputMode="decimal"
        type="number"
        min="0"
        step="0.01"
        placeholder="0"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className={cn(inputClass, 'tnum mb-4 text-[18px]')}
      />

      <label className="mb-2 block text-[12.5px] font-medium text-fg-muted">Date</label>
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className={cn(inputClass, 'mb-4')}
      />

      <p className="mb-2 text-[12.5px] font-medium text-fg-muted">Category</p>
      <div className="-mx-1 mb-4 flex flex-wrap gap-2 overflow-x-auto px-1 pb-1">
        {TRAVEL_SPEND_CATEGORIES.map((c) => (
          <Chip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
            {c.label}
          </Chip>
        ))}
      </div>

      {members.length > 0 && (
        <>
          <p className="mb-2 text-[12.5px] font-medium text-fg-muted">Paid by</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {members.map((m) => (
              <Chip key={m.id} active={paidBy === m.id} onClick={() => setPaidBy(m.id)}>
                {m.name}
              </Chip>
            ))}
          </div>
        </>
      )}

      <Button variant="primary" className="h-12 w-full rounded-xl text-[15px]" onClick={() => void save()}>
        Save expense
      </Button>
    </SurfaceCard>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex-1 rounded-xl border px-3 py-2.5 text-[14px] font-medium transition-colors',
        active
          ? 'border-accent-line bg-accent-soft text-accent'
          : 'border-line bg-surface text-fg-muted hover:border-line-strong',
      )}
    >
      {children}
    </button>
  )
}

const inputClass =
  'w-full rounded-xl border border-line bg-bg-sunk px-3.5 py-3 text-[15px] text-fg outline-none placeholder:text-fg-faint focus:border-accent-line focus:ring-2 focus:ring-accent-soft'

function SurfaceCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-2xl border border-line bg-surface', className)}>{children}</div>
  )
}