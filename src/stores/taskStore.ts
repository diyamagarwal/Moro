import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import { differenceInDays } from 'date-fns'
import type { Task, Importance, TimeEstimate, EnergyLevel, LifeArea, TaskStatus } from '../types'
import { createSampleTasks } from '../data/sampleTasks'

type CreateTaskInput = Omit<Task, 'id' | 'status' | 'createdAt' | 'completedAt' | 'parentTaskId'> & {
  parentTaskId?: string | null
}

interface TaskState {
  tasks: Task[]

  // CRUD
  createTask: (input: CreateTaskInput) => Task
  updateTask: (id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => void
  deleteTask: (id: string) => void

  // Status actions
  completeTask: (id: string) => void
  releaseTask: (id: string) => void
  delegateTask: (id: string) => void
  reactivateTask: (id: string) => void
  rescheduleTask: (id: string, dueDate: string) => void  // resets createdAt to now

  // Query helpers
  getActiveTasks: () => Task[]
  getTasksByLifeArea: (lifeArea: LifeArea) => Task[]
  getAgingTasks: (daysThreshold?: number) => Task[]
  getCompletedTasks: () => Task[]

  // Demo
  loadSampleData: () => void
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: [],

      createTask: (input) => {
        const task: Task = {
          ...input,
          id: uuidv4(),
          status: 'active',
          createdAt: new Date().toISOString(),
          completedAt: null,
          parentTaskId: input.parentTaskId ?? null,
        }
        set((state) => ({ tasks: [task, ...state.tasks] }))
        return task
      },

      updateTask: (id, updates) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, ...updates } : t
          ),
        })),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        })),

      completeTask: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? { ...t, status: 'completed' as TaskStatus, completedAt: new Date().toISOString() }
              : t
          ),
        })),

      releaseTask: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, status: 'released' as TaskStatus } : t
          ),
        })),

      delegateTask: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, status: 'delegated' as TaskStatus } : t
          ),
        })),

      reactivateTask: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? { ...t, status: 'active' as TaskStatus, completedAt: null }
              : t
          ),
        })),

      rescheduleTask: (id, dueDate) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? { ...t, dueDate, createdAt: new Date().toISOString() }
              : t
          ),
        })),

      getActiveTasks: () =>
        get().tasks.filter((t) => t.status === 'active'),

      getTasksByLifeArea: (lifeArea) =>
        get().tasks.filter((t) => t.lifeArea === lifeArea && t.status === 'active'),

      getAgingTasks: (daysThreshold = 7) =>
        get().tasks.filter((t) => {
          if (t.status !== 'active') return false
          return differenceInDays(new Date(), new Date(t.createdAt)) >= daysThreshold
        }),

      getCompletedTasks: () =>
        get().tasks.filter((t) => t.status === 'completed'),

      loadSampleData: () =>
        set({ tasks: createSampleTasks() }),
    }),
    {
      name: 'moro-tasks',
    }
  )
)

// Re-export types for convenience
export type { Importance, TimeEstimate, EnergyLevel, LifeArea, TaskStatus }
