// ─── Enums / Union Types ────────────────────────────────────────────────────

export type Chronotype = 'early_bird' | 'night_owl' | 'balanced';
export type WorkStyle = 'long_blocks' | 'short_bursts' | 'mixed';
export type LifeArea = 'work' | 'personal' | 'health' | 'learning' | 'social' | 'finance';
export type Importance = 'must_do' | 'should_do' | 'nice_to_have';
export type TimeEstimate = '5min' | '15min' | '30min' | '1hr' | '2hr_plus';
export type EnergyLevel = 'high_focus' | 'medium' | 'low_brain';
export type TaskStatus = 'active' | 'completed' | 'released' | 'delegated';
export type CompletionStatus = 'completed' | 'partial' | 'abandoned';
export type EnergyReflection = 'energized' | 'neutral' | 'drained';

// ─── Config Objects ──────────────────────────────────────────────────────────

export const IMPORTANCE_CONFIG: Record<Importance, { label: string; weight: number; colour: string }> = {
  must_do:      { label: 'Must Do',      weight: 3.0, colour: '#3D5A80' },
  should_do:    { label: 'Should Do',    weight: 2.0, colour: '#98C1D9' },
  nice_to_have: { label: 'Nice to Have', weight: 1.0, colour: '#94A3B8' },
};

export const TIME_ESTIMATE_CONFIG: Record<TimeEstimate, { label: string; minutes: number }> = {
  '5min':     { label: '5 min',   minutes: 5 },
  '15min':    { label: '15 min',  minutes: 15 },
  '30min':    { label: '30 min',  minutes: 30 },
  '1hr':      { label: '1 hr',    minutes: 60 },
  '2hr_plus': { label: '2 hr+',   minutes: 120 },
};

export const ENERGY_CONFIG: Record<EnergyLevel, { label: string; emoji: string }> = {
  high_focus: { label: 'High Focus', emoji: '⚡' },
  medium:     { label: 'Medium',     emoji: '🔆' },
  low_brain:  { label: 'Low Energy', emoji: '🌙' },
};

export const LIFE_AREA_CONFIG: Record<LifeArea, { label: string; emoji: string; colour: string }> = {
  work:     { label: 'Work',     emoji: '💼', colour: '#3D5A80' },
  personal: { label: 'Personal', emoji: '🏠', colour: '#81B29A' },
  health:   { label: 'Health',   emoji: '💪', colour: '#E8A87C' },
  learning: { label: 'Learning', emoji: '📚', colour: '#98C1D9' },
  social:   { label: 'Social',   emoji: '👥', colour: '#E07A5F' },
  finance:  { label: 'Finance',  emoji: '💰', colour: '#64748B' },
};

export const CHRONOTYPE_CONFIG: Record<Chronotype, { label: string; emoji: string; description: string }> = {
  early_bird: { label: 'Early Bird', emoji: '🌅', description: 'Peak energy in the morning' },
  night_owl:  { label: 'Night Owl',  emoji: '🌙', description: 'Peak energy in the evening' },
  balanced:   { label: 'Balanced',   emoji: '⚖️', description: 'Steady energy throughout the day' },
};

export const WORK_STYLE_CONFIG: Record<WorkStyle, { label: string; emoji: string; description: string }> = {
  long_blocks:  { label: 'Long Focus Blocks', emoji: '🎯', description: 'Deep work in 60–90 min sessions' },
  short_bursts: { label: 'Short Bursts',      emoji: '⚡', description: 'Sprint in 15–25 min chunks' },
  mixed:        { label: 'It Depends',        emoji: '🔄', description: 'I mix it up depending on the task' },
};

// ─── Core Interfaces ─────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  name: string;
  chronotype: Chronotype;
  peakHoursStart: string;   // "09:00"
  peakHoursEnd: string;     // "12:00"
  workStyle: WorkStyle;
  lifeAreas: LifeArea[];
  streakCount: number;
  lastCompletionDate: string | null;
  onboardingComplete: boolean;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  importance: Importance;
  timeEstimate: TimeEstimate;
  energyRequired: EnergyLevel;
  lifeArea: LifeArea;
  dueDate: string | null;
  notes: string;
  status: TaskStatus;
  createdAt: string;
  completedAt: string | null;
  parentTaskId: string | null;
}

export interface FocusSession {
  id: string;
  taskId: string;
  duration: number;          // planned minutes
  actualDuration: number;
  completionStatus: CompletionStatus;
  energyReflection: EnergyReflection | null;
  startedAt: string;
}

// ─── Scoring ─────────────────────────────────────────────────────────────────

export interface TaskScore {
  taskId: string;
  total: number;
  breakdown: {
    importance: number;
    urgency: number;
    energyMatch: number;
    timeFit: number;
    freshness: number;
    guiltPenalty: number;
  };
  reasoningLine: string;
}
