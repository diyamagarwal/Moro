import { useState, useEffect, useRef } from 'react'
import { X } from '@phosphor-icons/react'
import { format, addDays, endOfWeek } from 'date-fns'
import { useTaskStore } from '../../stores/taskStore'
import { useUserStore } from '../../stores/userStore'
import type { Task, Importance, TimeEstimate, EnergyLevel, LifeArea } from '../../types'
import { IMPORTANCE_CONFIG, TIME_ESTIMATE_CONFIG, ENERGY_CONFIG, LIFE_AREA_CONFIG } from '../../types'
import Toast from '../../shared/components/Toast'

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  open:              boolean
  onClose:           () => void
  task?:             Task        // edit mode when provided
  defaultLifeArea?:  LifeArea   // pre-select based on dashboard filter
}

// ─── Constants ────────────────────────────────────────────────────────────────

const IMPORTANCE_OPTIONS: Importance[]  = ['must_do', 'should_do', 'nice_to_have']
const TIME_OPTIONS:       TimeEstimate[] = ['5min', '15min', '30min', '1hr', '2hr_plus']
const ENERGY_OPTIONS:     EnergyLevel[] = ['high_focus', 'medium', 'low_brain']
const ALL_LIFE_AREAS:     LifeArea[]    = ['work', 'personal', 'health', 'learning', 'social', 'finance']

type QuickDue = 'today' | 'tomorrow' | 'this_week' | 'no_rush' | 'custom'

function quickDueToDate(q: QuickDue): string | null {
  const now = new Date()
  switch (q) {
    case 'today':     return format(now, 'yyyy-MM-dd')
    case 'tomorrow':  return format(addDays(now, 1), 'yyyy-MM-dd')
    case 'this_week': return format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    case 'no_rush':   return null
    default:          return null
  }
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-2">
      {children}
    </p>
  )
}

