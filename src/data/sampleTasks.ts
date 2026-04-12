import { v4 as uuidv4 } from 'uuid'
import { subDays, addDays, startOfDay } from 'date-fns'
import type { Task } from '../types'

/**
 * Returns 10 realistic sample tasks relative to today's date.
 * Dates are always computed at call-time so the data never feels stale.
 * One task (grocery list) is intentionally 5 days old to trigger the
 * "Let It Go" sunset nudge.
 */
export function createSampleTasks(): Task[] {
  const today = startOfDay(new Date())

  function daysAgo(n: number): string {
    return subDays(today, n).toISOString()
  }

  function dueIn(n: number): string {
    return addDays(today, n).toISOString().split('T')[0]
  }

  return [
    {
      id: uuidv4(),
      title: 'Prepare quarterly presentation',
      importance: 'must_do',
      timeEstimate: '2hr_plus',
      energyRequired: 'high_focus',
      lifeArea: 'work',
      dueDate: dueIn(1),
      notes: 'Slides for the Q2 review — focus on growth metrics and roadmap.',
      status: 'active',
      createdAt: daysAgo(2),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Reply to client feedback email',
      importance: 'should_do',
      timeEstimate: '15min',
      energyRequired: 'low_brain',
      lifeArea: 'work',
      dueDate: dueIn(0),
      notes: '',
      status: 'active',
      createdAt: daysAgo(1),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Fix bug in portfolio website',
      importance: 'must_do',
      timeEstimate: '1hr',
      energyRequired: 'high_focus',
      lifeArea: 'work',
      dueDate: dueIn(1),
      notes: 'Nav menu breaks on mobile — investigate CSS overflow.',
      status: 'active',
      createdAt: daysAgo(1),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Review and update resume',
      importance: 'should_do',
      timeEstimate: '1hr',
      energyRequired: 'medium',
      lifeArea: 'work',
      dueDate: dueIn(3),
      notes: '',
      status: 'active',
      createdAt: daysAgo(4),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Read chapter 3 of design book',
      importance: 'should_do',
      timeEstimate: '1hr',
      energyRequired: 'medium',
      lifeArea: 'learning',
      dueDate: dueIn(4),
      notes: '"The Design of Everyday Things" — chapter on mental models.',
      status: 'active',
      createdAt: daysAgo(2),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Research gym memberships nearby',
      importance: 'nice_to_have',
      timeEstimate: '30min',
      energyRequired: 'low_brain',
      lifeArea: 'health',
      dueDate: null,
      notes: '',
      status: 'active',
      createdAt: daysAgo(3),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Meditate for 10 minutes',
      importance: 'nice_to_have',
      timeEstimate: '5min',
      energyRequired: 'low_brain',
      lifeArea: 'health',
      dueDate: null,
      notes: '',
      status: 'active',
      createdAt: daysAgo(0),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Call mom',
      importance: 'should_do',
      timeEstimate: '15min',
      energyRequired: 'low_brain',
      lifeArea: 'personal',
      dueDate: dueIn(0),
      notes: '',
      status: 'active',
      createdAt: daysAgo(1),
      completedAt: null,
      parentTaskId: null,
    },
    {
      id: uuidv4(),
      title: 'Plan weekend trip with friends',
      importance: 'nice_to_have',
      timeEstimate: '30min',
      energyRequired: 'medium',
      lifeArea: 'social',
      dueDate: dueIn(5),
      notes: '',
      status: 'active',
      createdAt: daysAgo(3),
      completedAt: null,
      parentTaskId: null,
    },
    {
      // Intentionally old — triggers the "Let It Go" sunset nudge
      id: uuidv4(),
      title: 'Write grocery shopping list',
      importance: 'should_do',
      timeEstimate: '15min',
      energyRequired: 'low_brain',
      lifeArea: 'personal',
      dueDate: dueIn(0),
      notes: '',
      status: 'active',
      createdAt: daysAgo(8),
      completedAt: null,
      parentTaskId: null,
    },
  ]
}
