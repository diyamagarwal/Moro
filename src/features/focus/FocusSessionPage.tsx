import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Pause, Play } from '@phosphor-icons/react'
import { isToday } from 'date-fns'
import { useTaskStore } from '../../stores/taskStore'
import { useUserStore } from '../../stores/userStore'
import { useFocusStore } from '../../stores/focusStore'
import { scoreTask } from '../../core/scoringEngine'
import { generateReasoning } from '../../core/reasoningGenerator'
import type { CompletionStatus, EnergyReflection } from '../../types'
import { LIFE_AREA_CONFIG } from '../../types'

// ─── Micro-step generator ──────────────────────────────────────────────────────

function generateMicroStep(title: string): string {
  const t = title.toLowerCase()
  if (/write|draft|email|message|reply|respond/.test(t))
    return 'Open a blank document and write the first sentence — just one.'
  if (/read|review|go through|check/.test(t))
    return 'Open it and read just the first section. Don\'t skip ahead.'
  if (/call|meet|talk|speak|chat/.test(t))
    return 'Jot down your 3 main talking points before you dial.'
  if (/plan|outline|map|design|think/.test(t))
    return 'Grab paper or a blank note and brain-dump for 5 minutes.'
  if (/fix|debug|solve|resolve|investigate/.test(t))
    return 'Reproduce the problem once, then write down what you know.'
  if (/research|learn|study|explore/.test(t))
    return 'Pick one source and read it end-to-end before jumping around.'
  if (/clean|organise|organize|tidy|sort/.test(t))
    return 'Pick one corner or one folder. Start there, finish that first.'
  if (/send|submit|upload|publish|post/.test(t))
    return 'Pull it up and do a final review before you hit send.'
  return 'Spend the first 5 minutes on the smallest possible first step.'
}

// ─── SVG countdown ring ────────────────────────────────────────────────────────

