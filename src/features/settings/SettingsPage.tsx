import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { CaretRight, DownloadSimple, Trash, CheckCircle } from '@phosphor-icons/react'
import { useUserStore } from '../../stores/userStore'
import { useTaskStore } from '../../stores/taskStore'
import { useFocusStore } from '../../stores/focusStore'
import type { Chronotype, WorkStyle, LifeArea } from '../../types'
import { LIFE_AREA_CONFIG } from '../../types'

// ─── Constants (shared with onboarding) ──────────────────────────────────────

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6)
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

const CHRONOTYPE_OPTIONS: { value: Chronotype; emoji: string; label: string; sub: string }[] = [
  { value: 'early_bird', emoji: '🌅', label: 'Early Bird',  sub: 'Best work in the morning' },
  { value: 'night_owl',  emoji: '🌙', label: 'Night Owl',   sub: 'Come alive in the evening' },
  { value: 'balanced',   emoji: '⚖️', label: 'Balanced',    sub: 'Flexible throughout the day' },
]

const WORK_STYLE_OPTIONS: { value: WorkStyle; emoji: string; label: string; sub: string }[] = [
  { value: 'long_blocks',  emoji: '🎯', label: 'Long Focus Blocks', sub: '60–90 min sessions' },
  { value: 'short_bursts', emoji: '⚡', label: 'Short Bursts',       sub: '15–25 min sprints' },
  { value: 'mixed',        emoji: '🔄', label: 'It Depends',         sub: 'Mix of both' },
]

// ─── Section wrapper ──────────────────────────────────────────────────────────

function SettingsCard({
  title, children, noPad,
}: {
  title:   string
  children: React.ReactNode
  noPad?:  boolean
}) {
  return (
    <div
      className="bg-white rounded-2xl border border-[#E2E0DC] overflow-hidden"
      style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.05)' }}
    >
      <div className="px-6 pt-5 pb-1">
        <h2 className="text-[15px] font-semibold text-[#2D3142]">{title}</h2>
      </div>
      <div className={noPad ? '' : 'px-6 pb-6 pt-4'}>{children}</div>
    </div>
  )
}

// ─── Compact selection card ────────────────────────────────────────────────────

