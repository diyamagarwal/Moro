import type { LifeArea } from '../../types'
import { LIFE_AREA_CONFIG } from '../../types'

interface Props {
  lifeAreas:  LifeArea[]
  selected:   LifeArea | 'all'
  onChange:   (value: LifeArea | 'all') => void
  /** Horizontal chip layout (mobile) vs vertical list (desktop) */
  horizontal?: boolean
}

function getSuggestedArea(): LifeArea | null {
  const hour = new Date().getHours()
  if (hour >= 9 && hour < 18) return 'work'
  if (hour >= 18)              return 'personal'
  return null
}

export default function LifeAreaSidebar({
  lifeAreas,
  selected,
  onChange,
  horizontal = false,
}: Props) {
  const suggested = getSuggestedArea()

  if (horizontal) {
    return (
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <Chip
          label="All"
          emoji={null}
          selected={selected === 'all'}
          onClick={() => onChange('all')}
        />
        {lifeAreas.map(area => (
          <Chip
            key={area}
            label={LIFE_AREA_CONFIG[area].label}
            emoji={LIFE_AREA_CONFIG[area].emoji}
            selected={selected === area}
            onClick={() => onChange(area)}
            suggested={suggested === area && selected === 'all'}
          />
        ))}
      </div>
    )
  }

  return (
    <nav className="flex flex-col gap-1">
      {/* Suggested hint */}
      {suggested && lifeAreas.includes(suggested) && selected === 'all' && (
        <p className="text-[11px] text-[#94A3B8] uppercase tracking-wider font-semibold mb-2 px-1">
          Suggested for now
        </p>
      )}

      <SidebarItem
        label="All tasks"
        emoji={null}
        selected={selected === 'all'}
        onClick={() => onChange('all')}
        suggested={false}
      />

      {lifeAreas.length > 0 && (
        <div className="my-3 border-t border-[#E2E0DC]" />
      )}

      {lifeAreas.map(area => (
        <SidebarItem
          key={area}
          label={LIFE_AREA_CONFIG[area].label}
          emoji={LIFE_AREA_CONFIG[area].emoji}
          selected={selected === area}
          onClick={() => onChange(area)}
          suggested={suggested === area && selected === 'all'}
        />
      ))}
    </nav>
  )
}

// ─── Desktop sidebar item ─────────────────────────────────────────────────────

function SidebarItem({
  label, emoji, selected, onClick, suggested,
}: {
  label:    string
  emoji:    string | null
  selected: boolean
  onClick:  () => void
  suggested: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 cursor-pointer
        ${selected
          ? 'bg-[#3D5A80] text-white'
          : 'text-[#64748B] hover:bg-[#F0EFEB] hover:text-[#2D3142]'
        }`}
    >
      {emoji && <span className="text-base leading-none w-5 text-center">{emoji}</span>}
      {!emoji && <span className="w-5" />}
      <span className="text-sm font-medium flex-1">{label}</span>
      {suggested && !selected && (
        <span className="text-[10px] font-semibold text-[#E8A87C] uppercase tracking-wide">
          Now
        </span>
      )}
    </button>
  )
}

// ─── Mobile horizontal chip ───────────────────────────────────────────────────

function Chip({
  label, emoji, selected, onClick, suggested = false,
}: {
  label:      string
  emoji:      string | null
  selected:   boolean
  onClick:    () => void
  suggested?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-none flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium
        border-2 transition-all duration-150 whitespace-nowrap cursor-pointer
        ${selected
          ? 'bg-[#3D5A80] border-[#3D5A80] text-white'
          : 'bg-white border-[#E2E0DC] text-[#64748B] hover:border-[#98C1D9]'
        }`}
    >
      {emoji && <span className="leading-none">{emoji}</span>}
      <span>{label}</span>
      {suggested && !selected && (
        <span className="w-1.5 h-1.5 rounded-full bg-[#E8A87C] ml-0.5" />
      )}
    </button>
  )
}
