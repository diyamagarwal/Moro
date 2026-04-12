# Moro — Build Instructions

> **Read this file before writing any code.** This is the single source of truth for the Moro web app.

## What is Moro?

A human-centred task manager for young professionals. It doesn't show a list — it shows 1–3 tasks the user should do RIGHT NOW, with a transparent explanation of why. It adapts to the user's energy, time of day, and preferences.

**Core philosophy:** "What does this person need right now to move forward?"

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4 |
| State | Zustand with persist middleware (localStorage) |
| Routing | React Router v7 |
| Icons | Phosphor Icons (`@phosphor-icons/react`) |
| Dates | date-fns |
| Backend | Supabase (optional — app works 100% without it) |
| Hosting | Vercel |
| Font | Inter (Google Fonts import) |

---

## Brand Tokens (Tailwind Config)

### Colours
```
primary: '#3D5A80'      -- Headers, nav, key interactive elements
secondary: '#98C1D9'    -- Supporting accents, selected states
sage: '#81B29A'         -- Success, completion, positive feedback
peach: '#E8A87C'        -- CTAs, Focus button, energy indicators
coral: '#E07A5F'        -- Accent moments (NOT red)
cream: '#FAF9F7'        -- Primary background
surface: '#FFFFFF'      -- Cards, modals
mist: '#F0EFEB'         -- Dividers, secondary backgrounds
textPrimary: '#2D3142'  -- Body text (NOT pure black)
textSecondary: '#64748B' -- Timestamps, labels
textTertiary: '#94A3B8' -- Placeholders, disabled
danger: '#D97373'       -- Delete confirmations ONLY
border: '#E2E0DC'       -- Card borders
```

### RULE: Red (#FF0000) is BANNED. No red badges, no red overdue indicators, no red anything.

### Typography (Inter)
- Page title: 32px, bold 700
- Section header: 20px, semi-bold 600
- Task title: 16px, medium 500
- Body: 15px, regular 400
- Supporting: 13px, regular 400
- Timer: 56px, bold 700

### Shape
- Cards: rounded-2xl (16px)
- Buttons: rounded-xl (12px)
- Chips/badges: rounded-full
- Focus timer container: rounded-3xl (24px)
- Card padding: 24px
- Screen padding: 32px horizontal (max-width 1200px centred)
- Shadows: subtle warm — `shadow-sm` with custom colour `rgba(45,49,66,0.06)`

---

## Project Structure

```
src/
├── main.tsx                    # Entry point
├── App.tsx                     # Router + layout
├── types/
│   └── index.ts                # All TypeScript types
├── stores/
│   ├── userStore.ts            # User profile, onboarding, streak
│   └── taskStore.ts            # Task CRUD, filtering
├── core/
│   ├── scoringEngine.ts        # Task scoring algorithm
│   ├── energyModel.ts          # Energy estimation
│   └── reasoningGenerator.ts   # Generate reasoning lines
├── features/
│   ├── onboarding/
│   │   └── OnboardingPage.tsx  # Single-page quiz (4 sections)
│   ├── dashboard/
│   │   ├── DashboardPage.tsx   # Home — calm command centre
│   │   ├── SuggestedTaskCard.tsx
│   │   ├── LifeAreaSidebar.tsx
│   │   └── ProgressPanel.tsx
│   ├── tasks/
│   │   ├── TaskListPage.tsx    # Full task list (secondary)
│   │   ├── CreateTaskModal.tsx # Quick capture
│   │   └── TaskActionMenu.tsx  # Overflow menu actions
│   ├── focus/
│   │   ├── FocusEntryModal.tsx # "How much time do you have?"
│   │   └── FocusSessionPage.tsx # Timer + task + reflection
│   ├── sunset/
│   │   └── SunsetReviewModal.tsx # Weekly review
│   ├── settings/
│   │   └── SettingsPage.tsx
│   └── about/
│       └── AboutPage.tsx       # Product philosophy page
├── shared/
│   ├── components/             # Button, Card, Chip, Modal, etc.
│   └── hooks/                  # useCurrentEnergy, useTimeOfDay, etc.
└── services/
    └── supabase.ts             # Supabase client (optional)
```

---

## Data Model

### UserProfile
```typescript
interface UserProfile {
  id: string;
  name: string;
  chronotype: 'early_bird' | 'night_owl' | 'balanced';
  peakHoursStart: string;  // "09:00"
  peakHoursEnd: string;    // "12:00"
  workStyle: 'long_blocks' | 'short_bursts' | 'mixed';
  lifeAreas: LifeArea[];   // ['work', 'personal', 'health', ...]
  streakCount: number;
  lastCompletionDate: string | null;
  onboardingComplete: boolean;
  createdAt: string;
}
```

### Task
```typescript
type Importance = 'must_do' | 'should_do' | 'nice_to_have';
type TimeEstimate = '5min' | '15min' | '30min' | '1hr' | '2hr_plus';
type EnergyLevel = 'high_focus' | 'medium' | 'low_brain';
type LifeArea = 'work' | 'personal' | 'health' | 'learning' | 'social' | 'finance';
type TaskStatus = 'active' | 'completed' | 'released' | 'delegated';

interface Task {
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
```

### FocusSession
```typescript
interface FocusSession {
  id: string;
  taskId: string;
  duration: number;        // planned minutes
  actualDuration: number;
  completionStatus: 'completed' | 'partial' | 'abandoned';
  energyReflection: 'energized' | 'neutral' | 'drained' | null;
  startedAt: string;
}
```

