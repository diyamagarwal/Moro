import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import type { FocusSession, CompletionStatus, EnergyReflection } from '../types'

interface FocusState {
  sessions: FocusSession[]
  addSession: (session: Omit<FocusSession, 'id'>) => FocusSession
  getSessionsForTask: (taskId: string) => FocusSession[]
}

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      sessions: [],

      addSession: (data) => {
        const session: FocusSession = { ...data, id: uuidv4() }
        set(state => ({ sessions: [...state.sessions, session] }))
        return session
      },

      getSessionsForTask: (taskId) =>
        get().sessions.filter(s => s.taskId === taskId),
    }),
    { name: 'moro-focus' }
  )
)

export type { CompletionStatus, EnergyReflection }
