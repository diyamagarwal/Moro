import { useState, useMemo, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Lightning, Plus } from '@phosphor-icons/react'
import { useUserStore } from '../../stores/userStore'
import { useTaskStore } from '../../stores/taskStore'
import { getTopTasks, getSunsetTasks } from '../../core/scoringEngine'
import type { LifeArea, Task, UserProfile } from '../../types'
import LifeAreaSidebar from './LifeAreaSidebar'
import SuggestedTaskCard from './SuggestedTaskCard'
import ProgressPanel from './ProgressPanel'
import CreateTaskModal from '../tasks/CreateTaskModal'
import FocusEntryModal from '../focus/FocusEntryModal'
import SunsetReviewModal from '../sunset/SunsetReviewModal'
import Toast from '../../shared/components/Toast'

// ─── Greeting helper ──────────────────────────────────────────────────────────

function getGreeting(name: string): string {
  const hour = new Date().getHours()
  const salutation =
    hour >= 5  && hour < 12 ? 'Good morning' :
    hour >= 12 && hour < 18 ? 'Good afternoon' :
    'Good evening'
  return `${salutation}, ${name}`
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ onAdd, onLoadSample }: { onAdd: () => void; onLoadSample: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-5">✨</div>
      <h3 className="text-lg font-semibold text-[#2D3142] mb-2">Your slate is clean.</h3>
      <p className="text-[#64748B] text-sm max-w-xs leading-relaxed mb-6">
        Start by adding your first task, or explore with sample data.
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onAdd}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3D5A80] text-white
            text-sm font-semibold hover:bg-[#344e72] transition-colors cursor-pointer"
        >
          <Plus size={15} weight="bold" />
          Add a task
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-[#E2E0DC]
            text-sm font-semibold text-[#64748B] hover:border-[#98C1D9] hover:text-[#3D5A80]
            bg-white transition-colors cursor-pointer"
        >
          Load sample data
        </button>
      </div>
    </div>
  )
}

// ─── Main dashboard ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const profile        = useUserStore(s => s.profile)
  const tasks          = useTaskStore(s => s.tasks)
  const loadSampleData = useTaskStore(s => s.loadSampleData)

  const shouldShowSunset = useUserStore(s => s.shouldShowSunsetReview)

  const [filter,       setFilter]       = useState<LifeArea | 'all'>('all')
  const [createOpen,   setCreateOpen]   = useState(false)
  const [focusOpen,    setFocusOpen]    = useState(false)
  const [sunsetOpen,   setSunsetOpen]   = useState(false)
  const [editTask,     setEditTask]     = useState<Task | undefined>(undefined)
  const [toast,        setToast]        = useState('')
  const [toastVisible, setToastVisible] = useState(false)

  // ── Celebration toast on return from focus ─────────────────────────────────
  useEffect(() => {
    const state = location.state as { celebration?: boolean; count?: number } | null
    if (state?.celebration) {
      const msg = state.count && state.count > 1
        ? `Nice work! That's ${state.count} tasks today. 🎉`
        : 'Task complete. Nice work! 🎉'
      setToast(msg)
      setToastVisible(true)
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!profile) return null

  // ── Aging tasks & sunset trigger ──────────────────────────────────────────
  const agingTasks    = getSunsetTasks(tasks)
  const hasAgingTasks = agingTasks.length > 0
  const sunsetDue     = shouldShowSunset() && hasAgingTasks

  // ── Auto-trigger sunset review (2s delay so dashboard loads first) ──────────
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (!sunsetDue) return
    const t = setTimeout(() => setSunsetOpen(true), 2000)
    return () => clearTimeout(t)
  }, [sunsetDue]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openCreate() }
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); setFocusOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Scored tasks ───────────────────────────────────────────────────────────
  const scored = useMemo(() => {
    const filtered = filter === 'all' ? tasks : tasks.filter(t => t.lifeArea === filter)
    return getTopTasks(filtered, profile, 3)
  }, [tasks, profile, filter])

  // ── Handlers ───────────────────────────────────────────────────────────────

  function openCreate() {
    setEditTask(undefined)
    setCreateOpen(true)
  }

  function openEdit(task: Task) {
    setEditTask(task)
    setCreateOpen(true)
  }

  function closeCreate() {
    setCreateOpen(false)
    setEditTask(undefined)
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#FAF9F7] pb-20 md:pb-0">
      <div className="max-w-[1200px] mx-auto px-4 py-6 md:px-8 md:py-10">

        {/* ── Desktop: 3-column ── */}
        <div className="hidden md:flex gap-8 items-start">
          <aside className="w-[240px] flex-none">
            <div
              className="bg-white rounded-2xl border border-[#E2E0DC] p-4 sticky top-8"
              style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.06)' }}
            >
              <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-3 px-1">
                Focus area
              </p>
              <LifeAreaSidebar
                lifeAreas={profile.lifeAreas}
                selected={filter}
                onChange={setFilter}
              />
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            <MainContent
              greeting={getGreeting(profile.name)}
              scored={scored}
              profile={profile}
              filter={filter}
              onAddTask={openCreate}
              onEditTask={openEdit}
              onFocus={() => setFocusOpen(true)}
              onLoadSample={loadSampleData}
              agingCount={hasAgingTasks ? agingTasks.length : 0}
              onSunsetReview={() => setSunsetOpen(true)}
            />
          </main>

          <aside className="w-[280px] flex-none">
            <ProgressPanel onAddTask={openCreate} />
          </aside>
        </div>

        {/* ── Mobile: stacked ── */}
        <div className="md:hidden flex flex-col gap-6">
          <h1 className="text-[28px] font-bold text-[#2D3142] leading-tight">
            {getGreeting(profile.name)}
          </h1>
          <LifeAreaSidebar
            lifeAreas={profile.lifeAreas}
            selected={filter}
            onChange={setFilter}
            horizontal
          />
          <TaskSection
            scored={scored}
            profile={profile}
            onAddTask={openCreate}
            onEditTask={openEdit}
            onFocus={() => setFocusOpen(true)}
            onLoadSample={loadSampleData}
          />
          <ProgressPanel onAddTask={openCreate} />
        </div>
      </div>

      {/* ── Floating "+" (mobile) ── */}
      <button
        type="button"
        onClick={openCreate}
        aria-label="Add task"
        className="md:hidden fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full
          bg-[#E8A87C] text-white flex items-center justify-center
          shadow-lg active:scale-95 transition-transform cursor-pointer"
        style={{ boxShadow: '0 4px 16px rgba(232,168,124,0.45)' }}
      >
        <Plus size={24} weight="bold" />
      </button>

      {/* ── Modals ── */}
      <CreateTaskModal
        open={createOpen}
        onClose={closeCreate}
        task={editTask}
        defaultLifeArea={filter !== 'all' ? filter : undefined}
      />
      <FocusEntryModal open={focusOpen} onClose={() => setFocusOpen(false)} />
      <SunsetReviewModal open={sunsetOpen} onClose={() => setSunsetOpen(false)} />

      {/* ── Celebration toast ── */}
      <Toast message={toast} visible={toastVisible} onHide={() => setToastVisible(false)} />
    </div>
  )
}