---

## Scoring Algorithm

```
Score = (Importance × 1.0) + (Urgency × 0.8) + (Energy Match × 0.7) + (Time Fit × 0.6) + (Freshness × 0.3) - (Guilt Penalty × 0.4)
```

### Importance Weight
- must_do = 3.0
- should_do = 2.0
- nice_to_have = 1.0

### Urgency Modifier (0.0 – 3.0)
- No due date: 0.5
- Due in 7+ days: 0.3
- Due in 3–7 days: 1.0
- Due in 1–2 days: 2.0
- Due today: 2.5
- Overdue: 3.0 (but NEVER use the word "overdue" in UI)

### Energy Match (0.0 – 1.0)
Compare task.energyRequired with user's current estimated energy:
- Perfect match: 1.0
- One level off: 0.5
- Opposite: 0.2

### Current Energy Estimation
Based on chronotype + time of day:
- Early bird: High 6–11, Medium 11–16, Low 16+
- Night owl: Low 6–11, Medium 11–16, High 16+
- Balanced: Medium 6–10, High 10–14, Medium 14–18, Low 18+
Inside peak hours: boost by +30% (cap at 1.0)

### Time Fit (0.0 – 1.0)
If user hasn't declared available time: 0.5
If task fits within available time: 1.0
If task is slightly over: 0.3
If task is way over: 0.1

### Freshness Bonus
- Created < 24 hours ago: 0.3
- Created 1–3 days ago: 0.1
- Older: 0.0

### Guilt Penalty (increases over time)
- < 7 days old: 0.0
- 7–14 days: 0.5
- 14–21 days: 1.0
- 21+ days: 1.5
Tasks with high guilt penalty should surface in Sunset Review, not on the dashboard.

---

## Reasoning Line Generation

After scoring, identify the top 2–3 contributing factors and compose a sentence:

Templates:
- Energy dominant: "Suggested because it's your peak hours and this needs {energy_level}."
- Urgency dominant: "This is due {due_description} and takes only {time_estimate}."
- Time fit: "This fits perfectly in the {available_time} you have."
- Importance + freshness: "You just added this {importance}. Tackle it while it's fresh."
- Mixed: "It's your peak hours, this {importance} is due {due_description}, and it fits in {time_estimate}."

Always generate a reasoning line for every suggested task. This is the core feature.

---

## Feature Details

### Onboarding (Single scrollable page)
1. **Chronotype:** 3 illustrated cards (Early Bird 🌅, Night Owl 🌙, Balanced ⚖️) — pick one
2. **Peak Hours:** Interactive time range selector on a 6AM–12AM timeline — drag to select 2–4 hour window
3. **Work Style:** 3 cards (Long Focus Blocks 🎯, Short Bursts ⚡, It Depends 🔄) — pick one
4. **Life Areas:** Multi-select chips (Work 💼, Personal 🏠, Health 💪, Learning 📚, Social 👥, Finance 💰)
5. **Name input** + "Let's Go" CTA

Floating progress indicator on the side showing which sections are done.

### Dashboard Layout
- **Left sidebar (240px):** Life area chips, "All" selected by default. Auto-switch based on time of day.
- **Main (flex):** Greeting → 1–3 SuggestedTaskCards → "Start Focus Session" button
- **Right panel (280px):** Progress ring, streak, "Add Task" button, upcoming dues

### SuggestedTaskCard contents:
- Checkbox (left) — click to complete
- Task title
- Row of chips: importance badge (coloured), time estimate, energy emoji+label, life area
- **Reasoning line** (subtle text below — THE KEY FEATURE)
- Overflow menu (⋯) → Edit, Reschedule, Delegate, Let It Go 🍃, Delete

### Focus Mode
1. Entry modal: "How much time do you have?" → 15/30/60/120 min
2. Engine picks top task that fits
3. Split view: Left = task + micro-step + life area. Right = large timer + pause + done
4. No task switching during session
5. At 80%: "5 minutes left. Wrap up or extend?"
6. Reflection: Completed? (Yes/Partially/Later) + How did it feel? (😊/😐/😩)

### Let It Go
- Always accessible on any task card (🍃 icon)
- Warm message: "Freed up mental space. That's healthy prioritisation."
- Sunset Review: weekly modal for tasks > 7 days old
  - Still Matters → reschedule
  - Break It Down → sub-tasks
  - Hand It Off → delegate
  - Let It Go 🍃 → archive as "released"
  - Celebration: "You freed up mental space by releasing X tasks."

### Task List (secondary view)
- Grouped by life area, collapsible
- Filters: Active / Completed / Released
- Search bar
- Sortable by importance, due date, creation date

### Settings
- Edit all onboarding preferences
- Account (Supabase auth — optional)
- Data export (JSON)
- Reset all data

### About Moro page
- Product philosophy
- The 3 problems it solves
- How the scoring works (simplified)
- Cross-platform design thinking
- Research citations
- "Built by Diya Agarwal"

---

## UI Guidelines

- The app should feel CALM. Generous whitespace. No clutter.
- No aggressive notifications or red indicators.
- Empty states should be warm and encouraging, not blank.
- Every animation should be subtle (200–300ms, ease-out). Respect prefers-reduced-motion.
- Keyboard shortcuts: N = new task, F = focus mode, Escape = close modals
- The dashboard is NOT a list. It's a curated view. Max 3 suggested tasks.
- The reasoning line below each task is what makes Moro different. Never skip it.