function CountdownRing({
  seconds,
  total,
}: {
  seconds: number
  total:   number
}) {
  const r    = 100
  const sw   = 10
  const size = (r + sw) * 2 + 8
  const circ = 2 * Math.PI * r
  const pct  = total > 0 ? seconds / total : 0
  const dash = circ * pct

  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`

  // Colour: sage when < 20% remaining (done-ish), peach otherwise
  const colour = pct < 0.2 ? '#81B29A' : '#3D5A80'

  return (
    <div className="relative flex items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        style={{ transform: 'rotate(-90deg)' }}
      >
        {/* Track */}
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke="#F0EFEB"
          strokeWidth={sw}
        />
        {/* Progress */}
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={colour}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          style={{ transition: 'stroke-dasharray 1s linear, stroke 0.5s' }}
        />
      </svg>
      {/* Time display — centred absolutely over the SVG */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span
          className="font-bold text-[#2D3142] tabular-nums leading-none"
          style={{ fontSize: '3.5rem' }}
        >
          {timeStr}
        </span>
        <span className="text-sm text-[#94A3B8] mt-2">remaining</span>
      </div>
    </div>
  )
}

// ─── Reflection panel ──────────────────────────────────────────────────────────

function ReflectionPanel({
  elapsedSeconds,
  onFinish,
}: {
  elapsedSeconds: number
  onFinish:       (completion: CompletionStatus, energy: EnergyReflection | null) => void
}) {
  const [completion, setCompletion] = useState<CompletionStatus | null>(null)
  const [energy,     setEnergy]     = useState<EnergyReflection | null>(null)

  const canFinish = completion !== null

  return (
    <div className="flex flex-col items-center gap-8 py-4">
      <div className="text-center">
        <p className="text-xl font-bold text-[#2D3142] mb-1">Session complete 🎉</p>
        <p className="text-sm text-[#64748B]">
          {Math.round(elapsedSeconds / 60)} min of focused work
        </p>
      </div>

      {/* Completion */}
      <div className="w-full max-w-xs">
        <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider text-center mb-4">
          Was this completed?
        </p>
        <div className="flex gap-3">
          {([
            { value: 'completed' as CompletionStatus, emoji: '✓',  label: 'Yes' },
            { value: 'partial'   as CompletionStatus, emoji: '◐',  label: 'Partially' },
            { value: 'abandoned' as CompletionStatus, emoji: '→',  label: 'Later' },
          ] as const).map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setCompletion(opt.value)}
              className={`flex-1 flex flex-col items-center gap-1.5 py-3.5 rounded-2xl border-2
                transition-all duration-150 cursor-pointer
                ${completion === opt.value
                  ? 'border-[#3D5A80] bg-[rgba(61,90,128,0.07)]'
                  : 'bg-white border-[#E2E0DC] hover:border-[#98C1D9]'
                }`}
            >
              <span className="text-xl leading-none">{opt.emoji}</span>
              <span className={`text-xs font-medium
                ${completion === opt.value ? 'text-[#3D5A80]' : 'text-[#64748B]'}`}
              >
                {opt.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Energy (optional) */}
      <div className="w-full max-w-xs">
        <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider text-center mb-4">
          How did that feel? <span className="normal-case font-normal text-[#C0BEB8]">(optional)</span>
        </p>
        <div className="flex gap-3">
          {([
            { value: 'energized' as EnergyReflection, emoji: '😊', label: 'Energised' },
            { value: 'neutral'   as EnergyReflection, emoji: '😐', label: 'Neutral' },
            { value: 'drained'   as EnergyReflection, emoji: '😩', label: 'Drained' },
          ] as const).map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setEnergy(prev => prev === opt.value ? null : opt.value)}
              className={`flex-1 flex flex-col items-center gap-1.5 py-3.5 rounded-2xl border-2
                transition-all duration-150 cursor-pointer
                ${energy === opt.value
                  ? 'border-[#81B29A] bg-[rgba(129,178,154,0.08)]'
                  : 'bg-white border-[#E2E0DC] hover:border-[#81B29A]/60'
                }`}
            >
              <span className="text-xl leading-none">{opt.emoji}</span>
              <span className={`text-xs font-medium
                ${energy === opt.value ? 'text-[#5a9478]' : 'text-[#64748B]'}`}
              >
                {opt.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => canFinish && onFinish(completion!, energy)}
        disabled={!canFinish}
        className={`w-full max-w-xs py-3.5 rounded-xl font-semibold text-[15px] text-white
          transition-all duration-150
          ${canFinish
            ? 'bg-[#81B29A] hover:bg-[#6fa288] active:scale-[0.98] cursor-pointer'
            : 'bg-[#81B29A] opacity-35 cursor-not-allowed'
          }`}
      >
        Finish →
      </button>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function FocusSessionPage() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const state     = location.state as { taskId?: string; minutes?: number } | null

  const tasks         = useTaskStore(s => s.tasks)
  const completeTask  = useTaskStore(s => s.completeTask)
  const profile       = useUserStore(s => s.profile)
  const addSession    = useFocusStore(s => s.addSession)
  const sessions      = useFocusStore(s => s.sessions)

  // Read params from router state
  const taskId        = state?.taskId ?? null
  const plannedMins   = state?.minutes ?? 30
  const totalSeconds  = plannedMins * 60

  const task = tasks.find(t => t.id === taskId) ?? null

  // ── Timer state ────────────────────────────────────────────────────────────
  const [secondsLeft,  setSecondsLeft]  = useState(totalSeconds)
  const [paused,       setPaused]       = useState(false)
  const [elapsed,      setElapsed]      = useState(0)
  const [phase,        setPhase]        = useState<'running' | 'wrap_up' | 'reflection'>('running')
  const [showBanner,   setShowBanner]   = useState(false)
  const [startedAt]                     = useState(() => new Date().toISOString())

  const pausedRef = useRef(paused)
  pausedRef.current = paused

  // ── Tick ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase === 'reflection') return

    const id = setInterval(() => {
      if (pausedRef.current) return

      setSecondsLeft(s => {
        if (s <= 1) {
          clearInterval(id)
          setPhase('reflection')
          return 0
        }
        return s - 1
      })
      setElapsed(e => e + 1)
    }, 1000)

    return () => clearInterval(id)
  }, [phase])

  // ── 80% elapsed → show banner ──────────────────────────────────────────────
  useEffect(() => {
    const pct = elapsed / totalSeconds
    if (pct >= 0.8 && phase === 'running' && !showBanner) {
      setShowBanner(true)
      setPhase('wrap_up')
    }
  }, [elapsed, totalSeconds, phase, showBanner])

  // ── Handle done early ──────────────────────────────────────────────────────
  function handleDone() {
    setPhase('reflection')
  }

  // ── Extend (+10 min) ───────────────────────────────────────────────────────
  function handleExtend() {
    setSecondsLeft(s => s + 10 * 60)
    setShowBanner(false)
    setPhase('running')
  }

  // ── Finish (after reflection) ──────────────────────────────────────────────
  function handleFinish(completion: CompletionStatus, energy: EnergyReflection | null) {
    if (!task) { navigate('/'); return }

    addSession({
      taskId:           task.id,
      duration:         plannedMins,
      actualDuration:   Math.round(elapsed / 60),
      completionStatus: completion,
      energyReflection: energy,
      startedAt,
    })

    if (completion === 'completed') {
      completeTask(task.id)
    }

    // Navigate with celebration data
    const todayDoneCount = sessions.filter(
      s => isToday(new Date(s.startedAt)) && s.completionStatus === 'completed'
    ).length + (completion === 'completed' ? 1 : 0)

    navigate('/', {
      state: { celebration: completion === 'completed', count: todayDoneCount },
    })
  }

  // ── Reasoning ──────────────────────────────────────────────────────────────
  const reasoning = task && profile
    ? generateReasoning(
        scoreTask(task, profile, plannedMins).factors,
        task,
        profile,
      )
    : null

  const microStep = task ? generateMicroStep(task.title) : null

  // ── Guard: no task ──────────────────────────────────────────────────────────
  if (!task || !profile) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#64748B] mb-4">No task selected for this session.</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-xl bg-[#3D5A80] text-white text-sm font-semibold
              cursor-pointer hover:bg-[#344e72] transition-colors"
          >
            Back to dashboard
          </button>
        </div>
      </div>
    )
  }

  const areaCfg = LIFE_AREA_CONFIG[task.lifeArea]

  // ── Reflection phase ────────────────────────────────────────────────────────
  if (phase === 'reflection') {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <ReflectionPanel
            elapsedSeconds={elapsed}
            onFinish={handleFinish}
          />
        </div>
      </div>
    )
  }

  // ── Session phase ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#FAF9F7]">

      {/* ── Wrap-up banner ── */}
      {showBanner && (
        <div
          className="fixed top-0 left-0 right-0 z-40 flex items-center justify-center
            gap-4 px-6 py-3"
          style={{ backgroundColor: 'rgba(232,168,124,0.12)', borderBottom: '1px solid rgba(232,168,124,0.3)' }}
        >
          <span className="text-sm text-[#c4844c] font-medium">
            5 minutes left — wrap up or keep going?
          </span>
          <button
            type="button"
            onClick={handleExtend}
            className="px-3 py-1 rounded-lg border border-[#E8A87C] text-[#c4844c] text-xs
              font-semibold hover:bg-[#E8A87C] hover:text-white transition-all cursor-pointer"
          >
            + 10 min
          </button>
          <button
            type="button"
            onClick={handleDone}
            className="px-3 py-1 rounded-lg bg-[#81B29A] text-white text-xs font-semibold
              hover:bg-[#6fa288] transition-colors cursor-pointer"
          >
            I'm done
          </button>
        </div>
      )}

      <div className="max-w-[1000px] mx-auto px-8 py-12 pt-16">

        {/* ── Split layout ── */}
        <div className="flex flex-col lg:flex-row gap-10 items-center lg:items-start">

          {/* ── Left: task info ── */}
          <div className="w-full lg:w-[420px] flex-none">
            <div
              className="bg-white rounded-3xl border border-[#E2E0DC] p-8 h-full"
              style={{ boxShadow: '0 2px 12px rgba(45,49,66,0.07)' }}
            >
              {/* Life area badge */}
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs
                  font-semibold text-white mb-5"
                style={{ backgroundColor: areaCfg.colour + 'cc' }}
              >
                <span>{areaCfg.emoji}</span>
                <span>{areaCfg.label}</span>
              </div>

              {/* Task title */}
              <h1 className="text-[22px] font-bold text-[#2D3142] leading-snug mb-6">
                {task.title}
              </h1>

              {/* Micro-step */}
              <div className="mb-6 p-4 rounded-2xl bg-[#FAF9F7] border border-[#E2E0DC]">
                <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
                  Starting point
                </p>
                <p className="text-sm text-[#2D3142] leading-relaxed">{microStep}</p>
              </div>

              {/* Reasoning */}
              {reasoning && (
                <p className="text-[13px] italic text-[#64748B] leading-relaxed">
                  {reasoning}
                </p>
              )}

              {/* Notes if any */}
              {task.notes && (
                <div className="mt-5 pt-5 border-t border-[#E2E0DC]">
                  <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1.5">
                    Notes
                  </p>
                  <p className="text-sm text-[#64748B] leading-relaxed whitespace-pre-wrap">
                    {task.notes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ── Right: timer ── */}
          <div className="flex-1 flex flex-col items-center justify-start gap-8 pt-4">

            {/* Countdown ring */}
            <CountdownRing seconds={secondsLeft} total={totalSeconds} />

            {/* Controls */}
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setPaused(v => !v)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-[#3D5A80]
                  text-[#3D5A80] font-semibold text-sm hover:bg-[#3D5A80] hover:text-white
                  transition-all cursor-pointer"
              >
                {paused
                  ? <><Play  size={16} weight="fill" /> Resume</>
                  : <><Pause size={16} weight="fill" /> Pause</>
                }
              </button>

              <button
                type="button"
                onClick={handleDone}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#81B29A]
                  text-white font-semibold text-sm hover:bg-[#6fa288] transition-colors
                  cursor-pointer"
                style={{ boxShadow: '0 4px 14px rgba(129,178,154,0.35)' }}
              >
                I'm done ✓
              </button>
            </div>

            {/* Paused indicator */}
            {paused && (
              <p className="text-sm text-[#94A3B8] animate-pulse">Session paused</p>
            )}

            {/* Subtle "no going back" message */}
            <p className="text-[12px] text-[#C0BEB8] text-center max-w-[220px] leading-relaxed">
              Stay here. No task switching. Just this one thing.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
