'use client'

import { useMemo, useState } from 'react'
import { AppBackdrop } from './app-backdrop'
import { AppHeader } from './app-header'
import { BottomNav } from './bottom-nav'
import { SideRail } from './side-rail'
import { PlanPane } from '@/components/todo/plan-pane'
import { NotesPane } from '@/components/notes/notes-pane'
import { InsightsPane } from '@/components/insights/insights-pane'
import { TravelPane } from '@/components/travel/travel-pane'
import { TodayPane } from './today-pane'
import { FocusTimer } from '@/components/timer/focus-timer'
import { QuickAdd } from '@/components/quick-add/quick-add'
import { SettingsDialog } from '@/components/settings/settings-dialog'
import { GlobalSearchDialog } from '@/components/search/global-search-dialog'
import { Toaster } from '@/components/common/toaster'
import { SegmentedControl } from '@/components/common/segmented-control'
import { PaneSkeleton } from '@/components/common/skeleton'
import { AuthGate } from '@/components/auth/auth-gate'
import { AuthProvider } from '@/store/auth-context'
import { UiProvider, useUi, type Pane } from '@/store/ui-context'
import { useHotkeys, type Hotkey } from '@/hooks/use-hotkeys'
import { useCloudSync } from '@/hooks/use-cloud-sync'
import { useDeployPoll } from '@/hooks/use-deploy-poll'
import { useMounted } from '@/hooks/use-mounted'
import { useIsWide } from '@/hooks/use-media-query'
import { useSwipe } from '@/hooks/use-swipe'
import { useSplitPane } from '@/hooks/use-split-pane'
import { useOpenTodos, useRecurringRollForward, useSettings } from '@/hooks/use-data'
import { useAppBadge, useReminders } from '@/hooks/use-notifications'
import { groupIdFor } from '@/features/todos/grouping'
import { todayKey } from '@/lib/date/day-key'
import { cn } from '@/lib/utils/cn'

/**
 * The two halves of a day are one surface, not two pages: on a wide screen they
 * sit side by side, divided by a hairline, so a completed task visibly crosses
 * from plan into record. Below 1100px the same two become a switch in the
 * header, and below 640px a bottom bar. Surfaces themselves live in the rail.
 */
