import { differenceInDays, differenceInHours, isToday } from 'date-fns'
import type { Task, UserProfile, EnergyLevel } from '../types'
import { TIME_ESTIMATE_CONFIG, IMPORTANCE_CONFIG } from '../types'
import { getCurrentEnergy, getEnergyMatchScore } from './energyModel'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ScoringFactors {
  // Raw factor values (before weighting)
  importanceRaw:   number   // 1.0 – 3.0
  urgencyRaw:      number   // 0.0 – 3.0
  energyMatchRaw:  number   // 0.0 – 1.0
  timeFitRaw:      number   // 0.0 – 1.0
  freshnessRaw:    number   // 0.0 – 0.3  (already at final value)
  guiltPenaltyRaw: number   // 0.0 – 1.5

  // Weighted contributions (raw × coefficient)
  importanceScore:   number   // × 1.0
  urgencyScore:      number   // × 0.8
  energyMatchScore:  number   // × 0.7
  timeFitScore:      number   // × 0.6
  freshnessScore:    number   // × 0.3  (raw is already the bonus; weight applied again = final)
  guiltPenaltyScore: number   // × 0.4 (subtracted)

  // Context snapshots (used by reasoning generator)
  currentEnergy:    EnergyLevel
  isPeakHours:      boolean
  daysUntilDue:     number | null   // null = no due date; negative = past due
  ageInDays:        number
  availableMinutes: number | null
}

export interface ScoredTask {
  task:    Task
  score:   number
  factors: ScoringFactors
}

// ─── Factor: Importance ───────────────────────────────────────────────────────

function calcImportance(task: Task): number {
  return IMPORTANCE_CONFIG[task.importance].weight
}

// ─── Factor: Urgency ─────────────────────────────────────────────────────────

function calcUrgency(task: Task): { raw: number; daysUntilDue: number | null } {
  if (!task.dueDate) return { raw: 0.5, daysUntilDue: null }

  const due  = new Date(task.dueDate)
  const now  = new Date()

  if (isToday(due)) return { raw: 2.5, daysUntilDue: 0 }

  // differenceInDays: positive = due in future, negative = past due
  const days = differenceInDays(due, now)

  if (days < 0)       return { raw: 3.0, daysUntilDue: days }
  if (days <= 2)      return { raw: 2.0, daysUntilDue: days }
  if (days <= 7)      return { raw: 1.0, daysUntilDue: days }
  return              { raw: 0.3, daysUntilDue: days }
}

// ─── Factor: Time Fit ─────────────────────────────────────────────────────────

function calcTimeFit(task: Task, availableMinutes: number | null): number {
  if (availableMinutes === null) return 0.5

  const taskMinutes = TIME_ESTIMATE_CONFIG[task.timeEstimate].minutes

  if (taskMinutes <= availableMinutes)                       return 1.0
  if (taskMinutes <= availableMinutes * 1.5)                 return 0.3  // slightly over
  return 0.1                                                              // way over
}

// ─── Factor: Freshness ────────────────────────────────────────────────────────

function calcFreshness(task: Task): { raw: number; ageInDays: number } {
  const ageInHours = differenceInHours(new Date(), new Date(task.createdAt))
  const ageInDays  = ageInHours / 24

  if (ageInHours < 24) return { raw: 0.3, ageInDays }
  if (ageInDays  < 3)  return { raw: 0.1, ageInDays }
  return                      { raw: 0.0, ageInDays }
}

// ─── Factor: Guilt Penalty ────────────────────────────────────────────────────

function calcGuiltPenalty(ageInDays: number): number {
  if (ageInDays <  7) return 0.0
  if (ageInDays < 14) return 0.5
  if (ageInDays < 21) return 1.0
  return 1.5
}

// ─── Peak Hours Check ─────────────────────────────────────────────────────────

function checkPeakHours(profile: UserProfile): boolean {
  const hour    = new Date().getHours()
  const startH  = parseInt(profile.peakHoursStart.split(':')[0], 10)
  const endH    = parseInt(profile.peakHoursEnd.split(':')[0], 10)
  const end     = endH === 0 ? 24 : endH
  return hour >= startH && hour < end
}

// ─── Main Scoring Function ────────────────────────────────────────────────────

/**
 * Score = (Importance × 1.0) + (Urgency × 0.8) + (Energy Match × 0.7)
 *       + (Time Fit × 0.6)   + (Freshness × 0.3) - (Guilt Penalty × 0.4)
 */
export function scoreTask(
  task:             Task,
  profile:          UserProfile,
  availableMinutes: number | null = null,
): { score: number; factors: ScoringFactors } {
  const importanceRaw              = calcImportance(task)
  const { raw: urgencyRaw,
          daysUntilDue }           = calcUrgency(task)
  const currentEnergy              = getCurrentEnergy(profile)
  const energyMatchRaw             = getEnergyMatchScore(task.energyRequired, currentEnergy)
  const timeFitRaw                 = calcTimeFit(task, availableMinutes)
  const { raw: freshnessRaw,
          ageInDays }              = calcFreshness(task)
  const guiltPenaltyRaw            = calcGuiltPenalty(ageInDays)
  const isPeakHours                = checkPeakHours(profile)

  // Weighted contributions
  const importanceScore   = importanceRaw   * 1.0
  const urgencyScore      = urgencyRaw      * 0.8
  const energyMatchScore  = energyMatchRaw  * 0.7
  const timeFitScore      = timeFitRaw      * 0.6
  const freshnessScore    = freshnessRaw    * 0.3
  const guiltPenaltyScore = guiltPenaltyRaw * 0.4

  const score =
    importanceScore +
    urgencyScore    +
    energyMatchScore +
    timeFitScore    +
    freshnessScore  -
    guiltPenaltyScore

  const factors: ScoringFactors = {
    importanceRaw,
    urgencyRaw,
    energyMatchRaw,
    timeFitRaw,
    freshnessRaw,
    guiltPenaltyRaw,
    importanceScore,
    urgencyScore,
    energyMatchScore,
    timeFitScore,
    freshnessScore,
    guiltPenaltyScore,
    currentEnergy,
    isPeakHours,
    daysUntilDue,
    ageInDays,
    availableMinutes,
  }

  return { score, factors }
}

// ─── Top Tasks ────────────────────────────────────────────────────────────────

/**
 * Filter to active tasks, score each, sort descending, return top N.
 * Tasks with guilt penalty ≥ 1.5 (21+ days old) are suppressed from the
 * dashboard and reserved for Sunset Review.
 */
export function getTopTasks(
  tasks:            Task[],
  profile:          UserProfile,
  count:            number,
  availableMinutes: number | null = null,
): ScoredTask[] {
  const active = tasks.filter(t => t.status === 'active')

  const scored: ScoredTask[] = active
    .map(task => {
      const { score, factors } = scoreTask(task, profile, availableMinutes)
      return { task, score, factors }
    })
    // Suppress severely aged tasks (guilt penalty max) from the dashboard
    .filter(st => st.factors.guiltPenaltyRaw < 1.5)
    .sort((a, b) => b.score - a.score)

  return scored.slice(0, count)
}

/**
 * Returns tasks eligible for the Sunset Review: active tasks aged 7+ days.
 * Sorted by age descending (oldest first).
 */
export function getSunsetTasks(tasks: Task[]): Task[] {
  return tasks
    .filter(t => {
      if (t.status !== 'active') return false
      const ageDays = differenceInDays(new Date(), new Date(t.createdAt))
      return ageDays >= 7
    })
    .sort((a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
}
