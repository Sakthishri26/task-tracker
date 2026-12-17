import { describe, expect, it } from 'vitest'
import {
  formatTaskAssignees,
  getTaskAssignees,
  isProjectLedBy,
  isTaskAssignedTo,
} from './task-assignees'

describe('task assignees', () => {
  it('labels lead and member assignees for a project', () => {
    expect(
      formatTaskAssignees(
        [
          { _id: 'member-id', name: 'Morgan Member' },
          { _id: 'lead-id', name: 'Taylor Lead' },
        ],
        'lead-id'
      )
    ).toBe('Member: Morgan Member, Lead: Taylor Lead')
  })

  it('supports single assignees and checks membership across multiple assignees', () => {
    const assignees = getTaskAssignees({
      _id: 'member-id',
      name: 'Morgan Member',
    })

    expect(assignees).toHaveLength(1)
    expect(isTaskAssignedTo(['lead-id', 'member-id'], 'member-id')).toBe(true)
    expect(isTaskAssignedTo(['lead-id', 'member-id'], 'other-id')).toBe(false)
  })

  it('only treats a project as led by the matching signed-in user', () => {
    expect(isProjectLedBy({ _id: 'lead-id' }, 'lead-id')).toBe(true)
    expect(isProjectLedBy('other-lead-id', 'lead-id')).toBe(false)
    expect(isProjectLedBy('lead-id', undefined)).toBe(false)
  })

  it('returns an unassigned label when a task has no assignees', () => {
    expect(formatTaskAssignees([], 'lead-id')).toBe('Unassigned')
  })
})