function PickCard({
  selected, onClick, emoji, label, sub,
}: {
  selected: boolean
  onClick:  () => void
  emoji:    string
  label:    string
  sub:      string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 flex flex-col items-start gap-1 p-4 rounded-xl border-2 text-left
        transition-all duration-150 cursor-pointer
        ${selected
          ? 'border-[#3D5A80]'
          : 'bg-white border-[#E2E0DC] hover:border-[#98C1D9]'
        }`}
      style={{ backgroundColor: selected ? 'rgba(61,90,128,0.06)' : 'white' }}
    >
      <span className="text-xl leading-none">{emoji}</span>
      <span className={`text-[13px] font-semibold leading-tight
        ${selected ? 'text-[#3D5A80]' : 'text-[#2D3142]'}`}
      >
        {label}
      </span>
      <span className="text-[11px] text-[#94A3B8] leading-snug">{sub}</span>
    </button>
  )
}

// ─── Inline peak hour picker ──────────────────────────────────────────────────

function PeakHourPicker({
  startHour, endHour, onChange,
}: {
  startHour: number
  endHour:   number
  onChange:  (start: number, end: number) => void
}) {
  const isDraggingRef  = useRef(false)
  const dragStartRef   = useRef<number | null>(null)
  const dragCurrentRef = useRef<number | null>(null)
  const [hoverRange, setHoverRange] = useState<{ start: number; end: number } | null>(null)

  const activeRange = hoverRange ?? { start: startHour, end: endHour }

  function buildRange(a: number, b: number) {
    const start = Math.min(a, b)
    const end   = Math.min(Math.max(a, b) + 1, start + 4)
    return { start, end }
  }

  function isSelected(h: number) {
    return h >= activeRange.start && h < activeRange.end
  }

  function onDown(h: number) {
    isDraggingRef.current  = true
    dragStartRef.current   = h
    dragCurrentRef.current = h
    setHoverRange(buildRange(h, h))
  }

  function onEnter(h: number) {
    if (!isDraggingRef.current || dragStartRef.current === null) return
    dragCurrentRef.current = h
    setHoverRange(buildRange(dragStartRef.current, h))
  }

  useEffect(() => {
    function onUp() {
      if (!isDraggingRef.current) return
      isDraggingRef.current = false
      const s = dragStartRef.current
      const e = dragCurrentRef.current
      if (s === null || e === null) return
      const range    = buildRange(s, e)
      const finalEnd = range.end - range.start < 2 ? Math.min(range.start + 2, 24) : range.end
      onChange(range.start, finalEnd)
      setHoverRange(null)
      dragStartRef.current   = null
      dragCurrentRef.current = null
    }
    window.addEventListener('mouseup', onUp)
    return () => window.removeEventListener('mouseup', onUp)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-sm font-medium text-[#3D5A80]">
          {fmtHour(activeRange.start)} – {fmtHour(activeRange.end)}
        </span>
        <span className="text-xs text-[#94A3B8]">
          · {activeRange.end - activeRange.start}h window
        </span>
      </div>
      <div
        className="bg-[#FAF9F7] rounded-xl border border-[#E2E0DC] px-4 pt-3 pb-2 select-none"
      >
        <div className="flex gap-[3px]">
          {HOURS.map(h => {
            const sel     = isSelected(h)
            const isFirst = h === activeRange.start
            const isLast  = h === activeRange.end - 1
            const br      = sel
              ? isFirst && isLast ? '6px'
              : isFirst           ? '6px 0 0 6px'
              : isLast            ? '0 6px 6px 0'
              : '0'
              : '4px'
            return (
              <div
                key={h}
                style={{ flex: 1 }}
                className="flex flex-col items-center gap-1"
                onMouseDown={() => onDown(h)}
                onMouseEnter={() => onEnter(h)}
                onDragStart={e => e.preventDefault()}
              >
                <div
                  className={`w-full h-7 cursor-pointer transition-colors duration-75
                    ${sel ? 'bg-[#3D5A80]' : 'bg-[#E2E0DC] hover:bg-[#98C1D9]/60'}`}
                  style={{ borderRadius: br }}
                />
                <span className="text-[8px] text-[#94A3B8] leading-none h-3">
                  {LABEL_HOURS.has(h) ? fmtHour(h) : ''}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Confirm dialog ───────────────────────────────────────────────────────────

function ConfirmReset({
  onConfirm, onCancel,
}: {
  onConfirm: () => void
  onCancel:  () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(250,249,247,0.80)', backdropFilter: 'blur(2px)' }}
    >
      <div
        className="bg-white rounded-2xl p-7 w-full max-w-sm text-center"
        style={{ boxShadow: '0 20px 60px rgba(45,49,66,0.14)' }}
      >
        <p className="text-4xl mb-4">⚠️</p>
        <h3 className="text-[17px] font-bold text-[#2D3142] mb-2">Reset all data?</h3>
        <p className="text-sm text-[#64748B] mb-6 leading-relaxed">
          This permanently deletes all tasks, sessions, and your profile.
          You'll be taken back to onboarding.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border-2 border-[#E2E0DC] text-[#64748B]
              text-sm font-medium hover:bg-[#F0EFEB] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-[#D97373] text-white text-sm font-semibold
              hover:bg-[#c5636a] transition-colors cursor-pointer"
          >
            Reset everything
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const navigate        = useNavigate()
  const profile         = useUserStore(s => s.profile)
  const updateProfile   = useUserStore(s => s.updateProfile)
  const setChronotype   = useUserStore(s => s.setChronotype)
  const setPeakHours    = useUserStore(s => s.setPeakHours)
  const setWorkStyle    = useUserStore(s => s.setWorkStyle)
  const setLifeAreas    = useUserStore(s => s.setLifeAreas)
  const tasks           = useTaskStore(s => s.tasks)
  const sessions        = useFocusStore(s => s.sessions)

  const [saved,         setSaved]         = useState(false)
  const [confirmReset,  setConfirmReset]  = useState(false)

  // Local editable copies
  const [name,       setName]       = useState(profile?.name       ?? '')
  const [chronotype, setLocalChronotype] = useState<Chronotype>(profile?.chronotype ?? 'balanced')
  const [peakStart,  setPeakStart]  = useState(() => {
    const h = parseInt(profile?.peakHoursStart?.split(':')[0] ?? '9', 10)
    return isNaN(h) ? 9 : h
  })
  const [peakEnd,    setPeakEnd]    = useState(() => {
    const h = parseInt(profile?.peakHoursEnd?.split(':')[0] ?? '12', 10)
    return isNaN(h) ? 12 : h
  })
  const [workStyle,  setLocalWorkStyle]  = useState<WorkStyle>(profile?.workStyle ?? 'mixed')
  const [lifeAreas,  setLocalLifeAreas] = useState<LifeArea[]>(profile?.lifeAreas ?? [])

  function toggleLifeArea(area: LifeArea) {
    setLocalLifeAreas(prev =>
      prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]
    )
  }

  function handleSave() {
    if (!name.trim()) return
    setChronotype(chronotype)
    setPeakHours(padH(peakStart), padH(peakEnd))
    setWorkStyle(workStyle)
    setLifeAreas(lifeAreas)
    updateProfile({ name: name.trim() })
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)
  }

  function handleExport() {
    const data = { profile, tasks, sessions, exportedAt: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `moro-export-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleReset() {
    localStorage.clear()
    window.location.replace('/onboarding')
  }

  if (!profile) return null

  return (
    <div className="min-h-screen bg-[#FAF9F7] pb-24 md:pb-10">
      <div className="max-w-[680px] mx-auto px-5 py-8 md:px-8 md:py-10">
        <h1 className="text-[28px] font-bold text-[#2D3142] mb-8">Settings</h1>

        <div className="space-y-5">

          {/* ── Preferences ── */}
          <SettingsCard title="Your preferences">
            <div className="space-y-7">

              {/* Name */}
              <div>
                <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-2">
                  Your name
                </p>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full border-2 border-[#E2E0DC] rounded-xl px-4 py-2.5 text-sm
                    text-[#2D3142] focus:outline-none focus:border-[#3D5A80] transition-colors bg-white"
                />
              </div>

              {/* Chronotype */}
              <div>
                <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
                  Chronotype — when do you feel most alive?
                </p>
                <div className="flex gap-3">
                  {CHRONOTYPE_OPTIONS.map(opt => (
                    <PickCard
                      key={opt.value}
                      selected={chronotype === opt.value}
                      onClick={() => setLocalChronotype(opt.value)}
                      emoji={opt.emoji}
                      label={opt.label}
                      sub={opt.sub}
                    />
                  ))}
                </div>
              </div>

              {/* Peak hours */}
              <div>
                <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
                  Peak hours — drag to adjust
                </p>
                <PeakHourPicker
                  startHour={peakStart}
                  endHour={peakEnd}
                  onChange={(s, e) => { setPeakStart(s); setPeakEnd(e) }}
                />
              </div>

              {/* Work style */}
              <div>
                <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
                  Work style
                </p>
                <div className="flex gap-3">
                  {WORK_STYLE_OPTIONS.map(opt => (
                    <PickCard
                      key={opt.value}
                      selected={workStyle === opt.value}
                      onClick={() => setLocalWorkStyle(opt.value)}
                      emoji={opt.emoji}
                      label={opt.label}
                      sub={opt.sub}
                    />
                  ))}
                </div>
              </div>

              {/* Life areas */}
              <div>
                <p className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-3">
                  Life areas
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {LIFE_AREA_ORDER.map(area => {
                    const cfg      = LIFE_AREA_CONFIG[area]
                    const selected = lifeAreas.includes(area)
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => toggleLifeArea(area)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2
                          text-sm font-medium transition-all cursor-pointer text-left
                          ${selected
                            ? 'border-[#3D5A80]'
                            : 'bg-white border-[#E2E0DC] hover:border-[#98C1D9]'
                          }`}
                        style={{ backgroundColor: selected ? 'rgba(61,90,128,0.06)' : 'white' }}
                      >
                        <span>{cfg.emoji}</span>
                        <span className={selected ? 'text-[#3D5A80]' : 'text-[#2D3142]'}>
                          {cfg.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Save */}
              <button
                type="button"
                onClick={handleSave}
                disabled={!name.trim() || lifeAreas.length === 0}
                className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl
                  font-semibold text-sm text-white transition-all duration-150
                  ${(name.trim() && lifeAreas.length > 0)
                    ? 'bg-[#3D5A80] hover:bg-[#344e72] cursor-pointer active:scale-[0.98]'
                    : 'bg-[#3D5A80] opacity-40 cursor-not-allowed'
                  }`}
              >
                {saved
                  ? <><CheckCircle size={16} weight="fill" className="text-[#81B29A]" /> Saved</>
                  : 'Save preferences'
                }
              </button>
            </div>
          </SettingsCard>

          {/* ── Data ── */}
          <SettingsCard title="Data" noPad>
            <div className="divide-y divide-[#F0EFEB]">
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-3 w-full px-6 py-4 hover:bg-[#FAF9F7]
                  transition-colors cursor-pointer text-left"
              >
                <DownloadSimple size={18} className="text-[#64748B] flex-none" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#2D3142]">Export all data</p>
                  <p className="text-xs text-[#94A3B8]">
                    {tasks.length} task{tasks.length !== 1 ? 's' : ''} · {sessions.length} session{sessions.length !== 1 ? 's' : ''} → JSON
                  </p>
                </div>
                <CaretRight size={14} className="text-[#C0BEB8]" />
              </button>

              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-3 w-full px-6 py-4 hover:bg-[#FDF3F3]
                  transition-colors cursor-pointer text-left"
              >
                <Trash size={18} className="text-[#D97373] flex-none" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#D97373]">Reset all data</p>
                  <p className="text-xs text-[#94A3B8]">Clears everything and returns to onboarding</p>
                </div>
                <CaretRight size={14} className="text-[#C0BEB8]" />
              </button>
            </div>
          </SettingsCard>

          {/* ── About ── */}
          <SettingsCard title="About Moro" noPad>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="flex items-center gap-3 w-full px-6 py-4 hover:bg-[#FAF9F7]
                transition-colors cursor-pointer text-left"
            >
              <span className="text-lg leading-none">🧭</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#2D3142]">Philosophy & how it works</p>
                <p className="text-xs text-[#94A3B8]">Learn about Moro's design thinking</p>
              </div>
              <CaretRight size={14} className="text-[#C0BEB8]" />
            </button>
          </SettingsCard>

          {/* Version */}
          <p className="text-center text-xs text-[#C0BEB8] py-2">
            Moro v0.1 · Built by Diya Agarwal
          </p>

          {/* Privacy note */}
          <p className="text-center text-[11px] text-[#C0BEB8] leading-relaxed pb-2 max-w-xs mx-auto">
            Your data is stored locally on your device — no account needed, no data leaves your browser.
          </p>
        </div>
      </div>

      {confirmReset && (
        <ConfirmReset onConfirm={handleReset} onCancel={() => setConfirmReset(false)} />
      )}
    </div>
  )
}
