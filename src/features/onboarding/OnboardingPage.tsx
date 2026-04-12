import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore } from '../../stores/userStore'
import { useTaskStore } from '../../stores/taskStore'
import type { Chronotype, WorkStyle, LifeArea } from '../../types'
import { LIFE_AREA_CONFIG } from '../../types'

// ─── Constants ───────────────────────────────────────────────────────────────

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6) // 6..23
const LABEL_HOURS = new Set([6, 12, 18])

function fmtHour(h: number): string {
  if (h === 24) return '12 AM'
  if (h === 12) return '12 PM'
  return h < 12 ? `${h} AM` : `${h - 12} PM`
}

function padH(h: number): string {
  return `${String(h % 24).padStart(2, '0')}:00`
}

const LIFE_AREA_ORDER: LifeArea[] = ['work', 'personal', 'health', 'learning', 'social', 'finance']

const CHRONOTYPE_OPTIONS: { value: Chronotype; emoji: string; label: string; subtitle: string }[] = [
  { value: 'early_bird', emoji: '🌅', label: 'Early Bird',  subtitle: 'I do my best work in the morning' },
  { value: 'night_owl',  emoji: '🌙', label: 'Night Owl',   subtitle: 'I come alive in the evening' },
  { value: 'balanced',   emoji: '⚖️', label: 'Balanced',    subtitle: "I'm flexible throughout the day" },
]

const WORK_STYLE_OPTIONS: { value: WorkStyle; emoji: string; label: string; subtitle: string }[] = [
  { value: 'long_blocks',  emoji: '🎯', label: 'Long Focus Blocks', subtitle: '60–90 min deep sessions' },
  { value: 'short_bursts', emoji: '⚡', label: 'Short Bursts',       subtitle: '15–25 min sprints with breaks' },
  { value: 'mixed',        emoji: '🔄', label: 'It Depends',         subtitle: 'Mix of both depending on the task' },
]

const SECTION_META = [
  { id: '01', name: 'Chronotype' },
  { id: '02', name: 'Peak Hours' },
  { id: '03', name: 'Work Style' },
  { id: '04', name: 'Life Areas' },
  { id: '05', name: 'Your Name' },
]

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ id, name }: { id: string; name: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-xs font-semibold tracking-[0.15em] text-[#94A3B8] uppercase">{id}</span>
      <span className="text-xs font-semibold tracking-[0.15em] text-[#94A3B8] uppercase">{name}</span>
    </div>
  )
}

interface SelectionCardProps {
  selected: boolean
  onClick: () => void
  emoji: string
  label: string
  subtitle: string
}

