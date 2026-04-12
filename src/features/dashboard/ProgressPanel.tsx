import { isToday } from 'date-fns'
import { Plus } from '@phosphor-icons/react'
import { useTaskStore } from '../../stores/taskStore'
import { useUserStore } from '../../stores/userStore'

interface Props {
  onAddTask: () => void
}

// ─── SVG ring ────────────────────────────────────────────────────────────────

function ProgressRing({ completed, total }: { completed: number; total: number }) {
  const r           = 42
  const stroke      = 7
  const circ        = 2 * Math.PI * r
  const progress    = total > 0 ? completed / total : 0
  const dashOffset  = circ * (1 - progress)
  const size        = (r + stroke) * 2 + 4

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="transform -rotate-90"
    >
      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#F0EFEB"
        strokeWidth={stroke}
      />
      {/* Progress arc */}
      {total > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={progress >= 1 ? '#81B29A' : '#3D5A80'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.5s ease-out, stroke 0.3s' }}
        />
      )}
    </svg>
  )
}

// ─── Upcoming task row ───────────────────────────────────────────────────────

function UpcomingRow({ title, dueDate }: { title: string; dueDate: string }) {
  const due  = new Date(dueDate)
  const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000)
  const label = isToday(due)
    ? 'Today'
    : days === 1
      ? 'Tomorrow'
      : `${days}d`

  const urgent = days <= 1

  return (
    <div className="flex items-center gap-2 py-2 border-b border-[#F0EFEB] last:border-0">
      <div
        className="w-1.5 h-1.5 rounded-full flex-none"
        style={{ backgroundColor: urgent ? '#E8A87C' : '#98C1D9' }}
      />
      <p className="text-sm text-[#2D3142] flex-1 truncate">{title}</p>
      <span className={`text-[11px] font-semibold flex-none ${urgent ? 'text-[#E8A87C]' : 'text-[#94A3B8]'}`}>
        {label}
      </span>
    </div>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function ProgressPanel({ onAddTask }: Props) {
  const tasks   = useTaskStore(s => s.tasks)
  const profile = useUserStore(s => s.profile)

  // Today's stats
  const todayCompleted = tasks.filter(
    t => t.completedAt && isToday(new Date(t.completedAt))
  ).length
  const todayTotal = tasks.filter(
    t => t.status === 'active' || (t.completedAt && isToday(new Date(t.completedAt)))
  ).length

  const streak = profile?.streakCount ?? 0

  // Upcoming: active tasks with due date in next 3 days
  const upcoming = tasks
    .filter(t => {
      if (t.status !== 'active' || !t.dueDate) return false
      const days = Math.ceil((new Date(t.dueDate).getTime() - Date.now()) / 86_400_000)
      return days >= 0 && days <= 3
    })
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 5)

  return (
    <div className="flex flex-col gap-5">
      {/* ── Daily progress ── */}
      <div
        className="bg-white rounded-2xl border border-[#E2E0DC] p-5"
        style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.06)' }}
      >
        <p className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wide mb-4">
          Today
        </p>
        <div className="flex items-center gap-4">
          <div className="relative flex-none">
            <ProgressRing completed={todayCompleted} total={todayTotal} />
            {/* Centre label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-[#2D3142] leading-none">{todayCompleted}</span>
              <span className="text-[11px] text-[#94A3B8] leading-none mt-0.5">/ {todayTotal}</span>
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-[#2D3142]">
              {todayCompleted === 0 && todayTotal === 0 && 'No tasks yet'}
              {todayTotal > 0 && todayCompleted === 0 && 'Ready to go'}
              {todayCompleted > 0 && todayCompleted < todayTotal && 'Making progress'}
              {todayCompleted > 0 && todayCompleted === todayTotal && todayTotal > 0 && 'All done! 🎉'}
            </p>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {todayTotal > 0
                ? `${todayCompleted} of ${todayTotal} complete`
                : 'Add a task to start'}
            </p>
          </div>
        </div>
      </div>

      {/* ── Streak ── */}
      {streak > 0 && (
        <div
          className="bg-white rounded-2xl border border-[#E2E0DC] px-5 py-4 flex items-center gap-3"
          style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.06)' }}
        >
          <span className="text-2xl">🔥</span>
          <div>
            <p className="text-sm font-semibold text-[#2D3142]">
              {streak} day streak
            </p>
            <p className="text-xs text-[#94A3B8]">Keep it going!</p>
          </div>
        </div>
      )}

      {/* ── Add task ── */}
      <button
        type="button"
        onClick={onAddTask}
        className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2
          border-[#3D5A80] text-[#3D5A80] text-sm font-semibold hover:bg-[#3D5A80]
          hover:text-white transition-all duration-200 cursor-pointer"
      >
        <Plus size={16} weight="bold" />
        Add task
      </button>

      {/* ── Upcoming dues ── */}
      {upcoming.length > 0 && (
        <div
          className="bg-white rounded-2xl border border-[#E2E0DC] px-5 py-4"
          style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.06)' }}
        >
          <p className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wide mb-3">
            Coming up
          </p>
          {upcoming.map(t => (
            <UpcomingRow key={t.id} title={t.title} dueDate={t.dueDate!} />
          ))}
        </div>
      )}
    </div>
  )
}
