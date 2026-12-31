export type TaskStatusType = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE'

export const STATUS_BADGE_META: Record<
  TaskStatusType,
  { label: string; className: string }
> = {
  TODO: {
    label: 'TO DO',
    className: 'bg-[#F1F2F4] text-[#44546F] border-[#DFE1E6]',
  },
  IN_PROGRESS: {
    label: 'IN PROGRESS',
    className: 'bg-[#E9F2FF] text-[#0C66E4] border-[#CCE0FF]',
  },
  IN_REVIEW: {
    label: 'IN REVIEW',
    className: 'bg-[#FFF7D6] text-[#946F00] border-[#F5E08E]',
  },
  DONE: {
    label: 'DONE',
    className: 'bg-[#DCFFF1] text-[#216E4E] border-[#BAF3DB]',
  },
}

export function normalizeTaskStatus(status?: string): TaskStatusType {
  if (status === 'IN_PROGRESS') return 'IN_PROGRESS'
  if (status === 'IN_REVIEW') return 'IN_REVIEW'
  if (status === 'DONE' || status === 'COMPLETED') return 'DONE'
  return 'TODO'
}

export function StatusBadge({ status }: { status?: string }) {
  const normalized = normalizeTaskStatus(status)
  const meta = STATUS_BADGE_META[normalized]

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}
