import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { isToday, isYesterday, differenceInDays } from 'date-fns'
import type { UserProfile, Chronotype, WorkStyle, LifeArea } from '../types'

interface UserState {
  profile:               UserProfile | null
  onboardingComplete:    boolean
  lastSunsetReviewDate:  string | null   // ISO date string "YYYY-MM-DD"

  // Profile setters
  setName:             (name: string)            => void
  setChronotype:       (chronotype: Chronotype)  => void
  setPeakHours:        (start: string, end: string) => void
  setWorkStyle:        (workStyle: WorkStyle)    => void
  setLifeAreas:        (lifeAreas: LifeArea[])   => void
  completeOnboarding:  (profile: Omit<UserProfile, 'id' | 'streakCount' | 'lastCompletionDate' | 'onboardingComplete' | 'createdAt'>) => void
  updateProfile:       (updates: Partial<UserProfile>) => void

  // Streak management
  incrementStreak:     () => void
  checkAndResetStreak: () => void

  // Sunset review
  recordSunsetReview:  () => void
  shouldShowSunsetReview: () => boolean
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      profile:              null,
      onboardingComplete:   false,
      lastSunsetReviewDate: null,

      setName: (name) =>
        set((state) => ({ profile: state.profile ? { ...state.profile, name } : null })),

      setChronotype: (chronotype) =>
        set((state) => ({ profile: state.profile ? { ...state.profile, chronotype } : null })),

      setPeakHours: (peakHoursStart, peakHoursEnd) =>
        set((state) => ({
          profile: state.profile ? { ...state.profile, peakHoursStart, peakHoursEnd } : null,
        })),

      setWorkStyle: (workStyle) =>
        set((state) => ({ profile: state.profile ? { ...state.profile, workStyle } : null })),

      setLifeAreas: (lifeAreas) =>
        set((state) => ({ profile: state.profile ? { ...state.profile, lifeAreas } : null })),

      completeOnboarding: (profileData) => {
        const profile: UserProfile = {
          ...profileData,
          id:                   uuidv4(),
          streakCount:          0,
          lastCompletionDate:   null,
          onboardingComplete:   true,
          createdAt:            new Date().toISOString(),
        }
        set({ profile, onboardingComplete: true })
      },

      updateProfile: (updates) =>
        set((state) => ({ profile: state.profile ? { ...state.profile, ...updates } : null })),

      incrementStreak: () => {
        const { profile } = get()
        if (!profile) return
        const today    = new Date().toISOString().split('T')[0]
        const lastDate = profile.lastCompletionDate
        let newStreak  = profile.streakCount

        if (!lastDate) {
          newStreak = 1
        } else if (isToday(new Date(lastDate))) {
          return
        } else if (isYesterday(new Date(lastDate))) {
          newStreak = profile.streakCount + 1
        } else {
          newStreak = 1
        }

        set((state) => ({
          profile: state.profile
            ? { ...state.profile, streakCount: newStreak, lastCompletionDate: today }
            : null,
        }))
      },

      checkAndResetStreak: () => {
        const { profile } = get()
        if (!profile || !profile.lastCompletionDate) return
        const lastDate = new Date(profile.lastCompletionDate)
        if (!isToday(lastDate) && !isYesterday(lastDate)) {
          set((state) => ({
            profile: state.profile ? { ...state.profile, streakCount: 0 } : null,
          }))
        }
      },

      recordSunsetReview: () => {
        const today = new Date().toISOString().split('T')[0]
        set({ lastSunsetReviewDate: today })
      },

      shouldShowSunsetReview: () => {
        const { lastSunsetReviewDate } = get()
        if (!lastSunsetReviewDate) return true   // never reviewed
        return differenceInDays(new Date(), new Date(lastSunsetReviewDate)) >= 7
      },
    }),
    { name: 'moro-user' }
  )
)