function SelectionCard({ selected, onClick, emoji, label, subtitle }: SelectionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl p-6 text-left border-2 transition-all duration-200 w-full
        ${selected
          ? 'border-[#3D5A80] shadow-md'
          : 'bg-white border-[#E2E0DC] hover:border-[#98C1D9] shadow-sm hover:shadow'
        }`}
      style={{ backgroundColor: selected ? 'rgba(61, 90, 128, 0.06)' : 'white' }}
    >
      <div className="text-4xl mb-4 leading-none">{emoji}</div>
      <div className={`text-[15px] font-semibold mb-1 ${selected ? 'text-[#3D5A80]' : 'text-[#2D3142]'}`}>
        {label}
      </div>
      <div className="text-sm text-[#64748B] leading-snug">{subtitle}</div>
    </button>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const navigate = useNavigate()
  const completeOnboarding = useUserStore(s => s.completeOnboarding)
  const loadSampleData     = useTaskStore(s => s.loadSampleData)

  // Form state
  const [chronotype, setChronotype] = useState<Chronotype | null>(null)
  const [peakStart, setPeakStart] = useState<number | null>(null)
  const [peakEnd, setPeakEnd]     = useState<number | null>(null)
  const [workStyle, setWorkStyle] = useState<WorkStyle | null>(null)
  const [lifeAreas, setLifeAreas] = useState<LifeArea[]>([])
  const [name, setName]           = useState('')

  // Time range drag (refs avoid stale closures in the global mouseup handler)
  const isDraggingRef   = useRef(false)
  const dragStartRef    = useRef<number | null>(null)
  const dragCurrentRef  = useRef<number | null>(null)
  const [hoverRange, setHoverRange] = useState<{ start: number; end: number } | null>(null)

  // Section scroll refs
  const sectionRefs = useRef<(HTMLElement | null)[]>([null, null, null, null, null])

  // ── Derived ──────────────────────────────────────────────────────────────

  const activeRange =
    hoverRange ??
    (peakStart !== null && peakEnd !== null ? { start: peakStart, end: peakEnd } : null)

  const sectionDone = [
    chronotype !== null,
    peakStart !== null && peakEnd !== null,
    workStyle !== null,
    lifeAreas.length > 0,
    name.trim() !== '',
  ]

  const canSubmit = sectionDone.every(Boolean)

  // ── Time range helpers ────────────────────────────────────────────────────

  function buildRange(a: number, b: number) {
    const start = Math.min(a, b)
    const end   = Math.min(Math.max(a, b) + 1, start + 4) // max 4 hours
    return { start, end }
  }

  function isBlockSelected(h: number) {
    return activeRange ? h >= activeRange.start && h < activeRange.end : false
  }

  function handleBlockMouseDown(h: number) {
    isDraggingRef.current  = true
    dragStartRef.current   = h
    dragCurrentRef.current = h
    setHoverRange(buildRange(h, h))
  }

  function handleBlockMouseEnter(h: number) {
    if (!isDraggingRef.current || dragStartRef.current === null) return
    dragCurrentRef.current = h
    setHoverRange(buildRange(dragStartRef.current, h))
  }

  useEffect(() => {
    function onMouseUp() {
      if (!isDraggingRef.current) return
      isDraggingRef.current = false

      const s = dragStartRef.current
      const e = dragCurrentRef.current
      if (s === null || e === null) return

      const range = buildRange(s, e)
      // Enforce minimum 2-hour window
      const finalEnd = range.end - range.start < 2 ? Math.min(range.start + 2, 24) : range.end

      setPeakStart(range.start)
      setPeakEnd(finalEnd)
      setHoverRange(null)
      dragStartRef.current   = null
      dragCurrentRef.current = null
    }

    window.addEventListener('mouseup', onMouseUp)
    return () => window.removeEventListener('mouseup', onMouseUp)
  }, []) // uses only refs + stable setters

  // ── Life areas ────────────────────────────────────────────────────────────

  function toggleLifeArea(area: LifeArea) {
    setLifeAreas(prev =>
      prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]
    )
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  function handleSubmit() {
    if (!canSubmit || !chronotype || !workStyle || peakStart === null || peakEnd === null) return
    completeOnboarding({
      name:           name.trim(),
      chronotype,
      peakHoursStart: padH(peakStart),
      peakHoursEnd:   padH(peakEnd),
      workStyle,
      lifeAreas,
    })
    loadSampleData()
    navigate('/')
  }

  function scrollToSection(i: number) {
    sectionRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#FAF9F7]">

      {/* ── Floating progress indicator ── */}
      <div className="fixed right-8 top-1/2 -translate-y-1/2 z-50 flex flex-col items-center">
        {SECTION_META.map((s, i) => (
          <div key={s.id} className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => scrollToSection(i)}
              title={s.name}
              aria-label={`Go to section: ${s.name}`}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer
                ${sectionDone[i]
                  ? 'bg-[#3D5A80] scale-110'
                  : 'bg-[#E2E0DC] hover:bg-[#98C1D9] hover:scale-110'
                }`}
            />
            {i < SECTION_META.length - 1 && (
              <div
                className="w-px h-7 transition-colors duration-500"
                style={{ backgroundColor: sectionDone[i] ? 'rgba(61,90,128,0.25)' : '#E2E0DC' }}
              />
            )}
          </div>
        ))}
      </div>

      {/* ── Main content ── */}
      <div className="max-w-[680px] mx-auto px-8 pt-16 pb-40">

        {/* Header */}
        <div className="mb-20">
          <p className="text-[#3D5A80] font-bold text-xl tracking-tight mb-10">moro</p>
          <h1 className="text-[32px] font-bold text-[#2D3142] leading-tight mb-3">
            Let's get to know you.
          </h1>
          <p className="text-[#64748B] text-base leading-relaxed max-w-md">
            Your answers help Moro suggest the right task at the right time.
            Takes about 2 minutes.
          </p>
        </div>

        {/* ── Section 1: Chronotype ── */}
        <section ref={el => { sectionRefs.current[0] = el }} className="mb-20 scroll-mt-12">
          <SectionLabel id="01" name="Chronotype" />
          <h2 className="text-xl font-semibold text-[#2D3142] mb-8">
            When do you feel most alive?
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {CHRONOTYPE_OPTIONS.map(opt => (
              <SelectionCard
                key={opt.value}
                selected={chronotype === opt.value}
                onClick={() => setChronotype(opt.value)}
                emoji={opt.emoji}
                label={opt.label}
                subtitle={opt.subtitle}
              />
            ))}
          </div>
        </section>

        {/* ── Section 2: Peak Hours ── */}
        <section ref={el => { sectionRefs.current[1] = el }} className="mb-20 scroll-mt-12">
          <SectionLabel id="02" name="Peak Hours" />
          <h2 className="text-xl font-semibold text-[#2D3142] mb-2">
            When do you do your best deep work?
          </h2>
          <p className="text-sm text-[#64748B] mb-7">
            Click and drag to select a 2–4 hour window on the timeline below.
          </p>

          {/* Selected range display */}
          <div className="h-8 flex items-center mb-5">
            {activeRange ? (
              <div className="flex items-center gap-2">
                <span className="text-[#3D5A80] font-semibold text-base">
                  {fmtHour(activeRange.start)} – {fmtHour(activeRange.end)}
                </span>
                <span className="text-sm text-[#94A3B8]">
                  · {activeRange.end - activeRange.start} hour{activeRange.end - activeRange.start !== 1 ? 's' : ''}
                </span>
              </div>
            ) : (
              <span className="text-[#94A3B8] text-sm">
                Drag on the timeline to select your peak hours
              </span>
            )}
          </div>

          {/* Timeline */}
          <div
            className="bg-white rounded-2xl border border-[#E2E0DC] shadow-sm px-6 pt-5 pb-4 select-none"
            onMouseLeave={() => {
              // keep preview while actively dragging, even if mouse leaves
            }}
          >
            <div className="flex gap-[3px]">
              {HOURS.map(h => {
                const selected    = isBlockSelected(h)
                const isFirst     = activeRange !== null && h === activeRange.start
                const isLast      = activeRange !== null && h === activeRange.end - 1
                const isSingle    = isFirst && isLast

                const blockRadius = selected
                  ? isSingle    ? '8px'
                  : isFirst     ? '8px 0 0 8px'
                  : isLast      ? '0 8px 8px 0'
                  : '0'
                  : '6px'

                return (
                  <div
                    key={h}
                    className="flex flex-col items-center gap-1.5"
                    style={{ flex: 1 }}
                    onMouseDown={() => handleBlockMouseDown(h)}
                    onMouseEnter={() => handleBlockMouseEnter(h)}
                    onDragStart={e => e.preventDefault()}
                  >
                    <div
                      className={`w-full h-9 transition-colors duration-75 cursor-pointer
                        ${selected
                          ? 'bg-[#3D5A80]'
                          : 'bg-[#F0EFEB] hover:bg-[#98C1D9]/50'
                        }`}
                      style={{ borderRadius: blockRadius }}
                    />
                    <span className="text-[9px] text-[#94A3B8] h-3 leading-none">
                      {LABEL_HOURS.has(h) ? fmtHour(h) : ''}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {activeRange && (
            <button
              type="button"
              onClick={() => { setPeakStart(null); setPeakEnd(null) }}
              className="mt-3 text-xs text-[#94A3B8] hover:text-[#64748B] transition-colors cursor-pointer"
            >
              Clear selection
            </button>
          )}
        </section>

        {/* ── Section 3: Work Style ── */}
        <section ref={el => { sectionRefs.current[2] = el }} className="mb-20 scroll-mt-12">
          <SectionLabel id="03" name="Work Style" />
          <h2 className="text-xl font-semibold text-[#2D3142] mb-8">
            How do you prefer to work?
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {WORK_STYLE_OPTIONS.map(opt => (
              <SelectionCard
                key={opt.value}
                selected={workStyle === opt.value}
                onClick={() => setWorkStyle(opt.value)}
                emoji={opt.emoji}
                label={opt.label}
                subtitle={opt.subtitle}
              />
            ))}
          </div>
        </section>

        {/* ── Section 4: Life Areas ── */}
        <section ref={el => { sectionRefs.current[3] = el }} className="mb-20 scroll-mt-12">
          <SectionLabel id="04" name="Life Areas" />
          <h2 className="text-xl font-semibold text-[#2D3142] mb-2">
            What areas of your life need managing?
          </h2>
          <p className="text-sm text-[#64748B] mb-8">Select all that apply.</p>
          <div className="grid grid-cols-3 gap-3">
            {LIFE_AREA_ORDER.map(area => {
              const cfg      = LIFE_AREA_CONFIG[area]
              const selected = lifeAreas.includes(area)
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => toggleLifeArea(area)}
                  className={`flex items-center gap-3 px-5 py-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer text-left
                    ${selected
                      ? 'border-[#3D5A80] shadow-sm'
                      : 'bg-white border-[#E2E0DC] hover:border-[#98C1D9] shadow-sm hover:shadow'
                    }`}
                  style={{ backgroundColor: selected ? 'rgba(61, 90, 128, 0.06)' : 'white' }}
                >
                  <span className="text-xl leading-none">{cfg.emoji}</span>
                  <span className={`text-sm font-medium ${selected ? 'text-[#3D5A80]' : 'text-[#2D3142]'}`}>
                    {cfg.label}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* ── Section 5: Name + CTA ── */}
        <section ref={el => { sectionRefs.current[4] = el }} className="scroll-mt-12">
          <SectionLabel id="05" name="Your Name" />
          <h2 className="text-xl font-semibold text-[#2D3142] mb-8">
            What should we call you?
          </h2>

          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && canSubmit) handleSubmit() }}
            placeholder="Your first name"
            className="w-full bg-white border-2 border-[#E2E0DC] rounded-xl px-5 py-4 text-base
              text-[#2D3142] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#3D5A80]
              transition-colors duration-200"
          />

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={`mt-5 w-full py-4 rounded-xl font-semibold text-base text-white transition-all duration-200
              ${canSubmit
                ? 'bg-[#E8A87C] hover:bg-[#de9d6e] shadow-md active:scale-[0.98] cursor-pointer'
                : 'bg-[#E8A87C] opacity-40 cursor-not-allowed'
              }`}
          >
            Let's Go →
          </button>

          {!canSubmit && (
            <p className="mt-4 text-sm text-[#94A3B8] text-center">
              Complete all sections above to continue.
            </p>
          )}
        </section>

      </div>
    </div>
  )
}
