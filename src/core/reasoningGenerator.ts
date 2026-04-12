import type { Task, UserProfile } from '../types'
import { IMPORTANCE_CONFIG, TIME_ESTIMATE_CONFIG, ENERGY_CONFIG } from '../types'
import type { ScoringFactors } from './scoringEngine'

// ─── Formatting Helpers ───────────────────────────────────────────────────────

function fmtImportance(task: Task): string {
  return IMPORTANCE_CONFIG[task.importance].label  // "Must Do" | "Should Do" | "Nice to Have"
}

function fmtTimeEstimate(task: Task): string {
  return TIME_ESTIMATE_CONFIG[task.timeEstimate].label  // "5 min" | "15 min" | …
}

function fmtEnergyLevel(task: Task): string {
  return ENERGY_CONFIG[task.energyRequired].label  // "High Focus" | "Medium" | "Low Energy"
}

/**
 * Returns a friendly due-date description. Never uses the word "overdue".
 */
function fmtDueDescription(daysUntilDue: number): string {
  if (daysUntilDue === 0)   return 'today'
  if (daysUntilDue === 1)   return 'tomorrow'
  if (daysUntilDue === 2)   return 'in 2 days'
  if (daysUntilDue < 0) {
    const abs = Math.abs(daysUntilDue)
    if (abs === 1) return 'since yesterday'          // avoid "overdue"
    return `since ${abs} days ago`
  }
  if (daysUntilDue <= 7)    return `in ${daysUntilDue} days`
  return 'this week'
}

// ─── Factor Weight Map ────────────────────────────────────────────────────────
// Used to rank which factors contributed most to the score.

interface FactorContribution {
  name:   string
  weight: number
}

function rankFactors(factors: ScoringFactors): FactorContribution[] {
  const contributions: FactorContribution[] = [
    { name: 'importance',  weight: factors.importanceScore },
    { name: 'urgency',     weight: factors.urgencyScore },
    { name: 'energyMatch', weight: factors.energyMatchScore },
    { name: 'timeFit',     weight: factors.timeFitScore },
    { name: 'freshness',   weight: factors.freshnessScore },
    // guilt penalty reduces the score — negate so it can be ranked as a positive signal
    { name: 'guilt',       weight: -(factors.guiltPenaltyScore) },
  ]
  return contributions
    .filter(c => c.weight > 0)
    .sort((a, b) => b.weight - a.weight)
}

// ─── Template Selection ────────────────────────────────────────────────────────

/**
 * Generate a warm, natural reasoning line for a scored task.
 *
 * Strategy: look at the top 2–3 weighted factors and pick the most fitting
 * template from INSTRUCTIONS.md. Falls back to a generic summary line.
 */
export function generateReasoning(
  factors:  ScoringFactors,
  task:     Task,
  _profile: UserProfile,
): string {
  const top = rankFactors(factors)
  const topNames = new Set(top.slice(0, 3).map(f => f.name))

  const hasPeak      = factors.isPeakHours
  const hasUrgency   = factors.urgencyRaw >= 2.0  // due today or tomorrow
  const hasFreshness = factors.freshnessRaw > 0
  const hasTimeFit   = factors.timeFitRaw === 1.0 && factors.availableMinutes !== null
  const isHighEnergy = factors.energyMatchRaw === 1.0

  const importance     = fmtImportance(task)
  const timeEstimate   = fmtTimeEstimate(task)
  const energyLabel    = fmtEnergyLevel(task)
  const dueStr         = factors.daysUntilDue !== null ? fmtDueDescription(factors.daysUntilDue) : null
  const availableStr   = factors.availableMinutes !== null
    ? `${factors.availableMinutes} minutes`
    : null

  // ── Template: Mixed (peak + urgency + time fit) ──
  if (hasPeak && hasUrgency && dueStr !== null && hasTimeFit) {
    return `It's your peak hours, this ${importance} is due ${dueStr}, and it fits in ${timeEstimate}.`
  }

  // ── Template: Energy dominant (peak hours + energy match) ──
  if (hasPeak && isHighEnergy && topNames.has('energyMatch')) {
    return `Suggested because it's your peak hours and this needs ${energyLabel}.`
  }

  // ── Template: Urgency dominant ──
  if (hasUrgency && dueStr !== null) {
    return `This ${importance} is due ${dueStr} and takes only ${timeEstimate}.`
  }

  // ── Template: Time fit ──
  if (hasTimeFit && availableStr !== null) {
    return `This fits perfectly in the ${availableStr} you have.`
  }

  // ── Template: Importance + freshness ──
  if (hasFreshness && topNames.has('importance')) {
    return `You just added this ${importance}. Tackle it while it's fresh.`
  }

  // ── Template: Peak hours alone ──
  if (hasPeak && isHighEnergy) {
    return `Your energy is high right now — good time for this ${importance}.`
  }

  // ── Template: Freshness alone ──
  if (hasFreshness) {
    return `You added this recently. Strike while it's top of mind.`
  }

  // ── Template: Urgency without exact due date framing ──
  if (dueStr !== null) {
    return `This is due ${dueStr}. Worth tackling soon.`
  }

  // ── Template: Importance fallback ──
  if (factors.importanceRaw >= 3.0) {
    return `This is a Must Do. Getting it done will free up real mental space.`
  }

  if (factors.importanceRaw >= 2.0) {
    return `A solid Should Do — worth getting out of your head today.`
  }

  // ── Guaranteed non-empty fallback ──
  return `This ${importance} aligns with your current energy and schedule.`
}
