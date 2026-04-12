import { NavLink, useNavigate } from 'react-router-dom'
import {
  House, ListBullets, Lightning, GearSix, Info,
} from '@phosphor-icons/react'
import { useUserStore } from '../../stores/userStore'
import { useTaskStore } from '../../stores/taskStore'

const NAV_ITEMS = [
  { to: '/',        icon: House,        label: 'Dashboard' },
  { to: '/tasks',   icon: ListBullets,  label: 'Tasks' },
  { to: '/focus',   icon: Lightning,    label: 'Focus' },
  { to: '/settings',icon: GearSix,      label: 'Settings' },
]

export default function NavBar() {
  const navigate       = useNavigate()
  const profile        = useUserStore(s => s.profile)
  const activeCount    = useTaskStore(s => s.tasks.filter(t => t.status === 'active').length)

  if (!profile) return null

  return (
    <>
      {/* ── Desktop top bar ── */}
      <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white
        border-b border-[#E2E0DC] sticky top-0 z-30"
        style={{ boxShadow: '0 1px 4px rgba(45,49,66,0.05)' }}
      >
        {/* Logo */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-[#3D5A80] font-bold text-xl tracking-tight cursor-pointer
            hover:text-[#344e72] transition-colors"
        >
          moro
        </button>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium
                transition-all duration-150 cursor-pointer
                ${isActive
                  ? 'bg-[#3D5A80] text-white'
                  : 'text-[#64748B] hover:bg-[#F0EFEB] hover:text-[#2D3142]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} weight={isActive ? 'fill' : 'regular'} />
                  {label}
                  {label === 'Tasks' && activeCount > 0 && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none
                      ${isActive ? 'bg-white/20 text-white' : 'bg-[#E2E0DC] text-[#64748B]'}`}
                    >
                      {activeCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right: About link */}
        <NavLink
          to="/about"
          className={({ isActive }) =>
            `p-2 rounded-xl transition-colors cursor-pointer
            ${isActive ? 'text-[#3D5A80]' : 'text-[#94A3B8] hover:text-[#64748B]'}`
          }
          title="About Moro"
        >
          <Info size={18} />
        </NavLink>
      </header>

      {/* ── Mobile bottom tab bar ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white
        border-t border-[#E2E0DC] flex items-center justify-around px-2 pb-safe"
        style={{ boxShadow: '0 -1px 6px rgba(45,49,66,0.06)' }}
      >
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-3 px-3 min-w-[56px]
              text-[10px] font-medium transition-colors cursor-pointer
              ${isActive ? 'text-[#3D5A80]' : 'text-[#94A3B8]'}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={22} weight={isActive ? 'fill' : 'regular'} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
