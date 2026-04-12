import { useState, useEffect } from 'react'
import { format, addDays, endOfWeek } from 'date-fns'
import { X, Leaf, ArrowRight, ArrowsOut, CalendarBlank } from '@phosphor-icons/react'
import { useTaskStore } from '../../stores/taskStore'
import { useUserStore } from '../../stores/userStore'
import { getSunsetTasks } from '../../core/scoringEngine'
import type { Task, Importance } from '../../types'
import { IMPORTANCE_CONFIG, LIFE_AREA_CONFIG } from '../../types'

// ─── Types ────────────────────────────────────────────────────────────────────

type ActionTaken = 'rescheduled' | 'broken_down' | 'delegated' | 'released' | null

// ─── Sub-task quick-add form ──────────────────────────────────────────────────

function SubTaskForm({
  parentTask,
  onSave,
  onCancel,
}: {
  parentTask: Task
  onSave:     () => void
  onCancel:   () => void
}) {
  const createTask = useTaskStore(s => s.createTask)
  const [title,      setTitle]      = useState('')
  const [importance, setImportance] = useState<Importance>('should_do')

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    createTask({
      title:          title.trim(),
      importance,
      timeEstimate:   '30min',
      energyRequired: 'medium',
      lifeArea:       parentTask.lifeArea,
      dueDate:        null,
      notes:          '',
      parentTaskId:   parentTask.id,
    })
    setTitle('')
  }

  return (
    <div className="mt-3 p-4 rounded-xl bg-[#FAF9F7] border border-[#E2E0DC]">
      <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
        Add a sub-task
      </p>
      <form onSubmit={handleAdd} className="space-y-2.5">
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Smaller, concrete step…"
          autoFocus
          className="w-full border-2 border-[#E2E0DC] rounded-xl px-3 py-2 text-sm
            text-[#2D3142] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#3D5A80]
            bg-white"
        />
        <div className="flex gap-2">
          {(['must_do', 'should_do', 'nice_to_have'] as Importance[]).map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => setImportance(opt)}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold border-2 transition-all cursor-pointer
                ${importance === opt ? 'text-white border-transparent' : 'bg-white border-[#E2E0DC] text-[#64748B]'}`}
              style={importance === opt ? { backgroundColor: IMPORTANCE_CONFIG[opt].colour } : undefined}
            >
              {IMPORTANCE_CONFIG[opt].label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!title.trim()}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold text-white transition-all
              ${title.trim() ? 'bg-[#3D5A80] hover:bg-[#344e72] cursor-pointer' : 'bg-[#3D5A80] opacity-40 cursor-not-allowed'}`}
          >
            Add step
          </button>
          <button
            type="button"
            onClick={onSave}
            className="flex-1 py-2 rounded-xl text-xs font-semibold border-2 border-[#81B29A]
              text-[#5a9478] hover:bg-[#81B29A] hover:text-white transition-all cursor-pointer"
          >
            Done ✓
          </button>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] text-[#94A3B8] hover:text-[#64748B] cursor-pointer w-full text-center"
        >
          Cancel
        </button>
      </form>
    </div>
  )
}

// ─── Reschedule date picker ───────────────────────────────────────────────────

