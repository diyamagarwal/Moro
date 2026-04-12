# Moro — Human-centred task management

**Moro** doesn't show you a list. It shows you the 1–3 tasks you should do *right now*, with a transparent explanation of why — based on your energy, time of day, and priorities.

> "What does this person need right now to move forward?"

---

## Features

- **Adaptive task suggestions** — A scoring engine weighs importance, urgency, energy match, time fit, and freshness to surface the right task at the right moment
- **Reasoning lines** — Every suggestion includes a plain-English explanation ("Suggested because it's your peak hours and this needs high focus")
- **Focus Mode** — Timed sessions with entry, a live countdown, and a reflection prompt on completion
- **Let It Go** — Release tasks without guilt; a weekly Sunset Review surfaces aging tasks so you can reschedule, delegate, or let them go
- **Onboarding quiz** — Chronotype, peak hours, work style, and life areas personalise the scoring from day one
- **Demo mode** — Finishes onboarding with 10 realistic pre-loaded tasks so the experience is immediately tangible
- **Privacy-first** — All data lives in your browser's localStorage; no account, no server, nothing leaves your device

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4 |
| State | Zustand with persist middleware |
| Routing | React Router v7 |
| Icons | Phosphor Icons |
| Dates | date-fns |
| Font | Inter (Google Fonts) |

---

## Project structure

```
src/
├── App.tsx                     # Router + nav shell
├── types/index.ts              # All TypeScript types and config objects
├── stores/
│   ├── userStore.ts            # Profile, onboarding, streak
│   ├── taskStore.ts            # Task CRUD + loadSampleData
│   └── focusStore.ts           # Focus session history
├── core/
│   ├── scoringEngine.ts        # Weighted scoring algorithm
│   ├── energyModel.ts          # Current energy estimation by chronotype
│   └── reasoningGenerator.ts   # Human-readable reasoning lines
├── data/
│   └── sampleTasks.ts          # 10 demo tasks (dates computed at runtime)
├── features/
│   ├── onboarding/             # Scrollable quiz with floating progress
│   ├── dashboard/              # Suggested tasks + life area filter + progress panel
│   ├── tasks/                  # Full task list (grouped, searchable, sortable)
│   ├── focus/                  # Entry modal + countdown timer + reflection
│   ├── sunset/                 # Weekly aging-task review modal
│   ├── settings/               # Edit preferences, export, reset
│   └── about/                  # Philosophy and how the scoring works
└── shared/
    └── components/             # NavBar, Toast, reusable UI
```

---

## Scoring algorithm

```
Score = (Importance × 1.0) + (Urgency × 0.8) + (Energy Match × 0.7)
      + (Time Fit × 0.6) + (Freshness × 0.3) − (Guilt Penalty × 0.4)
```

- **Importance** — must_do (3.0) / should_do (2.0) / nice_to_have (1.0)
- **Urgency** — scales from 0.3 (7+ days out) to 3.0 (past due)
- **Energy match** — compares task requirement vs. estimated current energy from chronotype + time of day
- **Time fit** — how well the task fits the available session window
- **Freshness** — small bonus for recently-added tasks
- **Guilt penalty** — tasks older than 7 days surface in Sunset Review instead of the dashboard

---

## Getting started

```bash
npm install
npm run dev
```

The app runs entirely in the browser with no backend required.

---

## Design principles

- **Calm, not urgent.** Generous whitespace, no red, no aggressive notifications.
- **Transparent.** The reasoning line is the core feature — never hidden.
- **Privacy-first.** localStorage by design. No login wall before you see value.
- **Keyboard shortcuts.** `N` = new task · `F` = focus mode · `Esc` = close modal

---

*Built by Diya Agarwal*
