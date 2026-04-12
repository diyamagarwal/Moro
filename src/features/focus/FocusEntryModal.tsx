import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Lightning } from '@phosphor-icons/react'
import { useTaskStore } from '../../stores/taskStore'
import { useUserStore } from '../../stores/userStore'
import { getTopTasks } from '../../core/scoringEngine'

interface Props {
  open:    boolean
  onClose: () => void
}

const TIME_OPTIONS = [
  { label: '15 min',   minutes: 15,  emoji: '⚡', description: 'A quick sprint' },
  { label: '30 min',   minutes: 30,  emoji: '🎯', description: 'Focused burst' },
  { label: '1 hour',   minutes: 60,  emoji: '🔥', description: 'Deep work' },
  { label: '2+ hours', minutes: 120, emoji: '🌊', description: 'Flow state' },
]

export default function FocusEntryModal({ open, onClose }: Props) {
  const navigate      = useNavigate()
  const tasks         = useTaskStore(s => s.tasks)
  const profile       = useUserStore(s => s.profile)
  const [selected, setSelected] = useState<number | null>(null)

  // Reset selection when modal opens
  useEffect(() => {
    if (open) setSelected(null)
  }, [open])

  // Escape to close
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  function handleSelect(minutes: number) {
    setSelected(minutes)
  }

  function handleStart() {
    if (!selected || !profile) return

    // Pick the highest-scoring task that fits the time window
    const top = getTopTasks(tasks, profile, 5, selected)
    if (top.length === 0) return

    const best = top[0]
    navigate('/focus', {
      state: { taskId: best.task.id, minutes: selected },
    })
    onClose()
  }

  function handleBackdrop(e: React.MouseEvent) {
    if (e.target === e.currentTarget) onClose()
  }

  if (!open) return null

  const hasActiveTasks = tasks.some(t => t.status === 'active')

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(250,249,247,0.75)', backdropFilter: 'blur(3px)' }}
      onClick={handleBackdrop}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-md overflow-hidden"
        style={{ boxShadow: '0 24px 64px rgba(45,49,66,0.14)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-7 pt-7 pb-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Lightning size={18} weight="fill" className="text-[#E8A87C]" />
              <span className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider">
                Focus mode
              </span>
            </div>
            <h2 className="text-[22px] font-bold text-[#2D3142] leading-tight">
              How much time do you have?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#94A3B8] hover:text-[#2D3142] hover:bg-[#F0EFEB]
              transition-colors cursor-pointer -mr-1 -mt-1"
          >
            <X size={18} />
          </button>
        </div>

        <p className="px-7 pt-2 pb-0 text-sm text-[#64748B]">
          Moro will pick the best task for your time window.
        </p>

        {/* Time option cards */}
        <div className="grid grid-cols-2 gap-3 px-7 pt-6 pb-2">
          {TIME_OPTIONS.map(opt => (
            <button
              key={opt.minutes}
              type="button"
              onClick={() => handleSelect(opt.minutes)}
              className={`flex flex-col items-start gap-1.5 p-4 rounded-2xl border-2 text-left
                transition-all duration-150 cursor-pointer
                ${selected === opt.minutes
                  ? 'border-[#E8A87C] shadow-md'
                  : 'bg-white border-[#E2E0DC] hover:border-[#E8A87C]/60 hover:shadow-sm'
                }`}
              style={selected === opt.minutes
                ? { backgroundColor: 'rgba(232,168,124,0.08)' }
                : { backgroundColor: 'white' }
              }
            >
              <span className="text-2xl leading-none">{opt.emoji}</span>
              <span className={`text-[15px] font-semibold
                ${selected === opt.minutes ? 'text-[#c4844c]' : 'text-[#2D3142]'}`}
              >
                {opt.label}
              </span>
              <span className="text-xs text-[#94A3B8]">{opt.description}</span>
            </button>
          ))}
        </div>

        {/* No tasks warning */}
        {!hasActiveTasks && (
          <p className="px-7 pt-1 pb-0 text-[13px] text-[#94A3B8] text-center">
            Add a task first — the engine needs something to work with.
          </p>
        )}

        {/* CTA */}
        <div className="px-7 pt-4 pb-7">
          <button
            type="button"
            onClick={handleStart}
            disabled={!selected || !hasActiveTasks}
            className={`w-full py-3.5 rounded-xl font-semibold text-[15px] text-white
              transition-all duration-150
              ${selected && hasActiveTasks
                ? 'bg-[#E8A87C] hover:bg-[#de9d6e] active:scale-[0.98] cursor-pointer'
                : 'bg-[#E8A87C] opacity-35 cursor-not-allowed'
              }`}
            style={selected && hasActiveTasks
              ? { boxShadow: '0 4px 14px rgba(232,168,124,0.40)' }
              : undefined
            }
          >
            Start session →
          </button>
        </div>
      </div>
    </div>
  )
}
