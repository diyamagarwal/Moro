import { useState, useRef, useEffect } from 'react'
import { Check, DotsThree, PencilSimple, CalendarBlank, ArrowRight, Leaf, Trash } from '@phosphor-icons/react'
import { useTaskStore } from '../../stores/taskStore'
import type { UserProfile } from '../../types'
import {
  IMPORTANCE_CONFIG, TIME_ESTIMATE_CONFIG, ENERGY_CONFIG, LIFE_AREA_CONFIG,
} from '../../types'
import type { ScoredTask } from '../../core/scoringEngine'
import { generateReasoning } from '../../core/reasoningGenerator'

interface Props {
  scored:   ScoredTask
  profile:  UserProfile
  onEdit:   () => void
}

export default function SuggestedTaskCard({ scored, profile, onEdit }: Props) {
  const { task, factors } = scored
  const completeTask  = useTaskStore(s => s.completeTask)
  const releaseTask   = useTaskStore(s => s.releaseTask)
  const delegateTask  = useTaskStore(s => s.delegateTask)
  const deleteTask    = useTaskStore(s => s.deleteTask)

  const [completing,  setCompleting]  = useState(false)
  const [released,    setReleased]    = useState(false)
  const [menuOpen,    setMenuOpen]    = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const reasoning = generateReasoning(factors, task, profile)

  // Close overflow menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  function handleComplete() {
    setCompleting(true)
    setTimeout(() => completeTask(task.id), 320)
  }

  function handleLetItGo() {
    setMenuOpen(false)
    setReleased(true)
    setTimeout(() => releaseTask(task.id), 1400)
  }

  function handleDelegate() {
    setMenuOpen(false)
    delegateTask(task.id)
  }

  function handleDelete() {
    setMenuOpen(false)
    setCompleting(true)
    setTimeout(() => deleteTask(task.id), 320)
  }

  const importanceCfg = IMPORTANCE_CONFIG[task.importance]
  const timeCfg       = TIME_ESTIMATE_CONFIG[task.timeEstimate]
  const energyCfg     = ENERGY_CONFIG[task.energyRequired]
  const areaCfg       = LIFE_AREA_CONFIG[task.lifeArea]

  // "Let It Go" overlay
  if (released) {
    return (
      <div
        className="bg-white rounded-2xl border border-[#E2E0DC] px-6 py-5 transition-all duration-500"
        style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.06)' }}
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">🍃</span>
          <div>
            <p className="text-sm font-medium text-[#2D3142]">Freed up mental space.</p>
            <p className="text-sm text-[#64748B]">That's healthy prioritisation.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="bg-white rounded-2xl border border-[#E2E0DC] px-6 py-5 transition-all duration-300"
      style={{
        boxShadow: '0 1px 4px rgba(45,49,66,0.06)',
        opacity:   completing ? 0 : 1,
        transform: completing ? 'scale(0.97)' : 'scale(1)',
      }}
    >
      <div className="flex items-start gap-4">

        {/* ── Circular checkbox ── */}
        <button
          type="button"
          onClick={handleComplete}
          aria-label="Complete task"
          className={`mt-0.5 flex-none w-6 h-6 rounded-full border-2 flex items-center justify-center
            transition-all duration-200 cursor-pointer
            ${completing
              ? 'bg-[#81B29A] border-[#81B29A]'
              : 'border-[#E2E0DC] hover:border-[#81B29A] hover:bg-[#81B29A]/10'
            }`}
        >
          {completing && <Check size={12} weight="bold" className="text-white" />}
        </button>

        {/* ── Content ── */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <p className="text-[15px] font-medium text-[#2D3142] leading-snug mb-2.5">
            {task.title}
          </p>

          {/* Chip row */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            {/* Importance */}
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white"
              style={{ backgroundColor: importanceCfg.colour }}
            >
              {importanceCfg.label}
            </span>

            {/* Time estimate */}
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F0EFEB] text-[#64748B]">
              {timeCfg.label}
            </span>

            {/* Energy */}
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F0EFEB] text-[#64748B] flex items-center gap-1">
              <span>{energyCfg.emoji}</span>
              <span>{energyCfg.label}</span>
            </span>

            {/* Life area */}
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-medium text-white flex items-center gap-1"
              style={{ backgroundColor: areaCfg.colour + 'cc' }}
            >
              <span>{areaCfg.emoji}</span>
              <span>{areaCfg.label}</span>
            </span>
          </div>

          {/* ── Reasoning line — THE STAR ── */}
          <p className="text-[13px] italic text-[#64748B] leading-relaxed">
            {reasoning}
          </p>
        </div>

        {/* ── Overflow menu ── */}
        <div className="relative flex-none" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen(v => !v)}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#2D3142] hover:bg-[#F0EFEB]
              transition-colors cursor-pointer"
            aria-label="Task options"
          >
            <DotsThree size={20} weight="bold" />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 top-8 z-30 bg-white rounded-xl border border-[#E2E0DC] py-1 w-44"
              style={{ boxShadow: '0 8px 24px rgba(45,49,66,0.12)' }}
            >
              <MenuItem icon={<PencilSimple size={14} />} label="Edit" onClick={() => { setMenuOpen(false); onEdit() }} />
              <MenuItem icon={<CalendarBlank size={14} />} label="Reschedule" onClick={() => { setMenuOpen(false); onEdit() }} />
              <MenuItem icon={<ArrowRight size={14} />} label="Delegate" onClick={handleDelegate} />
              <div className="my-1 border-t border-[#F0EFEB]" />
              <MenuItem icon={<Leaf size={14} />} label="Let It Go 🍃" onClick={handleLetItGo} colour="#81B29A" />
              <MenuItem icon={<Trash size={14} />} label="Delete" onClick={handleDelete} colour="#D97373" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MenuItem({
  icon, label, onClick, colour,
}: {
  icon:    React.ReactNode
  label:   string
  onClick: () => void
  colour?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm hover:bg-[#FAF9F7] transition-colors cursor-pointer text-left"
      style={{ color: colour ?? '#2D3142' }}
    >
      <span className="opacity-70">{icon}</span>
      <span>{label}</span>
    </button>
  )
}
