import { useState, useMemo, useRef, useEffect } from 'react'
import { format, differenceInDays } from 'date-fns'
import {
  MagnifyingGlass, CaretDown, CaretRight, DotsThree,
  Check, Leaf, ArrowRight, PencilSimple, Trash, SortAscending,
} from '@phosphor-icons/react'
import { useTaskStore } from '../../stores/taskStore'
import { useUserStore } from '../../stores/userStore'
import type { Task, LifeArea, TaskStatus } from '../../types'
import { IMPORTANCE_CONFIG, TIME_ESTIMATE_CONFIG, ENERGY_CONFIG, LIFE_AREA_CONFIG } from '../../types'
import CreateTaskModal from './CreateTaskModal'
import Toast from '../../shared/components/Toast'

// ─── Types ────────────────────────────────────────────────────────────────────

type FilterTab = 'active' | 'completed' | 'released'
type SortKey   = 'importance' | 'due_date' | 'created_date'

const LIFE_AREA_ORDER: LifeArea[] = ['work', 'personal', 'health', 'learning', 'social', 'finance']

const IMPORTANCE_RANK: Record<string, number> = {
  must_do: 3, should_do: 2, nice_to_have: 1,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function ageLabel(dateStr: string): string {
  const days = differenceInDays(new Date(), new Date(dateStr))
  if (days === 0)  return 'Today'
  if (days === 1)  return '1d ago'
  if (days < 7)    return `${days}d ago`
  if (days < 30)   return `${Math.floor(days / 7)}w ago`
  return `${Math.floor(days / 30)}mo ago`
}

function dueDateLabel(dateStr: string | null): { text: string; urgent: boolean } | null {
  if (!dateStr) return null
  const days = differenceInDays(new Date(dateStr), new Date())
  if (days < 0)   return { text: `${Math.abs(days)}d past`, urgent: true }
  if (days === 0) return { text: 'Due today', urgent: true }
  if (days === 1) return { text: 'Tomorrow',  urgent: true }
  if (days <= 7)  return { text: `${days}d`,  urgent: false }
  return { text: format(new Date(dateStr), 'MMM d'), urgent: false }
}

function sortTasks(tasks: Task[], key: SortKey): Task[] {
  return [...tasks].sort((a, b) => {
    if (key === 'importance') {
      return (IMPORTANCE_RANK[b.importance] ?? 0) - (IMPORTANCE_RANK[a.importance] ?? 0)
    }
    if (key === 'due_date') {
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    }
    // created_date: newest first
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

// ─── Empty states ──────────────────────────────────────────────────────────────

const EMPTY_MESSAGES: Record<FilterTab, { emoji: string; title: string; body: string }> = {
  active:    { emoji: '✨', title: 'Your slate is clean.',    body: 'Add a task and let\'s build momentum.' },
  completed: { emoji: '🎉', title: 'Nothing completed yet.',  body: 'Finish a task and it\'ll show up here.' },
  released:  { emoji: '🍃', title: 'No released tasks.',      body: 'Tasks you let go of will appear here.' },
}

// ─── Overflow menu ────────────────────────────────────────────────────────────

function TaskMenu({
  task,
  onEdit,
  onLetItGo,
}: {
  task:       Task
  onEdit:     () => void
  onLetItGo?: () => void
}) {
  const [open, setOpen]  = useState(false)
  const ref              = useRef<HTMLDivElement>(null)
  const completeTask     = useTaskStore(s => s.completeTask)
  const releaseTask      = useTaskStore(s => s.releaseTask)
  const delegateTask     = useTaskStore(s => s.delegateTask)
  const reactivateTask   = useTaskStore(s => s.reactivateTask)
  const deleteTask       = useTaskStore(s => s.deleteTask)

  useEffect(() => {
    if (!open) return
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  function action(fn: () => void) {
    setOpen(false)
    fn()
  }

  return (
    <div className="relative" ref={ref} onClick={e => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="p-1.5 rounded-lg text-[#C0BEB8] hover:text-[#64748B] hover:bg-[#F0EFEB]
          transition-colors cursor-pointer opacity-0 group-hover:opacity-100 focus:opacity-100"
        aria-label="Task options"
      >
        <DotsThree size={18} weight="bold" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-8 z-30 bg-white rounded-xl border border-[#E2E0DC] py-1 w-44"
          style={{ boxShadow: '0 8px 24px rgba(45,49,66,0.12)' }}
        >
          {task.status === 'active' && (
            <>
              <MenuRow icon={<PencilSimple size={13} />}  label="Edit"      onClick={() => action(onEdit)} />
              <MenuRow icon={<Check size={13} />}          label="Complete"  onClick={() => action(() => completeTask(task.id))} />
              <MenuRow icon={<ArrowRight size={13} />}     label="Delegate"  onClick={() => action(() => delegateTask(task.id))} />
              <div className="my-1 border-t border-[#F0EFEB]" />
              <MenuRow icon={<Leaf size={13} />}           label="Let It Go 🍃" onClick={() => action(() => { releaseTask(task.id); onLetItGo?.() })} colour="#81B29A" />
            </>
          )}
          {(task.status === 'completed' || task.status === 'released' || task.status === 'delegated') && (
            <MenuRow icon={<ArrowRight size={13} />} label="Reactivate" onClick={() => action(() => reactivateTask(task.id))} />
          )}
          <div className="my-1 border-t border-[#F0EFEB]" />
          <MenuRow icon={<Trash size={13} />} label="Delete" onClick={() => action(() => deleteTask(task.id))} colour="#D97373" />
        </div>
      )}
    </div>
  )
}

function MenuRow({ icon, label, onClick, colour }: {
  icon: React.ReactNode; label: string; onClick: () => void; colour?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] hover:bg-[#FAF9F7]
        transition-colors cursor-pointer text-left"
      style={{ color: colour ?? '#2D3142' }}
    >
      <span className="opacity-60">{icon}</span>
      {label}
    </button>
  )
}

// ─── Task row ─────────────────────────────────────────────────────────────────

function TaskRow({ task, onEdit, onLetItGo }: { task: Task; onEdit: () => void; onLetItGo: () => void }) {
  const completeTask   = useTaskStore(s => s.completeTask)
  const reactivateTask = useTaskStore(s => s.reactivateTask)

  const impCfg  = IMPORTANCE_CONFIG[task.importance]
  const timeCfg = TIME_ESTIMATE_CONFIG[task.timeEstimate]
  const engCfg  = ENERGY_CONFIG[task.energyRequired]
  const due     = dueDateLabel(task.dueDate)
  const isDone  = task.status === 'completed'

  function toggleComplete(e: React.MouseEvent) {
    e.stopPropagation()
    isDone ? reactivateTask(task.id) : completeTask(task.id)
  }

  return (
    <div
      className="group flex items-center gap-3 px-4 py-3 hover:bg-[#FAF9F7] rounded-xl
        transition-colors cursor-pointer"
      onClick={onEdit}
    >
      {/* Checkbox */}
      <button
        type="button"
        onClick={toggleComplete}
        className={`flex-none w-5 h-5 rounded-full border-2 flex items-center justify-center
          transition-all duration-200 cursor-pointer
          ${isDone
            ? 'bg-[#81B29A] border-[#81B29A]'
            : 'border-[#D0CEC8] hover:border-[#81B29A] hover:bg-[#81B29A]/10'
          }`}
      >
        {isDone && <Check size={10} weight="bold" className="text-white" />}
      </button>

      {/* Title */}
      <p className={`flex-1 text-[14px] font-medium truncate min-w-0
        ${isDone ? 'line-through text-[#94A3B8]' : 'text-[#2D3142]'}`}
      >
        {task.title}
      </p>

      {/* Meta chips — hidden at narrow widths */}
      <div className="hidden sm:flex items-center gap-2 flex-none">
        {/* Importance */}
        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-white"
          style={{ backgroundColor: impCfg.colour }}
        >
          {impCfg.label}
        </span>

        {/* Time */}
        <span className="text-[12px] text-[#94A3B8]">{timeCfg.label}</span>

        {/* Energy */}
        <span className="text-[12px] text-[#94A3B8]">{engCfg.emoji}</span>

        {/* Due date */}
        {due && (
          <span className={`text-[12px] font-medium ${due.urgent ? 'text-[#E8A87C]' : 'text-[#94A3B8]'}`}>
            {due.text}
          </span>
        )}

        {/* Age */}
        <span className="text-[11px] text-[#C0BEB8] w-14 text-right">
          {ageLabel(task.createdAt)}
        </span>
      </div>

      {/* Overflow menu */}
      <TaskMenu task={task} onEdit={onEdit} onLetItGo={onLetItGo} />
    </div>
  )
}

// ─── Life area section ────────────────────────────────────────────────────────

function AreaSection({
  area, tasks, defaultOpen, onEdit, onLetItGo,
}: {
  area:        LifeArea
  tasks:       Task[]
  defaultOpen: boolean
  onEdit:      (task: Task) => void
  onLetItGo:   () => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const cfg = LIFE_AREA_CONFIG[area]

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 w-full py-2 px-1 text-left cursor-pointer group"
      >
        {open
          ? <CaretDown size={13} weight="bold" className="text-[#94A3B8]" />
          : <CaretRight size={13} weight="bold" className="text-[#94A3B8]" />
        }
        <span className="text-base leading-none">{cfg.emoji}</span>
        <span className="text-[13px] font-semibold text-[#64748B] group-hover:text-[#2D3142] transition-colors">
          {cfg.label}
        </span>
        <span className="text-[11px] text-[#C0BEB8] ml-1">
          {tasks.length}
        </span>
      </button>

      {open && (
        <div className="mb-2">
          {tasks.map(t => (
            <TaskRow key={t.id} task={t} onEdit={() => onEdit(t)} onLetItGo={onLetItGo} />
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Sort dropdown ────────────────────────────────────────────────────────────

function SortDropdown({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const labels: Record<SortKey, string> = {
    importance:   'Importance',
    due_date:     'Due date',
    created_date: 'Date added',
  }

  useEffect(() => {
    if (!open) return
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-[#E2E0DC]
          text-sm text-[#64748B] hover:border-[#98C1D9] transition-colors cursor-pointer bg-white"
      >
        <SortAscending size={15} />
        <span>{labels[value]}</span>
        <CaretDown size={11} className="text-[#94A3B8]" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-11 z-20 bg-white rounded-xl border border-[#E2E0DC]
            py-1 w-40"
          style={{ boxShadow: '0 8px 24px rgba(45,49,66,0.12)' }}
        >
          {(Object.keys(labels) as SortKey[]).map(k => (
            <button
              key={k}
              type="button"
              onClick={() => { onChange(k); setOpen(false) }}
              className={`w-full text-left px-3.5 py-2 text-sm hover:bg-[#FAF9F7] transition-colors cursor-pointer
                ${value === k ? 'text-[#3D5A80] font-medium' : 'text-[#2D3142]'}`}
            >
              {labels[k]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function TaskListPage() {
  const tasks   = useTaskStore(s => s.tasks)
  useUserStore(s => s.profile) // ensure store is subscribed

  const [filter,       setFilter]       = useState<FilterTab>('active')
  const [sort,         setSort]         = useState<SortKey>('importance')
  const [search,       setSearch]       = useState('')
  const [editTask,     setEditTask]     = useState<Task | undefined>(undefined)
  const [modalOpen,    setModalOpen]    = useState(false)
  const [toastVisible, setToastVisible] = useState(false)

  function handleLetItGo() {
    setToastVisible(true)
  }

  // ── Keyboard shortcut: N = new task ──────────────────────────────────────
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        setEditTask(undefined)
        setModalOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ── Filter + search ───────────────────────────────────────────────────────
  const statusFilter: TaskStatus[] =
    filter === 'active'    ? ['active'] :
    filter === 'completed' ? ['completed'] :
    ['released', 'delegated']

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks.filter(t => {
      if (!statusFilter.includes(t.status)) return false
      if (q && !t.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [tasks, filter, search]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Group by life area ───────────────────────────────────────────────────
  const grouped = useMemo(() => {
    const sorted = sortTasks(filtered, sort)
    const map: Partial<Record<LifeArea, Task[]>> = {}
    for (const task of sorted) {
      if (!map[task.lifeArea]) map[task.lifeArea] = []
      map[task.lifeArea]!.push(task)
    }
    return LIFE_AREA_ORDER.filter(a => map[a]?.length).map(a => ({ area: a, tasks: map[a]! }))
  }, [filtered, sort])

  // ── Empty state ───────────────────────────────────────────────────────────
  const empty = EMPTY_MESSAGES[filter]

  // ── Open edit ──────────────────────────────────────────────────────────────
  function openEdit(task: Task) {
    setEditTask(task)
    setModalOpen(true)
  }

  function openCreate() {
    setEditTask(undefined)
    setModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-[#FAF9F7] pb-20 md:pb-0">
      <div className="max-w-[800px] mx-auto px-4 py-6 md:px-6 md:py-10">

        {/* ── Page header ── */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-[28px] font-bold text-[#2D3142]">All tasks</h1>
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3D5A80] text-white
              text-sm font-semibold hover:bg-[#344e72] transition-colors cursor-pointer shadow-sm"
          >
            + New task
          </button>
        </div>

        {/* ── Search + sort ── */}
        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
            />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks…"
              className="w-full bg-white border-2 border-[#E2E0DC] rounded-xl pl-9 pr-4 py-2.5
                text-sm text-[#2D3142] placeholder:text-[#94A3B8] focus:outline-none
                focus:border-[#3D5A80] transition-colors"
            />
          </div>
          <SortDropdown value={sort} onChange={setSort} />
        </div>

        {/* ── Filter tabs ── */}
        <div className="flex gap-1 mb-7 border-b border-[#E2E0DC]">
          {(['active', 'completed', 'released'] as FilterTab[]).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors cursor-pointer
                border-b-2 -mb-px
                ${filter === tab
                  ? 'border-[#3D5A80] text-[#3D5A80]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#64748B]'
                }`}
            >
              {tab}
              {tab === 'active' && (
                <span className="ml-1.5 text-[11px] text-[#94A3B8]">
                  {tasks.filter(t => t.status === 'active').length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Content ── */}
        {grouped.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-5xl mb-4">{empty.emoji}</div>
            <h3 className="text-base font-semibold text-[#2D3142] mb-1">{empty.title}</h3>
            <p className="text-sm text-[#64748B] max-w-xs">{empty.body}</p>
            {filter === 'active' && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#3D5A80] text-white text-sm
                  font-semibold hover:bg-[#344e72] transition-colors cursor-pointer"
              >
                + Add a task
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {grouped.map(({ area, tasks: areaTs }, i) => (
              <div
                key={area}
                className="bg-white rounded-2xl border border-[#E2E0DC] px-4 py-3"
                style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.05)' }}
              >
                <AreaSection
                  area={area}
                  tasks={areaTs}
                  defaultOpen={i === 0}
                  onEdit={openEdit}
                  onLetItGo={handleLetItGo}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Modal ── */}
      <CreateTaskModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditTask(undefined) }}
        task={editTask}
      />

      {/* ── Let It Go toast ── */}
      <Toast
        message="🍃 Freed up mental space. That's healthy prioritisation."
        visible={toastVisible}
        onHide={() => setToastVisible(false)}
      />
    </div>
  )
}
