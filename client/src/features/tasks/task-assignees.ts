export type TaskAssigneeReference =
  | string
  | {
      _id?: string
      id?: string
      name?: string
    }

export type TaskAssigneeInput =
  | TaskAssigneeReference
  | TaskAssigneeReference[]
  | null
  | undefined

export function getTaskAssignees(
  assignee: TaskAssigneeInput
): TaskAssigneeReference[] {
  if (Array.isArray(assignee)) return assignee.filter(Boolean)
  return assignee ? [assignee] : []
}

export function getTaskAssigneeId(
  assignee: TaskAssigneeReference
): string | undefined {
  if (typeof assignee === 'string') return assignee
  return assignee._id || assignee.id
}

export function isTaskAssignedTo(
  assignees: TaskAssigneeInput,
  userId: string | undefined
): boolean {
  return (
    !!userId &&
    getTaskAssignees(assignees).some(
      (assignee) => getTaskAssigneeId(assignee) === userId
    )
  )
}

export function isProjectLedBy(
  projectLead: TaskAssigneeReference | null | undefined,
  userId: string | undefined
): boolean {
  return !!userId && !!projectLead && getTaskAssigneeId(projectLead) === userId
}

export function formatTaskAssignees(
  assignees: TaskAssigneeInput,
  projectLead: TaskAssigneeReference | null | undefined
): string {
  const projectLeadId = projectLead ? getTaskAssigneeId(projectLead) : undefined

  return (
    getTaskAssignees(assignees)
      .map((assignee) => {
        const name =
          typeof assignee === 'string'
            ? assignee
            : assignee.name || 'Unknown user'
        const role =
          getTaskAssigneeId(assignee) === projectLeadId ? 'Lead' : 'Member'
        return `${role}: ${name}`
      })
      .join(', ') || 'Unassigned'
  )
}