function ChipButton({
  selected, onClick, children, colour,
}: {
  selected:  boolean
  onClick:   () => void
  children:  React.ReactNode
  colour?:   string           // override selected bg
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-full text-xs font-medium border-2 transition-all duration-150
        cursor-pointer whitespace-nowrap
        ${selected
          ? 'text-white border-transparent'
          : 'bg-white border-[#E2E0DC] text-[#64748B] hover:border-[#98C1D9]'
        }`}
      style={selected ? { backgroundColor: colour ?? '#3D5A80' } : undefined}
    >
      {children}
    </button>
  )
}

// ─── Main modal ────────────────────────────────────────────────────────────────

export default function CreateTaskModal({
  open,
  onClose,
  task,
  defaultLifeArea,
}: Props) {
  const createTask  = useTaskStore(s => s.createTask)
  const updateTask  = useTaskStore(s => s.updateTask)
  const profile     = useUserStore(s => s.profile)
  const isEdit      = !!task

  // ── Form state ─────────────────────────────────────────────────────────────
  const [title,      setTitle]      = useState('')
  const [importance, setImportance] = useState<Importance>('should_do')
  const [timeEst,    setTimeEst]    = useState<TimeEstimate>('30min')
  const [energy,     setEnergy]     = useState<EnergyLevel>('medium')
  const [lifeArea,   setLifeArea]   = useState<LifeArea>(
    defaultLifeArea ?? profile?.lifeAreas[0] ?? 'work'
  )
  const [quickDue,   setQuickDue]   = useState<QuickDue>('no_rush')
  const [customDate, setCustomDate] = useState('')
  const [notes,      setNotes]      = useState('')
  const [toast,      setToast]      = useState(false)

  const inputRef    = useRef<HTMLInputElement>(null)
  const prevOpen    = useRef(false)

  // ── Life areas to show (user's selections, or all as fallback) ─────────────
  const availableAreas = profile?.lifeAreas?.length ? profile.lifeAreas : ALL_LIFE_AREAS

  // ── Sync state when modal opens or task changes ───────────────────────────
  useEffect(() => {
    if (!open) { prevOpen.current = false; return }
    if (prevOpen.current && !task) return   // already open, no task change — don't reset
    prevOpen.current = true

    setTitle(task?.title ?? '')
    setImportance(task?.importance ?? 'should_do')
    setTimeEst(task?.timeEstimate ?? '30min')
    setEnergy(task?.energyRequired ?? 'medium')
    setLifeArea(task?.lifeArea ?? defaultLifeArea ?? profile?.lifeAreas[0] ?? 'work')
    setNotes(task?.notes ?? '')

    if (task?.dueDate) {
      const today    = format(new Date(), 'yyyy-MM-dd')
      const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd')
      const eow      = format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
      if (task.dueDate === today)    { setQuickDue('today');     setCustomDate('') }
      else if (task.dueDate === tomorrow) { setQuickDue('tomorrow');  setCustomDate('') }
      else if (task.dueDate === eow) { setQuickDue('this_week'); setCustomDate('') }
      else                           { setQuickDue('custom');    setCustomDate(task.dueDate) }
    } else {
      setQuickDue('no_rush')
      setCustomDate('')
    }

    setTimeout(() => inputRef.current?.focus(), 60)
  }, [open, task]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Escape to close ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // ── Derived ────────────────────────────────────────────────────────────────
  const resolvedDueDate: string | null =
    quickDue === 'custom' ? (customDate || null) : quickDueToDate(quickDue)

  const canSubmit = title.trim() !== ''

  // ── Submit ─────────────────────────────────────────────────────────────────
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    const payload = {
      title:          title.trim(),
      importance,
      timeEstimate:   timeEst,
      energyRequired: energy,
      lifeArea,
      dueDate:        resolvedDueDate,
      notes,
    }

    if (isEdit && task) {
      updateTask(task.id, payload)
    } else {
      createTask(payload)
      setToast(true)
    }
    onClose()
  }

  function handleBackdrop(e: React.MouseEvent) {
    if (e.target === e.currentTarget) onClose()
  }

  if (!open) return null

  return (
    <>
      {/* ── Backdrop ── */}
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
        style={{ backgroundColor: 'rgba(250,249,247,0.7)', backdropFilter: 'blur(2px)' }}
        onClick={handleBackdrop}
      >
        {/* ── Modal ── */}
        <div
          className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl overflow-hidden"
          style={{ boxShadow: '0 24px 64px rgba(45,49,66,0.16)' }}
          onClick={e => e.stopPropagation()}
        >
          {/* Handle bar (mobile) */}
          <div className="flex justify-center pt-3 pb-0 sm:hidden">
            <div className="w-10 h-1 rounded-full bg-[#E2E0DC]" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-5 pb-0">
            <h2 className="text-[18px] font-semibold text-[#2D3142]">
              {isEdit ? 'Edit task' : 'New task'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#94A3B8] hover:text-[#2D3142] hover:bg-[#F0EFEB]
                transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="px-6 pt-5 pb-6 space-y-5 max-h-[80vh] overflow-y-auto"
          >
            {/* Title */}
            <input
              ref={inputRef}
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              className="w-full border-2 border-[#E2E0DC] rounded-xl px-4 py-3 text-[15px]
                text-[#2D3142] placeholder:text-[#94A3B8] focus:outline-none
                focus:border-[#3D5A80] transition-colors"
            />

            {/* Importance */}
            <div>
              <FieldLabel>Importance</FieldLabel>
              <div className="flex gap-2">
                {IMPORTANCE_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setImportance(opt)}
                    className={`flex-1 py-2.5 px-2 rounded-xl text-[12px] font-semibold border-2
                      transition-all duration-150 cursor-pointer
                      ${importance === opt
                        ? 'text-white border-transparent'
                        : 'bg-white border-[#E2E0DC] text-[#64748B] hover:border-[#98C1D9]'
                      }`}
                    style={importance === opt
                      ? { backgroundColor: IMPORTANCE_CONFIG[opt].colour }
                      : undefined
                    }
                  >
                    {IMPORTANCE_CONFIG[opt].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Time estimate */}
            <div>
              <FieldLabel>Time estimate</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {TIME_OPTIONS.map(opt => (
                  <ChipButton
                    key={opt}
                    selected={timeEst === opt}
                    onClick={() => setTimeEst(opt)}
                  >
                    {TIME_ESTIMATE_CONFIG[opt].label}
                  </ChipButton>
                ))}
              </div>
            </div>

            {/* Energy */}
            <div>
              <FieldLabel>Energy required</FieldLabel>
              <div className="flex gap-2">
                {ENERGY_OPTIONS.map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setEnergy(opt)}
                    className={`flex-1 flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl
                      border-2 text-center transition-all duration-150 cursor-pointer
                      ${energy === opt
                        ? 'border-[#3D5A80] bg-[rgba(61,90,128,0.06)]'
                        : 'bg-white border-[#E2E0DC] hover:border-[#98C1D9]'
                      }`}
                  >
                    <span className="text-lg leading-none">{ENERGY_CONFIG[opt].emoji}</span>
                    <span className={`text-[11px] font-medium leading-tight
                      ${energy === opt ? 'text-[#3D5A80]' : 'text-[#64748B]'}`}
                    >
                      {ENERGY_CONFIG[opt].label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Life area */}
            <div>
              <FieldLabel>Life area</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {availableAreas.map(area => (
                  <ChipButton
                    key={area}
                    selected={lifeArea === area}
                    onClick={() => setLifeArea(area)}
                    colour={LIFE_AREA_CONFIG[area].colour}
                  >
                    {LIFE_AREA_CONFIG[area].emoji} {LIFE_AREA_CONFIG[area].label}
                  </ChipButton>
                ))}
              </div>
            </div>

            {/* Due date */}
            <div>
              <FieldLabel>Due date</FieldLabel>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {(['today', 'tomorrow', 'this_week', 'no_rush'] as QuickDue[]).map(q => (
                  <ChipButton
                    key={q}
                    selected={quickDue === q}
                    onClick={() => { setQuickDue(q); setCustomDate('') }}
                  >
                    {q === 'today'     && 'Today'}
                    {q === 'tomorrow'  && 'Tomorrow'}
                    {q === 'this_week' && 'This week'}
                    {q === 'no_rush'   && 'No rush'}
                  </ChipButton>
                ))}
                <ChipButton
                  selected={quickDue === 'custom'}
                  onClick={() => setQuickDue('custom')}
                >
                  Pick date
                </ChipButton>
              </div>

              {quickDue === 'custom' && (
                <input
                  type="date"
                  value={customDate}
                  min={format(new Date(), 'yyyy-MM-dd')}
                  onChange={e => setCustomDate(e.target.value)}
                  className="border-2 border-[#E2E0DC] rounded-xl px-3 py-2 text-sm
                    text-[#2D3142] focus:outline-none focus:border-[#3D5A80] bg-white cursor-pointer"
                />
              )}
            </div>

            {/* Notes */}
            <div>
              <FieldLabel>Notes (optional)</FieldLabel>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
                placeholder="Context, micro-steps, links…"
                className="w-full border-2 border-[#E2E0DC] rounded-xl px-4 py-3 text-sm
                  text-[#2D3142] placeholder:text-[#94A3B8] focus:outline-none
                  focus:border-[#3D5A80] resize-none transition-colors"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={!canSubmit}
              className={`w-full py-3.5 rounded-xl font-semibold text-[15px] text-white
                transition-all duration-150
                ${canSubmit
                  ? 'bg-[#E8A87C] hover:bg-[#de9d6e] active:scale-[0.98] cursor-pointer shadow-sm'
                  : 'bg-[#E8A87C] opacity-40 cursor-not-allowed'
                }`}
              style={canSubmit ? { boxShadow: '0 4px 14px rgba(232,168,124,0.35)' } : undefined}
            >
              {isEdit ? 'Save changes' : 'Add task'}
            </button>
          </form>
        </div>
      </div>

      {/* ── Success toast ── */}
      <Toast
        message="Task added"
        visible={toast}
        onHide={() => setToast(false)}
      />
    </>
  )
}
