import { Bug, CheckSquare, CornerDownRight, Sparkles, Zap } from 'lucide-react'

export type IssueType = 'EPIC' | 'STORY' | 'TASK' | 'BUG' | 'SUBTASK'

export const ISSUE_TYPE_META: Record<
  IssueType,
  {
    label: string
    icon: typeof CheckSquare
    iconClass: string
    pillClass: string
  }
> = {
  EPIC: {
    label: 'Epic',
    icon: Zap,
    iconClass: 'text-amber-600',
    pillClass: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  STORY: {
    label: 'Story',
    icon: Sparkles,
    iconClass: 'text-purple-600',
    pillClass: 'border-purple-200 bg-purple-50 text-purple-700',
  },
  TASK: {
    label: 'Task',
    icon: CheckSquare,
    iconClass: 'text-blue-600',
    pillClass: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  BUG: {
    label: 'Bug',
    icon: Bug,
    iconClass: 'text-red-600',
    pillClass: 'border-red-200 bg-red-50 text-red-700',
  },
  SUBTASK: {
    label: 'Subtask',
    icon: CornerDownRight,
    iconClass: 'text-cyan-600',
    pillClass: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  },
}

export function IssueTypeBadge({
  type,
  taskKey,
  showLabel = false,
}: {
  type?: string
  taskKey?: string
  showLabel?: boolean
}) {
  const normalized: IssueType =
    type === 'EPIC' ||
    type === 'STORY' ||
    type === 'BUG' ||
    type === 'SUBTASK'
      ? type
      : 'TASK'
  const meta = ISSUE_TYPE_META[normalized]
  const Icon = meta.icon

  return (
    <span
      title={meta.label}
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${meta.pillClass}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${meta.iconClass}`} />
      {showLabel && <span className='font-sans'>{meta.label}</span>}
      {taskKey && <span>{taskKey}</span>}
    </span>
  )
}