// ─── Main content (desktop col) ───────────────────────────────────────────────

function MainContent({
  greeting, scored, profile, filter, onAddTask, onEditTask, onFocus, onLoadSample, agingCount, onSunsetReview,
}: {
  greeting:        string
  scored:          ReturnType<typeof getTopTasks>
  profile:         UserProfile
  filter:          LifeArea | 'all'
  onAddTask:       () => void
  onEditTask:      (task: Task) => void
  onFocus:         () => void
  onLoadSample:    () => void
  agingCount:      number
  onSunsetReview:  () => void
}) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-[32px] font-bold text-[#2D3142] leading-tight">{greeting}</h1>
        {filter !== 'all' && (
          <p className="text-sm text-[#64748B] mt-1">Showing {filter} tasks</p>
        )}
      </div>

      {/* Aging tasks nudge */}
      {agingCount > 0 && (
        <button
          type="button"
          onClick={onSunsetReview}
          className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-[#E2E0DC]
            bg-white hover:border-[#81B29A] hover:bg-[rgba(129,178,154,0.04)] transition-all
            cursor-pointer text-left w-full"
          style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.04)' }}
        >
          <span className="text-xl leading-none">🌿</span>
          <div className="flex-1">
            <p className="text-sm font-medium text-[#2D3142]">
              {agingCount} task{agingCount > 1 ? 's have' : ' has'} been waiting a while
            </p>
            <p className="text-xs text-[#94A3B8]">Review aging tasks →</p>
          </div>
        </button>
      )}

      <TaskSection
        scored={scored}
        profile={profile}
        onAddTask={onAddTask}
        onEditTask={onEditTask}
        onFocus={onFocus}
        onLoadSample={onLoadSample}
      />
    </div>
  )
}

// ─── Task section ─────────────────────────────────────────────────────────────

function TaskSection({
  scored, profile, onAddTask, onEditTask, onFocus, onLoadSample,
}: {
  scored:        ReturnType<typeof getTopTasks>
  profile:       UserProfile
  onAddTask:     () => void
  onEditTask:    (task: Task) => void
  onFocus:       () => void
  onLoadSample:  () => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {scored.length === 0 ? (
        <EmptyState onAdd={onAddTask} onLoadSample={onLoadSample} />
      ) : (
        <>
          <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider">
            Suggested for now
          </p>
          {scored.map(st => (
            <SuggestedTaskCard
              key={st.task.id}
              scored={st}
              profile={profile}
              onEdit={() => onEditTask(st.task)}
            />
          ))}
        </>
      )}

      <button
        type="button"
        onClick={onFocus}
        className="mt-2 flex items-center justify-center gap-2.5 w-full py-4 rounded-xl
          bg-[#E8A87C] text-white font-semibold text-base hover:bg-[#de9d6e]
          active:scale-[0.98] transition-all duration-200 cursor-pointer"
        style={{ boxShadow: '0 4px 14px rgba(232,168,124,0.35)' }}
      >
        <Lightning size={20} weight="fill" />
        Start Focus Session
      </button>
    </div>
  )
}
