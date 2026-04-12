import type { UserProfile, EnergyLevel, Chronotype } from '../types'

// ─── Energy Level Ordering ───────────────────────────────────────────────────
// Maps each level to a numeric index so we can compute "distance" between levels.

const ENERGY_RANK: Record<EnergyLevel, number> = {
  low_brain:  0,
  medium:     1,
  high_focus: 2,
}

// Reverse map: numeric index → EnergyLevel
const RANK_TO_ENERGY: EnergyLevel[] = ['low_brain', 'medium', 'high_focus']

// ─── Chronotype Energy Schedules ─────────────────────────────────────────────
// Each entry: [startHour (inclusive), endHour (exclusive), EnergyLevel]

type HourBand = [number, number, EnergyLevel]

const CHRONOTYPE_SCHEDULE: Record<Chronotype, HourBand[]> = {
  // Early bird: High 6–11, Medium 11–16, Low 16+
  early_bird: [
    [6,  11, 'high_focus'],
    [11, 16, 'medium'],
    [16, 24, 'low_brain'],
  ],
  // Night owl: Low 6–11, Medium 11–16, High 16+
  night_owl: [
    [6,  11, 'low_brain'],
    [11, 16, 'medium'],
    [16, 24, 'high_focus'],
  ],
  // Balanced: Medium 6–10, High 10–14, Medium 14–18, Low 18+
  balanced: [
    [6,  10, 'medium'],
    [10, 14, 'high_focus'],
    [14, 18, 'medium'],
    [18, 24, 'low_brain'],
  ],
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hourFromProfile(_profile: UserProfile): number {
  return new Date().getHours()
}

function isInPeakHours(profile: UserProfile, hour: number): boolean {
  const startH = parseInt(profile.peakHoursStart.split(':')[0], 10)
  const endH   = parseInt(profile.peakHoursEnd.split(':')[0], 10)
  // Handle midnight wrap: e.g. peakHoursEnd = "00:00" means 24
  const end = endH === 0 ? 24 : endH
  return hour >= startH && hour < end
}

function baseEnergyForHour(chronotype: Chronotype, hour: number): EnergyLevel {
  const schedule = CHRONOTYPE_SCHEDULE[chronotype]
  for (const [start, end, level] of schedule) {
    if (hour >= start && hour < end) return level
  }
  // Outside defined bands (e.g. 0–6 AM): treat as low energy
  return 'low_brain'
}

// ─── Exported Functions ───────────────────────────────────────────────────────

/**
 * Estimates the user's current energy level based on their chronotype and
 * the current time of day. Applies a +30% rank boost when inside peak hours,
 * capped at high_focus.
 */
export function getCurrentEnergy(profile: UserProfile): EnergyLevel {
  const hour = hourFromProfile(profile)
  const base = baseEnergyForHour(profile.chronotype, hour)

  if (!isInPeakHours(profile, hour)) return base

  // Boost one rank when inside peak hours
  const boostedRank = Math.min(ENERGY_RANK[base] + 1, 2)
  return RANK_TO_ENERGY[boostedRank]
}

/**
 * Returns a match score (0.0–1.0) comparing required task energy against
 * the user's current energy level.
 *
 * Perfect match  → 1.0
 * One level off  → 0.5
 * Opposite       → 0.2
 */
export function getEnergyMatchScore(
  taskEnergy: EnergyLevel,
  currentEnergy: EnergyLevel,
): number {
  const distance = Math.abs(ENERGY_RANK[taskEnergy] - ENERGY_RANK[currentEnergy])
  if (distance === 0) return 1.0
  if (distance === 1) return 0.5
  return 0.2 // distance === 2
}

/**
 * Returns whether the user is currently in their declared peak hours.
 * Exported for use in the reasoning generator.
 */
export function isCurrentlyPeakHours(profile: UserProfile): boolean {
  return isInPeakHours(profile, new Date().getHours())
}