function ReschedulePicker({
  onSave,
  onCancel,
}: {
  onSave:   (date: string) => void
  onCancel: () => void
}) {
  const today    = format(new Date(), 'yyyy-MM-dd')
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd')
  const thisWeek = format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
  const nextWeek = format(endOfWeek(addDays(new Date(), 7), { weekStartsOn: 1 }), 'yyyy-MM-dd')

  const [custom, setCustom] = useState('')

  return (
    <div className="mt-3 p-4 rounded-xl bg-[#FAF9F7] border border-[#E2E0DC]">
      <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
        When does it matter?
      </p>
      <div className="flex flex-wrap gap-2 mb-3">
        {[
          { label: 'Tomorrow',  date: tomorrow },
          { label: 'This week', date: thisWeek },
          { label: 'Next week', date: nextWeek },
        ].map(opt => (
          <button
            key={opt.label}
            type="button"
            onClick={() => onSave(opt.date)}
            className="px-3 py-1.5 rounded-full text-xs font-medium border-2 border-[#E2E0DC]
              bg-white text-[#64748B] hover:border-[#3D5A80] hover:text-[#3D5A80] transition-all cursor-pointer"
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="date"
          value={custom}
          min={today}
          onChange={e => setCustom(e.target.value)}
          className="flex-1 border-2 border-[#E2E0DC] rounded-xl px-3 py-2 text-sm
            text-[#2D3142] focus:outline-none focus:border-[#3D5A80] bg-white cursor-pointer"
        />
        {custom && (
          <button
            type="button"
            onClick={() => onSave(custom)}
            className="px-3 py-2 rounded-xl bg-[#3D5A80] text-white text-xs font-semibold
              hover:bg-[#344e72] cursor-pointer"
          >
            Set
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="mt-2 text-[11px] text-[#94A3B8] hover:text-[#64748B] cursor-pointer w-full text-center"
      >
        Cancel
      </button>
    </div>
  )
}

// ─── Single aging task card ───────────────────────────────────────────────────

function AgingTaskCard({
  task,
  action,
  onAction,
}: {
  task:     Task
  action:   ActionTaken
  onAction: (taskId: string, action: ActionTaken, extra?: string) => void
}) {
  const [expanded, setExpanded] = useState<'reschedule' | 'breakdown' | null>(null)
  const areaCfg = LIFE_AREA_CONFIG[task.lifeArea]
  const isDone  = action !== null

  return (
    <div
      className={`rounded-2xl border-2 p-5 transition-all duration-300
        ${isDone
          ? 'border-[#E2E0DC] bg-[#FAF9F7] opacity-60'
          : 'border-[#E2E0DC] bg-white'
        }`}
      style={!isDone ? { boxShadow: '0 1px 6px rgba(45,49,66,0.06)' } : undefined}
    >
      {/* Task header */}
      <div className="flex items-start gap-3 mb-4">
        <span className="text-lg leading-none mt-0.5">{areaCfg.emoji}</span>
        <div className="flex-1 min-w-0">
          <p className={`text-[14px] font-medium leading-snug
            ${isDone ? 'line-through text-[#94A3B8]' : 'text-[#2D3142]'}`}
          >
            {task.title}
          </p>
          {isDone && (
            <p className="text-[11px] text-[#81B29A] font-medium mt-0.5">
              {action === 'rescheduled' && '📅 Rescheduled'}
              {action === 'broken_down' && '✂️ Broken into steps'}
              {action === 'delegated'   && '→ Handed off'}
              {action === 'released'    && '🍃 Released'}
            </p>
          )}
        </div>
        <span className="text-[11px] text-[#94A3B8] flex-none">
          {IMPORTANCE_CONFIG[task.importance].label}
        </span>
      </div>

      {/* Action buttons — only when not yet acted on */}
      {!isDone && expanded === null && (
        <div className="grid grid-cols-2 gap-2">
          <ActionButton
            icon={<CalendarBlank size={13} />}
            label="Still Matters"
            colour="primary"
            onClick={() => setExpanded('reschedule')}
          />
          <ActionButton
            icon={<ArrowsOut size={13} />}
            label="Break It Down"
            colour="secondary"
            onClick={() => setExpanded('breakdown')}
          />
          <ActionButton
            icon={<ArrowRight size={13} />}
            label="Hand It Off"
            colour="muted"
            onClick={() => onAction(task.id, 'delegated')}
          />
          <ActionButton
            icon={<Leaf size={13} />}
            label="Let It Go 🍃"
            colour="sage"
            onClick={() => onAction(task.id, 'released')}
          />
        </div>
      )}

      {/* Reschedule picker */}
      {!isDone && expanded === 'reschedule' && (
        <ReschedulePicker
          onSave={(date) => { onAction(task.id, 'rescheduled', date); setExpanded(null) }}
          onCancel={() => setExpanded(null)}
        />
      )}

      {/* Sub-task form */}
      {!isDone && expanded === 'breakdown' && (
        <SubTaskForm
          parentTask={task}
          onSave={() => { onAction(task.id, 'broken_down'); setExpanded(null) }}
          onCancel={() => setExpanded(null)}
        />
      )}
    </div>
  )
}

function ActionButton({
  icon, label, colour, onClick,
}: {
  icon:    React.ReactNode
  label:   string
  colour:  'primary' | 'secondary' | 'muted' | 'sage'
  onClick: () => void
}) {
  const styles = {
    primary:   'border-[#3D5A80] text-[#3D5A80] hover:bg-[#3D5A80] hover:text-white',
    secondary: 'border-[#98C1D9] text-[#3D5A80] hover:bg-[#98C1D9] hover:text-white',
    muted:     'border-[#E2E0DC] text-[#64748B] hover:border-[#98C1D9]',
    sage:      'border-[#81B29A] text-[#5a9478] hover:bg-[#81B29A] hover:text-white',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border-2
        text-xs font-medium transition-all duration-150 cursor-pointer ${styles[colour]}`}
    >
      {icon}
      {label}
    </button>
  )
}

// ─── Celebration screen ───────────────────────────────────────────────────────

function CelebrationScreen({
  released,
  rescheduled,
  onClose,
}: {
  released:    number
  rescheduled: number
  onClose:     () => void
}) {
  const parts: string[] = []
  if (released > 0)    parts.push(`releasing ${released} task${released > 1 ? 's' : ''}`)
  if (rescheduled > 0) parts.push(`refocusing on ${rescheduled}`)

  const message = parts.length > 0
    ? `You freed up mental space by ${parts.join(' and ')}. That's healthy prioritisation. 🍃`
    : "You reviewed everything. A clear mind makes better decisions. 🌿"

  return (
    <div className="flex flex-col items-center justify-center py-8 px-2 text-center gap-5">
      <div className="text-6xl">🌿</div>
      <div>
        <h3 className="text-[20px] font-bold text-[#2D3142] mb-3 leading-snug">
          Weekly check-in complete.
        </h3>
        <p className="text-[15px] text-[#64748B] leading-relaxed max-w-sm">
          {message}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="mt-2 px-8 py-3 rounded-xl bg-[#81B29A] text-white font-semibold text-sm
          hover:bg-[#6fa288] transition-colors cursor-pointer"
        style={{ boxShadow: '0 4px 14px rgba(129,178,154,0.35)' }}
      >
        Back to dashboard
      </button>
    </div>
  )
}

// ─── Main modal ───────────────────────────────────────────────────────────────

interface Props {
  open:    boolean
  onClose: () => void
}

export default function SunsetReviewModal({ open, onClose }: Props) {
  const tasks           = useTaskStore(s => s.tasks)
  const rescheduleTask  = useTaskStore(s => s.rescheduleTask)
  const releaseTask     = useTaskStore(s => s.releaseTask)
  const delegateTask    = useTaskStore(s => s.delegateTask)
  const recordReview    = useUserStore(s => s.recordSunsetReview)

  // Decisions: taskId → action taken
  const [decisions, setDecisions] = useState<Record<string, ActionTaken>>({})
  const [done,      setDone]      = useState(false)

  // Escape closes
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') handleClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reset state when modal opens
  useEffect(() => {
    if (open) { setDecisions({}); setDone(false) }
  }, [open])

  const agingTasks = getSunsetTasks(tasks)

  function handleAction(taskId: string, action: ActionTaken, extra?: string) {
    // Apply side-effect
    if (action === 'released')    releaseTask(taskId)
    if (action === 'delegated')   delegateTask(taskId)
    if (action === 'rescheduled' && extra) {
      // rescheduleTask resets createdAt to now — clears guilt penalty and freshness
      rescheduleTask(taskId, extra)
    }
    if (action === 'broken_down') {
      // Sub-tasks created inside SubTaskForm; just record the decision
    }

    setDecisions(prev => ({ ...prev, [taskId]: action }))
  }

  const allReviewed = agingTasks.length > 0 &&
    agingTasks.every(t => decisions[t.id] !== undefined)

  function handleFinish() {
    recordReview()
    setDone(true)
  }

  function handleClose() {
    recordReview()
    onClose()
    setDone(false)
  }

  const releasedCount    = Object.values(decisions).filter(a => a === 'released').length
  const rescheduledCount = Object.values(decisions).filter(a => a === 'rescheduled' || a === 'broken_down').length

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(250,249,247,0.75)', backdropFilter: 'blur(3px)' }}
      onClick={e => { if (e.target === e.currentTarget) handleClose() }}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden"
        style={{ boxShadow: '0 24px 64px rgba(45,49,66,0.14)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* ── Header ── */}
        {!done && (
          <div className="flex items-start justify-between px-7 pt-7 pb-5 flex-none
            border-b border-[#F0EFEB]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg leading-none">🌿</span>
                <span className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                  Weekly check-in
                </span>
              </div>
              <h2 className="text-[20px] font-bold text-[#2D3142] leading-snug">
                Let's look at what's been sitting.
              </h2>
              <p className="text-sm text-[#64748B] mt-1 leading-relaxed">
                Time for your weekly check-in. These tasks have been around for a while —
                no judgement, just a chance to decide.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-[#94A3B8] hover:text-[#2D3142] hover:bg-[#F0EFEB]
                transition-colors cursor-pointer flex-none -mt-1 -mr-1 ml-3"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* ── Content ── */}
        <div className="flex-1 overflow-y-auto px-7 py-5">
          {done ? (
            <CelebrationScreen
              released={releasedCount}
              rescheduled={rescheduledCount}
              onClose={() => { onClose(); setDone(false) }}
            />
          ) : agingTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
              <div className="text-5xl">✨</div>
              <div>
                <p className="text-base font-semibold text-[#2D3142] mb-1">
                  No aging tasks right now.
                </p>
                <p className="text-sm text-[#64748B]">
                  Everything is fresh. Come back next week.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 rounded-xl border-2 border-[#3D5A80] text-[#3D5A80]
                  text-sm font-semibold hover:bg-[#3D5A80] hover:text-white transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {agingTasks.map(task => (
                <AgingTaskCard
                  key={task.id}
                  task={task}
                  action={decisions[task.id] ?? null}
                  onAction={handleAction}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        {!done && agingTasks.length > 0 && (
          <div className="px-7 py-5 border-t border-[#F0EFEB] flex-none">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-[#94A3B8]">
                {Object.keys(decisions).length} of {agingTasks.length} reviewed
              </p>
              {!allReviewed && (
                <button
                  type="button"
                  onClick={handleClose}
                  className="text-xs text-[#94A3B8] hover:text-[#64748B] cursor-pointer"
                >
                  Remind me later
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleFinish}
              disabled={!allReviewed}
              className={`w-full py-3.5 rounded-xl font-semibold text-[15px] text-white
                transition-all duration-150
                ${allReviewed
                  ? 'bg-[#81B29A] hover:bg-[#6fa288] active:scale-[0.98] cursor-pointer'
                  : 'bg-[#81B29A] opacity-35 cursor-not-allowed'
                }`}
            >
              {allReviewed ? 'Finish check-in →' : `Review remaining tasks to finish`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