function Workspace() {
  const {
    mode,
    setMode,
    pane,
    setPane,
    openQuickAdd,
    openGlobalSearch,
    openSettings,
    globalSearchSession,
  } = useUi()
  const isWide = useIsWide()
  const [day, setDay] = useState(() => todayKey())
  const openTodos = useOpenTodos()
  const settings = useSettings()
  useRecurringRollForward()
  useAppBadge()
  useReminders(Boolean(settings.remindersEnabled))
  useCloudSync(true)

  const todayCount = useMemo(
    () =>
      (openTodos ?? []).filter((t) => {
        const group = groupIdFor(t.plannedDate)
        return group === 'pending' || group === 'today' || group === 'tomorrow'
      }).length,
    [openTodos],
  )

  const hotkeys = useMemo<Hotkey[]>(
    () => [
      { key: 'k', meta: true, handler: () => openQuickAdd() },
      { key: 'k', meta: true, shift: true, handler: () => openGlobalSearch() },
      { key: 'n', handler: () => openQuickAdd('todo') },
      {
        key: 'a',
        handler: () => {
          setPane('today')
          openQuickAdd('activity')
        },
      },
      {
        key: 't',
        handler: () => {
          setDay(todayKey())
          setMode('day')
          setPane('today')
        },
      },
      { key: 'e', handler: () => setMode(mode === 'notes' ? 'day' : 'notes') },
      { key: 'i', handler: () => setMode(mode === 'insights' ? 'day' : 'insights') },
      { key: '?', shift: true, handler: openSettings },
    ],
    [openQuickAdd, openGlobalSearch, openSettings, setPane, setMode, mode],
  )
  useHotkeys(hotkeys)

  const showPlan = mode === 'day' && (isWide || pane === 'plan')
  const showToday = mode === 'day' && (isWide || pane === 'today')

  // Phone: the two halves of the day are tabs you flick between.
  const swipe = useSwipe((direction) => setPane(direction === 'left' ? 'today' : 'plan'))
  // Desktop: the divider between them is draggable.
  const { pct: splitPct, rowRef: splitRow, handleProps: splitHandle } = useSplitPane()

  return (
    <div className="relative min-h-dvh sm:pl-[92px]">
      <AppBackdrop />
      <SideRail />
      <AppHeader />

      <main className="relative z-0 px-4 pb-28 pt-6 sm:px-8 sm:pb-12 sm:pt-8">
        <FocusTimer className="mb-5" />

        {mode === 'notes' && <NotesPane />}
        {mode === 'travel' && <TravelPane />}
        {mode === 'insights' && <InsightsPane />}

        {mode === 'day' && !isWide && (
          <SegmentedControl<Pane>
            aria-label="Section"
            value={pane}
            onChange={setPane}
            className="mb-5 flex w-full [&>button]:flex-1 [&>button]:justify-center sm:hidden"
            options={[
              { value: 'plan', label: 'To Do', count: todayCount },
              { value: 'today', label: 'What I Did' },
            ]}
          />
        )}

        <div
          ref={splitRow}
          {...(isWide || mode !== 'day' ? {} : swipe)}
          style={
            isWide
              ? {
                  gridTemplateColumns: `minmax(0,${splitPct}fr) 2.25rem minmax(0,${100 - splitPct}fr)`,
                }
              : undefined
          }
          className={cn(
            'gap-x-9',
            mode === 'day' ? 'grid' : 'hidden',
            isWide && 'gap-x-0',
          )}
        >
          {showPlan && (
            <section aria-label="Things to do" className="min-w-0">
              <PaneHeading
                title="Things to do"
                detail={
                  todayCount > 0
                    ? `${todayCount} due soon`
                    : 'Nothing due — add what matters today'
                }
              />
              <PlanPane />
            </section>
          )}

          {/* A real separator, not decoration: it reports its position and
              moves with the arrow keys as well as with a drag. */}
          {isWide && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize panes"
              aria-valuenow={Math.round(splitPct)}
              aria-valuemin={28}
              aria-valuemax={72}
              tabIndex={0}
              {...splitHandle}
              className="group/split relative flex cursor-col-resize touch-none items-stretch justify-center outline-none"
            >
              <span className="w-px rounded-full bg-line transition-colors group-hover/split:bg-line-strong group-focus/split:bg-accent" />
            </div>
          )}

          {showToday && (
            <section
              aria-label="What I did"
              className={cn('min-w-0', isWide && 'pl-1')}
            >
              <PaneHeading title="What I did" />
              <TodayPane day={day} onDayChange={setDay} />
            </section>
          )}
        </div>
      </main>

      <BottomNav openCount={todayCount} />
      <QuickAdd />
      <GlobalSearchDialog key={globalSearchSession} />
      <SettingsDialog />
      <Toaster />
    </div>
  )
}

function PaneHeading({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-[22px] font-semibold tracking-[-0.03em] text-fg sm:text-[24px]">{title}</h2>
      {detail && <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-fg-muted">{detail}</p>}
    </div>
  )
}

/**
 * The app renders nothing real until it is mounted in the browser: every value
 * it shows comes from IndexedDB, which does not exist during server rendering.
 * The skeleton below is what the crawler and the first paint both see.
 */
function BootSkeleton() {
  return (
    <div className="relative min-h-dvh sm:pl-[92px]">
      <AppBackdrop />
      <div className="fixed inset-y-3 left-3 hidden w-[72px] rounded-3xl border border-card-line bg-surface/80 shadow-card sm:block" />
      <div className="h-[76px] border-b border-line bg-surface" />
      <div className="px-4 pt-7 sm:px-7">
        <div className="mb-6 h-7 w-48 animate-pulse rounded-md bg-line/70" />
        <div className="grid gap-9 lg:grid-cols-2">
          <PaneSkeleton rows={5} />
          <div className="hidden lg:block">
            <PaneSkeleton rows={4} />
          </div>
        </div>
      </div>
    </div>
  )
}

export function SimplyNotesApp() {
  const mounted = useMounted()
  useDeployPoll(mounted)
  if (!mounted) return <BootSkeleton />

  return (
    <AuthProvider>
      <AuthGate>
        <UiProvider>
          <Workspace />
        </UiProvider>
      </AuthGate>
    </AuthProvider>
  )
}
