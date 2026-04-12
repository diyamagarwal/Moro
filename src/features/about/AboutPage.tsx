import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from '@phosphor-icons/react'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-12">
      <h2 className="text-[20px] font-semibold text-[#2D3142] mb-4">{title}</h2>
      <div className="text-[15px] text-[#64748B] leading-relaxed space-y-3">{children}</div>
    </section>
  )
}

function ScoringRow({ factor, weight, description }: {
  factor: string; weight: string; description: string
}) {
  return (
    <div className="flex items-start gap-4 py-3 border-b border-[#F0EFEB] last:border-0">
      <div className="w-32 flex-none">
        <span className="text-[13px] font-semibold text-[#2D3142]">{factor}</span>
        <span className="text-[11px] text-[#94A3B8] ml-1.5">{weight}</span>
      </div>
      <p className="text-[13px] text-[#64748B] leading-relaxed">{description}</p>
    </div>
  )
}

function Citation({ author, title, url }: { author: string; title: string; url?: string }) {
  return (
    <li className="text-[13px] text-[#64748B]">
      <span className="text-[#94A3B8]">{author}.</span>{' '}
      {url
        ? <em className="text-[#3D5A80]">{title}</em>
        : <em>{title}</em>
      }
    </li>
  )
}

export default function AboutPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#FAF9F7] pb-24 md:pb-16">
      <div className="max-w-[720px] mx-auto px-5 py-8 md:px-8 md:py-12">

        {/* Back */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#64748B]
            mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          Back
        </button>

        {/* Hero */}
        <div className="mb-14">
          <div className="text-4xl mb-5">🧭</div>
          <h1 className="text-[32px] font-bold text-[#2D3142] leading-tight mb-4">
            Why Moro exists.
          </h1>
          <p className="text-[17px] text-[#64748B] leading-relaxed max-w-lg">
            Most task managers ask you to manage them. Moro asks one question instead:
            <em className="text-[#2D3142] font-medium"> what does this person need right now to move forward?</em>
          </p>
        </div>

        {/* What is Moro */}
        <Section title="What Moro is">
          <p>
            Moro is a human-centred task manager for young professionals. Instead of showing
            you a long list, it surfaces 1–3 tasks you should do <em>right now</em>, with a
            transparent explanation of why. It adapts to your energy, your time of day,
            and your personal preferences.
          </p>
          <p>
            The name "Moro" means "tomorrow" in Filipino — a reminder that getting the right
            things done today is how you shape tomorrow.
          </p>
        </Section>

        {/* 3 problems */}
        <Section title="The 3 problems Moro solves">
          <div className="space-y-5">
            {[
              {
                n: '1',
                title: 'Decision fatigue from long lists',
                body: 'Staring at 47 tasks doesn\'t help you pick one. Moro\'s scoring engine collapses the list to what actually matters right now, so you can start instead of scroll.',
                colour: '#3D5A80',
              },
              {
                n: '2',
                title: 'Guilt from aging tasks',
                body: 'Tasks that sit untouched for weeks generate quiet anxiety. Moro\'s Sunset Review turns them into a weekly ritual — a chance to consciously release, reschedule, or break them down rather than let them fester.',
                colour: '#81B29A',
              },
              {
                n: '3',
                title: 'Mismatched energy and work',
                body: 'Scheduling a deep-focus task at 5pm when your brain is fried is a recipe for frustration. Moro models your energy curve using your chronotype and peak hours, and only suggests high-focus work when you\'re actually capable of it.',
                colour: '#E8A87C',
              },
            ].map(item => (
              <div key={item.n} className="flex gap-4">
                <div
                  className="flex-none w-8 h-8 rounded-full flex items-center justify-center
                    text-white text-sm font-bold"
                  style={{ backgroundColor: item.colour }}
                >
                  {item.n}
                </div>
                <div>
                  <p className="text-[15px] font-semibold text-[#2D3142] mb-1">{item.title}</p>
                  <p className="text-[14px] text-[#64748B] leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Scoring */}
        <Section title="How the scoring works">
          <p>
            Every active task gets a score each time you open the dashboard. The top 1–3
            non-aging tasks are shown with a plain-English reasoning line explaining why
            they were chosen.
          </p>
          <div
            className="bg-white rounded-2xl border border-[#E2E0DC] px-5 py-2 my-5"
            style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.05)', fontFamily: 'monospace' }}
          >
            <p className="text-xs text-[#64748B] py-3 leading-relaxed">
              Score = (Importance × 1.0) + (Urgency × 0.8) + (Energy Match × 0.7)
              <br />
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; + (Time Fit × 0.6) + (Freshness × 0.3) − (Guilt Penalty × 0.4)
            </p>
          </div>
          <div
            className="bg-white rounded-2xl border border-[#E2E0DC] overflow-hidden"
            style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.05)' }}
          >
            <div className="px-5">
              <ScoringRow factor="Importance" weight="×1.0" description="Must Do (3), Should Do (2), Nice to Have (1). Importance is always the foundation — urgency and energy tune it." />
              <ScoringRow factor="Urgency" weight="×0.8" description="No due date scores 0.5. Due today: 2.5. Past due: 3.0 — but we never use the word 'overdue' in the UI." />
              <ScoringRow factor="Energy match" weight="×0.7" description="Compares the task's energy requirement against your estimated current energy (from chronotype + time of day). Perfect match: 1.0." />
              <ScoringRow factor="Time fit" weight="×0.6" description="When you declare available time (Focus mode), tasks that fit score 1.0. Way over: 0.1." />
              <ScoringRow factor="Freshness" weight="×0.3" description="Tasks added in the last 24 hours get a small bonus to help you act while momentum is high." />
              <ScoringRow factor="Guilt penalty" weight="×0.4" description="Tasks older than 21 days are suppressed from the dashboard (score −0.6) and routed to the Sunset Review instead." />
            </div>
          </div>
        </Section>

        {/* Cross-platform */}
        <Section title="Cross-platform thinking">
          <p>
            Moro is designed web-first but with mobile in mind. The layout uses flexible
            columns that collapse gracefully to a single column on 375px screens. Navigation
            switches from a top bar to a bottom tab bar on mobile. Touch targets are
            minimum 44px.
          </p>
          <p>
            A React Native version is a natural next step — the stores (Zustand), scoring
            engine, and reasoning generator are completely UI-agnostic and would transfer
            unchanged. Only the components would be rewritten.
          </p>
          <p>
            All animations respect <code className="text-xs bg-[#F0EFEB] px-1.5 py-0.5 rounded text-[#3D5A80]">prefers-reduced-motion</code>.
            Focus indicators are visible for keyboard navigation. Colour contrast targets
            WCAG AA (4.5:1 for body text).
          </p>
        </Section>

        {/* Research */}
        <Section title="Research & inspiration">
          <p className="mb-4">
            Moro's design is informed by research on decision fatigue, energy management,
            and cognitive load in productivity systems.
          </p>
          <ul className="space-y-2.5 list-none">
            <Citation
              author="Baumeister et al."
              title="Ego depletion: Is the active self a limited resource? (1998)"
            />
            <Citation
              author="Newport, Cal"
              title="Deep Work: Rules for Focused Success in a Distracted World (2016)"
            />
            <Citation
              author="Kleitman, N."
              title="Basic rest-activity cycle — 22 years later (1982)"
            />
            <Citation
              author="Allen, David"
              title="Getting Things Done: The Art of Stress-Free Productivity (2001)"
            />
            <Citation
              author="Csikszentmihalyi, M."
              title="Flow: The Psychology of Optimal Experience (1990)"
            />
          </ul>
        </Section>

        {/* Built by */}
        <div
          className="bg-white rounded-2xl border border-[#E2E0DC] p-6 text-center"
          style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.05)' }}
        >
          <p className="text-2xl mb-3">👋</p>
          <p className="text-[15px] font-semibold text-[#2D3142] mb-1">Built by Diya Agarwal</p>
          <p className="text-sm text-[#64748B] leading-relaxed max-w-sm mx-auto">
            Moro is a passion project born from personal frustration with task managers
            that require more management than the tasks themselves.
          </p>
        </div>

      </div>
    </div>
  )
}
